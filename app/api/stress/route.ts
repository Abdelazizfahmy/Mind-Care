import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { stressEvents } from '@/lib/db/schema'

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
      .from(stressEvents)
      .where(eq(stressEvents.userId, userId))
      .orderBy(desc(stressEvents.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching stress logs:', error)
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
    const { stressorType, severity, copingResponse, outcome, notes, durationMinutes, date } = body

    if (!stressorType || severity === undefined) {
      return NextResponse.json({ error: 'Stressor type and severity are required' }, { status: 400 })
    }

    const [newEntry] = await db
      .insert(stressEvents)
      .values({
        userId,
        stressorType,
        severity: parseInt(severity, 10),
        copingResponse: copingResponse || '',
        outcome: outcome || '',
        notes: notes || '',
        durationMinutes: durationMinutes ? parseInt(durationMinutes, 10) : null,
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating stress log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
