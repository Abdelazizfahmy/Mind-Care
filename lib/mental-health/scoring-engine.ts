/**
 * scoring-engine.ts
 * Core scoring algorithms for validated clinical and personality screening instruments.
 */

// 1. PHQ-9 Scoring (Depression)
export interface PHQ9Input {
  responses: { questionId: string; score: number }[]; // 9 items, each scored 0-3
}

export interface PHQ9Result {
  totalScore: number;
  severityLevel: 'minimal' | 'mild' | 'moderate' | 'moderately-severe' | 'severe';
  suicidalIdeationDetected: boolean;
}

export function scorePHQ9(input: PHQ9Input): PHQ9Result {
  let totalScore = 0;
  let suicidalIdeationDetected = false;

  input.responses.forEach(r => {
    // Standard PHQ-9 questions are 1-indexed or 0-indexed. Usually Item 9 is suicidal ideation.
    if (r.questionId === 'q9' || r.questionId === 'item9' || r.questionId === '9') {
      if (r.score > 0) {
        suicidalIdeationDetected = true;
      }
    }
    totalScore += Math.min(3, Math.max(0, r.score));
  });

  let severityLevel: PHQ9Result['severityLevel'] = 'minimal';
  if (totalScore >= 20) severityLevel = 'severe';
  else if (totalScore >= 15) severityLevel = 'moderately-severe';
  else if (totalScore >= 10) severityLevel = 'moderate';
  else if (totalScore >= 5) severityLevel = 'mild';

  return { totalScore, severityLevel, suicidalIdeationDetected };
}

// 2. GAD-7 Scoring (Anxiety)
export interface GAD7Input {
  responses: { questionId: string; score: number }[]; // 7 items, each scored 0-3
}

export interface GAD7Result {
  totalScore: number;
  severityLevel: 'minimal' | 'mild' | 'moderate' | 'severe';
}

export function scoreGAD7(input: GAD7Input): GAD7Result {
  let totalScore = 0;
  input.responses.forEach(r => {
    totalScore += Math.min(3, Math.max(0, r.score));
  });

  let severityLevel: GAD7Result['severityLevel'] = 'minimal';
  if (totalScore >= 15) severityLevel = 'severe';
  else if (totalScore >= 10) severityLevel = 'moderate';
  else if (totalScore >= 5) severityLevel = 'mild';

  return { totalScore, severityLevel };
}

// 3. DASS-21 Scoring (Depression, Anxiety, Stress)
export interface DASS21Input {
  responses: { questionId: string; score: number }[]; // 21 items, scored 0-3
}

export interface DASS21Result {
  depression: { score: number; severityLevel: 'normal' | 'mild' | 'moderate' | 'severe' | 'extremely-severe' };
  anxiety: { score: number; severityLevel: 'normal' | 'mild' | 'moderate' | 'severe' | 'extremely-severe' };
  stress: { score: number; severityLevel: 'normal' | 'mild' | 'moderate' | 'severe' | 'extremely-severe' };
}

export function scoreDASS21(input: DASS21Input): DASS21Result {
  let depRaw = 0;
  let anxRaw = 0;
  let strRaw = 0;

  // DASS-21 items map to subscales (usually 1-indexed: Depression = 3, 5, 10, 13, 16, 17, 21; Anxiety = 2, 4, 7, 9, 15, 19, 20; Stress = 1, 6, 8, 11, 12, 14, 18)
  // We allow either raw index matching or subscale prefixes
  input.responses.forEach(r => {
    const score = Math.min(3, Math.max(0, r.score));
    const id = r.questionId.toLowerCase();
    const numericId = id.replace(/\D/g, '');

    if (id.startsWith('d') || ['3', '5', '10', '13', '16', '17', '21'].includes(numericId) || ['3', '5', '10', '13', '16', '17', '21'].includes(id)) {
      depRaw += score;
    } else if (id.startsWith('a') || ['2', '4', '7', '9', '15', '19', '20'].includes(numericId) || ['2', '4', '7', '9', '15', '19', '20'].includes(id)) {
      anxRaw += score;
    } else if (id.startsWith('s') || ['1', '6', '8', '11', '12', '14', '18'].includes(numericId) || ['1', '6', '8', '11', '12', '14', '18'].includes(id)) {
      strRaw += score;
    }
  });

  // DASS-21 requires multiplying raw scores by 2 to match DASS-42 norms
  const depScore = depRaw * 2;
  const anxScore = anxRaw * 2;
  const strScore = strRaw * 2;

  // Depression Severity
  let depSev: DASS21Result['depression']['severityLevel'] = 'normal';
  if (depScore >= 28) depSev = 'extremely-severe';
  else if (depScore >= 21) depSev = 'severe';
  else if (depScore >= 14) depSev = 'moderate';
  else if (depScore >= 10) depSev = 'mild';

  // Anxiety Severity
  let anxSev: DASS21Result['anxiety']['severityLevel'] = 'normal';
  if (anxScore >= 20) anxSev = 'extremely-severe';
  else if (anxScore >= 15) anxSev = 'severe';
  else if (anxScore >= 10) anxSev = 'moderate';
  else if (anxScore >= 8) anxSev = 'mild';

  // Stress Severity
  let strSev: DASS21Result['stress']['severityLevel'] = 'normal';
  if (strScore >= 34) strSev = 'extremely-severe';
  else if (strScore >= 26) strSev = 'severe';
  else if (strScore >= 19) strSev = 'moderate';
  else if (strScore >= 15) strSev = 'mild';

  return {
    depression: { score: depScore, severityLevel: depSev },
    anxiety: { score: anxScore, severityLevel: anxSev },
    stress: { score: strScore, severityLevel: strSev }
  };
}

