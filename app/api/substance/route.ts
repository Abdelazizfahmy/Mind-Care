import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { substanceEntries } from '@/lib/db/schema'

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
      .from(substanceEntries)
      .where(eq(substanceEntries.userId, userId))
      .orderBy(desc(substanceEntries.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching substance logs:', error)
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
    const { substanceType, amount, frequency, medicationAdherence, withdrawalSymptoms, notes, date } = body

    const [newEntry] = await db
      .insert(substanceEntries)
      .values({
        userId,
        substanceType: substanceType || null,
        amount: amount || null,
        frequency: frequency || null,
        medicationAdherence: medicationAdherence !== undefined ? Boolean(medicationAdherence) : true,
        withdrawalSymptoms: withdrawalSymptoms || [],
        notes: notes || '',
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating substance log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
