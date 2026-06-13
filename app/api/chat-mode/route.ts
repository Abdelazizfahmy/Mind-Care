import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { NextRequest, NextResponse } from 'next/server'

import {
  extractMemoriesFromSession,
  generateAndStoreSessionSummary
} from '@/lib/agents/chat-mode-agent'
import { streamChatModeResponse } from '@/lib/agents/chat-mode-agent'

/** POST /api/chat-mode — stream a Chat Mode conversation response */
export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { chatId, messages, profile, generateSummary = false } = body as {
      chatId: string
      messages: Array<{ role: 'user' | 'assistant'; content: string }>
      profile?: Record<string, any>
      generateSummary?: boolean
    }

    if (!chatId || !messages?.length) {
      return NextResponse.json(
        { error: 'chatId and messages are required' },
        { status: 400 }
      )
    }

    // Stream the chat response
    const { result, memoriesUsed } = await streamChatModeResponse({
      userId,
      chatId,
      messages,
      profile
    })

    // If client requested a summary (session ending), generate it in background
    if (generateSummary && messages.length > 2) {
      // Fire and forget — don't block the response stream
      Promise.all([
        generateAndStoreSessionSummary(userId, chatId, messages).catch(e =>
          console.error('Background summary failed:', e)
        ),
        extractMemoriesFromSession(userId, chatId, messages).catch(e =>
          console.error('Background memory extraction failed:', e)
        )
      ])
    }

    // Return streaming response with memory metadata in headers
    return result.toUIMessageStreamResponse({
      headers: {
        'X-Memories-Used-Count': String(memoriesUsed.length),
        'X-Chat-Mode': 'chat'
      }
    })
  } catch (error) {
    console.error('Chat Mode API error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: 'Chat Mode request failed', detail: message },
      { status: 500 }
    )
  }
}
