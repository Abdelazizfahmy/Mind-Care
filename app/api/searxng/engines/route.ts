import { NextResponse } from 'next/server'

/**
 * GET /api/searxng/engines
 * Proxy to the local SearXNG instance config to retrieve available search engines.
 */
export async function GET() {
  const searxngUrl = process.env.SEARXNG_API_URL || 'http://localhost:8081'

  try {
    // SearXNG exposes engine config via /config endpoint
    const response = await fetch(`${searxngUrl}/config`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: `SearXNG returned ${response.status}` },
        { status: response.status }
      )
    }

    const config = await response.json()

    // Extract engine data with relevant fields
    const engines = (config.engines || []).map(
      (engine: {
        name: string
        enabled: boolean
        shortcut?: string
        categories?: string[]
        language_support?: boolean
        paging?: boolean
        time_range_support?: boolean
      }) => ({
        name: engine.name,
        enabled: engine.enabled,
        shortcut: engine.shortcut,
        categories: engine.categories || [],
        languageSupport: engine.language_support || false,
        paging: engine.paging || false,
        timeRangeSupport: engine.time_range_support || false
      })
    )

    // Extract categories
    const categories = config.categories || []

    return NextResponse.json({
      success: true,
      engines,
      categories,
      defaultLanguage: config.default_locale || 'en',
      version: config.version || 'unknown'
    })
  } catch (error) {
    console.error('SearXNG config fetch error:', error)
    return NextResponse.json(
      {
        error: 'Failed to connect to SearXNG',
        details:
          error instanceof Error ? error.message : 'Connection refused'
      },
      { status: 503 }
    )
  }
}
