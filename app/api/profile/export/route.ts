import { NextRequest, NextResponse } from 'next/server'

import { asc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { chats, feedback,messages, parts } from '@/lib/db/schema'

/**
 * POST /api/profile/export — Export all user data (chats, messages, parts, feedback)
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 1. Fetch all chats for this user
    const userChats = await db
      .select()
      .from(chats)
      .where(eq(chats.userId, userId))
      .orderBy(asc(chats.createdAt))

    // 2. Fetch messages and parts for each chat
    const fullChats = await Promise.all(
      userChats.map(async (chat) => {
        const chatMessages = await db
          .select()
          .from(messages)
          .where(eq(messages.chatId, chat.id))
          .orderBy(asc(messages.createdAt))

        const fullMessages = await Promise.all(
          chatMessages.map(async (msg) => {
            const msgParts = await db
              .select()
              .from(parts)
              .where(eq(parts.messageId, msg.id))
              .orderBy(asc(parts.order))

            return {
              ...msg,
              parts: msgParts
            }
          })
        )

        return {
          ...chat,
          messages: fullMessages
        }
      })
    )

    // 3. Fetch all feedback left by this user
    const userFeedback = await db
      .select()
      .from(feedback)
      .where(eq(feedback.userId, userId))
      .orderBy(asc(feedback.createdAt))

    // 4. Construct complete export payload
    const exportPayload = {
      userId,
      exportTimestamp: new Date().toISOString(),
      app: 'MindCare',
      data: {
        chats: fullChats,
        feedback: userFeedback
      }
    }

    const filename = `mindcare_export_${userId}_${new Date().toISOString().split('T')[0]}.json`

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    })
  } catch (error: any) {
    console.error('[Profile Export Error]:', error)
    return NextResponse.json(
      { error: 'Failed to export profile data', message: error.message },
      { status: 500 }
    )
  }
}
