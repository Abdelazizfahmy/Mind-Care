/**
 * composite-score.ts
 * Composite Mental Health Score (MHS) calculation algorithm.
 */

export interface MHSTrackingData {
  moodScore?: number; // 1-10
  sleepQuality?: number; // 1-10
  sleepDuration?: number; // hours
  activityMinutes?: number; // minutes per day
  socialQuality?: number; // 1-10
  socialIsolation?: number; // 1-10 (higher = more isolated)
  stressSeverity?: number; // 1-10 (higher = more stressed)
  copingBriefCOPE?: { problemFocused: number; emotionFocused: number; avoidantCoping: number };
  goalProgressPercent?: number; // 0-100
  lightExposureHours?: number;
  airQualityPm25?: number;
  medicationAdherence?: boolean;
  substanceRiskLevel?: 'none' | 'low' | 'moderate' | 'high';
}

export interface MHSClinicalData {
  phq9Score?: number; // 0-27
  gad7Score?: number; // 0-21
  dass21Depression?: number; // 0-42
  dass21Anxiety?: number; // 0-42
  dass21Stress?: number; // 0-42
  suicidalIdeation?: boolean;
}

export interface MHSInput {
  tracking: MHSTrackingData;
  clinical: MHSClinicalData;
}

export interface MHSResult {
  compositeScore: number; // 0-100
  components: {
    moodScore: number;
    sleepScore: number;
    clinicalScore: number;
    activityScore: number;
    socialScore: number;
    stressScore: number;
    copingScore: number;
    goalsScore: number;
    environmentScore: number;
    adherenceScore: number;
  };
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  contributingFactors: string[];
}

