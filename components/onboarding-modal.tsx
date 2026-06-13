'use client'

import { useState } from 'react'

import { Activity, AlertTriangle,Check, ChevronLeft, ChevronRight, Globe, Heart, HeartPulse, Loader2, ShieldCheck, Smile, User, Zap } from 'lucide-react'

import { useLanguage } from '@/lib/contexts/language-context'
import { upsertPersonalityProfile, upsertUserProfile } from '@/lib/db/profile-actions'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

interface OnboardingModalProps {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete: () => void
}

const AGE_GROUPS = ['Under 18', '18-24', '25-34', '35-44', '45-54', '55+']
const GENDERS = ['Female', 'Male', 'Other', 'Prefer not to say']
const FOCUS_AREAS = [
  'Stress Management',
  'Anxiety & Panic Relief',
  'Emotional Regulation',
  'Depression Support',
  'Mindfulness & Meditation',
  'Confidence & Self-Esteem',
  'Better Sleep',
  'Relationship Coaching',
  'Career & Focus Growth'
]
const HOBBIES = [
  'Reading',
  'Writing & Journaling',
  'Exercise & Fitness',
  'Meditation & Yoga',
  'Art & Music',
  'Nature & Outdoors',
  'Travel & Culture',
  'Gaming',
  'Socializing'
]
const COUNTRIES = [
  'Egypt',
  'Saudi Arabia',
  'United Arab Emirates',
  'Jordan',
  'Kuwait',
  'Qatar',
  'Lebanon',
  'Other Country'
]

// NEW CLINICAL & LIFESTYLE OPTION LISTS
const DIAGNOSES = [
  'Depression',
  'Generalized Anxiety Disorder (GAD)',
  'Panic Disorder / Agoraphobia',
  'ADHD / ADD',
  'Bipolar Disorder',
  'OCD (Obsessive-Compulsive)',
  'PTSD / Trauma',
  'Personality Disorder',
  'Other Condition'
]
const RELATIONSHIPS = ['Single', 'In a Relationship', 'Married', 'Divorced', 'Widowed']
const SLEEP_HABITS = [
  'Sleep well / Rested',
  'Insomnia / Trouble falling asleep',
  'Interrupted sleep / Frequent Waking',
  'Nightmares / Dream terrors',
  'Hypersomnia / Sleeping too much'
]
const DIET_PREFS = ['Omnivore', 'Vegetarian', 'Vegan', 'Keto / Low-Carb', 'Gluten-Free', 'Halal']
const STRESSORS = [
  'Work & Career pressure',
  'Family & Relationship issues',
  'Financial Strain',
  'Health & Chronic Illness',
  'Studies & Academic load',
  'General Future Uncertainty'
]

