import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { socialEntries } from '@/lib/db/schema'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '30', 10)

    const logs = await db
      .select()
      .from(socialEntries)
      .where(eq(socialEntries.userId, userId))
      .orderBy(desc(socialEntries.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching social logs:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { interactionCount, isolationScore, relationshipQuality, eventType, notes, date } = body

    if (interactionCount === undefined || isolationScore === undefined || relationshipQuality === undefined) {
      return NextResponse.json({ error: 'Interaction count, isolation, and relationship quality are required' }, { status: 400 })
    }

    const [newEntry] = await db
      .insert(socialEntries)
      .values({
        userId,
        interactionCount: parseInt(interactionCount, 10),
        isolationScore: parseInt(isolationScore, 10),
        relationshipQuality: parseInt(relationshipQuality, 10),
        eventType: eventType || null,
        notes: notes || '',
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating social log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
