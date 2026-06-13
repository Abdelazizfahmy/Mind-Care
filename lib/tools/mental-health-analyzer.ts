import { tool } from 'ai'
import { and, desc,eq, gte } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '@/lib/db'
import {
  activityEntries,
  clinicalAssessments,
  environmentEntries,
  moodEntries,
  nutritionEntries,
  sleepEntries,
  socialEntries,
  stressEvents,
  substanceEntries,
  therapyGoals} from '@/lib/db/schema'

import { calculateCompositeScore, MHSInput } from '../mental-health/composite-score'

export const mentalHealthAnalyzerInputSchema = z.object({
  userId: z.string().describe('The user ID to perform mental health analysis for'),
  days: z.number().default(7).describe('The historical window in days to aggregate tracking metrics')
})

export const mentalHealthAnalyzerTool = tool({
  description: 'Query database logs and clinical screening records for a user, run the scoring algorithm, and analyze mental health progress.',
  inputSchema: mentalHealthAnalyzerInputSchema,
  execute: async ({ userId, days }) => {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    // Averages calculation helpers
    const average = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : undefined

    try {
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

      // 7. Fetch Substance/Adherence Entries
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

      // Map DASS subscale scores
      const dassDep = latestDASS21 ? (latestDASS21.subscaleScores as Record<string, number>)?.depression : undefined
      const dassAnx = latestDASS21 ? (latestDASS21.subscaleScores as Record<string, number>)?.anxiety : undefined
      const dassStr = latestDASS21 ? (latestDASS21.subscaleScores as Record<string, number>)?.stress : undefined

      // Suicidal Ideation flag detection (Item 9 > 0)
      let suicidalIdeation = false
      if (latestPHQ9) {
        const phqResponses = latestPHQ9.responses as { questionId: string; score: number }[]
        const q9 = phqResponses?.find(r => r.questionId === 'q9' || r.questionId === '9')
        if (q9 && q9.score > 0) {
          suicidalIdeation = true
        }
      }

      // Compile input and run score calculations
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

      return {
        success: true,
        userId,
        daysAnalyzed: days,
        metricsAggregated: {
          moodLogsCount: moodLogs.length,
          sleepLogsCount: sleepLogs.length,
          activityLogsCount: activityLogs.length,
          socialLogsCount: socialLogs.length,
          stressLogsCount: stressLogs.length,
          envLogsCount: envLogs.length
        },
        results: scoreResult
      }
    } catch (error) {
      console.error('Mental health analysis database query failed:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Database query error during mental health analysis.'
      }
    }
  }
})
