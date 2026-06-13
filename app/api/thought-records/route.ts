import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { thoughtRecords } from '@/lib/db/schema'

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
      .from(thoughtRecords)
      .where(eq(thoughtRecords.userId, userId))
      .orderBy(desc(thoughtRecords.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching thought records:', error)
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
    const {
      situation,
      automaticThought,
      emotion,
      emotionIntensity,
      cognitiveDistortion,
      rationalResponse,
      newEmotionIntensity,
      date
    } = body

    if (!situation || !automaticThought || !emotion || emotionIntensity === undefined || !rationalResponse || newEmotionIntensity === undefined) {
      return NextResponse.json({ error: 'Situation, thought, initial emotion/intensity, rational response, and new intensity are required' }, { status: 400 })
    }

    const [newEntry] = await db
      .insert(thoughtRecords)
      .values({
        userId,
        situation,
        automaticThought,
        emotion,
        emotionIntensity: parseInt(emotionIntensity, 10),
        cognitiveDistortion: cognitiveDistortion || null,
        rationalResponse,
        newEmotionIntensity: parseInt(newEmotionIntensity, 10),
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating CBT thought record:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
