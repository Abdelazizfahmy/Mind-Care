'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'

import {
  Activity,
  AlertTriangle,
  Apple,
  Calendar,
  CheckCircle,
  CloudSun,
  Coffee,
  Droplet,
  HelpCircle,
  History,
  Moon,
  Navigation,
  Plus,
  Search,
  Sparkles,
  Trash} from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'

import { Button } from '@/components/ui/button'

interface FoodItem {
  foodName: string
  caloriesKcal: number
  proteinGrams: number
  carbsGrams: number
  fatsGrams: number
  sugarGrams?: number
  sodiumMg?: number
  barcode?: string
  fdcId?: string
  source?: string
}

export default function TrackingHubPage() {
  const { t, isRTL } = useLanguage()
  const [activeSection, setActiveSection] = useState<'sleep' | 'activity' | 'nutrition' | 'stress' | 'environment'>('sleep')
  const [submitting, setSubmitting] = useState(false)

  // Geolocation & Auto-fetch state
  const [fetchingWeather, setFetchingWeather] = useState(false)

  // Autocomplete food search state
  const [foodQuery, setFoodQuery] = useState('')
  const [foodResults, setFoodResults] = useState<FoodItem[]>([])
  const [searchingFood, setSearchingFood] = useState(false)

  // 1. SLEEP FORM STATE
  const [sleepDuration, setSleepDuration] = useState('7.5')
  const [sleepQuality, setSleepQuality] = useState(7)
  const [sleepBedtime, setSleepBedtime] = useState('')
  const [sleepWakeTime, setSleepWakeTime] = useState('')
  const [sleepDreams, setSleepDreams] = useState('')
  const [sleepDisturbances, setSleepDisturbances] = useState<string[]>([])

  const disturbancesList = [
    { id: 'noise', name: isRTL ? 'ضوضاء بيئية' : 'Environmental Noise' },
    { id: 'light', name: isRTL ? 'إضاءة مزعجة' : 'Intrused Light' },
    { id: 'waking_up', name: isRTL ? 'استيقاظ متقطع' : 'Frequent Waking' },
    { id: 'nightmares', name: isRTL ? 'كوابيس / أحلام مزعجة' : 'Nightmares' },
    { id: 'temperature', name: isRTL ? 'حرارة غير مناسبة (برد/حر)' : 'Uncomfortable Temperature' }
  ]

  // 2. ACTIVITY FORM STATE
  const [activityType, setActivityType] = useState('Walking')
  const [activityDuration, setActivityDuration] = useState('30')
  const [activityIntensity, setActivityIntensity] = useState(5)
  const [activityMoodBefore, setActivityMoodBefore] = useState(6)
  const [activityMoodAfter, setActivityMoodAfter] = useState(8)

  // 3. NUTRITION FORM STATE
  const [nutritionFoodName, setNutritionFoodName] = useState('')
  const [nutritionCalories, setNutritionCalories] = useState('350')
  const [nutritionProtein, setNutritionProtein] = useState('10')
  const [nutritionCarbs, setNutritionCarbs] = useState('45')
  const [nutritionFats, setNutritionFats] = useState('5')
  const [nutritionSugar, setNutritionSugar] = useState('5')
  const [nutritionSodium, setNutritionSodium] = useState('200')
  const [nutritionMealQuality, setNutritionMealQuality] = useState(7)
  const [nutritionHydration, setNutritionHydration] = useState('1.5')
  const [nutritionCaffeine, setNutritionCaffeine] = useState('80')
  const [nutritionAlcohol, setNutritionAlcohol] = useState('0')
  const [nutritionNotes, setNutritionNotes] = useState('')

  // 4. STRESS FORM STATE
  const [stressorType, setStressorType] = useState('Work Deadline')
  const [stressSeverity, setStressSeverity] = useState(5)
  const [stressCoping, setStressCoping] = useState('')
  const [stressOutcome, setStressOutcome] = useState('')
  const [stressDuration, setStressDuration] = useState('60')
  const [stressNotes, setStressNotes] = useState('')

  // 5. ENVIRONMENT FORM STATE
  const [envWeather, setEnvWeather] = useState('Sunny')
  const [envTemp, setEnvTemp] = useState('25')
  const [envHumidity, setEnvHumidity] = useState('50')
  const [envAirQuality, setEnvAirQuality] = useState('15')
  const [envNoise, setEnvNoise] = useState('45')
  const [envCity, setEnvCity] = useState('Cairo, Egypt')
  const [envLightExposure, setEnvLightExposure] = useState('1.5')
  const [envSeasonalNotes, setEnvSeasonalNotes] = useState('')

  // Weather coordinate fetcher trigger
  const handleAutofetchWeather = () => {
    if (!navigator.geolocation) {
      toast.error(isRTL ? 'المتصفح لا يدعم تحديد الموقع الجغرافي' : 'Geolocation is not supported by your browser')
      return
    }

    setFetchingWeather(true)
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords
          const res = await fetch(`/api/environment/weather?lat=${latitude}&lng=${longitude}`)
          if (res.ok) {
            const data = await res.json()
            setEnvWeather(data.weatherCondition || 'Sunny')
            setEnvTemp(String(data.tempCelsius ?? '25'))
            setEnvHumidity(String(data.humidityPercent ?? '50'))
            setEnvAirQuality(String(data.airQualityPm25 ?? '15'))
            setEnvCity(data.locationCity || 'Cairo, Egypt')
            setEnvLightExposure(String(data.lightExposureHours ?? '1.5'))
            
            toast.success(
              isRTL 
                ? `تم جلب طقس وبيئة ${data.locationCity || 'موقعك الحقيقي'} بنجاح!` 
                : `Successfully synchronized environment variables for ${data.locationCity || 'your local city'}!`
            )
          } else {
            toast.error(isRTL ? 'فشل جلب بيانات الطقس من الخادم' : 'Failed to fetch weather logs from edge API')
          }
        } catch (err) {
          console.error(err)
          toast.error(isRTL ? 'حدث خطأ أثناء الاتصال بالخادم الجوي' : 'An error occurred during weather fetch')
        } finally {
          setFetchingWeather(false)
        }
      },
      (error) => {
        console.error(error)
        setFetchingWeather(false)
        toast.warning(
          isRTL 
            ? 'لم نتمكن من الوصول لموقعك الجغرافي. تم استخدام قيم القاهرة الافتراضية.' 
            : 'Access to geolocation denied. Egypt-Cairo fallback values loaded.'
        )
        // Fallback fetch with Cairo coords
        fallbackCairoWeather()
      }
    )
  }

  const fallbackCairoWeather = async () => {
    try {
      const res = await fetch('/api/environment/weather?lat=30.0444&lng=31.2357')
      if (res.ok) {
        const data = await res.json()
        setEnvWeather(data.weatherCondition)
        setEnvTemp(String(data.tempCelsius))
        setEnvHumidity(String(data.humidityPercent))
        setEnvAirQuality(String(data.airQualityPm25))
        setEnvCity(data.locationCity)
        setEnvLightExposure(String(data.lightExposureHours))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const searchFoodAPI = async () => {
    try {
      setSearchingFood(true)
      const res = await fetch(`/api/nutrition/search?q=${encodeURIComponent(foodQuery)}`)
      if (res.ok) {
        const data = await res.json()
        setFoodResults(data)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSearchingFood(false)
    }
  }

  // Food autocomplete search triggers
  useEffect(() => {
    if (!foodQuery) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFoodResults([])
      return
    }

    const timer = setTimeout(() => {
      searchFoodAPI()
    }, 400)

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foodQuery])

  const handleSelectFood = (item: FoodItem) => {
    setNutritionFoodName(item.foodName)
    setNutritionCalories(String(item.caloriesKcal))
    setNutritionProtein(String(item.proteinGrams))
    setNutritionCarbs(String(item.carbsGrams))
    setNutritionFats(String(item.fatsGrams))
    setFoodQuery('')
    setFoodResults([])
    toast.success(isRTL ? `تم إدخال ${item.foodName} وحساب مغذياته!` : `Auto-populated nutrition metrics for ${item.foodName}!`)
  }

  const toggleSleepDisturbance = (id: string) => {
    setSleepDisturbances(prev =>
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    )
  }

  // Handle Log Submissions
  const handleSubmitLog = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      let endpoint = ''
      let payload = {}

      if (activeSection === 'sleep') {
        endpoint = '/api/sleep'
        payload = {
          durationHours: sleepDuration,
          qualityRating: sleepQuality,
          bedtime: sleepBedtime || null,
          wakeTime: sleepWakeTime || null,
          dreams: sleepDreams,
          disturbances: sleepDisturbances
        }
      } else if (activeSection === 'activity') {
        endpoint = '/api/activity'
        payload = {
          activityType,
          durationMinutes: activityDuration,
          intensityLevel: activityIntensity,
          moodBefore: activityMoodBefore,
          moodAfter: activityMoodAfter
        }
      } else if (activeSection === 'nutrition') {
        endpoint = '/api/nutrition'
        payload = {
          foodName: nutritionFoodName || 'Balanced Meal',
          caloriesKcal: nutritionCalories,
          proteinGrams: nutritionProtein,
          carbsGrams: nutritionCarbs,
          fatsGrams: nutritionFats,
          sugarGrams: nutritionSugar,
          sodiumMg: nutritionSodium,
          mealQuality: nutritionMealQuality,
          hydrationLiters: nutritionHydration,
          caffeineIntakeMg: nutritionCaffeine,
          alcoholIntakeUnits: nutritionAlcohol,
          notes: nutritionNotes
        }
      } else if (activeSection === 'stress') {
        endpoint = '/api/stress'
        payload = {
          stressorType,
          severity: stressSeverity,
          copingResponse: stressCoping,
          outcome: stressOutcome,
          durationMinutes: stressDuration,
          notes: stressNotes
        }
      } else if (activeSection === 'environment') {
        endpoint = '/api/environment'
        payload = {
          weatherCondition: envWeather,
          tempCelsius: envTemp,
          humidityPercent: envHumidity,
          airQualityPm25: envAirQuality,
          noiseLevel: envNoise,
          locationCity: envCity,
          lightExposureHours: envLightExposure,
          seasonalNotes: envSeasonalNotes
        }
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        toast.success(
          isRTL
            ? 'تم حفظ سجل المتابعة اليومية للمؤشرات الحيوية بنجاح!'
            : 'Lifestyle variables logged successfully!'
        )
        
        // Reset specific fields
        if (activeSection === 'sleep') {
          setSleepDreams('')
          setSleepDisturbances([])
        } else if (activeSection === 'nutrition') {
          setNutritionFoodName('')
          setNutritionNotes('')
        } else if (activeSection === 'stress') {
          setStressCoping('')
          setStressOutcome('')
          setStressNotes('')
        }
      } else {
        const errData = await res.json()
        toast.error(errData.error || 'Failed to submit log entry')
      }
    } catch (err) {
      console.error(err)
      toast.error('An error occurred while logging')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-muted/20 to-background p-6 md:p-10">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        
        {/* Header */}
        <div className="border-b border-border/40 pb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <Activity className="size-8 text-primary" />
              <span>{isRTL ? 'مركز المتابعة اليومية للمؤشرات الحيوية' : 'Daily Tracking Hub'}</span>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isRTL 
                ? 'سجل أنماط حياتك اليومية كالنوم، والتغذية، والرياضة، والمثيرات البيئية لربطها بوضعك النفسي.' 
                : 'Monitor sleep patterns, active minutes, nutrition, and environmental parameters safely.'}
            </p>
          </div>

          {/* Quick Stats Banner */}
          <div className="flex items-center gap-4 self-start shrink-0">
            <Link href="/dashboard">
              <Button variant="outline" className="rounded-full text-xs font-semibold">
                {isRTL ? 'العودة للوحة التحكم' : 'Go to Dashboard'}
              </Button>
            </Link>
          </div>
        </div>

        {/* Vertical Fragments - Stream Navigation Toggles */}
        <div className="flex bg-muted/30 border border-border/20 rounded-full p-1 scrollbar-none overflow-x-auto gap-1">
          {[
            { id: 'sleep', name: isRTL ? 'النوم والأحلام' : 'Sleep & Dreams', icon: Moon },
            { id: 'activity', name: isRTL ? 'الرياضة والنشاط' : 'Activity & Fitness', icon: Activity },
            { id: 'nutrition', name: isRTL ? 'الغذاء والسعرات' : 'Nutrition & Hydration', icon: Apple },
            { id: 'stress', name: isRTL ? 'التوتر والضغوط' : 'Stress & Coping', icon: AlertTriangle },
            { id: 'environment', name: isRTL ? 'العوامل البيئية' : 'Environmental Factors', icon: CloudSun }
          ].map(sect => {
            const Icon = sect.icon
            return (
              <button
                key={sect.id}
                onClick={() => setActiveSection(sect.id as any)}
                className={`text-xs px-4 py-2 rounded-full font-medium transition-all flex items-center gap-2 shrink-0 ${
                  activeSection === sect.id 
                    ? 'bg-primary text-primary-foreground font-semibold shadow-sm' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="size-3.5" />
                <span>{sect.name}</span>
              </button>
            )
          })}
        </div>

        {/* Main Interactive Worksheets */}
        <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm relative">
          
          <form onSubmit={handleSubmitLog} className="flex flex-col gap-6">
            
            {/* 1. SLEEP WORKSHEET */}
            {activeSection === 'sleep' && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-300">
                <div className="border-b border-border/20 pb-3">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <Moon className="size-5 text-primary" />
                    <span>{isRTL ? 'مؤشرات جودة وعمق النوم' : 'Sleep Cycle & Dream Tracker'}</span>
                  </h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isRTL ? 'تؤثر فترات النوم المتقطع وجودتها بشكل حاسم ومباشر على المزاج والقدرة على التركيز اليومي.' : 'Filing precise sleep durations and disturbances helps AI map cognitive performance metrics.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Hours Duration */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'إجمالي عدد ساعات النوم اليومية:' : 'Sleep Duration (Hours):'}</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="24"
                      value={sleepDuration}
                      onChange={(e) => setSleepDuration(e.target.value)}
                      required
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Bedtime / Waketime */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'وقت الخلود للنوم:' : 'Bedtime:'}</label>
                      <input
                        type="time"
                        value={sleepBedtime}
                        onChange={(e) => setSleepBedtime(e.target.value)}
                        className="w-full text-sm px-3 py-2 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'وقت الاستيقاظ:' : 'Wake Time:'}</label>
                      <input
                        type="time"
                        value={sleepWakeTime}
                        onChange={(e) => setSleepWakeTime(e.target.value)}
                        className="w-full text-sm px-3 py-2 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  {/* Dreams reflection */}
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'تسجيل وتفاصيل الأحلام (الأهمية السلوكية):' : 'Dreams & Psychological Reflections:'}</label>
                    <textarea
                      value={sleepDreams}
                      onChange={(e) => setSleepDreams(e.target.value)}
                      placeholder={isRTL ? 'هل تتذكر أي رموز أو كوابيس أو أحلام حية اليوم؟ اكتبها باختصار...' : 'Reflect on vivid themes, symbols, or emotional weights from your dreams...'}
                      className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-20"
                    />
                  </div>

                  {/* Quality rating slider */}
                  <div className="flex flex-col gap-3 md:col-span-2 p-4 rounded-2xl bg-muted/10 border border-border/10">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{isRTL ? 'مستوى جودة النوم الكلي:' : 'Overall Sleep Quality Rating:'} {sleepQuality}/10</span>
                      <span className="text-primary font-bold">
                        {sleepQuality >= 8 ? (isRTL ? 'مريح وعميق للغاية' : 'Fully Restorative') : sleepQuality >= 5 ? (isRTL ? 'مقبول / عادي' : 'Light / Moderate') : (isRTL ? 'متقطع ومجهد' : 'Restless')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={sleepQuality}
                      onChange={(e) => setSleepQuality(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  {/* Sleep disturbances checklists */}
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'هل تعرضت لأي مضايقات أو مقاطعات أثناء دورة نومك؟' : 'Sleep Disturbances & Interruptions:'}</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {disturbancesList.map(dist => (
                        <button
                          type="button"
                          key={dist.id}
                          onClick={() => toggleSleepDisturbance(dist.id)}
                          className={`p-3.5 rounded-2xl border text-right sm:text-start transition-all flex items-center justify-between gap-3 ${
                            sleepDisturbances.includes(dist.id)
                              ? 'bg-primary/10 border-primary shadow-sm'
                              : 'bg-muted/10 border-border/30 hover:bg-muted/30'
                          }`}
                        >
                          <span className="text-xs font-medium text-foreground">{dist.name}</span>
                          <input
                            type="checkbox"
                            checked={sleepDisturbances.includes(dist.id)}
                            onChange={() => {}} // Controlled
                            className="size-3.5 accent-primary shrink-0"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* 2. ACTIVITY WORKSHEET */}
            {activeSection === 'activity' && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-300">
                <div className="border-b border-border/20 pb-3">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <Activity className="size-5 text-primary" />
                    <span>{isRTL ? 'النشاط البدني والتمارين الرياضية' : 'Physical Exercise & Fitness Log'}</span>
                  </h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isRTL ? 'إفراز الاندورفين يعيد معايرة الاستجابة للقلق تلقائياً. المتابعة توضح الفوائد بمرور الأيام.' : 'Cardiorespiratory workouts dynamically increase cognitive performance indices.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Activity Type */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'نوع التمرين البدني:' : 'Activity/Exercise Type:'}</label>
                    <input
                      type="text"
                      value={activityType}
                      onChange={(e) => setActivityType(e.target.value)}
                      required
                      placeholder={isRTL ? 'مثال: مشي سريع، هرولة، حديد، يوجا...' : 'e.g. Brisk Walking, Gym weight training, Yoga...'}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Duration */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'مدة النشاط بالدقائق:' : 'Duration (Minutes):'}</label>
                    <input
                      type="number"
                      value={activityDuration}
                      onChange={(e) => setActivityDuration(e.target.value)}
                      required
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Intensity slider */}
                  <div className="flex flex-col gap-3 md:col-span-2 p-4 rounded-2xl bg-muted/10 border border-border/10">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{isRTL ? 'مستوى شدة المجهود والجهد البدني:' : 'Workout Intensity Level:'} {activityIntensity}/10</span>
                      <span className="text-primary font-bold">
                        {activityIntensity >= 8 ? (isRTL ? 'مجهود شاق (جري/حديد مكثف)' : 'Anaerobic / Heavy HIIT') : activityIntensity >= 5 ? (isRTL ? 'معتدل (مشي سريع/كارديو خفيف)' : 'Aerobic Flow') : (isRTL ? 'منخفض (إطالة/استرخاء)' : 'Light Recovery')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={activityIntensity}
                      onChange={(e) => setActivityIntensity(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  {/* Mood Correlation before/after */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:col-span-2">
                    
                    <div className="p-4 rounded-2xl bg-muted/15 border border-border/10 flex flex-col gap-2">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>{isRTL ? 'الحالة المزاجية قبل التمرين:' : 'Mood Before Workout:'} {activityMoodBefore}/10</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={activityMoodBefore}
                        onChange={(e) => setActivityMoodBefore(parseInt(e.target.value))}
                        className="w-full h-1 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                      />
                    </div>

                    <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex flex-col gap-2">
                      <div className="flex justify-between text-xs font-semibold text-emerald-500">
                        <span>{isRTL ? 'الحالة المزاجية بعد التمرين:' : 'Mood After Workout:'} {activityMoodAfter}/10</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={activityMoodAfter}
                        onChange={(e) => setActivityMoodAfter(parseInt(e.target.value))}
                        className="w-full h-1 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                      />
                    </div>

                  </div>

                </div>
              </div>
            )}

            {/* 3. NUTRITION WORKSHEET */}
            {activeSection === 'nutrition' && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-300">
                <div className="border-b border-border/20 pb-3">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <Apple className="size-5 text-primary" />
                    <span>{isRTL ? 'الغذاء والسعرات ومستويات الترطيب' : 'Calorie Tracker & Hydration Worksheet'}</span>
                  </h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isRTL ? 'البكتيريا المعوية والأطعمة تؤثر على إنتاج النواقل العصبية (السيروتونين). تتبع الوجبات بدقة لتسريع الشفاء.' : 'Food variables significantly affect dopamine and gut microbiome stability.'}
                  </p>
                </div>

                {/* Calorie Autocomplete Search Box */}
                <div className="p-5 rounded-3xl bg-primary/5 border border-primary/20 flex flex-col gap-4 relative">
                  <div>
                    <label className="text-xs font-bold text-primary flex items-center gap-2">
                      <Sparkles className="size-4 animate-pulse" />
                      <span>{isRTL ? 'البحث الذكي في قاعدة البيانات الغذائية العربية والدولية' : 'Smart Food & Dishes Autocomplete Database'}</span>
                    </label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {isRTL ? 'اكتب اسم الطعام وسنقوم بحساب سعراته ومغذياته فوراً (يدعم المأكولات مثل الكشري، الطعمية، الكبسة، التمر، الشيش طاووق).' : 'Search USDA & OFF data dynamically. Mocks are tailored with Arab countries standard meals.'}
                    </p>
                  </div>

                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={foodQuery}
                      onChange={(e) => setFoodQuery(e.target.value)}
                      placeholder={isRTL ? 'ابحث عن طعام (مثل: كشري، تمر، قهوة، زبادي، تفاح...)' : 'Type a food description (e.g. Koshary, Kabsa, Dates, Greek Yogurt...)'}
                      className="w-full text-sm pl-10 pr-4 py-2.5 bg-background border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                    <Search className="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
                    {searchingFood && (
                      <div className="absolute right-3 animate-spin rounded-full size-4 border-2 border-primary border-t-transparent" />
                    )}
                  </div>

                  {/* Autocomplete list */}
                  {foodResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-50 bg-background border border-border mt-1.5 rounded-2xl shadow-2xl overflow-hidden divide-y divide-border max-h-60 overflow-y-auto">
                      {foodResults.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectFood(item)}
                          className="w-full text-right sm:text-start px-4 py-3 hover:bg-muted/40 transition-colors flex justify-between items-center text-xs"
                        >
                          <span className="font-semibold text-foreground">{item.foodName}</span>
                          <span className="text-[10px] text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full font-bold shrink-0">
                            {item.caloriesKcal} Kcal
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 border-t border-border/10 pt-4">
                  
                  {/* Manual Fields */}
                  <div className="flex flex-col gap-2 sm:col-span-2 md:col-span-3">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'اسم الوجبة الحالية:' : 'Log Food Name / Label:'}</label>
                    <input
                      type="text"
                      value={nutritionFoodName}
                      onChange={(e) => setNutritionFoodName(e.target.value)}
                      required
                      placeholder={isRTL ? 'الوجبة التي تناولتها...' : 'Factual name of food consumed...'}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'السعرات الحرارية (كيلو كالوري):' : 'Calories (Kcal):'}</label>
                    <input
                      type="number"
                      value={nutritionCalories}
                      onChange={(e) => setNutritionCalories(e.target.value)}
                      required
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'البروتين (جرام):' : 'Protein (g):'}</label>
                    <input
                      type="number"
                      value={nutritionProtein}
                      onChange={(e) => setNutritionProtein(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'الكربوهيدرات (جرام):' : 'Carbohydrates (g):'}</label>
                    <input
                      type="number"
                      value={nutritionCarbs}
                      onChange={(e) => setNutritionCarbs(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'الدهون الكلية (جرام):' : 'Total Fats (g):'}</label>
                    <input
                      type="number"
                      value={nutritionFats}
                      onChange={(e) => setNutritionFats(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Hydration */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                      <Droplet className="size-3.5 text-sky-500" />
                      <span>{isRTL ? 'ترطيب الجسم وتناول المياه (لتر):' : 'Water Intake (Liters):'}</span>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={nutritionHydration}
                      onChange={(e) => setNutritionHydration(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Caffeine */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                      <Coffee className="size-3.5 text-amber-600" />
                      <span>{isRTL ? 'نسبة الكافيين المستهلكة (ملغ):' : 'Caffeine Intake (Mg):'}</span>
                    </label>
                    <input
                      type="number"
                      value={nutritionCaffeine}
                      onChange={(e) => setNutritionCaffeine(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Meal quality rating */}
                  <div className="flex flex-col gap-3 sm:col-span-2 md:col-span-3 p-4 rounded-2xl bg-muted/10 border border-border/10">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{isRTL ? 'مستوى جودة الوجبة من الناحية الصحية:' : 'Meal Healthiness Quality Rating:'} {nutritionMealQuality}/10</span>
                      <span className="text-primary font-bold">
                        {nutritionMealQuality >= 8 ? (isRTL ? 'ألياف متكاملة / غذاء نقي' : 'High Nutrient Density') : nutritionMealQuality >= 5 ? (isRTL ? 'متوسط / متوازن' : 'Balanced / Mild') : (isRTL ? 'أطعمة مصنعة / سريعة' : 'Processed / Fast Food')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={nutritionMealQuality}
                      onChange={(e) => setNutritionMealQuality(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  {/* Notes */}
                  <div className="flex flex-col gap-2 sm:col-span-2 md:col-span-3">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'ملاحظات الوجبة:' : 'Nutrition Notes & Remarks:'}</label>
                    <textarea
                      value={nutritionNotes}
                      onChange={(e) => setNutritionNotes(e.target.value)}
                      placeholder={isRTL ? 'دون أي شعور بالثقل المعوي، أو استجابات حساسية أو عواطف مصاحبة لتناول الغذاء...' : 'Record post-meal digestive heaviness, allergic flareups, or emotional triggers...'}
                      className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-16"
                    />
                  </div>

                </div>
              </div>
            )}

            {/* 4. STRESS WORKSHEET */}
            {activeSection === 'stress' && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-300">
                <div className="border-b border-border/20 pb-3">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <AlertTriangle className="size-5 text-primary" />
                    <span>{isRTL ? 'متابعة الضغوط النفسية وعمليات التكيف' : 'Stressor Event & Coping Mechanism Tracker'}</span>
                  </h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isRTL ? 'رصد الضغوط فور حدوثها ومعاينة آليات التكيف (التنفس العقلاني/التجنب) يساعدك على ضبط استجابتك.' : 'Logging stress events enables tracking positive psychology adaptability indexes.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Stressor Type */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'نوع أو مصدر التوتر (المسبب):' : 'Stressor Source / Event:'}</label>
                    <input
                      type="text"
                      value={stressorType}
                      onChange={(e) => setStressorType(e.target.value)}
                      required
                      placeholder={isRTL ? 'مثال: خلاف عائلي، ضغط عمل، أفكار مستقبلية...' : 'e.g. Work deadline overflow, Family conflict, Social anxiety...'}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Duration */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'مدة استمرار حالة التوتر (بالدقائق):' : 'Distress Duration (Minutes):'}</label>
                    <input
                      type="number"
                      value={stressDuration}
                      onChange={(e) => setStressDuration(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Coping response */}
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'آلية التكيف التي استخدمتها للتهدئة:' : 'Coping Strategy Applied:'}</label>
                    <textarea
                      value={stressCoping}
                      onChange={(e) => setStressCoping(e.target.value)}
                      placeholder={isRTL ? 'كيف حاولت التهدئة؟ (مثال: تمرين التنفس العميق 4-7-8، المشي في الهواء، التجنب السلبي...)' : 'How did you handle it? (e.g. 4-7-8 Deep Breathing, Mindfulness grounding, Avoidant withdrawal...)'}
                      className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-20"
                    />
                  </div>

                  {/* Outcome */}
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'النتيجة ومدى فاعلية الآلية:' : 'Stressor Outcome / Resolution:'}</label>
                    <textarea
                      value={stressOutcome}
                      onChange={(e) => setStressOutcome(e.target.value)}
                      placeholder={isRTL ? 'هل شعرت بالهدوء فعلياً؟ (مثال: نعم انخفض القلق بنسبة كبيرة، لا استمر التوتر...)' : 'Did the situation resolve or did the distress persist? Explain brief outcomes...'}
                      className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-16"
                    />
                  </div>

                  {/* Severity slider */}
                  <div className="flex flex-col gap-3 md:col-span-2 p-4 rounded-2xl bg-muted/10 border border-border/10">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{isRTL ? 'مستوى شدة وحدة الضغط النفسي:' : 'Stressor Severity Distress Level:'} {stressSeverity}/10</span>
                      <span className="text-primary font-bold">
                        {stressSeverity >= 8 ? (isRTL ? 'شديد جداً / انهيار' : 'Panic / Overwhelming') : stressSeverity >= 5 ? (isRTL ? 'متوسط / مسيطر عليه' : 'Moderate Distress') : (isRTL ? 'خفيف وعابر' : 'Mild Discomfort')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={stressSeverity}
                      onChange={(e) => setStressSeverity(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                </div>
              </div>
            )}

            {/* 5. ENVIRONMENT WORKSHEET */}
            {activeSection === 'environment' && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-300">
                <div className="border-b border-border/20 pb-3">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <CloudSun className="size-5 text-primary" />
                    <span>{isRTL ? 'الظروف والمؤثرات البيئية المحيطة' : 'Environmental Variables Tracker'}</span>
                  </h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isRTL ? 'أثبتت الأبحاث أن شدة الحرارة، ونسب الملوثات PM2.5 والضوضاء المرتفعة تزيد بشكل حاد من ضربات القلب وهرمونات التوتر.' : 'AI uses atmospheric density and noise parameters to identify distress patterns.'}
                  </p>
                </div>

                {/* Premium Location Coordinate Autofetch Button */}
                <div className="p-4 rounded-3xl bg-primary/5 border border-primary/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-start gap-3 w-full sm:w-auto">
                    <div className="p-2 rounded-2xl bg-primary/10 text-primary mt-0.5 shrink-0">
                      <Navigation className="size-5" />
                    </div>
                    <div className="text-right sm:text-start">
                      <h4 className="text-xs font-bold text-foreground">{isRTL ? 'مزامنة الطقس والتلوث تلقائياً بموقعك الجغرافي' : 'Synchronize Weather & Air Quality Instantly'}</h4>
                      <p className="text-[9px] text-muted-foreground mt-0.5">
                        {isRTL 
                          ? 'بنقرة واحدة، سنقوم بجلب بيانات الحرارة، ونسبة الرطوبة، ومستوى ملوثات الغبار الدقيق PM2.5 من الأقمار الصناعية لبلدك.' 
                          : 'Fetches local meteorology metrics using HTML5 geolocation safely from open-access nodes.'}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={handleAutofetchWeather}
                    disabled={fetchingWeather}
                    className="rounded-full gap-2 shrink-0 bg-primary text-primary-foreground text-xs shadow-md font-semibold"
                  >
                    {fetchingWeather ? (
                      <div className="animate-spin rounded-full size-3 border-2 border-background border-t-transparent" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                    <span>{isRTL ? 'مزامنة الطقس الفورية' : 'Fetch Location Data'}</span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 border-t border-border/10 pt-4">
                  
                  {/* Weather City */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'المدينة / الدولة:' : 'Nearest City:'}</label>
                    <input
                      type="text"
                      value={envCity}
                      onChange={(e) => setEnvCity(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Temp */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'درجة الحرارة (مئوية):' : 'Temperature (°C):'}</label>
                    <input
                      type="number"
                      step="0.1"
                      value={envTemp}
                      onChange={(e) => setEnvTemp(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Humidity */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'نسبة الرطوبة (%):' : 'Relative Humidity (%):'}</label>
                    <input
                      type="number"
                      value={envHumidity}
                      onChange={(e) => setEnvHumidity(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Weather Condition Text */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'حالة الطقس العامة:' : 'Weather Condition:'}</label>
                    <input
                      type="text"
                      value={envWeather}
                      onChange={(e) => setEnvWeather(e.target.value)}
                      placeholder={isRTL ? 'مشمس، غائم، ممطر...' : 'Sunny, Rainy, Partly Cloudy...'}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* PM2.5 */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                      <span>{isRTL ? 'نسبة التلوث بغبار PM2.5 (ميكروغرام):' : 'Air Quality PM2.5 (µg/m³):'}</span>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={envAirQuality}
                      onChange={(e) => setEnvAirQuality(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Noise Level */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'متوسط الضوضاء المحيطة (ديسيبل):' : 'Ambient Noise Level (dB):'}</label>
                    <input
                      type="number"
                      value={envNoise}
                      onChange={(e) => setEnvNoise(e.target.value)}
                      placeholder="e.g. 45"
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Sun exposure */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'عدد ساعات التعرض لضوء الشمس:' : 'Sun Light Exposure (Hours):'}</label>
                    <input
                      type="number"
                      step="0.1"
                      value={envLightExposure}
                      onChange={(e) => setEnvLightExposure(e.target.value)}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Notes */}
                  <div className="flex flex-col gap-2 sm:col-span-2">
                    <label className="text-xs font-semibold text-foreground/80">{isRTL ? 'ملاحظات بيئية موسمية:' : 'Seasonal & Ambient Reflections:'}</label>
                    <input
                      type="text"
                      value={envSeasonalNotes}
                      onChange={(e) => setEnvSeasonalNotes(e.target.value)}
                      placeholder={isRTL ? 'تغير الفصول، عواصف ترابية، رياح خماسينية...' : 'e.g. Dust storm, seasonal shifts, spring pollens...'}
                      className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                </div>
              </div>
            )}

            {/* General Save Button */}
            <Button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl py-3.5 font-bold shadow-lg bg-primary text-primary-foreground mt-4"
            >
              {submitting 
                ? (isRTL ? 'جاري تشفير وتسجيل مؤشراتك في قاع البيانات...' : 'Saving metrics & recalculating...') 
                : (isRTL ? `حفظ ومزامنة سجل الـ${activeSection === 'sleep' ? 'النوم' : activeSection === 'activity' ? 'النشاط' : activeSection === 'nutrition' ? 'الغذاء' : activeSection === 'stress' ? 'التوتر' : 'بيئة الطقس'}` : 'Submit Log Entry')}
            </Button>

          </form>

        </div>

      </div>
    </div>
  )
}
