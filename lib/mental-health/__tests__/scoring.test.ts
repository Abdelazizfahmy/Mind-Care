import { describe, expect, it } from 'vitest'
import { scorePHQ9, scoreGAD7, scoreDASS21, scoreBigFive, scoreMBTI } from '../scoring-engine'
import { calculateCompositeScore } from '../composite-score'

describe('Scoring Engine Algorithms', () => {
  it('should score PHQ-9 correctly', () => {
    // Normal / Minimal
    const minimal = scorePHQ9({
      responses: [
        { questionId: 'q1', score: 0 },
        { questionId: 'q2', score: 1 },
        { questionId: 'q3', score: 0 },
        { questionId: 'q4', score: 1 },
        { questionId: 'q5', score: 0 },
        { questionId: 'q6', score: 0 },
        { questionId: 'q7', score: 0 },
        { questionId: 'q8', score: 0 },
        { questionId: 'q9', score: 0 }
      ]
    })
    expect(minimal.totalScore).toBe(2)
    expect(minimal.severityLevel).toBe('minimal')
    expect(minimal.suicidalIdeationDetected).toBe(false)

    // Severe with suicidal ideation detected
    const severe = scorePHQ9({
      responses: [
        { questionId: 'q1', score: 3 },
        { questionId: 'q2', score: 3 },
        { questionId: 'q3', score: 3 },
        { questionId: 'q4', score: 2 },
        { questionId: 'q5', score: 3 },
        { questionId: 'q6', score: 2 },
        { questionId: 'q7', score: 2 },
        { questionId: 'q8', score: 2 },
        { questionId: 'q9', score: 1 } // suicidal ideation positive
      ]
    })
    expect(severe.totalScore).toBe(21)
    expect(severe.severityLevel).toBe('severe')
    expect(severe.suicidalIdeationDetected).toBe(true)
  })

  it('should score GAD-7 correctly', () => {
    const moderate = scoreGAD7({
      responses: [
        { questionId: 'q1', score: 2 },
        { questionId: 'q2', score: 2 },
        { questionId: 'q3', score: 1 },
        { questionId: 'q4', score: 2 },
        { questionId: 'q5', score: 1 },
        { questionId: 'q6', score: 2 },
        { questionId: 'q7', score: 1 }
      ]
    })
    expect(moderate.totalScore).toBe(11)
    expect(moderate.severityLevel).toBe('moderate')
  })

  it('should score DASS-21 correctly with multiplication', () => {
    const res = scoreDASS21({
      responses: [
        // Depression items (q3, q5, q10, q13, q16, q17, q21)
        { questionId: 'q3', score: 2 },
        { questionId: 'q5', score: 1 },
        // Anxiety items (q2, q4, q7, q9, q15, q19, q20)
        { questionId: 'q2', score: 1 },
        { questionId: 'q4', score: 0 },
        // Stress items (q1, q6, q8, q11, q12, q14, q18)
        { questionId: 'q1', score: 3 },
        { questionId: 'q6', score: 2 }
      ]
    })
    // Depression raw = 3 * 2 = 6
    expect(res.depression.score).toBe(6)
    expect(res.depression.severityLevel).toBe('normal')

    // Stress raw = 5 * 2 = 10
    expect(res.stress.score).toBe(10)
    expect(res.stress.severityLevel).toBe('normal')
  })

  it('should calculate Big Five with reverse coding', () => {
    const responses: Record<string, number> = {}
    for (let i = 1; i <= 44; i++) {
      responses[`q${i}`] = 3 // default neutral
    }
    
    // Extraversion: q1=5, q6=reverse(1)=reverse(6-1=5), others neutral(3)
    // Extraversion keys: ['q1', 'q6', 'q11', 'q16', 'q21', 'q26', 'q31', 'q36']
    // Sum = 5 + 5 + 3*6 = 28. Avg = 28 / 8 = 3.5
    // Pct = (3.5 - 1) / 4 * 100 = 62.5% -> 63%
    responses['q1'] = 5
    responses['q6'] = 1 

    const res = scoreBigFive({ responses })
    expect(res.extraversion).toBe(63)
    expect(res.openness).toBe(50) // all neutral
  })
})

describe('Composite Mental Health Score Calculator', () => {
  it('should calculate weighted score based on active dimensions', () => {
    const input = {
      tracking: {
        moodScore: 8, // (8-1)/9 * 100 = 77.7%
        sleepQuality: 8, // (8-1)/9 * 100 = 77.7%
        sleepDuration: 8 // optimal = 100%
      },
      clinical: {
        phq9Score: 2, // (27-2)/27 * 100 = 92.5%
        gad7Score: 1 // (21-1)/21 * 100 = 95.2%
      }
    }

    const res = calculateCompositeScore(input)
    expect(res.compositeScore).toBeGreaterThan(70)
    expect(res.riskLevel).toBe('low')
  })

  it('should override risk level to critical if suicidal ideation is flagged', () => {
    const input = {
      tracking: {
        moodScore: 9
      },
      clinical: {
        suicidalIdeation: true
      }
    }

    const res = calculateCompositeScore(input)
    expect(res.riskLevel).toBe('critical')
    expect(res.contributingFactors).toContain('Active suicidal ideation flags')
  })
})
