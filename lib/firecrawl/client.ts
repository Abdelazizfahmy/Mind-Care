import {
  FirecrawlCrawlOptions,
  FirecrawlCrawlResponse,
  FirecrawlCrawlStatusResponse,
  FirecrawlExtractOptions,
  FirecrawlExtractResponse,
  FirecrawlImageSearchOptions,
  FirecrawlImageSearchResponse,
  FirecrawlMapOptions,
  FirecrawlMapResponse,
  FirecrawlScrapeOptions,
  FirecrawlScrapeResponse,
  FirecrawlSearchOptions,
  FirecrawlSearchResponse
} from './types'

export class FirecrawlClient {
  private readonly apiKey: string
  private readonly baseUrl: string

  constructor(apiKey: string, baseUrl?: string) {
    this.apiKey = apiKey
    this.baseUrl =
      baseUrl ||
      process.env.FIRECRAWL_BASE_URL ||
      'https://api.firecrawl.dev'
  }

  // ── Search (v1/search) ──────────────────────────────────────────────
  async search(
    options: FirecrawlSearchOptions
  ): Promise<FirecrawlSearchResponse> {
    const body = JSON.stringify({
      query: options.query,
      sources: options.sources || ['web'],
      limit: options.limit || 10,
      location: options.location,
      tbs: options.tbs,
      scrapeOptions: {
        formats: ['markdown'],
        proxy: 'auto',
        blockAds: true
      }
    })
    const response = await fetch(`${this.baseUrl}/v1/search`, {
      method: 'POST',
      headers: this.getHeaders(),
      body
    })

    return this.handleResponse<FirecrawlSearchResponse>(response)
  }

  async searchImages(
    options: FirecrawlImageSearchOptions
  ): Promise<FirecrawlImageSearchResponse> {
    const body = JSON.stringify({
      query: options.query,
      sources: ['images'],
      limit: options.limit || 8
    })

    const response = await fetch(`${this.baseUrl}/v1/search`, {
      method: 'POST',
      headers: this.getHeaders(),
      body
    })

    return this.handleResponse<FirecrawlImageSearchResponse>(response)
  }

  async getImagesForQuery(
    query: string,
    maxResults: number = 8
  ): Promise<{ url: string; description: string }[]> {
    try {
      const searchResponse = await this.searchImages({
        query,
        limit: maxResults
      })

      const data = searchResponse.data

      if (!searchResponse.success || !data.images) return []

      return data.images.map(image => ({
        url: image.imageUrl,
        description: image.title ?? ''
      }))
    } catch (error) {
      console.error('Firecrawl image search error:', error)
      return []
    }
  }

  // ── Scrape (v1/scrape) ──────────────────────────────────────────────
  // Convert a single URL into clean markdown content
  async scrape(
    options: FirecrawlScrapeOptions
  ): Promise<FirecrawlScrapeResponse> {
    const body = JSON.stringify({
      url: options.url,
      formats: options.formats || ['markdown'],
      onlyMainContent: options.onlyMainContent ?? true,
      includeTags: options.includeTags,
      excludeTags: options.excludeTags,
      waitFor: options.waitFor || 0,
      timeout: options.timeout || 30000
    })

    const response = await fetch(`${this.baseUrl}/v1/scrape`, {
      method: 'POST',
      headers: this.getHeaders(),
      body
    })

    return this.handleResponse<FirecrawlScrapeResponse>(response)
  }

  // ── Crawl (v1/crawl) ────────────────────────────────────────────────
  // Start an async multi-page website crawl
  async crawl(
    options: FirecrawlCrawlOptions
  ): Promise<FirecrawlCrawlResponse> {
    const body = JSON.stringify({
      url: options.url,
      limit: options.limit || 50,
      maxDepth: options.maxDepth || 3,
      includePaths: options.includePaths,
      excludePaths: options.excludePaths,
      scrapeOptions: {
        formats: options.formats || ['markdown'],
        onlyMainContent: options.onlyMainContent ?? true
      }
    })

    const response = await fetch(`${this.baseUrl}/v1/crawl`, {
      method: 'POST',
      headers: this.getHeaders(),
      body
    })

    return this.handleResponse<FirecrawlCrawlResponse>(response)
  }

  // Poll crawl job status
  async getCrawlStatus(jobId: string): Promise<FirecrawlCrawlStatusResponse> {
    const response = await fetch(`${this.baseUrl}/v1/crawl/${jobId}`, {
      method: 'GET',
      headers: this.getHeaders()
    })

    return this.handleResponse<FirecrawlCrawlStatusResponse>(response)
  }

  // ── Map (v1/map) ────────────────────────────────────────────────────
  // Discover all URLs on a website domain
  async map(options: FirecrawlMapOptions): Promise<FirecrawlMapResponse> {
    const body = JSON.stringify({
      url: options.url,
      limit: options.limit || 100,
      search: options.search,
      ignoreSitemap: options.ignoreSitemap ?? false
    })

    const response = await fetch(`${this.baseUrl}/v1/map`, {
      method: 'POST',
      headers: this.getHeaders(),
      body
    })

    return this.handleResponse<FirecrawlMapResponse>(response)
  }

  // ── Extract (v1/extract) ────────────────────────────────────────────
  // LLM-powered structured data extraction from pages
  async extract(
    options: FirecrawlExtractOptions
  ): Promise<FirecrawlExtractResponse> {
    const body = JSON.stringify({
      urls: options.urls,
      prompt: options.prompt,
      schema: options.schema
    })

    const response = await fetch(`${this.baseUrl}/v1/extract`, {
      method: 'POST',
      headers: this.getHeaders(),
      body
    })

    return this.handleResponse<FirecrawlExtractResponse>(response)
  }

  // ── Internal helpers ────────────────────────────────────────────────
  private getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.apiKey}`
    }
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(
        `Firecrawl status: ${response.status}, reason error: ${errorText}`
      )
    }
    return response.json()
  }
}
