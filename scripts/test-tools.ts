import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

// Load environment variables from .env.local
const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

import { fetchTool } from '../lib/tools/fetch'
import { scrapeTool } from '../lib/tools/scrape'
import { search } from '../lib/tools/search'

async function runTests() {
  console.log('--- Testing Search Tool ---')
  try {
    const searchRes = await search('positive psychology coaching', 3)
    console.log('Search Results count:', searchRes.results?.length ?? 0)
    if (searchRes.results?.[0]) {
      console.log('First result title:', searchRes.results[0].title)
      console.log('First result url:', searchRes.results[0].url)
    }
  } catch (error) {
    console.error('Search failed:', error)
  }

  console.log('\n--- Testing Fetch Tool (Regular) ---')
  try {
    const fetchGen = (fetchTool as any).execute(
      { url: 'https://example.com', type: 'regular' },
      { toolCallId: 'fetch-test', messages: [] }
    )
    for await (const chunk of fetchGen) {
      if (chunk.state === 'complete') {
        const results = (chunk as any).results
        console.log('Fetch success! Content length:', results?.[0]?.content?.length ?? 0)
        console.log('Title:', results?.[0]?.title)
      }
    }
  } catch (error) {
    console.error('Fetch (regular) failed:', error)
  }

  console.log('\n--- Testing Scrape Tool (Firecrawl / Fallbacks) ---')
  try {
    const scrapeGen = (scrapeTool as any).execute(
      { url: 'https://example.com', onlyMainContent: true },
      { toolCallId: 'scrape-test', messages: [] }
    )
    for await (const chunk of scrapeGen) {
      if (chunk.state === 'complete') {
        const results = (chunk as any).results
        console.log('Scrape success! Content length:', results?.[0]?.content?.length ?? 0)
      }
    }
  } catch (error) {
    console.error('Scrape failed:', error)
  }
}

runTests().catch(console.error)
