import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { sleepEntries } from '@/lib/db/schema'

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
      .from(sleepEntries)
      .where(eq(sleepEntries.userId, userId))
      .orderBy(desc(sleepEntries.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching sleep logs:', error)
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
    const { durationHours, qualityRating, disturbances, bedtime, wakeTime, dreams, date } = body

    if (durationHours === undefined || qualityRating === undefined) {
      return NextResponse.json({ error: 'Duration and quality rating are required' }, { status: 400 })
    }

    const [newEntry] = await db
      .insert(sleepEntries)
      .values({
        userId,
        durationHours: parseFloat(durationHours),
        qualityRating: parseInt(qualityRating, 10),
        disturbances: disturbances || [],
        bedtime: bedtime ? new Date(bedtime) : null,
        wakeTime: wakeTime ? new Date(wakeTime) : null,
        dreams: dreams || '',
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating sleep log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