// 4. Big Five Personality (BFI-44)
export interface BigFiveInput {
  responses: Record<string, number>; // 44 items, Likert scale 1-5
}

export interface BigFiveResult {
  openness: number; // 0-100 percentage
  conscientiousness: number;
  extraversion: number;
  agreeableness: number;
  neuroticism: number;
}

export function scoreBigFive(input: BigFiveInput): BigFiveResult {
  // Reverse-coded items (1-indexed for standard BFI-44)
  const reverseItems = [
    'q2', 'q6', 'q8', 'q9', 'q12', 'q18', 'q21', 'q23', 'q24', 'q27', 'q31', 'q34', 'q35', 'q37', 'q41', 'q43'
  ];

  // Helper to get score, applying reverse-coding (6 - score) if necessary
  const getScore = (key: string): number => {
    const val = input.responses[key] || 3; // default to neutral
    if (reverseItems.includes(key)) {
      return 6 - val;
    }
    return val;
  };

  // Dimensions mapping (standard BFI-44 keys)
  const extraversionKeys = ['q1', 'q6', 'q11', 'q16', 'q21', 'q26', 'q31', 'q36'];
  const agreeablenessKeys = ['q2', 'q7', 'q12', 'q17', 'q22', 'q27', 'q32', 'q37', 'q42'];
  const conscientiousnessKeys = ['q3', 'q8', 'q13', 'q18', 'q23', 'q28', 'q33', 'q38', 'q43'];
  const neuroticismKeys = ['q4', 'q9', 'q14', 'q19', 'q24', 'q29', 'q34', 'q39', 'q44'];
  const opennessKeys = ['q5', 'q10', 'q15', 'q20', 'q25', 'q30', 'q35', 'q40', 'q41'];

  const calcDimension = (keys: string[]): number => {
    const sum = keys.reduce((acc, key) => acc + getScore(key), 0);
    const avg = sum / keys.length;
    // Map 1-5 average to 0-100 scale: (avg - 1) / 4 * 100
    return Math.round(((avg - 1) / 4) * 100);
  };

  return {
    extraversion: calcDimension(extraversionKeys),
    agreeableness: calcDimension(agreeablenessKeys),
    conscientiousness: calcDimension(conscientiousnessKeys),
    neuroticism: calcDimension(neuroticismKeys),
    openness: calcDimension(opennessKeys)
  };
}

// 5. MBTI-Style Assessment (Jungian Type Indicator)
export interface MBTIInput {
  responses: Record<string, 'A' | 'B'>; // Forced choice dichotomies
}

export interface MBTIResult {
  personalityType: string; // e.g. 'INFJ', 'ENTP'
  dimensionPercentages: {
    I: number; // Introverted vs Extraverted
    N: number; // Intuitive vs Sensing
    F: number; // Feeling vs Thinking
    P: number; // Perceiving vs Judging
  };
}

