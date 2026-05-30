// ── Search types ────────────────────────────────────────────────────────

export type FirecrawlSource = 'web' | 'news' | 'images'

export type FirecrawlSearchOptions = {
  query: string
  sources?: FirecrawlSource[]
  limit?: number
  location?: string
  tbs?: string
}

export type FirecrawlImageSearchOptions = {
  query: string
  sources?: ['images']
  limit?: number
}

export type FirecrawlImageResult = {
  title: string
  imageUrl: string
  imageWidth: number
  imageHeight: number
  url: string
  position: number
}

export type FirecrawlWebResult = {
  url: string
  title: string
  description: string
  markdown: string
  position: number
}

export type FirecrawlNewsResult = {
  title: string
  url: string
  snippet: string
  date: string
  position: number
}

type FirecrawlSearchResponseData = {
  web?: FirecrawlWebResult[]
  news?: FirecrawlNewsResult[]
  images?: FirecrawlImageResult[]
}
export type FirecrawlSearchResponse = {
  success: boolean
  data: FirecrawlSearchResponseData
}

type FirecrawlImageSearchResponseData = {
  images?: FirecrawlImageResult[]
}

export type FirecrawlImageSearchResponse = {
  success: boolean
  data: FirecrawlImageSearchResponseData
}

// ── Scrape types ────────────────────────────────────────────────────────

export type FirecrawlScrapeOptions = {
  url: string
  formats?: ('markdown' | 'html' | 'rawHtml' | 'links' | 'screenshot')[]
  onlyMainContent?: boolean
  includeTags?: string[]
  excludeTags?: string[]
  waitFor?: number
  timeout?: number
}

export type FirecrawlScrapeResponse = {
  success: boolean
  data: {
    markdown?: string
    html?: string
    rawHtml?: string
    links?: string[]
    screenshot?: string
    metadata?: {
      title?: string
      description?: string
      language?: string
      sourceURL?: string
      statusCode?: number
      [key: string]: any
    }
  }
}

// ── Crawl types ─────────────────────────────────────────────────────────

export type FirecrawlCrawlOptions = {
  url: string
  limit?: number
  maxDepth?: number
  includePaths?: string[]
  excludePaths?: string[]
  formats?: ('markdown' | 'html' | 'rawHtml' | 'links' | 'screenshot')[]
  onlyMainContent?: boolean
}

export type FirecrawlCrawlResponse = {
  success: boolean
  id: string // Crawl job ID for polling
  url: string // Status polling URL
}

export type FirecrawlCrawlPage = {
  markdown?: string
  html?: string
  links?: string[]
  metadata?: {
    title?: string
    description?: string
    sourceURL?: string
    statusCode?: number
    [key: string]: any
  }
}

export type FirecrawlCrawlStatusResponse = {
  success: boolean
  status: 'scraping' | 'completed' | 'failed' | 'cancelled'
  total: number
  completed: number
  expiresAt?: string
  data: FirecrawlCrawlPage[]
  next?: string // Pagination cursor
}

// ── Map types ───────────────────────────────────────────────────────────

export type FirecrawlMapOptions = {
  url: string
  limit?: number
  search?: string
  ignoreSitemap?: boolean
}

export type FirecrawlMapResponse = {
  success: boolean
  links: string[]
}

// ── Extract types ───────────────────────────────────────────────────────

export type FirecrawlExtractOptions = {
  urls: string[]
  prompt?: string
  schema?: Record<string, any> // JSON Schema for structured extraction
}

export type FirecrawlExtractResponse = {
  success: boolean
  data: Record<string, any>
}
