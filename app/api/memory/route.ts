import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { NextRequest, NextResponse } from 'next/server'

import {
  deactivateMemory,
  retrieveRelevantMemories,
  storeMemory,
  updateMemory
} from '@/lib/memory/memory-service'
import type { UserMemory } from '@/lib/db/schema'

/** GET /api/memory — retrieve user memories */
export async function GET(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchParams } = new URL(request.url)
  const maxCount = parseInt(searchParams.get('limit') || '50', 10)
  const typesParam = searchParams.get('types')
  const types = typesParam
    ? (typesParam.split(',') as UserMemory['memoryType'][])
    : undefined

  try {
    const memories = await retrieveRelevantMemories(userId, maxCount, types)
    return NextResponse.json({ memories, count: memories.length })
  } catch (error) {
    console.error('Memory retrieval error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve memories' },
      { status: 500 }
    )
  }
}

/** POST /api/memory — store a new memory */
export async function POST(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { content, memoryType = 'fact', importanceScore = 5, metadata } =
      body as Partial<UserMemory>

    if (!content) {
      return NextResponse.json(
        { error: 'content is required' },
        { status: 400 }
      )
    }

    const memory = await storeMemory(userId, {
      content,
      memoryType: memoryType ?? 'fact',
      importanceScore: importanceScore ?? 5,
      metadata,
      sourceType: 'manual',
      isActive: true
    })

    return NextResponse.json({ memory }, { status: 201 })
  } catch (error) {
    console.error('Memory store error:', error)
    return NextResponse.json(
      { error: 'Failed to store memory' },
      { status: 500 }
    )
  }
}

/** PATCH /api/memory — update a memory */
export async function PATCH(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { id, content, importanceScore, isActive } = body as {
      id: string
      content?: string
      importanceScore?: number
      isActive?: boolean
    }

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 })
    }

    const updated = await updateMemory(userId, id, {
      ...(content !== undefined && { content }),
      ...(importanceScore !== undefined && { importanceScore }),
      ...(isActive !== undefined && { isActive })
    })

    if (!updated) {
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 })
    }

    return NextResponse.json({ memory: updated })
  } catch (error) {
    console.error('Memory update error:', error)
    return NextResponse.json(
      { error: 'Failed to update memory' },
      { status: 500 }
    )
  }
}

/** DELETE /api/memory — deactivate a memory */
export async function DELETE(request: NextRequest) {
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  try {
    const success = await deactivateMemory(userId, id)
    if (!success) {
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Memory delete error:', error)
    return NextResponse.json(
      { error: 'Failed to deactivate memory' },
      { status: 500 }
    )
  }
}