export function scoreMBTI(input: MBTIInput): MBTIResult {
  // Simple mapping based on answer tallies
  let eCount = 0, iCount = 0;
  let sCount = 0, nCount = 0;
  let tCount = 0, fCount = 0;
  let jCount = 0, pCount = 0;

  Object.entries(input.responses).forEach(([key, choice]) => {
    const index = parseInt(key.replace(/\D/g, ''), 10) || 1;
    
    // Divide into 4 scales based on modulo or item structure
    if (index % 4 === 1) {
      if (choice === 'A') eCount++; else iCount++;
    } else if (index % 4 === 2) {
      if (choice === 'A') sCount++; else nCount++;
    } else if (index % 4 === 3) {
      if (choice === 'A') tCount++; else fCount++;
    } else {
      if (choice === 'A') jCount++; else pCount++;
    }
  });

  const extraverted = eCount >= iCount;
  const intuitive = nCount >= sCount;
  const feeling = fCount >= tCount;
  const perceiving = pCount >= jCount;

  const type = [
    extraverted ? 'E' : 'I',
    intuitive ? 'N' : 'S',
    feeling ? 'F' : 'T',
    perceiving ? 'P' : 'J'
  ].join('');

  const calcPct = (a: number, b: number) => {
    const total = a + b || 1;
    return Math.round((a / total) * 100);
  };

  return {
    personalityType: type,
    dimensionPercentages: {
      I: calcPct(iCount, eCount),
      N: calcPct(nCount, sCount),
      F: calcPct(fCount, tCount),
      P: calcPct(pCount, jCount)
    }
  };
}

// 6. Attachment Style Scoring
export interface AttachmentInput {
  responses: Record<string, number>; // 36 items (Likert 1-7)
}

export interface AttachmentResult {
  attachmentAnxiety: number; // 1-7 score
  attachmentAvoidance: number; // 1-7 score
  attachmentStyle: 'secure' | 'anxious-preoccupied' | 'dismissive-avoidant' | 'fearful-avoidant';
}

export function scoreAttachment(input: AttachmentInput): AttachmentResult {
  // Standard Experiences in Close Relationships (ECR) scoring
  // Avoidance items: odd items, Anxiety items: even items.
  // Reverse items: 3, 11, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35
  const reverseItems = ['q3', 'q11', 'q15', 'q17', 'q19', 'q21', 'q23', 'q25', 'q27', 'q29', 'q31', 'q33', 'q35'];

  const getScore = (key: string): number => {
    const val = input.responses[key] || 4; // default to neutral (4 on 1-7 scale)
    if (reverseItems.includes(key)) {
      return 8 - val;
    }
    return val;
  };

  let avoidanceSum = 0;
  let avoidanceCount = 0;
  let anxietySum = 0;
  let anxietyCount = 0;

  Object.keys(input.responses).forEach(key => {
    const index = parseInt(key.replace(/\D/g, ''), 10) || 1;
    const score = getScore(key);
    
    if (index % 2 === 1) {
      avoidanceSum += score;
      avoidanceCount++;
    } else {
      anxietySum += score;
      anxietyCount++;
    }
  });

  const anxietyScore = anxietyCount > 0 ? Number((anxietySum / anxietyCount).toFixed(2)) : 4.0;
  const avoidanceScore = avoidanceCount > 0 ? Number((avoidanceSum / avoidanceCount).toFixed(2)) : 4.0;

  // Classify quadrant based on midpoint (4.0)
  let style: AttachmentResult['attachmentStyle'] = 'secure';
  if (anxietyScore > 4.0 && avoidanceScore > 4.0) {
    style = 'fearful-avoidant';
  } else if (anxietyScore > 4.0 && avoidanceScore <= 4.0) {
    style = 'anxious-preoccupied';
  } else if (anxietyScore <= 4.0 && avoidanceScore > 4.0) {
    style = 'dismissive-avoidant';
  }

  return {
    attachmentAnxiety: anxietyScore,
    attachmentAvoidance: avoidanceScore,
    attachmentStyle: style
  };
}

// 7. Dark Triad (SD3) Scoring
export interface DarkTriadInput {
  responses: Record<string, number>; // 27 items (Likert 1-5)
}

export interface DarkTriadResult {
  machiavellianism: number; // 1-5 average
  narcissism: number; // 1-5 average
  psychopathy: number; // 1-5 average
}

export function scoreDarkTriad(input: DarkTriadInput): DarkTriadResult {
  // SD3 reverse-coded items
  const reverseItems = ['q2', 'q6', 'q8', 'q13', 'q18', 'q20', 'q24'];

  const getScore = (key: string): number => {
    const val = input.responses[key] || 3;
    if (reverseItems.includes(key)) {
      return 6 - val;
    }
    return val;
  };

  let machSum = 0, machCount = 0;
  let narcSum = 0, narcCount = 0;
  let psycSum = 0, psycCount = 0;

  Object.keys(input.responses).forEach(key => {
    const index = parseInt(key.replace(/\D/g, ''), 10) || 1;
    const score = getScore(key);

    if (index <= 9) {
      machSum += score;
      machCount++;
    } else if (index <= 18) {
      narcSum += score;
      narcCount++;
    } else {
      psycSum += score;
      psycCount++;
    }
  });

  return {
    machiavellianism: machCount > 0 ? Number((machSum / machCount).toFixed(2)) : 3.0,
    narcissism: narcCount > 0 ? Number((narcSum / narcCount).toFixed(2)) : 3.0,
    psychopathy: psycCount > 0 ? Number((psycSum / psycCount).toFixed(2)) : 3.0
  };
}

