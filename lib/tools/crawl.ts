import { tool, UIToolInvocation } from 'ai'
import { z } from 'zod'

import { FirecrawlClient } from '@/lib/firecrawl'

// Schema for the crawl tool
export const crawlSchema = z.object({
  url: z.string().describe('The starting URL to crawl (usually a homepage)'),
  limit: z
    .number()
    .optional()
    .default(20)
    .describe('Maximum number of pages to crawl. Default: 20, Max: 100'),
  maxDepth: z
    .number()
    .optional()
    .default(3)
    .describe('Maximum link depth to follow from the starting URL. Default: 3'),
  includePaths: z
    .array(z.string())
    .optional()
    .describe(
      'Only crawl URLs matching these path patterns (e.g., ["/blog/*", "/docs/*"])'
    ),
  excludePaths: z
    .array(z.string())
    .optional()
    .describe(
      'Skip URLs matching these path patterns (e.g., ["/admin/*", "/login"])'
    )
})

/**
 * Crawl tool — starts an async multi-page website crawl using local Firecrawl.
 * Returns all discovered pages as markdown content.
 * Great for: site analysis, documentation extraction, competitive research.
 */
export const crawlTool = tool({
  description:
    'Crawl an entire website starting from a URL. Returns markdown content for all discovered pages. Use for: site-wide analysis, documentation extraction, competitive research, understanding a website\'s full content. This starts an async crawl job and polls for completion.',
  inputSchema: crawlSchema,
  async *execute({
    url,
    limit = 20,
    maxDepth = 3,
    includePaths,
    excludePaths
  }) {
    // Yield initial crawling state
    yield {
      state: 'crawling' as const,
      url,
      progress: { total: 0, completed: 0 }
    }

    const apiKey = process.env.FIRECRAWL_API_KEY
    const baseUrl = process.env.FIRECRAWL_BASE_URL

    if (!apiKey) {
      throw new Error(
        'FIRECRAWL_API_KEY is not set. Firecrawl crawl is unavailable.'
      )
    }

    const firecrawl = new FirecrawlClient(apiKey, baseUrl)

    try {
      // Start the crawl job
      const crawlResponse = await firecrawl.crawl({
        url,
        limit: Math.min(limit, 100),
        maxDepth,
        includePaths,
        excludePaths
      })

      if (!crawlResponse.success || !crawlResponse.id) {
        throw new Error('Failed to start crawl job')
      }

      const jobId = crawlResponse.id

      // Poll for completion
      let status = await firecrawl.getCrawlStatus(jobId)
      let pollCount = 0
      const maxPolls = 60 // Max 5 minutes (5s intervals)

      while (status.status === 'scraping' && pollCount < maxPolls) {
        // Yield progress update
        yield {
          state: 'crawling' as const,
          url,
          jobId,
          progress: {
            total: status.total,
            completed: status.completed
          }
        }

        // Wait 5 seconds before polling again
        await new Promise(resolve => setTimeout(resolve, 5000))
        status = await firecrawl.getCrawlStatus(jobId)
        pollCount++
      }

      if (status.status === 'failed' || status.status === 'cancelled') {
        throw new Error(`Crawl job ${status.status}: ${jobId}`)
      }

      // Collect all crawled pages
      const pages = status.data.map(page => ({
        url: page.metadata?.sourceURL || url,
        title: page.metadata?.title || 'Untitled',
        content: (page.markdown || '').substring(0, 10000),
        links: page.links || []
      }))

      // Yield final results
      yield {
        state: 'complete' as const,
        jobId,
        url,
        totalPages: pages.length,
        pages,
        progress: {
          total: status.total,
          completed: status.completed
        }
      }
    } catch (error) {
      console.warn('Firecrawl crawl failed, falling back to local crawl:', error)
      try {
        const { fetchRegularData } = await import('./fetch')
        const startResult = await fetchRegularData(url)
        const pages = [
          {
            url,
            title: startResult.results[0].title,
            content: startResult.results[0].content,
            links: [] as string[]
          }
        ]
        yield {
          state: 'complete' as const,
          jobId: 'local-crawl-' + Date.now(),
          url,
          totalPages: pages.length,
          pages,
          progress: {
            total: 1,
            completed: 1
          }
        }
      } catch (fallbackError) {
        console.error('Crawl fallback failed:', fallbackError)
        throw error instanceof Error
          ? error
          : new Error('Crawl failed')
      }
    }
  }
})

// Export type for UI tool invocation
export type CrawlUIToolInvocation = UIToolInvocation<typeof crawlTool>
