'use client'

import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Heart, Loader2, Smile, Globe, User, ShieldCheck } from 'lucide-react'

import { upsertUserProfile } from '@/lib/db/profile-actions'
import { useLanguage } from '@/lib/contexts/language-context'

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
    'Other Country': 'دولة أخرى'
  }
  return map[val] || val
}

export function OnboardingModal({
  userId,
  open,
  onOpenChange,
  onComplete
}: OnboardingModalProps) {
  const { t, language } = useLanguage()
  const [step, setStep] = useState(1)
  const [ageGroup, setAgeGroup] = useState('')
  const [gender, setGender] = useState('')
  const [selectedFocus, setSelectedFocus] = useState<string[]>([])
  const [selectedHobbies, setSelectedHobbies] = useState<string[]>([])
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
        longitude: null
      })
      onComplete()
    } catch (e: any) {
      setError(e.message || 'Failed to save profile details')
    } finally {
      setIsSaving(false)
    }
  }

  const handleNext = () => {
    if (step < 5) {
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
            {t('onboardingStep', { step })}
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Demographics */}
        {step === 1 && (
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

        {/* Step 2: Focus Areas */}
        {step === 2 && (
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
                        active
                          ? 'bg-emerald-500 border-emerald-500 text-neutral-950'
                          : 'border-neutral-700 bg-neutral-950'
                      }`}
                    >
                      {active && <Check className="size-3 stroke-[3px]" />}
                    </div>
                  </div>
                )}
              )}
            </div>
          </div>
        )}

        {/* Step 3: Hobbies */}
        {step === 3 && (
          <div className="mt-4 space-y-4">
            <Label className="text-sm font-semibold text-neutral-300">
              {t('onboardingHobbiesQuestion')}
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              {HOBBIES.map(hobby => {
                const active = selectedHobbies.includes(hobby)
                return (
                  <Button
                    key={hobby}
                    variant="outline"
                    type="button"
                    className={`text-xs w-full py-7 flex flex-col items-center justify-center gap-1.5 transition-all duration-300 rounded-lg border ${
                      active
                        ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)] scale-[1.02]'
                        : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700 hover:bg-neutral-900/60'
                    }`}
                    onClick={() => handleHobbyToggle(hobby)}
                  >
                    {active ? (
                      <Check className="size-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="size-1 rounded-full bg-neutral-600 group-hover:bg-neutral-400" />
                    )}
                    {translateOption(hobby, language)}
                  </Button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 4: Region */}
        {step === 4 && (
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

        {/* Step 5: Summary */}
        {step === 5 && (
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
              (step === 1 && (!ageGroup || !gender)) ||
              (step === 2 && selectedFocus.length === 0) ||
              (step === 3 && selectedHobbies.length === 0) ||
              (step === 4 && (!country || !city))
            }
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : step === 5 ? (
              t('onboardingSaveBtn')
            ) : (
              t('next')
            )}
            {step < 5 && <ChevronRight className="size-4" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
