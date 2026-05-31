import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clinicalAssessments } from '@/lib/db/schema'
import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { eq, desc } from 'drizzle-orm'
import { scorePHQ9, scoreGAD7, scoreDASS21 } from '@/lib/mental-health/scoring-engine'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    let queryBuilder = db
      .select()
      .from(clinicalAssessments)
      .where(eq(clinicalAssessments.userId, userId))

    const logs = await queryBuilder
      .orderBy(desc(clinicalAssessments.administeredAt))
      .limit(limit)

    const filteredLogs = type ? logs.filter(l => l.assessmentType === type) : logs

    return NextResponse.json(filteredLogs)
  } catch (error) {
    console.error('Error fetching clinical assessments:', error)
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
    const { assessmentType, responses } = body

    if (!assessmentType || !responses || !Array.isArray(responses)) {
      return NextResponse.json({ error: 'Assessment type and responses array are required' }, { status: 400 })
    }

    let totalScore = 0
    let severityLevel = 'normal'
    let subscaleScores: Record<string, number> | null = null

    // Run clinical scoring based on instrument
    if (assessmentType === 'PHQ9') {
      const result = scorePHQ9({ responses })
      totalScore = result.totalScore
      severityLevel = result.severityLevel
      subscaleScores = { suicidalIdeation: result.suicidalIdeationDetected ? 1 : 0 }
    } else if (assessmentType === 'GAD7') {
      const result = scoreGAD7({ responses })
      totalScore = result.totalScore
      severityLevel = result.severityLevel
    } else if (assessmentType === 'DASS21') {
      const result = scoreDASS21({ responses })
      totalScore = result.depression.score + result.anxiety.score + result.stress.score
      severityLevel = `D:${result.depression.severityLevel}, A:${result.anxiety.severityLevel}, S:${result.stress.severityLevel}`
      subscaleScores = {
        depression: result.depression.score,
        anxiety: result.anxiety.score,
        stress: result.stress.score
      }
    } else {
      return NextResponse.json({ error: 'Invalid clinical assessment type' }, { status: 400 })
    }

    // Set expiration to 90 days from administration
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 90)

    const [newAssessment] = await db
      .insert(clinicalAssessments)
      .values({
        userId,
        assessmentType,
        responses,
        totalScore,
        severityLevel,
        subscaleScores,
        administeredAt: new Date(),
        expiresAt,
        createdAt: new Date()
      })
      .returning()

    return NextResponse.json({
      success: true,
      assessment: newAssessment,
      suicidalIdeation: subscaleScores?.suicidalIdeation === 1
    })
  } catch (error) {
    console.error('Error submitting clinical assessment:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