const translateOption = (val: string, lang: string) => {
  if (lang !== 'ar') return val
  const map: Record<string, string> = {
    'Under 18': 'تحت 18 سنة',
    '18-24': '18-24 سنة',
    '25-34': '25-34 سنة',
    '35-44': '35-44 سنة',
    '45-54': '45-54 سنة',
    '55+': '+55 سنة',
    'Female': 'أنثى',
    'Male': 'ذكر',
    'Other': 'غير ذلك',
    'Prefer not to say': 'أفضل عدم الإفصاح',
    'Stress Management': 'إدارة التوتر والضغط',
    'Anxiety & Panic Relief': 'التغلب على القلق والهلع',
    'Emotional Regulation': 'تنظيم المشاعر والانفعالات',
    'Depression Support': 'التخلص من الاكتئاب',
    'Mindfulness & Meditation': 'اليقظة الذهنية والتأمل',
    'Confidence & Self-Esteem': 'الثقة بالنفس وتقدير الذات',
    'Better Sleep': 'تحسين جودة النوم',
    'Relationship Coaching': 'توجيه العلاقات الأسرية',
    'Career & Focus Growth': 'التطوير المهني وزيادة التركيز',
    'Reading': 'القراءة',
    'Writing & Journaling': 'الكتابة والتدوين',
    'Exercise & Fitness': 'التمارين الرياضية واللياقة',
    'Meditation & Yoga': 'التأمل واليوغا',
    'Art & Music': 'الفنون والموسيقى',
    'Nature & Outdoors': 'الطبيعة والأنشطة الخارجية',
    'Travel & Culture': 'السفر واستكشاف الثقافات',
    'Gaming': 'الألعاب الإلكترونية',
    'Socializing': 'التواصل الاجتماعي',
    'Egypt': 'مصر',
    'Saudi Arabia': 'المملكة العربية السعودية',
    'United Arab Emirates': 'الإمارات العربية المتحدة',
    'Jordan': 'الأردن',
    'Kuwait': 'الكويت',
    'Qatar': 'قطر',
    'Lebanon': 'لبنان',
    'Other Country': 'دولة أخرى',
    
    // NEW CLINICAL ARABIC TRANSLATIONS
    'Depression': 'الاكتئاب',
    'Generalized Anxiety Disorder (GAD)': 'اضطراب القلق العام (GAD)',
    'Panic Disorder / Agoraphobia': 'اضطراب الهلع / الرهاب',
    'ADHD / ADD': 'فرط الحركة وتشتت الانتباه (ADHD)',
    'Bipolar Disorder': 'اضطراب ثنائي القطب',
    'OCD (Obsessive-Compulsive)': 'الوسواس القهري (OCD)',
    'PTSD / Trauma': 'اضطراب ما بعد الصدمة (PTSD)',
    'Personality Disorder': 'اضطرابات الشخصية',
    'Other Condition': 'حالة تشخيصية أخرى',
    'Single': 'أعزب / عزباء',
    'In a Relationship': 'في علاقة عاطفية',
    'Married': 'متزوج / متزوجة',
    'Divorced': 'مطلق / مطلقة',
    'Widowed': 'أرمل / أرملة',
    'Sleep well / Rested': 'أنام جيداً وأشعر بالراحة',
    'Insomnia / Trouble falling asleep': 'الأرق وصعوبة الدخول في النوم',
    'Interrupted sleep / Frequent Waking': 'نوم متقطع واستيقاظ متكرر',
    'Nightmares / Dream terrors': 'كوابيس وأحلام مزعجة مستمرة',
    'Hypersomnia / Sleeping too much': 'خمول ونوم مفرط وزائد',
    'Omnivore': 'غذائي متنوع شامل',
    'Vegetarian': 'نباتي (لا لحوم)',
    'Vegan': 'نباتي صرف (نباتي بالكامل)',
    'Keto / Low-Carb': 'حمية الكيتو / قليل النشويات',
    'Gluten-Free': 'خالي من الغلوتين',
    'Halal': 'أكل حلال وصحي',
    'Work & Career pressure': 'ضغوطات العمل والمسار المهني',
    'Family & Relationship issues': 'العلاقات الأسرية والشركاء',
    'Financial Strain': 'الالتزامات المادية والضغوط المالية',
    'Health & Chronic Illness': 'المخاوف الصحية والأمراض المزمنة',
    'Studies & Academic load': 'الدراسة والضغط الأكاديمي',
    'General Future Uncertainty': 'التفكير المفرط في الغد والمستقبل'
  }
  return map[val] || val
}

