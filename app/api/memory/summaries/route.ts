import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { NextRequest, NextResponse } from 'next/server'

import { getRecentSessionSummaries } from '@/lib/memory/memory-service'
import { generateAndStoreSessionSummary } from '@/lib/agents/chat-mode-agent'

/** GET /api/memory/summaries — get recent session summaries */
export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchParams } = new URL(request.url)
  const limit = parseInt(searchParams.get('limit') || '10', 10)

  try {
    const summaries = await getRecentSessionSummaries(userId, limit)
    return NextResponse.json({ summaries, count: summaries.length })
  } catch (error) {
    console.error('Summaries retrieval error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve summaries' },
      { status: 500 }
    )
  }
}

/** POST /api/memory/summaries — trigger summary generation for a chat session */
export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { chatId, messages } = body as {
      chatId: string
      messages: Array<{ role: string; content: string }>
    }

    if (!chatId || !messages?.length) {
      return NextResponse.json(
        { error: 'chatId and messages are required' },
        { status: 400 }
      )
    }

    const summary = await generateAndStoreSessionSummary(
      userId,
      chatId,
      messages
    )

    return NextResponse.json({ summary, chatId }, { status: 201 })
  } catch (error) {
    console.error('Summary generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate summary' },
      { status: 500 }
    )
  }
}
