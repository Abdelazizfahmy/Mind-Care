import { NextRequest, NextResponse } from 'next/server'

import { and, desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { therapyGoals } from '@/lib/db/schema'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const logs = await db
      .select()
      .from(therapyGoals)
      .where(eq(therapyGoals.userId, userId))
      .orderBy(desc(therapyGoals.createdAt))

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error fetching therapy goals:', error)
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
    const { title, description, category, targetDate, milestones } = body

    if (!title) {
      return NextResponse.json({ error: 'Goal title is required' }, { status: 400 })
    }

    const [newGoal] = await db
      .insert(therapyGoals)
      .values({
        userId,
        title,
        description: description || '',
        category: category || 'personal',
        targetDate: targetDate ? new Date(targetDate) : null,
        status: 'pending',
        progressPercent: 0,
        milestones: milestones || [],
        streakDays: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning()

    return NextResponse.json(newGoal)
  } catch (error) {
    console.error('Error creating therapy goal:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { id, title, description, status, progressPercent, milestones, streakDays } = body

    if (!id) {
      return NextResponse.json({ error: 'Goal ID is required' }, { status: 400 })
    }

    // Verify ownership
    const [existing] = await db
      .select()
      .from(therapyGoals)
      .where(and(eq(therapyGoals.id, id), eq(therapyGoals.userId, userId)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 444 })
    }

    const [updatedGoal] = await db
      .update(therapyGoals)
      .set({
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(status !== undefined && { status }),
        ...(progressPercent !== undefined && { progressPercent: parseInt(progressPercent, 10) }),
        ...(milestones !== undefined && { milestones }),
        ...(streakDays !== undefined && { streakDays: parseInt(streakDays, 10) }),
        updatedAt: new Date()
      })
      .where(and(eq(therapyGoals.id, id), eq(therapyGoals.userId, userId)))
      .returning()

    return NextResponse.json(updatedGoal)
  } catch (error) {
    console.error('Error updating therapy goal:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
