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
  therapyGoals,
  userMedications,
  userProfiles
} from '@/lib/db/schema'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    // 1. Fetch latest composite score
    const [latestMHS] = await db
      .select()
      .from(mentalHealthScores)
      .where(eq(mentalHealthScores.userId, userId))
      .orderBy(desc(mentalHealthScores.date))
      .limit(1)

    // 2. Fetch mood entries for last 30 days (for line chart)
    const moodHistory = await db
      .select({
        id: moodEntries.id,
        date: moodEntries.date,
        moodScore: moodEntries.moodScore,
        energyLevel: moodEntries.energyLevel,
        emotionTags: moodEntries.emotionTags
      })
      .from(moodEntries)
      .where(and(eq(moodEntries.userId, userId), gte(moodEntries.date, thirtyDaysAgo)))
      .orderBy(moodEntries.date)

    // 3. Fetch active therapy goals
    const activeGoals = await db
      .select()
      .from(therapyGoals)
      .where(eq(therapyGoals.userId, userId))
      .orderBy(desc(therapyGoals.createdAt))
      .limit(5)

    // 4. Fetch latest clinical assessments
    const assessments = await db
      .select()
      .from(clinicalAssessments)
      .where(eq(clinicalAssessments.userId, userId))
      .orderBy(desc(clinicalAssessments.administeredAt))

    const phq9 = assessments.find(a => a.assessmentType === 'PHQ9')
    const gad7 = assessments.find(a => a.assessmentType === 'GAD7')

    // 5. Fetch environmental factors for weather correlations
    const envEntries = await db
      .select()
      .from(environmentEntries)
      .where(and(eq(environmentEntries.userId, userId), gte(environmentEntries.date, thirtyDaysAgo)))
      .orderBy(desc(environmentEntries.date))

    // Formulate a gentle weather-mood correlation
    let weatherCorrelation = 'Consistent tracking helps reveal seasonal affective influences.'
    if (envEntries.length > 3 && moodHistory.length > 3) {
      const sunnyMoods: number[] = []
      const rainyMoods: number[] = []
      
      moodHistory.forEach(m => {
        const matchingEnv = envEntries.find(e => e.date.toDateString() === m.date.toDateString())
        if (matchingEnv?.weatherCondition) {
          const condition = matchingEnv.weatherCondition.toLowerCase()
          if (condition.includes('sun') || condition.includes('clear')) {
            sunnyMoods.push(m.moodScore)
          } else if (condition.includes('rain') || condition.includes('cloud')) {
            rainyMoods.push(m.moodScore)
          }
        }
      })

      if (sunnyMoods.length > 0 && rainyMoods.length > 0) {
        const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length
        const diff = avg(sunnyMoods) - avg(rainyMoods)
        if (diff > 0.5) {
          weatherCorrelation = `You report a ${Math.round(diff * 10)}% higher mood on sunny/clear days compared to overcast/rainy days. Consider seeking natural light exposure.`
        }
      }
    }

    // 6. Fetch medications count
    const meds = await db
      .select()
      .from(userMedications)
      .where(and(eq(userMedications.userId, userId), eq(userMedications.isActive, true)))

    // 7. Fetch user profile for focus areas and hobbies
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1)

    // Formulate active coaching roadmap quote based on focus areas
    let coachingQuote = {
      en: "Your mind is a sanctuary of peace. Embrace each step of your emotional evolution with gentle curiosity.",
      ar: "عقلك محراب للسلام الداخلي. تقبّل كل خطوة في تطورك المشاعري بفضول لطيف ورعاية ذاتية."
    }

    if (profile?.focusAreas && profile.focusAreas.length > 0) {
      if (profile.focusAreas.includes('Anxiety & Panic Relief')) {
        coachingQuote = {
          en: "Breathing is your anchor. In times of panic, return to the present moment and let the storm pass naturally.",
          ar: "التنفس هو مرساتك الآمنة. في أوقات الهلع، عد للحظة الحالية ودع العاصفة تعبر بسلام وتلقائية."
        }
      } else if (profile.focusAreas.includes('Stress Management')) {
        coachingQuote = {
          en: "Productivity is sweet, but rest is sacred. Calibrate your energy today with intentional, gentle pauses.",
          ar: "الإنتاجية شيء جميل، لكن الراحة شيء مقدس. وازن طاقتك اليوم بوقفات متعمدة ولطيفة للاسترخاء."
        }
      } else if (profile.focusAreas.includes('Confidence & Self-Esteem')) {
        coachingQuote = {
          en: "You are whole and worthy exactly as you are. True strength lies in accepting your unique emotional path.",
          ar: "أنت مكتمل وذو قيمة عظيمة كما أنت تماماً. تكمن القوة الحقيقية في قبول مسارك المشاعري الفريد."
        }
      }
    }

    return NextResponse.json({
      latestMHS: latestMHS || null,
      moodHistory,
      activeGoals,
      clinical: {
        phq9: phq9 || null,
        gad7: gad7 || null
      },
      medicationsCount: meds.length,
      weatherCorrelation,
      profile: {
        focusAreas: profile?.focusAreas || [],
        hobbies: profile?.hobbies || []
      },
      coachingQuote
    })
  } catch (error) {
    console.error('Error generating dashboard analytics:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

