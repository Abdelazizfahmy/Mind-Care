import { NextRequest, NextResponse } from 'next/server'

import { and, desc, eq, gte } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import {
  activityEntries,
  clinicalAssessments,
  environmentEntries,
  mentalHealthScores,
  moodEntries,
  sleepEntries,
  socialEntries,
  stressEvents,
  substanceEntries,
  therapyGoals} from '@/lib/db/schema'
import { calculateCompositeScore, MHSInput } from '@/lib/mental-health/composite-score'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '7', 10)
    const historyLimit = parseInt(searchParams.get('historyLimit') || '30', 10)
    const mode = searchParams.get('mode') || 'current' // 'current' or 'history'

    // If history mode is requested, return all cached MHS entries from the DB
    if (mode === 'history') {
      const history = await db
        .select()
        .from(mentalHealthScores)
        .where(eq(mentalHealthScores.userId, userId))
        .orderBy(desc(mentalHealthScores.date))
        .limit(historyLimit)
      return NextResponse.json(history)
    }

    // Default: Calculate current score dynamically from logs
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const average = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : undefined

    // 1. Fetch Mood Entries
    const moodLogs = await db
      .select()
      .from(moodEntries)
      .where(and(eq(moodEntries.userId, userId), gte(moodEntries.date, startDate)))
    const avgMood = average(moodLogs.map(m => m.moodScore))

    // 2. Fetch Sleep Entries
    const sleepLogs = await db
      .select()
      .from(sleepEntries)
      .where(and(eq(sleepEntries.userId, userId), gte(sleepEntries.date, startDate)))
    const avgSleepQuality = average(sleepLogs.map(s => s.qualityRating))
    const avgSleepDuration = average(sleepLogs.map(s => s.durationHours))

    // 3. Fetch Activity Entries
    const activityLogs = await db
      .select()
      .from(activityEntries)
      .where(and(eq(activityEntries.userId, userId), gte(activityEntries.date, startDate)))
    const avgActivityMins = average(activityLogs.map(a => a.durationMinutes))

    // 4. Fetch Social Entries
    const socialLogs = await db
      .select()
      .from(socialEntries)
      .where(and(eq(socialEntries.userId, userId), gte(socialEntries.date, startDate)))
    const avgSocialQuality = average(socialLogs.map(s => s.relationshipQuality))
    const avgSocialIsolation = average(socialLogs.map(s => s.isolationScore))

    // 5. Fetch Stress Events
    const stressLogs = await db
      .select()
      .from(stressEvents)
      .where(and(eq(stressEvents.userId, userId), gte(stressEvents.date, startDate)))
    const avgStressSeverity = average(stressLogs.map(s => s.severity))

    // 6. Fetch Environment Entries
    const envLogs = await db
      .select()
      .from(environmentEntries)
      .where(and(eq(environmentEntries.userId, userId), gte(environmentEntries.date, startDate)))
    const avgLight = average(envLogs.map(e => e.lightExposureHours ?? 0))
    const avgPm25 = average(envLogs.map(e => e.airQualityPm25 ?? 0))

    // 7. Fetch Substance Entries
    const substanceLogs = await db
      .select()
      .from(substanceEntries)
      .where(and(eq(substanceEntries.userId, userId), gte(substanceEntries.date, startDate)))
    const medAdherences = substanceLogs.map(s => s.medicationAdherence).filter(x => x !== null) as boolean[]
    const hasAdherenceData = medAdherences.length > 0
    const medAdherence = hasAdherenceData ? medAdherences.every(x => x) : undefined

    // 8. Fetch Goals
    const activeGoals = await db
      .select()
      .from(therapyGoals)
      .where(eq(therapyGoals.userId, userId))
    const avgGoalProgress = activeGoals.length > 0 ? average(activeGoals.map(g => g.progressPercent ?? 0)) : undefined

    // 9. Fetch Clinical Assessments
    const clinAssess = await db
      .select()
      .from(clinicalAssessments)
      .where(eq(clinicalAssessments.userId, userId))
      .orderBy(desc(clinicalAssessments.administeredAt))
    
    const latestPHQ9 = clinAssess.find(a => a.assessmentType === 'PHQ9')
    const latestGAD7 = clinAssess.find(a => a.assessmentType === 'GAD7')
    const latestDASS21 = clinAssess.find(a => a.assessmentType === 'DASS21')

    const dassDep = latestDASS21 ? (latestDASS21.subscaleScores as Record<string, number>)?.depression : undefined
    const dassAnx = latestDASS21 ? (latestDASS21.subscaleScores as Record<string, number>)?.anxiety : undefined
    const dassStr = latestDASS21 ? (latestDASS21.subscaleScores as Record<string, number>)?.stress : undefined

    let suicidalIdeation = false
    if (latestPHQ9) {
      const phqResponses = latestPHQ9.responses as { questionId: string; score: number }[]
      const q9 = phqResponses?.find(r => r.questionId === 'q9' || r.questionId === '9')
      if (q9 && q9.score > 0) {
        suicidalIdeation = true
      }
    }

    const scoringInput: MHSInput = {
      tracking: {
        moodScore: avgMood,
        sleepQuality: avgSleepQuality,
        sleepDuration: avgSleepDuration,
        activityMinutes: avgActivityMins,
        socialQuality: avgSocialQuality,
        socialIsolation: avgSocialIsolation,
        stressSeverity: avgStressSeverity,
        goalProgressPercent: avgGoalProgress,
        lightExposureHours: avgLight,
        airQualityPm25: avgPm25,
        medicationAdherence: medAdherence
      },
      clinical: {
        phq9Score: latestPHQ9?.totalScore,
        gad7Score: latestGAD7?.totalScore,
        dass21Depression: dassDep,
        dass21Anxiety: dassAnx,
        dass21Stress: dassStr,
        suicidalIdeation
      }
    }

    const scoreResult = calculateCompositeScore(scoringInput)

    // Save/cache computed MHS entry in the database
    const [cachedMHS] = await db
      .insert(mentalHealthScores)
      .values({
        userId,
        date: new Date(),
        compositeScore: scoreResult.compositeScore,
        depressionScore: latestPHQ9?.totalScore || dassDep || null,
        anxietyScore: latestGAD7?.totalScore || dassAnx || null,
        stressScore: dassStr || null,
        moodTrendScore: avgMood ? Math.round(avgMood * 10) : null,
        sleepScore: avgSleepQuality ? Math.round(avgSleepQuality * 10) : null,
        socialScore: avgSocialQuality ? Math.round(avgSocialQuality * 10) : null,
        activityScore: avgActivityMins ? Math.round(avgActivityMins) : null,
        copingScore: 50, // default placeholder
        riskLevel: scoreResult.riskLevel,
        contributingFactors: scoreResult.contributingFactors,
        aiAnalysis: `Mood average was ${avgMood?.toFixed(1) || 'N/A'}/10. Sleep quality averaged ${avgSleepQuality?.toFixed(1) || 'N/A'}/10. Risk assessment classified as ${scoreResult.riskLevel.toUpperCase()}.`,
        createdAt: new Date()
      })
      .returning()

    return NextResponse.json({
      score: cachedMHS,
      details: scoreResult
    })
  } catch (error) {
    console.error('Error calculating composite MHS:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
