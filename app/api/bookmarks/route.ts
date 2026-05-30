import { NextRequest, NextResponse } from 'next/server'

import { and,desc, eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { bookmarks } from '@/lib/db/schema'

/**
 * GET /api/bookmarks — List user's bookmarks
 */
export async function GET() {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const items = await db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.userId, userId))
      .orderBy(desc(bookmarks.createdAt))
      .limit(200)

    return NextResponse.json({ success: true, bookmarks: items })
  } catch (error) {
    console.error('Bookmarks list error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch bookmarks' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/bookmarks — Create a bookmark
 */
export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { url, title, snippet, favicon, tags, chatId } = body

    if (!url || !title) {
      return NextResponse.json(
        { error: 'url and title are required' },
        { status: 400 }
      )
    }

    // Check for duplicate URL
    const existing = await db
      .select({ id: bookmarks.id })
      .from(bookmarks)
      .where(and(eq(bookmarks.userId, userId), eq(bookmarks.url, url)))
      .limit(1)

    if (existing.length > 0) {
      return NextResponse.json(
        { success: true, bookmark: existing[0], duplicate: true },
        { status: 200 }
      )
    }

    const [bookmark] = await db
      .insert(bookmarks)
      .values({
        userId,
        url,
        title,
        snippet: snippet || null,
        favicon: favicon || null,
        tags: tags || [],
        chatId: chatId || null
      })
      .returning()

    return NextResponse.json({ success: true, bookmark }, { status: 201 })
  } catch (error) {
    console.error('Bookmark create error:', error)
    return NextResponse.json(
      { error: 'Failed to create bookmark' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/bookmarks — Delete a bookmark by ID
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
      .delete(bookmarks)
      .where(and(eq(bookmarks.id, id), eq(bookmarks.userId, userId)))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Bookmark delete error:', error)
    return NextResponse.json(
      { error: 'Failed to delete bookmark' },
      { status: 500 }
    )
  }
}
