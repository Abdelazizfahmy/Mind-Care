import { NextRequest, NextResponse } from 'next/server'

import { asc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { chats, messages, parts } from '@/lib/db/schema'

/**
 * POST /api/export — Export a chat session in various formats
 * Body: { chatId: string, format: 'markdown' | 'obsidian' | 'json' }
 */
export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { chatId, format = 'markdown' } = body

    if (!chatId) {
      return NextResponse.json(
        { error: 'chatId is required' },
        { status: 400 }
      )
    }

    // Fetch chat data
    const [chat] = await db
      .select()
      .from(chats)
      .where(eq(chats.id, chatId))
      .limit(1)

    if (!chat) {
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 })
    }

    // Fetch messages with parts
    const chatMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(asc(messages.createdAt))

    const messageParts = await db
      .select()
      .from(parts)
      .where(
        eq(
          parts.messageId,
          chatMessages.length > 0
            ? chatMessages[0].id
            : ''
        )
      )

    // Build full content by fetching parts for each message
    const fullMessages = await Promise.all(
      chatMessages.map(async msg => {
        const msgParts = await db
          .select()
          .from(parts)
          .where(eq(parts.messageId, msg.id))
          .orderBy(asc(parts.order))

        return { ...msg, parts: msgParts }
      })
    )

    const timestamp = new Date().toISOString().split('T')[0]

    switch (format) {
      case 'markdown':
        return generateMarkdown(chat, fullMessages, timestamp)
      case 'obsidian':
        return generateObsidian(chat, fullMessages, timestamp)
      case 'json':
        return NextResponse.json({
          success: true,
          data: { chat, messages: fullMessages },
          filename: `${sanitizeFilename(chat.title)}_${timestamp}.json`
        })
      default:
        return NextResponse.json(
          { error: `Unsupported format: ${format}` },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json(
      { error: 'Failed to export chat' },
      { status: 500 }
    )
  }
}

function sanitizeFilename(name: string): string {
  return name
    .replace(/[^a-z0-9\s-]/gi, '')
    .replace(/\s+/g, '-')
    .substring(0, 50)
    .toLowerCase()
}

function generateMarkdown(
  chat: any,
  messages: any[],
  timestamp: string
) {
  let md = `# ${chat.title}\n\n`
  md += `> Exported from MindCare on ${timestamp}\n\n---\n\n`

  for (const msg of messages) {
    const role = msg.role === 'user' ? '👤 User' : '🤖 Assistant'
    md += `## ${role}\n\n`

    for (const part of msg.parts || []) {
      if (part.type === 'text' && part.text_text) {
        md += `${part.text_text}\n\n`
      } else if (part.type === 'reasoning' && part.reasoning_text) {
        md += `> 💭 *Reasoning:* ${part.reasoning_text}\n\n`
      } else if (part.type?.startsWith('tool-') && part.tool_search_output) {
        const results = part.tool_search_output
        if (results?.results) {
          md += `**Search Results:**\n`
          for (const r of results.results.slice(0, 5)) {
            md += `- [${r.title}](${r.url})\n`
          }
          md += '\n'
        }
      }
    }

    md += '---\n\n'
  }

  const filename = `${sanitizeFilename(chat.title)}_${timestamp}.md`

  return new NextResponse(md, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`
    }
  })
}

function generateObsidian(
  chat: any,
  messages: any[],
  timestamp: string
) {
  // Obsidian format with YAML frontmatter and wiki-links
  let md = `---\ntitle: "${chat.title}"\ndate: ${timestamp}\nsource: MindCare\ntags:\n  - research\n  - mindcare\naliases:\n  - "${chat.title}"\n---\n\n`
  md += `# ${chat.title}\n\n`

  const allUrls: { title: string; url: string }[] = []

  for (const msg of messages) {
    if (msg.role === 'user') {
      for (const part of msg.parts || []) {
        if (part.type === 'text' && part.text_text) {
          md += `> [!question] Query\n> ${part.text_text}\n\n`
        }
      }
    } else {
      for (const part of msg.parts || []) {
        if (part.type === 'text' && part.text_text) {
          md += `${part.text_text}\n\n`
        }
        if (part.tool_search_output?.results) {
          for (const r of part.tool_search_output.results) {
            allUrls.push({ title: r.title, url: r.url })
          }
        }
      }
    }
  }

  // Add references section
  if (allUrls.length > 0) {
    md += `\n## References\n\n`
    const uniqueUrls = allUrls.filter(
      (v, i, a) => a.findIndex(t => t.url === v.url) === i
    )
    for (const ref of uniqueUrls) {
      md += `- [${ref.title}](${ref.url})\n`
    }
  }

  const filename = `${sanitizeFilename(chat.title)}_${timestamp}.md`

  return new NextResponse(md, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`
    }
  })
}
