import { NextRequest, NextResponse } from 'next/server'

import { and, desc, eq, ilike,sql } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { knowledgeItems } from '@/lib/db/schema'

/**
 * GET /api/knowledge — List knowledge items with optional search
 */
export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('q')
  const sourceType = searchParams.get('sourceType')
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
  const offset = parseInt(searchParams.get('offset') || '0')

  try {
    const conditions = [eq(knowledgeItems.userId, userId)]

    if (sourceType) {
      conditions.push(
        eq(
          knowledgeItems.sourceType,
          sourceType as 'scrape' | 'crawl' | 'search' | 'manual'
        )
      )
    }

    if (query) {
      conditions.push(
        sql`(${ilike(knowledgeItems.title, `%${query}%`)} OR ${ilike(knowledgeItems.url, `%${query}%`)})`
      )
    }

    const items = await db
      .select({
        id: knowledgeItems.id,
        url: knowledgeItems.url,
        title: knowledgeItems.title,
        contentSummary: knowledgeItems.contentSummary,
        tags: knowledgeItems.tags,
        sourceType: knowledgeItems.sourceType,
        createdAt: knowledgeItems.createdAt,
        updatedAt: knowledgeItems.updatedAt
      })
      .from(knowledgeItems)
      .where(and(...conditions))
      .orderBy(desc(knowledgeItems.createdAt))
      .limit(limit)
      .offset(offset)

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(knowledgeItems)
      .where(and(...conditions))

    return NextResponse.json({
      success: true,
      items,
      total: countResult?.count || 0,
      limit,
      offset
    })
  } catch (error) {
    console.error('Knowledge list error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch knowledge items' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/knowledge — Save a new knowledge item
 */
export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { url, title, contentMarkdown, contentSummary, tags, sourceType, crawlJobId, chatId } = body

    if (!url || !title || !contentMarkdown) {
      return NextResponse.json(
        { error: 'url, title, and contentMarkdown are required' },
        { status: 400 }
      )
    }

    const [item] = await db
      .insert(knowledgeItems)
      .values({
        userId,
        url,
        title,
        contentMarkdown,
        contentSummary: contentSummary || null,
        tags: tags || [],
        sourceType: sourceType || 'manual',
        crawlJobId: crawlJobId || null,
        chatId: chatId || null
      })
      .returning()

    return NextResponse.json({ success: true, item }, { status: 201 })
  } catch (error) {
    console.error('Knowledge create error:', error)
    return NextResponse.json(
      { error: 'Failed to save knowledge item' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/knowledge — Delete a knowledge item by ID
 */
export async function DELETE(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const searchParams = request.nextUrl.searchParams
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  try {
    await db
      .delete(knowledgeItems)
      .where(
        and(eq(knowledgeItems.id, id), eq(knowledgeItems.userId, userId))
      )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Knowledge delete error:', error)
    return NextResponse.json(
      { error: 'Failed to delete knowledge item' },
      { status: 500 }
    )
  }
}
