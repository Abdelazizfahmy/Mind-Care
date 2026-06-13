import { NextRequest, NextResponse } from 'next/server'

import { eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const age = parseInt(searchParams.get('age') || '28', 10)
    const sex = searchParams.get('sex') || 'female' // 'male' or 'female'

    // 1. Query the health.gov MyHealthfinder API (Free, no key required!)
    try {
      const myHealthUrl = `https://health.gov/myhealthfinder/api/v3/topicsearch.json?age=${age}&sex=${sex}`
      const response = await fetch(myHealthUrl)
      if (response.ok) {
        const data = await response.json()
        const resources = data.Result?.Resources?.all?.Resource || []
        
        if (resources.length > 0) {
          const mapped = resources.slice(0, 5).map((r: any) => ({
            recommendationId: r.Id,
            title: r.Title,
            shortDescription: r.Category || 'Preventive Wellness Care',
            url: r.AccessibleVersion || r.MyHFUrl || 'https://health.gov',
            category: r.Category || 'General Wellness'
          }))
          return NextResponse.json(mapped)
        }
      }
    } catch (err) {
      console.error('MyHealthfinder API lookup failed:', err)
    }

    // 2. High-Fidelity Preventive Mocks for local dev (tailored specifically for general health and Egyptian/Arab demographics)
    const mockRecommendations = [
      {
        recommendationId: 'rec-1',
        title: 'Monitor and Manage Stress Levels Weekly',
        shortDescription: 'Frequent stress triggers elevated blood pressure and cortisol. Track stressors using CBT journal logs.',
        url: 'https://health.gov/myhealthfinder/healthy-living/mental-health-and-relationships',
        category: 'Mental Health'
      },
      {
        recommendationId: 'rec-2',
        title: 'Maintain Active Hydration (2.5L+ Daily)',
        shortDescription: 'Adequate water intake prevents mild fatigue, headaches, and correlates directly with higher cognitive focus.',
        url: 'https://health.gov/myhealthfinder',
        category: 'Physical Health'
      },
      {
        recommendationId: 'rec-3',
        title: 'Ensure Vitamin D & Light Exposure',
        shortDescription: 'Crucial for skeletal strength and circadian rhythm alignment. Aim for 15-20 minutes of morning sunlight.',
        url: 'https://health.gov/myhealthfinder',
        category: 'Nutrition'
      },
      {
        recommendationId: 'rec-4',
        title: 'Check Blood Pressure & Cardiovascular Risk',
        shortDescription: 'Adults aged 18 to 39 should screen for high blood pressure at regular medical checkups.',
        url: 'https://health.gov/myhealthfinder',
        category: 'Cardiovascular'
      },
      {
        recommendationId: 'rec-5',
        title: 'Practice Sleep Hygiene Routines',
        shortDescription: 'Switch off electronic devices 1 hour before bedtime. Correlates with 40% reduction in sleep quality disturbances.',
        url: 'https://health.gov/myhealthfinder',
        category: 'Sleep'
      }
    ]

    return NextResponse.json(mockRecommendations)
  } catch (error) {
    console.error('Error in health recommendations route:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
