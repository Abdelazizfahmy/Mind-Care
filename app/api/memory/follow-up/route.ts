import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { NextRequest, NextResponse } from 'next/server'

import {
  getAllFollowUps,
  updateFollowUpTask,
  storeFollowUpTask
} from '@/lib/memory/memory-service'
import type { FollowUpTask } from '@/lib/db/schema'

/** GET /api/memory/follow-up — retrieve user follow-up tasks */
export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchParams } = new URL(request.url)
  const limit = parseInt(searchParams.get('limit') || '50', 10)

  try {
    const tasks = await getAllFollowUps(userId, limit)
    return NextResponse.json({ tasks, count: tasks.length })
  } catch (error) {
    console.error('Follow-up task retrieval error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve follow-up tasks' },
      { status: 500 }
    )
  }
}

/** POST /api/memory/follow-up — store a new follow-up task manually */
export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { taskText, followUpPrompt, category = 'action', priority = 5, dueDate } =
      body as Partial<FollowUpTask>

    if (!taskText) {
      return NextResponse.json(
        { error: 'taskText is required' },
        { status: 400 }
      )
    }

    const task = await storeFollowUpTask(userId, {
      taskText,
      followUpPrompt,
      category: category ?? 'action',
      priority: priority ?? 5,
      dueDate: dueDate ? new Date(dueDate) : null,
      status: 'pending'
    })

    return NextResponse.json({ task }, { status: 201 })
  } catch (error) {
    console.error('Follow-up task store error:', error)
    return NextResponse.json(
      { error: 'Failed to store follow-up task' },
      { status: 500 }
    )
  }
}

/** PATCH /api/memory/follow-up — update a follow-up task's status */
export async function PATCH(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { id, status, completionNotes } = body as {
      id: string
      status?: FollowUpTask['status']
      completionNotes?: string
    }

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 })
    }

    const completedAt = status === 'completed' ? new Date() : null

    const updated = await updateFollowUpTask(userId, id, {
      ...(status !== undefined && { status }),
      ...(completionNotes !== undefined && { completionNotes }),
      ...(status === 'completed' && { completedAt })
    })

    if (!updated) {
      return NextResponse.json({ error: 'Follow-up task not found' }, { status: 404 })
    }

    return NextResponse.json({ task: updated })
  } catch (error) {
    console.error('Follow-up task update error:', error)
    return NextResponse.json(
      { error: 'Failed to update follow-up task' },
      { status: 500 }
    )
  }
}
