import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { environmentEntries } from '@/lib/db/schema'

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
      .from(environmentEntries)
      .where(eq(environmentEntries.userId, userId))
      .orderBy(desc(environmentEntries.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching environmental logs:', error)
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
      weatherCondition,
      tempCelsius,
      humidityPercent,
      uvIndex,
      airQualityPm25,
      noiseLevel,
      locationCity,
      lightExposureHours,
      seasonalNotes,
      date
    } = body

    const [newEntry] = await db
      .insert(environmentEntries)
      .values({
        userId,
        weatherCondition: weatherCondition || null,
        tempCelsius: tempCelsius !== undefined ? parseFloat(tempCelsius) : null,
        humidityPercent: humidityPercent !== undefined ? parseFloat(humidityPercent) : null,
        uvIndex: uvIndex !== undefined ? parseFloat(uvIndex) : null,
        airQualityPm25: airQualityPm25 !== undefined ? parseFloat(airQualityPm25) : null,
        noiseLevel: noiseLevel !== undefined ? parseInt(noiseLevel, 10) : null,
        locationCity: locationCity || null,
        lightExposureHours: lightExposureHours !== undefined ? parseFloat(lightExposureHours) : null,
        seasonalNotes: seasonalNotes || '',
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating environmental log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
