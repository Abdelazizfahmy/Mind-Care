import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { activityEntries } from '@/lib/db/schema'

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
      .from(activityEntries)
      .where(eq(activityEntries.userId, userId))
      .orderBy(desc(activityEntries.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching activity logs:', error)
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
    const { activityType, durationMinutes, intensityLevel, moodBefore, moodAfter, date } = body

    if (!activityType || durationMinutes === undefined || intensityLevel === undefined) {
      return NextResponse.json({ error: 'Activity type, duration, and intensity are required' }, { status: 400 })
    }

    const [newEntry] = await db
      .insert(activityEntries)
      .values({
        userId,
        activityType,
        durationMinutes: parseInt(durationMinutes, 10),
        intensityLevel: parseInt(intensityLevel, 10),
        moodBefore: moodBefore !== undefined ? parseInt(moodBefore, 10) : null,
        moodAfter: moodAfter !== undefined ? parseInt(moodAfter, 10) : null,
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating activity log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