export function calculateCompositeScore(input: MHSInput): MHSResult {
  const { tracking, clinical } = input;

  // Track active components and their scores
  const componentScores = {
    moodScore: 50,
    sleepScore: 50,
    clinicalScore: 50,
    activityScore: 50,
    socialScore: 50,
    stressScore: 50,
    copingScore: 50,
    goalsScore: 50,
    environmentScore: 50,
    adherenceScore: 50
  };

  const weights = {
    moodScore: 0.15,
    sleepScore: 0.12,
    clinicalScore: 0.25,
    activityScore: 0.10,
    socialScore: 0.08,
    stressScore: 0.10,
    copingScore: 0.08,
    goalsScore: 0.05,
    environmentScore: 0.04,
    adherenceScore: 0.03
  };

  const activeComponents: (keyof typeof weights)[] = [];
  const factors: string[] = [];

  // 1. Mood Component (1-10)
  if (tracking.moodScore !== undefined) {
    const score = Math.min(10, Math.max(1, tracking.moodScore));
    componentScores.moodScore = (score - 1) / 9 * 100;
    activeComponents.push('moodScore');
    if (score <= 4) factors.push('Low mood score');
  }

  // 2. Sleep Component (Quality 1-10 & Duration)
  if (tracking.sleepQuality !== undefined || tracking.sleepDuration !== undefined) {
    let qualityScore = 50;
    let durationScore = 50;

    if (tracking.sleepQuality !== undefined) {
      const q = Math.min(10, Math.max(1, tracking.sleepQuality));
      qualityScore = (q - 1) / 9 * 100;
      if (q <= 4) factors.push('Poor sleep quality');
    }

    if (tracking.sleepDuration !== undefined) {
      const d = tracking.sleepDuration;
      // Sleep duration optimal range: 7-9 hours. Penalize deviation.
      if (d >= 7 && d <= 9) {
        durationScore = 100;
      } else if (d >= 5 && d < 7) {
        durationScore = 70;
      } else if (d > 9 && d <= 11) {
        durationScore = 70;
      } else {
        durationScore = 30;
        factors.push('Atypical sleep duration');
      }
    }

    componentScores.sleepScore = tracking.sleepQuality !== undefined && tracking.sleepDuration !== undefined
      ? (qualityScore * 0.6 + durationScore * 0.4)
      : (tracking.sleepQuality !== undefined ? qualityScore : durationScore);
    activeComponents.push('sleepScore');
  }

  // 3. Clinical Component (PHQ-9, GAD-7, DASS-21)
  if (clinical.phq9Score !== undefined || clinical.gad7Score !== undefined || clinical.dass21Depression !== undefined) {
    let totalClinScore = 0;
    let count = 0;

    if (clinical.phq9Score !== undefined) {
      const pScore = Math.min(27, Math.max(0, clinical.phq9Score));
      totalClinScore += ((27 - pScore) / 27) * 100;
      count++;
      if (pScore >= 10) factors.push('Elevated depression symptoms (PHQ-9)');
    }

    if (clinical.gad7Score !== undefined) {
      const gScore = Math.min(21, Math.max(0, clinical.gad7Score));
      totalClinScore += ((21 - gScore) / 21) * 100;
      count++;
      if (gScore >= 10) factors.push('Elevated anxiety symptoms (GAD-7)');
    }

    if (clinical.dass21Depression !== undefined && clinical.dass21Anxiety !== undefined && clinical.dass21Stress !== undefined) {
      const dScore = Math.min(42, Math.max(0, clinical.dass21Depression));
      const aScore = Math.min(42, Math.max(0, clinical.dass21Anxiety));
      const sScore = Math.min(42, Math.max(0, clinical.dass21Stress));
      
      const dassPct = ((126 - (dScore + aScore + sScore)) / 126) * 100;
      totalClinScore += dassPct;
      count++;
      if (dScore >= 14 || aScore >= 10 || sScore >= 19) factors.push('Elevated distress levels (DASS-21)');
    }

    componentScores.clinicalScore = count > 0 ? totalClinScore / count : 50;
    activeComponents.push('clinicalScore');
  }

  // 4. Activity Component (minutes of exercise)
  if (tracking.activityMinutes !== undefined) {
    const mins = Math.max(0, tracking.activityMinutes);
    // Optimal exercise: 30+ minutes daily
    componentScores.activityScore = Math.min(100, (mins / 30) * 100);
    activeComponents.push('activityScore');
    if (mins < 10) factors.push('Physical inactivity');
  }

  // 5. Social Component (Isolation 1-10 & Quality 1-10)
  if (tracking.socialQuality !== undefined || tracking.socialIsolation !== undefined) {
    let qScore = 50;
    let iScore = 50;

    if (tracking.socialQuality !== undefined) {
      const sq = Math.min(10, Math.max(1, tracking.socialQuality));
      qScore = (sq - 1) / 9 * 100;
    }

    if (tracking.socialIsolation !== undefined) {
      const si = Math.min(10, Math.max(1, tracking.socialIsolation));
      // Inverse: 1 isolation is 100%, 10 isolation is 0%
      iScore = ((10 - si) / 9) * 100;
      if (si >= 6) factors.push('Social isolation detected');
    }

    componentScores.socialScore = tracking.socialQuality !== undefined && tracking.socialIsolation !== undefined
      ? (qScore * 0.5 + iScore * 0.5)
      : (tracking.socialQuality !== undefined ? qScore : iScore);
    activeComponents.push('socialScore');
  }

  // 6. Stress Component (Severity 1-10)
  if (tracking.stressSeverity !== undefined) {
    const stress = Math.min(10, Math.max(1, tracking.stressSeverity));
    // Inverse: 1 stress is 100%, 10 stress is 0%
    componentScores.stressScore = ((10 - stress) / 9) * 100;
    activeComponents.push('stressScore');
    if (stress >= 6) factors.push('High stress load');
  }

  // 7. Coping Component (Brief COPE)
  if (tracking.copingBriefCOPE !== undefined) {
    const { problemFocused, emotionFocused, avoidantCoping } = tracking.copingBriefCOPE;
    // Positive coping styles (problem, emotion focused) vs Negative (avoidant coping)
    const score = (problemFocused * 0.4 + emotionFocused * 0.4 + (100 - avoidantCoping) * 0.2);
    componentScores.copingScore = Math.min(100, Math.max(0, score));
    activeComponents.push('copingScore');
    if (avoidantCoping > 60) factors.push('Reliance on avoidant coping strategies');
  }

  // 8. Goals Component (Progress 0-100)
  if (tracking.goalProgressPercent !== undefined) {
    componentScores.goalsScore = Math.min(100, Math.max(0, tracking.goalProgressPercent));
    activeComponents.push('goalsScore');
    if (tracking.goalProgressPercent < 20) factors.push('Stalled goal progress');
  }

  // 9. Environmental Component (Light exposure, Air Quality PM2.5)
  if (tracking.lightExposureHours !== undefined || tracking.airQualityPm25 !== undefined) {
    let lightScore = 50;
    let pmScore = 50;

    if (tracking.lightExposureHours !== undefined) {
      const le = tracking.lightExposureHours;
      // Optimal light exposure: 2+ hours daily
      lightScore = Math.min(100, (le / 2) * 100);
      if (le < 0.5) factors.push('Insufficient natural light exposure');
    }

    if (tracking.airQualityPm25 !== undefined) {
      const pm = tracking.airQualityPm25;
      // PM2.5 AQI: 0-12 ug/m3 is good (100%), 35+ is unhealthy (<30%)
      if (pm <= 12) pmScore = 100;
      else if (pm <= 35) pmScore = 70;
      else if (pm <= 55) pmScore = 40;
      else {
        pmScore = 10;
        factors.push('Poor ambient air quality');
      }
    }

    componentScores.environmentScore = tracking.lightExposureHours !== undefined && tracking.airQualityPm25 !== undefined
      ? (lightScore * 0.5 + pmScore * 0.5)
      : (tracking.lightExposureHours !== undefined ? lightScore : pmScore);
    activeComponents.push('environmentScore');
  }

  // 10. Medication Adherence & Substance Component
  if (tracking.medicationAdherence !== undefined || tracking.substanceRiskLevel !== undefined) {
    let medScore = 100;
    let subScore = 100;

    if (tracking.medicationAdherence !== undefined) {
      medScore = tracking.medicationAdherence ? 100 : 20;
      if (!tracking.medicationAdherence) factors.push('Medication non-adherence');
    }

    if (tracking.substanceRiskLevel !== undefined) {
      const risk = tracking.substanceRiskLevel;
      if (risk === 'high') { subScore = 10; factors.push('High substance risk activity'); }
      else if (risk === 'moderate') { subScore = 50; factors.push('Moderate substance use'); }
      else if (risk === 'low') subScore = 80;
    }

    componentScores.adherenceScore = tracking.medicationAdherence !== undefined && tracking.substanceRiskLevel !== undefined
      ? (medScore * 0.6 + subScore * 0.4)
      : (tracking.medicationAdherence !== undefined ? medScore : subScore);
    activeComponents.push('adherenceScore');
  }

  // Calculate weighted composite score based on active components
  let compositeScore = 70; // baseline default
  if (activeComponents.length > 0) {
    let totalWeight = 0;
    let weightedSum = 0;

    activeComponents.forEach(comp => {
      const w = weights[comp];
      const s = componentScores[comp];
      weightedSum += s * w;
      totalWeight += w;
    });

    compositeScore = Math.round(weightedSum / totalWeight);
  }

  // Risk classification
  let riskLevel: MHSResult['riskLevel'] = 'low';
  if (compositeScore < 35) riskLevel = 'critical';
  else if (compositeScore < 55) riskLevel = 'high';
  else if (compositeScore < 75) riskLevel = 'moderate';

  // Hard safety override for suicidal ideation
  if (clinical.suicidalIdeation) {
    riskLevel = 'critical';
    if (!factors.includes('Active suicidal ideation flags')) {
      factors.unshift('Active suicidal ideation flags');
    }
  }

  return {
    compositeScore,
    components: componentScores,
    riskLevel,
    contributingFactors: factors
  };
}
