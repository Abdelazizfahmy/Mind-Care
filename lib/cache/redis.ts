import { createClient, type RedisClientType } from 'redis'

let redisClient: RedisClientType | null = null
let connectionAttempted = false

/**
 * Get a connected Redis client for local Docker Redis.
 * Returns null if Redis is not configured or unreachable.
 */
async function getRedisClient(): Promise<RedisClientType | null> {
  if (redisClient?.isReady) return redisClient
  if (connectionAttempted && !redisClient?.isReady) return null

  const redisUrl = process.env.LOCAL_REDIS_URL
  if (!redisUrl) return null

  connectionAttempted = true

  try {
    redisClient = createClient({ url: redisUrl })
    redisClient.on('error', err => {
      console.warn('Redis client error:', err.message)
    })
    await redisClient.connect()
    return redisClient
  } catch (error) {
    console.warn('Redis connection failed:', error)
    redisClient = null
    return null
  }
}

const DEFAULT_TTL = 300 // 5 minutes

/**
 * Cache a search query result in Redis with TTL.
 */
export async function cacheSearchResult(
  query: string,
  engines: string,
  result: any,
  ttl: number = DEFAULT_TTL
): Promise<void> {
  const client = await getRedisClient()
  if (!client) return

  const key = `search:${hashKey(query, engines)}`

  try {
    await client.setEx(key, ttl, JSON.stringify(result))
  } catch (error) {
    console.warn('Redis cache set error:', error)
  }
}

/**
 * Retrieve a cached search result from Redis.
 * Returns null if not found or expired.
 */
export async function getCachedSearchResult(
  query: string,
  engines: string
): Promise<any | null> {
  const client = await getRedisClient()
  if (!client) return null

  const key = `search:${hashKey(query, engines)}`

  try {
    const cached = await client.get(key)
    if (cached) {
      return JSON.parse(cached)
    }
    return null
  } catch (error) {
    console.warn('Redis cache get error:', error)
    return null
  }
}

/**
 * Cache a scrape/crawl result for the knowledge base.
 */
export async function cacheKnowledgeItem(
  url: string,
  data: any,
  ttl: number = 3600 // 1 hour
): Promise<void> {
  const client = await getRedisClient()
  if (!client) return

  const key = `knowledge:${simpleHash(url)}`

  try {
    await client.setEx(key, ttl, JSON.stringify(data))
  } catch (error) {
    console.warn('Redis knowledge cache error:', error)
  }
}

/**
 * Get cached knowledge item.
 */
export async function getCachedKnowledgeItem(
  url: string
): Promise<any | null> {
  const client = await getRedisClient()
  if (!client) return null

  const key = `knowledge:${simpleHash(url)}`

  try {
    const cached = await client.get(key)
    return cached ? JSON.parse(cached) : null
  } catch (error) {
    return null
  }
}

// Simple hash for cache keys
function simpleHash(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash |= 0 // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36)
}

function hashKey(query: string, engines: string): string {
  return simpleHash(`${query.toLowerCase().trim()}:${engines}`)
}
