import { NextRequest, NextResponse } from 'next/server'

import { desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { personalityAssessments } from '@/lib/db/schema'
import { scoreBigFive, scoreMBTI } from '@/lib/mental-health/scoring-engine'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    const logs = await db
      .select()
      .from(personalityAssessments)
      .where(eq(personalityAssessments.userId, userId))
      .orderBy(desc(personalityAssessments.administeredAt))
      .limit(limit)

    const filteredLogs = type ? logs.filter(l => l.assessmentType === type) : logs

    return NextResponse.json(filteredLogs)
  } catch (error) {
    console.error('Error fetching personality assessments:', error)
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

    if (!assessmentType || !responses) {
      return NextResponse.json({ error: 'Assessment type and responses are required' }, { status: 400 })
    }

    let dimensionScores: Record<string, number> = {}
    let resultSummary = ''

    if (assessmentType === 'BIG_FIVE') {
      const result = scoreBigFive({ responses })
      dimensionScores = result as unknown as Record<string, number>
      resultSummary = `Openness: ${result.openness}%, Conscientiousness: ${result.conscientiousness}%, Extraversion: ${extraversionString(result.extraversion)}, Agreeableness: ${result.agreeableness}%, Neuroticism: ${result.neuroticism}%`
    } else if (assessmentType === 'MBTI') {
      const result = scoreMBTI({ responses })
      dimensionScores = result.dimensionPercentages
      resultSummary = `Jungian Type Indicator: ${result.personalityType} (${resultSummaryDetails(result.personalityType)})`
    } else {
      // Fallback for other custom dimensions
      dimensionScores = { score: 50 }
      resultSummary = 'Completed assessment successfully.'
    }

    const [newAssessment] = await db
      .insert(personalityAssessments)
      .values({
        userId,
        assessmentType,
        responses,
        dimensionScores,
        resultSummary,
        administeredAt: new Date(),
        createdAt: new Date()
      })
      .returning()

    return NextResponse.json(newAssessment)
  } catch (error) {
    console.error('Error submitting personality assessment:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

function extraversionString(score: number): string {
  return score > 70 ? 'Extroverted' : score < 30 ? 'Introverted' : 'Ambiverted'
}

function resultSummaryDetails(type: string): string {
  const descriptions: Record<string, string> = {
    INFJ: 'The Counselor / Advocate',
    INTJ: 'The Mastermind / Architect',
    INFP: 'The Healer / Mediator',
    INTP: 'The Thinker / Architect',
    ENFJ: 'The Giver / Teacher',
    ENTJ: 'The Commander / Leader',
    ENFP: 'The Champion / Campaigner',
    ENTP: 'The Visionary / Debater',
    ISFJ: 'The Defender / Protector',
    ISTJ: 'The Inspector / Logistician',
    ISFP: 'The Artist / Composer',
    ISTP: 'The Craftsman / Virtuoso',
    ESFJ: 'The Provider / Consul',
    ESTJ: 'The Supervisor / Executive',
    ESFP: 'The Performer / Entertainer',
    ESTP: 'The Dynamo / Entrepreneur'
  }
  return descriptions[type] || 'Unique Type'
}