// 8. EQ (Emotional Quotient) Scoring
export interface EQInput {
  responses: Record<string, number>; // 33 items (Likert 1-5)
}

export interface EQResult {
  totalEQ: number; // 0-100 normalized score
  dimensions: {
    selfAwareness: number;
    selfRegulation: number;
    motivation: number;
    empathy: number;
    socialSkills: number;
  };
}

export function scoreEQ(input: EQInput): EQResult {
  let totalSum = 0;
  let count = 0;

  Object.values(input.responses).forEach(score => {
    totalSum += Math.min(5, Math.max(1, score));
    count++;
  });

  const totalEQ = count > 0 ? Math.round(((totalSum - count) / (4 * count)) * 100) : 50;

  // Dynamic mapping based on modular index for EQ categories
  let sa = 0, sr = 0, mo = 0, em = 0, ss = 0;
  let saC = 0, srC = 0, moC = 0, emC = 0, ssC = 0;

  Object.entries(input.responses).forEach(([key, val]) => {
    const idx = parseInt(key.replace(/\D/g, ''), 10) || 1;
    const score = Math.min(5, Math.max(1, val));
    
    if (idx % 5 === 1) { sa += score; saC++; }
    else if (idx % 5 === 2) { sr += score; srC++; }
    else if (idx % 5 === 3) { mo += score; moC++; }
    else if (idx % 5 === 4) { em += score; emC++; }
    else { ss += score; ssC++; }
  });

  const pct = (sum: number, c: number) => (c > 0 ? Math.round(((sum - c) / (4 * c)) * 100) : 50);

  return {
    totalEQ,
    dimensions: {
      selfAwareness: pct(sa, saC),
      selfRegulation: pct(sr, srC),
      motivation: pct(mo, moC),
      empathy: pct(em, emC),
      socialSkills: pct(ss, ssC)
    }
  };
}

// 9. Coping Style (Brief COPE) Scoring
export interface BriefCOPEInput {
  responses: Record<string, number>; // 28 items, scored 1-4
}

export interface BriefCOPEResult {
  problemFocused: number; // 0-100 normalized score
  emotionFocused: number;
  avoidantCoping: number;
  dominantStyle: 'problem-focused' | 'emotion-focused' | 'avoidant';
}

export function scoreBriefCOPE(input: BriefCOPEInput): BriefCOPEResult {
  // Brief COPE items map to 14 subscales (2 items each).
  // Category mappings:
  // Problem-Focused: Active Coping (1, 2), Planning (3, 4), Instrumental Support (5, 6)
  // Emotion-Focused: Emotional Support (7, 8), Positive Reinterpretation (9, 10), Acceptance (11, 12), Humor (13, 14), Religion (15, 16)
  // Avoidant: Denial (17, 18), Substance Use (19, 20), Behavioral Disengagement (21, 22), Venting (23, 24), Self-Distraction (25, 26), Self-Blame (27, 28)

  let pfSum = 0, pfC = 0;
  let efSum = 0, efC = 0;
  let avSum = 0, avC = 0;

  Object.entries(input.responses).forEach(([key, val]) => {
    const index = parseInt(key.replace(/\D/g, ''), 10) || 1;
    const score = Math.min(4, Math.max(1, val));

    if (index <= 6) {
      pfSum += score;
      pfC++;
    } else if (index <= 16) {
      efSum += score;
      efC++;
    } else {
      avSum += score;
      avC++;
    }
  });

  const pct = (sum: number, c: number) => (c > 0 ? Math.round(((sum - c) / (3 * c)) * 100) : 0);

  const problemFocused = pct(pfSum, pfC);
  const emotionFocused = pct(efSum, efC);
  const avoidantCoping = pct(avSum, avC);

  let dominantStyle: BriefCOPEResult['dominantStyle'] = 'problem-focused';
  const max = Math.max(problemFocused, emotionFocused, avoidantCoping);
  if (max === emotionFocused) dominantStyle = 'emotion-focused';
  else if (max === avoidantCoping) dominantStyle = 'avoidant';

  return {
    problemFocused,
    emotionFocused,
    avoidantCoping,
    dominantStyle
  };
}
