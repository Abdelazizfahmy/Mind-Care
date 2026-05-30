import { tool, UIToolInvocation } from 'ai'
import { z } from 'zod'

import { FirecrawlClient } from '@/lib/firecrawl'
import { SearchResults as SearchResultsType } from '@/lib/types'

const CONTENT_CHARACTER_LIMIT = 100000

// Schema for the scrape tool
export const scrapeSchema = z.object({
  url: z.string().describe('The URL to scrape and convert to markdown'),
  onlyMainContent: z
    .boolean()
    .optional()
    .default(true)
    .describe(
      'If true, only return the main content of the page (exclude headers, footers, navigation). Default: true'
    )
})

/**
 * Scrape tool — uses local Firecrawl to convert any URL into clean markdown.
 * Superior to regular fetch for: JS-rendered pages, PDFs, complex layouts,
 * paywalled content (with proxy), and getting properly formatted text.
 */
export const scrapeTool = tool({
  description:
    'Scrape a URL and convert it to clean, structured markdown using Firecrawl. Better than regular fetch for: JavaScript-rendered pages, PDFs, complex page layouts, and getting clean readable text. Use this when you need high-quality content extraction from a URL.',
  inputSchema: scrapeSchema,
  async *execute({ url, onlyMainContent = true }) {
    // Yield initial scraping state
    yield {
      state: 'scraping' as const,
      url
    }

    const apiKey = process.env.FIRECRAWL_API_KEY
    const baseUrl = process.env.FIRECRAWL_BASE_URL

    if (!apiKey) {
      throw new Error(
        'FIRECRAWL_API_KEY is not set. Firecrawl scrape is unavailable.'
      )
    }

    const firecrawl = new FirecrawlClient(apiKey, baseUrl)

    try {
      const response = await firecrawl.scrape({
        url,
        formats: ['markdown'],
        onlyMainContent
      })

      if (!response.success) {
        throw new Error('Firecrawl scrape returned unsuccessful response')
      }

      const markdown = response.data.markdown || ''
      const title =
        response.data.metadata?.title || new URL(url).hostname
      const truncatedContent =
        markdown.length > CONTENT_CHARACTER_LIMIT
          ? markdown.substring(0, CONTENT_CHARACTER_LIMIT) + '\n\n...[truncated]'
          : markdown

      const results: SearchResultsType = {
        results: [
          {
            title,
            content: truncatedContent,
            url
          }
        ],
        query: '',
        images: []
      }

      // Yield final results with complete state
      yield {
        state: 'complete' as const,
        ...results,
        metadata: response.data.metadata
      }
    } catch (error) {
      console.warn('Firecrawl scrape failed, falling back to regular fetch:', error)
      try {
        const { fetchRegularData } = await import('./fetch')
        const results = await fetchRegularData(url)
        yield {
          state: 'complete' as const,
          ...results
        }
      } catch (fallbackError) {
        console.error('Scrape fallback also failed:', fallbackError)
        throw error instanceof Error
          ? error
          : new Error('Scrape failed')
      }
    }
  }
})

// Export type for UI tool invocation
export type ScrapeUIToolInvocation = UIToolInvocation<typeof scrapeTool>
