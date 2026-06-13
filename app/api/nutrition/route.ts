import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { nutritionEntries } from '@/lib/db/schema'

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
      .from(nutritionEntries)
      .where(eq(nutritionEntries.userId, userId))
      .orderBy(desc(nutritionEntries.date))
      .limit(limit)

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching nutrition logs:', error)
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
      foodName,
      caloriesKcal,
      proteinGrams,
      carbsGrams,
      fatsGrams,
      sugarGrams,
      sodiumMg,
      barcode,
      fdcId,
      mealQuality,
      hydrationLiters,
      caffeineIntakeMg,
      alcoholIntakeUnits,
      source,
      notes,
      date
    } = body

    if (!foodName || caloriesKcal === undefined) {
      return NextResponse.json({ error: 'Food name and calories are required' }, { status: 400 })
    }

    const [newEntry] = await db
      .insert(nutritionEntries)
      .values({
        userId,
        foodName,
        caloriesKcal: parseFloat(caloriesKcal),
        proteinGrams: proteinGrams !== undefined ? parseFloat(proteinGrams) : 0,
        carbsGrams: carbsGrams !== undefined ? parseFloat(carbsGrams) : 0,
        fatsGrams: fatsGrams !== undefined ? parseFloat(fatsGrams) : 0,
        sugarGrams: sugarGrams !== undefined ? parseFloat(sugarGrams) : 0,
        sodiumMg: sodiumMg !== undefined ? parseFloat(sodiumMg) : 0,
        barcode: barcode || null,
        fdcId: fdcId || null,
        mealQuality: mealQuality !== undefined ? parseInt(mealQuality, 10) : null,
        hydrationLiters: hydrationLiters !== undefined ? parseFloat(hydrationLiters) : 0,
        caffeineIntakeMg: caffeineIntakeMg !== undefined ? parseInt(caffeineIntakeMg, 10) : 0,
        alcoholIntakeUnits: alcoholIntakeUnits !== undefined ? parseFloat(alcoholIntakeUnits) : 0,
        source: source || 'manual',
        notes: notes || '',
        date: date ? new Date(date) : new Date(),
      })
      .returning()

    return NextResponse.json(newEntry)
  } catch (error) {
    console.error('Error creating nutrition log:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
