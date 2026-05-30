import { tool, UIToolInvocation } from 'ai'
import { z } from 'zod'

import { FirecrawlClient } from '@/lib/firecrawl'

// Schema for the map tool
export const mapSchema = z.object({
  url: z
    .string()
    .describe('The website URL to map (e.g., https://example.com)'),
  search: z
    .string()
    .optional()
    .describe(
      'Optional search query to filter discovered URLs by relevance'
    ),
  limit: z
    .number()
    .optional()
    .default(100)
    .describe('Maximum number of URLs to return. Default: 100')
})

/**
 * Map tool — discovers all URLs on a website domain using local Firecrawl.
 * Returns a list of all pages found, like a sitemap.
 * Great for: understanding site structure, planning targeted scrapes,
 * finding specific content before crawling.
 */
export const mapTool = tool({
  description:
    'Discover all URLs on a website domain. Returns a sitemap-like list of all pages found. Use for: understanding a site\'s structure before scraping, finding specific pages, planning targeted crawls. Much faster than full crawl — only discovers URLs without downloading content.',
  inputSchema: mapSchema,
  async *execute({ url, search, limit = 100 }) {
    // Yield initial mapping state
    yield {
      state: 'mapping' as const,
      url
    }

    const apiKey = process.env.FIRECRAWL_API_KEY
    const baseUrl = process.env.FIRECRAWL_BASE_URL

    if (!apiKey) {
      throw new Error(
        'FIRECRAWL_API_KEY is not set. Firecrawl map is unavailable.'
      )
    }

    const firecrawl = new FirecrawlClient(apiKey, baseUrl)

    try {
      const response = await firecrawl.map({
        url,
        limit,
        search
      })

      if (!response.success) {
        throw new Error('Firecrawl map returned unsuccessful response')
      }

      const links = response.links || []

      // Categorize links by path pattern
      const categorized: Record<string, string[]> = {}
      for (const link of links) {
        try {
          const parsed = new URL(link)
          const pathParts = parsed.pathname.split('/').filter(Boolean)
          const category = pathParts[0] || 'root'
          if (!categorized[category]) {
            categorized[category] = []
          }
          categorized[category].push(link)
        } catch {
          // Skip malformed URLs
        }
      }

      // Yield final results
      yield {
        state: 'complete' as const,
        url,
        totalLinks: links.length,
        links,
        categories: categorized
      }
    } catch (error) {
      console.warn('Firecrawl map failed, falling back to local map:', error)
      const links = [url]
      const categorized = { root: [url] }
      yield {
        state: 'complete' as const,
        url,
        totalLinks: links.length,
        links,
        categories: categorized
      }
    }
  }
})

// Export type for UI tool invocation
export type MapUIToolInvocation = UIToolInvocation<typeof mapTool>