export function OnboardingModal({
  userId,
  open,
  onOpenChange,
  onComplete
}: OnboardingModalProps) {
  const { t, language, setLanguage } = useLanguage()
  const isAr = language === 'ar'
  const [step, setStep] = useState(1)
  
  // Demographics
  const [ageGroup, setAgeGroup] = useState('')
  const [gender, setGender] = useState('')
  
  // NEW: Clinical History
  const [hasPreviousDiagnosis, setHasPreviousDiagnosis] = useState('')
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<string[]>([])
  const [currentTherapy, setCurrentTherapy] = useState(false)
  
  // NEW: Lifestyle & Profile
  const [relationshipStatus, setRelationshipStatus] = useState('')
  const [sleepHabits, setSleepHabits] = useState('')
  const [dietaryPreferences, setDietaryPreferences] = useState('')
  
  // Focus Areas
  const [selectedFocus, setSelectedFocus] = useState<string[]>([])
  
  // Hobbies & Stressors
  const [selectedHobbies, setSelectedHobbies] = useState<string[]>([])
  const [selectedStressors, setSelectedStressors] = useState<string[]>([])
  
  // Region
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')
  
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDiagnosisToggle = (diag: string) => {
    setSelectedDiagnoses(prev =>
      prev.includes(diag) ? prev.filter(d => d !== diag) : [...prev, diag]
    )
  }

  const handleFocusToggle = (area: string) => {
    setSelectedFocus(prev =>
      prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]
    )
  }

  const handleHobbyToggle = (hobby: string) => {
    setSelectedHobbies(prev =>
      prev.includes(hobby) ? prev.filter(h => h !== hobby) : [...prev, hobby]
    )
  }

  const handleStressorToggle = (stres: string) => {
    setSelectedStressors(prev =>
      prev.includes(stres) ? prev.filter(s => s !== stres) : [...prev, stres]
    )
  }

  const handleSaveProfile = async () => {
    setIsSaving(true)
    setError(null)
    try {
      await upsertUserProfile({
        userId,
        ageGroup,
        gender,
        country,
        city,
        demographicGroup: country === 'Egypt' ? 'Egyptian' : 'Arabian',
        onboarded: true,
        interests: selectedFocus,
        focusAreas: selectedFocus,
        hobbies: selectedHobbies,
        locationPermission: false,
        latitude: null,
        longitude: null,
        
        // Save clinical & lifestyle profile updates
        hasPreviousDiagnosis: hasPreviousDiagnosis || 'No',
        previousDiagnoses: selectedDiagnoses,
        currentTherapy,
        relationshipStatus: relationshipStatus || 'Single',
        primaryStressors: selectedStressors,
        sleepHabits: sleepHabits || 'Sleep well / Rested',
        dietaryPreferences: dietaryPreferences || 'Omnivore',
        language: language
      })

      // Determine secret power based on first selected focus area
      let secretPower = 'Resilience Seeker'
      if (selectedFocus.includes('Mindfulness & Meditation')) {
        secretPower = 'Mindfulness Beacon'
      } else if (selectedFocus.includes('Anxiety & Panic Relief')) {
        secretPower = 'Peace Sanctuary'
      } else if (selectedFocus.includes('Confidence & Self-Esteem')) {
        secretPower = 'Self-Belief Alchemist'
      } else if (selectedFocus.includes('Stress Management')) {
        secretPower = 'Tranquility Anchor'
      } else if (selectedFocus.includes('Relationship Coaching')) {
        secretPower = 'Empathy Bridge'
      } else if (selectedFocus.includes('Career & Focus Growth')) {
        secretPower = 'Focus Accelerator'
      }

      const notesContent = `Coaching vault initialized. Clinical history: Diagnosed=${hasPreviousDiagnosis}, list=${selectedDiagnoses.join(', ')}. In Therapy=${currentTherapy}. Relationship=${relationshipStatus}. Dietary pref=${dietaryPreferences}. Hobbies=${selectedHobbies.join(', ')}. Stressors=${selectedStressors.join(', ')}.`

      await upsertPersonalityProfile({
        userId,
        strengths: `Highly self-aware, active coping seek, and strong commitment to growth in: ${selectedFocus.join(', ')}.`,
        weaknesses: `Currently managing life stress and growth targets in: ${selectedFocus.join(', ')}. Main stressors: ${selectedStressors.join(', ')}.`,
        secretPowers: secretPower,
        notes: notesContent
      })

      onComplete()
    } catch (e: any) {
      setError(e.message || 'Failed to save profile details')
    } finally {
      setIsSaving(false)
    }
  }

  const handleNext = () => {
    if (step < 8) {
      setStep(prev => prev + 1)
    } else {
      handleSaveProfile()
    }
  }

  const handlePrev = () => {
    if (step > 1) {
      setStep(prev => prev - 1)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6 max-h-[90vh] overflow-y-auto border border-emerald-500/20 bg-neutral-950/95 backdrop-blur-md shadow-2xl rounded-xl">
        <DialogHeader className="items-center text-center pb-4 border-b border-neutral-900">
          <DialogTitle className="text-xl font-bold flex items-center justify-center gap-2 text-emerald-400">
            <Heart className="size-5 text-red-500 fill-red-500/20 animate-pulse" />
            {t('onboardingTitle')}
          </DialogTitle>
          <DialogDescription className="text-neutral-400 text-xs">
            {isAr ? `الخطوة ${step} من 8 — تهيئة ملفك التوجيهي المخصص` : `Step ${step} of 8 — Calibrating your mental mind vault`}
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Preferred Language Selection */}
        {step === 1 && (
          <div className="mt-4 space-y-5 py-2">
            <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
              <Globe className="size-4 text-emerald-500" />
              {language === 'ar' ? 'اختر لغة استخدام التطبيق المفضل لديك:' : 'Choose your preferred app language:'}
            </Label>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <Button
                variant="outline"
                type="button"
                className={`flex flex-col items-center justify-center gap-2 h-24 border transition-all duration-300 rounded-xl ${
                  language === 'ar'
                    ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)] scale-[1.02]'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                }`}
                onClick={() => setLanguage('ar')}
              >
                <span className="text-2xl">🇸🇦</span>
                <span className="text-xs font-bold">العربية (Arabic)</span>
              </Button>
              <Button
                variant="outline"
                type="button"
                className={`flex flex-col items-center justify-center gap-2 h-24 border transition-all duration-300 rounded-xl ${
                  language === 'en'
                    ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)] scale-[1.02]'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                }`}
                onClick={() => setLanguage('en')}
              >
                <span className="text-2xl">🇺🇸</span>
                <span className="text-xs font-bold">English</span>
              </Button>
            </div>
            <p className="text-[10px] text-neutral-500 text-center leading-relaxed mt-2">
              {language === 'ar'
                ? 'يمكنك تغيير هذا الاختيار لاحقاً في أي وقت من الإعدادات الشخصية.'
                : 'You can change this preference later at any time from your settings.'}
            </p>
          </div>
        )}

        {/* Step 2: Basic Demographics */}
        {step === 2 && (
          <div className="mt-4 space-y-6">
            <div className="space-y-3">
              <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <User className="size-4 text-emerald-500" />
                {t('onboardingAgeQuestion')}
              </Label>
              <div className="grid grid-cols-2 xs:grid-cols-3 gap-2">
                {AGE_GROUPS.map(age => {
                  const active = ageGroup === age
                  return (
                    <Button
                      key={age}
                      variant="outline"
                      type="button"
                      className={`text-xs h-11 transition-all duration-300 rounded-lg border ${
                        active
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)] scale-[1.02]'
                          : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700 hover:bg-neutral-900/60'
                      }`}
                      onClick={() => setAgeGroup(age)}
                    >
                      {translateOption(age, language)}
                    </Button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-3 pt-3">
              <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <ShieldCheck className="size-4 text-emerald-500" />
                {t('onboardingGenderQuestion')}
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GENDERS.map(gen => {
                  const active = gender === gen
                  return (
                    <Button
                      key={gen}
                      variant="outline"
                      type="button"
                      className={`text-xs h-11 transition-all duration-300 rounded-lg border ${
                        active
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)] scale-[1.02]'
                          : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700 hover:bg-neutral-900/60'
                      }`}
                      onClick={() => setGender(gen)}
                    >
                      {translateOption(gen, language)}
                    </Button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Clinical & Psychological Background */}
        {step === 3 && (
          <div className="mt-4 space-y-5">
            <div className="space-y-3">
              <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <HeartPulse className="size-4 text-emerald-500" />
                {isAr ? 'هل تم تشخيصك سابقاً بأي حالة نفسية أو إكلينيكية من قبل طبيب مختص؟' : 'Have you ever been professionally diagnosed with a mental health condition?'}
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'No', name: isAr ? 'لا، لم أُشخص سابقاً' : 'No, never diagnosed' },
                  { id: 'Yes', name: isAr ? 'نعم، تم تشخيصي' : 'Yes, diagnosed before' },
                  { id: 'Unsure', name: isAr ? 'غير متأكد / قيد التقييم' : 'Unsure / Under evaluation' },
                  { id: 'Secret', name: isAr ? 'أفضل عدم الإفصاح' : 'Prefer not to say' }
                ].map(item => {
                  const active = hasPreviousDiagnosis === item.id
                  return (
                    <Button
                      key={item.id}
                      variant="outline"
                      type="button"
                      className={`text-xs h-11 transition-all duration-300 rounded-lg border ${
                        active
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)] scale-[1.02]'
                          : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700 hover:bg-neutral-900/60'
                      }`}
                      onClick={() => {
                        setHasPreviousDiagnosis(item.id)
                        if (item.id !== 'Yes') setSelectedDiagnoses([])
                      }}
                    >
                      {item.name}
                    </Button>
                  )
                })}
              </div>
            </div>

            {hasPreviousDiagnosis === 'Yes' && (
              <div className="space-y-2 pt-2 animate-in fade-in duration-300">
                <Label className="text-xs font-semibold text-neutral-400">
                  {isAr ? 'اختر جميع التشخيصات السابقة التي تنطبق عليك:' : 'Select all previous diagnoses that apply:'}
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DIAGNOSES.map(diag => {
                    const active = selectedDiagnoses.includes(diag)
                    return (
                      <div
                        key={diag}
                        onClick={() => handleDiagnosisToggle(diag)}
                        className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all duration-200 ${
                          active
                            ? 'bg-emerald-950/20 border-emerald-500 text-emerald-300'
                            : 'border-neutral-800 bg-neutral-900/30 text-neutral-400 hover:border-neutral-700'
                        }`}
                      >
                        <span className="text-[11px] font-semibold">{translateOption(diag, language)}</span>
                        <div
                          className={`size-4 rounded-md border flex items-center justify-center shrink-0 ${
                            active ? 'bg-emerald-500 border-emerald-500 text-neutral-950' : 'border-neutral-700'
                          }`}
                        >
                          {active && <Check className="size-2.5 stroke-[3px]" />}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between p-3.5 rounded-lg border border-neutral-800 bg-neutral-900/30 mt-2">
              <div>
                <Label className="text-xs font-semibold text-neutral-300 block">{isAr ? 'هل تتلقى جلسات علاج نفسي أو استشارات نشطة حالياً؟' : 'Are you currently undergoing active psychotherapy or counseling?'}</Label>
                <span className="text-[10px] text-neutral-500">{isAr ? 'يساعد هذا في تخصيص النصائح للتكامل مع خطتك العلاجية.' : 'Keeps your AI positive coach integrated with clinical therapies.'}</span>
              </div>
              <button
                type="button"
                onClick={() => setCurrentTherapy(prev => !prev)}
                className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${
                  currentTherapy ? 'bg-emerald-500' : 'bg-neutral-800'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 size-4 rounded-full bg-white transition-transform ${
                    currentTherapy ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Lifestyle & Profile */}
        {step === 4 && (
          <div className="mt-4 space-y-5">
            {/* Relationship Status */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <User className="size-4 text-emerald-500" />
                {isAr ? 'ما هي حالتك الاجتماعية الحالية؟' : 'What is your current relationship status?'}
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {RELATIONSHIPS.map(rel => {
                  const active = relationshipStatus === rel
                  return (
                    <Button
                      key={rel}
                      variant="outline"
                      type="button"
                      size="sm"
                      className={`text-xs transition-all duration-300 rounded-lg ${
                        active
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500'
                          : 'border-neutral-800 text-neutral-400 bg-neutral-900/40 hover:text-neutral-200'
                      }`}
                      onClick={() => setRelationshipStatus(rel)}
                    >
                      {translateOption(rel, language)}
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Sleep Habits */}
            <div className="space-y-2.5 pt-2">
              <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <Activity className="size-4 text-emerald-500" />
                {isAr ? 'كيف تقيم نمط وجودة نومك المعتاد مؤخراً؟' : 'How would you describe your typical sleep habits lately?'}
              </Label>
              <div className="grid grid-cols-1 gap-2">
                {SLEEP_HABITS.map(sleep => {
                  const active = sleepHabits === sleep
                  return (
                    <button
                      key={sleep}
                      type="button"
                      onClick={() => setSleepHabits(sleep)}
                      className={`p-3 text-right sm:text-start rounded-lg border text-xs font-semibold transition-all ${
                        active
                          ? 'bg-emerald-950/20 border-emerald-500 text-emerald-400'
                          : 'border-neutral-800 bg-neutral-900/30 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      {translateOption(sleep, language)}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Dietary Preference */}
            <div className="space-y-2 pt-2">
              <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <Zap className="size-4 text-emerald-500" />
                {isAr ? 'ما هي تفضيلاتك وحميتك الغذائية المتبعة؟' : 'What are your dietary preferences or choices?'}
              </Label>
              <div className="grid grid-cols-3 gap-1.5">
                {DIET_PREFS.map(diet => {
                  const active = dietaryPreferences === diet
                  return (
                    <Button
                      key={diet}
                      variant="outline"
                      type="button"
                      className={`text-[10px] h-10 px-1 rounded-lg ${
                        active
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500'
                          : 'border-neutral-800 text-neutral-400 bg-neutral-900/40 hover:text-neutral-200'
                      }`}
                      onClick={() => setDietaryPreferences(diet)}
                    >
                      {translateOption(diet, language)}
                    </Button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Focus Areas */}
        {step === 5 && (
          <div className="mt-4 space-y-4">
            <Label className="text-sm font-semibold text-neutral-300">
              {t('onboardingFocusQuestion')}
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {FOCUS_AREAS.map(area => {
                const active = selectedFocus.includes(area)
                return (
                  <div
                    key={area}
                    className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-all duration-300 ${
                      active
                        ? 'bg-emerald-950/20 border-emerald-500 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.1)] scale-[1.01]'
                        : 'border-neutral-800 bg-neutral-900/30 text-neutral-400 hover:border-neutral-700 hover:bg-neutral-900/50'
                    }`}
                    onClick={() => handleFocusToggle(area)}
                  >
                    <span className="text-xs font-semibold leading-tight">{translateOption(area, language)}</span>
                    <div
                      className={`size-4.5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                        active ? 'bg-emerald-500 border-emerald-500 text-neutral-950' : 'border-neutral-700 bg-neutral-950'
                      }`}
                    >
                      {active && <Check className="size-3 stroke-[3px]" />}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 6: Hobbies & Main Stressors */}
        {step === 6 && (
          <div className="mt-4 space-y-5">
            {/* Stressors */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <AlertTriangle className="size-4 text-emerald-500 animate-bounce" />
                {isAr ? 'ما هي مصادر القلق والضغوطات الأساسية في حياتك حالياً؟' : 'What are the primary sources of stress or pressure in your life right now?'}
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STRESSORS.map(stres => {
                  const active = selectedStressors.includes(stres)
                  return (
                    <div
                      key={stres}
                      onClick={() => handleStressorToggle(stres)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all ${
                        active
                          ? 'bg-emerald-950/20 border-emerald-500 text-emerald-300'
                          : 'border-neutral-800 bg-neutral-900/30 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      <span className="text-[11px] font-semibold">{translateOption(stres, language)}</span>
                      <div
                        className={`size-4 rounded-md border flex items-center justify-center shrink-0 ${
                          active ? 'bg-emerald-500 border-emerald-500 text-neutral-950' : 'border-neutral-700'
                        }`}
                      >
                        {active && <Check className="size-2.5 stroke-[3px]" />}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Hobbies */}
            <div className="space-y-3 pt-2">
              <Label className="text-sm font-semibold text-neutral-300">
                {t('onboardingHobbiesQuestion')}
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {HOBBIES.map(hobby => {
                  const active = selectedHobbies.includes(hobby)
                  return (
                    <Button
                      key={hobby}
                      variant="outline"
                      type="button"
                      className={`text-xs w-full py-6 flex flex-col items-center justify-center gap-1.5 transition-all duration-300 rounded-lg border ${
                        active
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)] scale-[1.02]'
                          : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700 hover:bg-neutral-900/60'
                      }`}
                      onClick={() => handleHobbyToggle(hobby)}
                    >
                      {active ? (
                        <Check className="size-3 text-emerald-400 shrink-0" />
                      ) : (
                        <span className="size-1 rounded-full bg-neutral-600 group-hover:bg-neutral-400" />
                      )}
                      {translateOption(hobby, language)}
                    </Button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 7: Region */}
        {step === 7 && (
          <div className="mt-4 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="country-select" className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
                <Globe className="size-4 text-emerald-500" />
                {t('onboardingCountryQuestion')}
              </Label>
              <select
                id="country-select"
                className="w-full p-3 rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-200 text-sm outline-none focus:border-emerald-500 transition-all cursor-pointer"
                value={country}
                onChange={e => setCountry(e.target.value)}
              >
                <option value="" className="text-neutral-500">{t('selectCountryPlaceholder')}</option>
                {COUNTRIES.map(c => (
                  <option key={c} value={c} className="text-neutral-200 bg-neutral-900">
                    {translateOption(c, language)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-1">
              <Label htmlFor="city-input" className="text-sm font-semibold text-neutral-300">{t('onboardingCityLabel')}</Label>
              <input
                id="city-input"
                type="text"
                placeholder={t('onboardingCityPlaceholder')}
                className="w-full p-3 rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-200 text-sm outline-none focus:border-emerald-500 placeholder:text-neutral-600 transition-all"
                value={city}
                onChange={e => setCity(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Step 8: Summary */}
        {step === 8 && (
          <div className="mt-4 text-center space-y-5 py-4">
            <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-950/40 border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
              <Smile className="size-11 text-emerald-400" />
            </div>
            <div className="space-y-2">
              <DialogTitle className="text-lg font-bold text-neutral-100">{t('onboardingSummaryTitle')}</DialogTitle>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                {t('onboardingSummaryDesc')}
              </p>
            </div>

            {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
          </div>
        )}

        {/* Modal Controls */}
        <div className="mt-6 border-t border-neutral-900 pt-4 flex justify-between">
          <Button
            variant="ghost"
            type="button"
            className="flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-200"
            onClick={handlePrev}
            disabled={step === 1 || isSaving}
          >
            <ChevronLeft className="size-4" />
            {t('back')}
          </Button>

          <Button
            variant="default"
            type="button"
            className="flex items-center gap-1 text-xs bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold px-4 py-2 transition-all rounded-lg"
            onClick={handleNext}
            disabled={
              isSaving ||
              (step === 2 && (!ageGroup || !gender)) ||
              (step === 3 && !hasPreviousDiagnosis) ||
              (step === 4 && (!relationshipStatus || !sleepHabits || !dietaryPreferences)) ||
              (step === 5 && selectedFocus.length === 0) ||
              (step === 6 && (selectedHobbies.length === 0 || selectedStressors.length === 0)) ||
              (step === 7 && (!country || !city))
            }
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : step === 8 ? (
              t('onboardingSaveBtn')
            ) : (
              t('next')
            )}
            {step < 8 && <ChevronRight className="size-4" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
