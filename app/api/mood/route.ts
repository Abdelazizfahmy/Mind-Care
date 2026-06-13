import { NextRequest, NextResponse } from 'next/server'

import { and, desc, eq, gte } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { moodEntries } from '@/lib/db/schema'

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
      .from(moodEntries)
      .where(eq(moodEntries.userId, userId))
      .orderBy(desc(moodEntries.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching mood logs:', error)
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
    const { moodScore, emotionTags, energyLevel, notes, triggers, date } = body

    if (moodScore === undefined || energyLevel === undefined) {
      return NextResponse.json({ error: 'Mood score and energy level are required' }, { status: 400 })
    }

    const [newEntry] = await db
      .insert(moodEntries)
      .values({
        userId,
        moodScore: parseInt(moodScore, 10),
        emotionTags: emotionTags || [],
        energyLevel: parseInt(energyLevel, 10),
        notes: notes || '',
        triggers: triggers || [],
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating mood log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
