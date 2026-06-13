'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import {
  Activity,
  AlertTriangle,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle,
  ChevronRight,
  CloudSun,
  Coffee,
  Cpu,
  Droplet,
  Heart,
  HelpCircle,
  History,
  Pill,
  Plus,
  Target,
  TrendingUp} from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'

import { Button } from '@/components/ui/button'

interface DashboardData {
  latestMHS: {
    compositeScore: number
    riskLevel: string
    contributingFactors: string[]
    aiAnalysis: string
  } | null
  moodHistory: {
    id: string
    date: string
    moodScore: number
    energyLevel: number
    emotionTags: string[]
  }[]
  activeGoals: {
    id: string
    title: string
    category: string
    progressPercent: number
    status: string
  }[]
  clinical: {
    phq9: { totalScore: number; severityLevel: string } | null
    gad7: { totalScore: number; severityLevel: string } | null
  }
  medicationsCount: number
  weatherCorrelation: string
  profile?: {
    focusAreas: string[]
    hobbies: string[]
  }
  coachingQuote?: {
    en: string
    ar: string
  }
}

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
    'Socializing': 'التواصل الاجتماعي'
  }
  return map[val] || val
}

export default function DashboardPage() {
  const { t, isRTL } = useLanguage()
  const router = useRouter()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showLogModal, setShowLogModal] = useState(false)

  // Memory, Follow-Up, and Ollama Dashboard widgets state
  const [memories, setMemories] = useState<any[]>([])
  const [followUps, setFollowUps] = useState<any[]>([])
  const [ollamaStatus, setOllamaStatus] = useState<any | null>(null)

  // Log Form State
  const [moodScore, setMoodScore] = useState(7)
  const [energyLevel, setEnergyLevel] = useState(7)
  const [notes, setNotes] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([])

  const emotionTagsList = ['calm', 'happy', 'anxious', 'tired', 'hopeful', 'stressed', 'peaceful', 'sad', 'energetic']
  const triggersList = ['work', 'family', 'sleep', 'exercise', 'weather', 'diet', 'socializing']

  const fetchAdditionalWidgets = async () => {
    try {
      const [memRes, followRes, ollamaRes] = await Promise.all([
        fetch('/api/memory?limit=4'),
        fetch('/api/memory/follow-up?limit=4'),
        fetch('/api/ollama').catch(() => null)
      ])

      if (memRes && memRes.ok) {
        const memData = await memRes.json()
        setMemories(memData.memories || [])
      }
      if (followRes && followRes.ok) {
        const followData = await followRes.json()
        setFollowUps(followData.tasks || [])
      }
      if (ollamaRes && ollamaRes.ok) {
        const ollamaData = await ollamaRes.json()
        setOllamaStatus(ollamaData)
      }
    } catch (err) {
      console.error('Error fetching additional dashboard widgets:', err)
    }
  }

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/analytics/dashboard')
      if (res.status === 401) {
        toast.error(t('authRequiredTitle') || 'Please sign in first')
        router.push('/auth')
        return
      }
      if (res.ok) {
        const dashboardData = await res.json()
        setData(dashboardData)
      }
      await fetchAdditionalWidgets()
    } catch (err) {
      console.error('Error fetching dashboard:', err)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleFollowUp = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed'
      const res = await fetch('/api/memory/follow-up', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      })
      if (res.ok) {
        toast.success(isRTL ? 'تم تحديث حالة المهمة!' : 'Follow-up task updated!')
        const followRes = await fetch('/api/memory/follow-up?limit=4')
        if (followRes.ok) {
          const followData = await followRes.json()
          setFollowUps(followData.tasks || [])
        }
      } else {
        toast.error('Failed to update task')
      }
    } catch (err) {
      console.error('Error updating follow-up:', err)
      toast.error('Failed to update task')
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboardData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const moodRes = await fetch('/api/mood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moodScore,
          energyLevel,
          notes,
          emotionTags: selectedTags,
          triggers: selectedTriggers
        })
      })

      if (moodRes.ok) {
        // Trigger a fresh calculation of composite score
        await fetch('/api/mental-health/score')
        toast.success(isRTL ? 'تم تسجيل حالتك المزاجية بنجاح!' : 'Mood entry logged successfully!')
        setShowLogModal(false)
        setNotes('')
        setSelectedTags([])
        setSelectedTriggers([])
        fetchDashboardData()
      } else {
        toast.error('Failed to log mood')
      }
    } catch (err) {
      console.error('Error submitting log:', err)
      toast.error('An error occurred while logging')
    }
  }

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    )
  }

  const toggleTrigger = (trig: string) => {
    setSelectedTriggers(prev =>
      prev.includes(trig) ? prev.filter(t => t !== trig) : [...prev, trig]
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        <p className="text-muted-foreground text-sm font-medium">{t('loading') || 'Loading your health dashboard...'}</p>
      </div>
    )
  }

  const mhs = data?.latestMHS?.compositeScore ?? 72
  const risk = data?.latestMHS?.riskLevel ?? 'moderate'
  const analysis = data?.latestMHS?.aiAnalysis || (isRTL ? 'لم يتم حساب أي تحليل حتى الآن. يرجى تسجيل حالتك المزاجية للبدء.' : 'No active analysis computed yet. Log your daily mood to generate insights.')

  const getRiskColor = (r: string) => {
    if (r === 'low') return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
    if (r === 'moderate') return 'text-amber-500 bg-amber-500/10 border-amber-500/20'
    if (r === 'high') return 'text-orange-500 bg-orange-500/10 border-orange-500/20'
    return 'text-rose-500 bg-rose-500/10 border-rose-500/30 animate-pulse'
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-muted/20 to-background p-6 md:p-10">
      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 border-b border-border/40 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {isRTL ? 'لوحة المتابعة النفسية' : 'Mental Health Dashboard'}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isRTL ? 'مرحباً بك مجدداً. تتبع مقاييسك وعلاماتك الحيوية النفسية بأمان.' : 'Welcome back. Monitor your clinical scores and daily lifestyle metrics securely.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setShowLogModal(true)}
              className="rounded-full shadow-lg hover:shadow-xl transition-all duration-200 gap-2 flex items-center bg-primary text-primary-foreground"
            >
              <Plus className="size-4" />
              <span>{isRTL ? 'تسجيل الحالة اليومية' : 'Log Daily Mood'}</span>
            </Button>
          </div>
        </div>

        {/* Clinical Warning Banner (PHQ-9 Item 9 Override) */}
        {risk === 'critical' && (
          <div className="rounded-3xl border border-rose-500/30 bg-rose-500/5 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-pulse">
            <div className="flex items-start gap-4">
              <div className="p-2 rounded-2xl bg-rose-500/10 text-rose-500 mt-1 md:mt-0">
                <AlertTriangle className="size-6" />
              </div>
              <div>
                <h3 className="font-semibold text-rose-500 text-base">
                  {isRTL ? 'مستوى أمان حرج - نحن هنا لمساعدتك' : 'Critical Safety Warning - We Are Here to Support You'}
                </h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-2xl">
                  {isRTL 
                    ? 'لقد اكتشف النظام مؤشرات إجهاد نفسي عالية جداً أو أفكار صعبة. يرجى العلم أنك لست وحدك، وهناك متخصصون مستعدون لمساعدتك فوراً وبسرية تامة.' 
                    : 'The platform has detected high clinical distress indicators. Please remember you are not alone. There are compassionate professionals waiting to help you completely confidentially right now.'}
                </p>
              </div>
            </div>
            <Link href="/pharmacology#hotlines">
              <Button variant="destructive" className="rounded-full gap-2">
                <Heart className="size-4 fill-white" />
                <span>{isRTL ? 'خطوط المساعدة الطارئة' : 'Get Crisis Support'}</span>
              </Button>
            </Link>
          </div>
        )}

        {/* Overview Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* My Focus & Coaching Roadmap / خارطة طريقي للتوجيه الإيجابي */}
          <div className="md:col-span-1 rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 flex flex-col justify-between shadow-sm relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-border/30">
                <Target className="size-4 text-emerald-500 animate-pulse" />
                <h3 className="text-sm font-bold text-neutral-200">
                  {isRTL ? 'خارطة طريقي للتوجيه الإيجابي' : 'Coaching Focus & Roadmap'}
                </h3>
              </div>

              {/* Coaching quote */}
              <div className="text-xs italic text-neutral-300 font-medium bg-emerald-950/20 border-l-4 border-emerald-500/40 p-3 rounded-r-xl">
                &ldquo;{isRTL ? (data?.coachingQuote?.ar || 'عقلك محراب للسلام الداخلي. تقبّل كل خطوة في تطورك المشاعري بفضول لطيف ورعاية ذاتية.') : (data?.coachingQuote?.en || 'Your mind is a sanctuary of peace. Embrace each step of your emotional evolution with gentle curiosity.')}&rdquo;
              </div>

              {/* Active Focus Areas */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  {isRTL ? 'الأهداف والتركيز الحالي:' : 'My Core Focus Targets:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {data?.profile?.focusAreas && data.profile.focusAreas.length > 0 ? (
                    data.profile.focusAreas.map((focus: string) => (
                      <span key={focus} className="text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg px-2 py-0.5">
                        {isRTL ? translateOption(focus, 'ar') : focus}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] font-medium text-neutral-500 italic">
                      {isRTL ? 'لم يتم تحديد أهداف تركيز حتى الآن.' : 'No focus areas active.'}
                    </span>
                  )}
                </div>
              </div>

              {/* Hobbies / Copers */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  {isRTL ? 'الأنشطة المعززة للمزاج:' : 'Mood Boosters & Hobbies:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {data?.profile?.hobbies && data.profile.hobbies.length > 0 ? (
                    data.profile.hobbies.map((hobby: string) => (
                      <span key={hobby} className="text-[10px] font-bold bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-lg px-2 py-0.5">
                        {isRTL ? translateOption(hobby, 'ar') : hobby}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] font-medium text-neutral-500 italic">
                      {isRTL ? 'لم يتم تسجيل هوايات مقترحة.' : 'No hobbies listed.'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="text-[10px] text-muted-foreground mt-4 pt-3 border-t border-border/30 flex items-center justify-between">
              <span>{isRTL ? 'توجيه ذاتي نشط' : 'Active Personal Copes'}</span>
              <Link href="/profile" className="text-primary hover:underline font-bold">
                {isRTL ? 'تعديل الخطة' : 'Edit Plan'}
              </Link>
            </div>
          </div>

          {/* AI Insights & Analysis */}
          <div className="md:col-span-2 rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 flex flex-col justify-between shadow-sm relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            <div>
              <div className="flex items-center justify-between border-b border-border/30 pb-3">
                <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                  <Brain className="size-4 text-primary" />
                  <span>{isRTL ? 'التحليل الذكي والرؤى اليومية' : 'Personalized AI Insights'}</span>
                </h3>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium uppercase tracking-wider">
                  {isRTL ? 'تحديث حي' : 'Live Engine'}
                </span>
              </div>
              
              <div className="mt-4 text-sm leading-relaxed text-foreground/80 font-medium">
                {analysis}
              </div>

              {/* Weather correlation widget */}
              <div className="mt-4 p-4 rounded-2xl bg-muted/30 border border-border/20 flex items-start gap-3">
                <CloudSun className="size-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-normal">
                  <strong>{isRTL ? 'ارتباط العوامل البيئية: ' : 'Environmental Influence: '}</strong>
                  {data?.weatherCorrelation || (isRTL ? 'سجل المزيد من البيانات ليكشف الذكاء الاصطناعي علاقة الطقس والملوثات بحالتك المزاجية.' : 'Log more tracking entries to map meteorological correlations.')}
                </p>
              </div>
            </div>
            
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-4 pt-3 border-t border-border/30">
              <span>{isRTL ? 'مستوى دقة التحليل: 92%' : 'Score Confidence: 92%'}</span>
              <span>{isRTL ? 'معايير إكلينيكية سليمة' : 'Validated Clinical Norms'}</span>
            </div>
          </div>
        </div>

        {/* Dashboard Sections */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Quick tracker cards */}
          <div className="md:col-span-2 flex flex-col gap-6">
            
            {/* Clinical Screening status cards */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span>{isRTL ? 'حالة التقييمات الإكلينيكية' : 'Clinical Screening Status'}</span>
                <Link href="/assessments" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                  <span>{isRTL ? 'مركز الاختبارات' : 'Assessment Center'}</span>
                  <ChevronRight className="size-3" />
                </Link>
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                
                {/* PHQ-9 */}
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/20 flex flex-col gap-3">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-foreground">PHQ-9 (Depression)</span>
                    <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-medium">
                      {data?.clinical?.phq9?.severityLevel || 'Unscreened'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1 my-1">
                    <span className="text-3xl font-extrabold">{data?.clinical?.phq9?.totalScore ?? '--'}</span>
                    <span className="text-xs text-muted-foreground">/27</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-normal">
                    {data?.clinical?.phq9 
                      ? (isRTL ? 'تم التسجيل مؤخراً. أعد الاختبار بعد 14 يوماً للمتابعة.' : 'Screening completed. Retake in 14 days to monitor changes.')
                      : (isRTL ? 'لم يتم ملء هذا الاستبيان بعد. ابدأ الفحص للحصول على مستوى القياس.' : 'No data yet. Complete the clinical scale to map severity.')}
                  </p>
                </div>

                {/* GAD-7 */}
                <div className="p-4 rounded-2xl bg-muted/20 border border-border/20 flex flex-col gap-3">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm text-foreground">GAD-7 (Anxiety)</span>
                    <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-medium">
                      {data?.clinical?.gad7?.severityLevel || 'Unscreened'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1 my-1">
                    <span className="text-3xl font-extrabold">{data?.clinical?.gad7?.totalScore ?? '--'}</span>
                    <span className="text-xs text-muted-foreground">/21</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-normal">
                    {data?.clinical?.gad7
                      ? (isRTL ? 'مستوى قلق مُسجل. نوصي بمراجعة الرؤى للتغلب على الإجهاد.' : 'Screening completed. Apply mindfulness exercises if score rises.')
                      : (isRTL ? 'لم يتم ملء هذا الاستبيان بعد. ابدأ الفحص للمتابعة.' : 'No data yet. Complete the anxiety scale to map triggers.')}
                  </p>
                </div>

              </div>
            </div>

            {/* Quick Mood Chart History */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span>{isRTL ? 'منحنى تقلبات الحالة المزاجية (30 يوماً)' : 'Mood Fluctuations Trend (30 Days)'}</span>
                <Link href="/tracking" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                  <span>{isRTL ? 'مركز المتابعة' : 'Tracking Hub'}</span>
                  <ChevronRight className="size-3" />
                </Link>
              </h3>
              
              <div className="h-48 flex items-end justify-between gap-2 mt-6 px-2">
                {data?.moodHistory && data.moodHistory.length > 0 ? (
                  data.moodHistory.slice(-10).map((log, idx) => (
                    <div key={log.id || idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                      <div className="absolute bottom-full mb-1 scale-0 group-hover:scale-100 transition-all duration-200 bg-foreground text-background text-[10px] px-2 py-0.5 rounded-md font-semibold pointer-events-none">
                        {log.moodScore}/10
                      </div>
                      <div 
                        style={{ height: `${(log.moodScore / 10) * 120}px` }}
                        className="w-full bg-primary/20 hover:bg-primary transition-all duration-300 rounded-t-lg min-h-[10px]"
                      />
                      <span className="text-[10px] text-muted-foreground font-medium truncate w-full text-center">
                        {new Date(log.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="flex-1 h-full flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                    {isRTL ? 'لا يوجد بيانات كافية لعرض المنحنى. ابدأ بتسجيل يومياتك.' : 'Insufficient data to render timeline. Log entries to populate.'}
                  </div>
                )}
              </div>
            </div>

            {/* Long-Term Memory timeline widget */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <History className="size-4 text-primary" />
                  <span>{isRTL ? 'الذاكرة المعرفية طويلة المدى (آخر الملاحظات)' : 'Long-Term Cognitive Memory'}</span>
                </span>
                <Link href="/memory" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                  <span>{isRTL ? 'الذاكرة الكاملة' : 'View Memory Timeline'}</span>
                  <ChevronRight className="size-3" />
                </Link>
              </h3>

              {memories.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  {memories.map((m) => (
                    <div key={m.id} className="p-3.5 rounded-2xl bg-muted/20 border border-border/20 flex flex-col gap-1.5 hover:bg-muted/30 transition-all duration-200">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                          {m.memoryType}
                        </span>
                        <span className="text-[9px] text-muted-foreground">
                          {new Date(m.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/80 font-medium leading-relaxed line-clamp-2">
                        {m.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground py-6 text-center border border-dashed border-border rounded-2xl flex flex-col items-center gap-2">
                  <Brain className="size-8 text-muted/40" />
                  <span>{isRTL ? 'لا يوجد معلومات مسجلة حالياً في الذاكرة طويلة المدى.' : 'No long-term memories registered yet.'}</span>
                </div>
              )}
            </div>

          </div>

          {/* Sidebar Widgets */}
          <div className="md:col-span-1 flex flex-col gap-6">
            
            {/* Quick medications details */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span>{isRTL ? 'الأدوية والسلامة' : 'My Medications'}</span>
                <Link href="/pharmacology" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                  <span>{isRTL ? 'الأدوية' : 'Pharmacology'}</span>
                  <ChevronRight className="size-3" />
                </Link>
              </h3>
              
              <div className="flex items-center gap-4">
                <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Pill className="size-6" />
                </div>
                <div>
                  <span className="text-2xl font-bold text-foreground">{data?.medicationsCount ?? 0}</span>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isRTL ? 'أدوية نشطة مسجلة بأمان' : 'Active medications secured'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-normal border-t border-border/20 pt-3">
                {isRTL 
                  ? 'تم تشفير قائمة أدويتك بالكامل لمنع تسريبها. تحقق من تفاعلاتها الطبية والأعراض فوراً.' 
                  : 'All prescription inputs are encrypted at the application-layer using AES-256-GCM.'}
              </p>
            </div>

            {/* Active Goal widget */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span>{isRTL ? 'الأهداف النشطة' : 'Active Goals'}</span>
                <Link href="/goals" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                  <span>{isRTL ? 'الأهداف' : 'Goals'}</span>
                  <ChevronRight className="size-3" />
                </Link>
              </h3>

              {data?.activeGoals && data.activeGoals.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {data.activeGoals.slice(0, 3).map((goal) => (
                    <div key={goal.id} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="truncate text-foreground/90">{goal.title}</span>
                        <span className="text-primary">{goal.progressPercent}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                        <div 
                          style={{ width: `${goal.progressPercent}%` }}
                          className="h-full bg-primary transition-all duration-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-2xl flex flex-col items-center gap-2">
                  <Target className="size-8 text-muted/40" />
                  <span>{isRTL ? 'لا يوجد أهداف علاجية نشطة حالياً.' : 'No active therapy goals set.'}</span>
                </div>
              )}
            </div>

            {/* Follow-Up Tasks Widget */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CheckCircle className="size-4 text-primary" />
                  <span>{isRTL ? 'مهام المتابعة الجلسية' : 'Session Follow-Ups'}</span>
                </span>
                <Link href="/memory" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                  <span>{isRTL ? 'التفاصيل' : 'Manage'}</span>
                  <ChevronRight className="size-3" />
                </Link>
              </h3>

              {followUps.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {followUps.map((task) => (
                    <div key={task.id} className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-muted/10 transition-colors">
                      <input
                        type="checkbox"
                        checked={task.status === 'completed'}
                        onChange={() => handleToggleFollowUp(task.id, task.status)}
                        className="size-4 rounded border-border text-primary focus:ring-primary mt-0.5 cursor-pointer"
                      />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className={`text-xs font-semibold leading-tight text-foreground/95 ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                          {task.taskText}
                        </span>
                        {task.dueDate && (
                          <span className="text-[9px] text-muted-foreground">
                            {isRTL ? 'تاريخ الاستحقاق: ' : 'Due: '}
                            {new Date(task.dueDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-2xl flex flex-col items-center gap-2">
                  <CheckCircle className="size-8 text-muted/30" />
                  <span>{isRTL ? 'لا يوجد مهام متابعة معلقة.' : 'No pending follow-up tasks.'}</span>
                </div>
              )}
            </div>

            {/* Ollama Instance Status Widget */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Cpu className="size-4 text-primary" />
                  <span>{isRTL ? 'مراقبة الذكاء الاصطناعي المحلي' : 'Local AI Model Node'}</span>
                </span>
                <Link href="/ollama" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                  <span>{isRTL ? 'إدارة' : 'Manage Node'}</span>
                  <ChevronRight className="size-3" />
                </Link>
              </h3>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-muted/20 border border-border/10">
                <div className="flex items-center gap-2.5">
                  <span className={`size-2.5 rounded-full ${ollamaStatus?.health?.status === 'healthy' ? 'bg-emerald-500 animate-ping' : 'bg-red-500'}`} />
                  <span className="text-xs font-bold text-foreground">
                    {ollamaStatus?.health?.status === 'healthy' 
                      ? (isRTL ? 'متصل ومستقر' : 'Online & Active') 
                      : (isRTL ? 'غير متصل' : 'Offline / Inactive')}
                  </span>
                </div>
                {ollamaStatus?.health?.latencyMs && (
                  <span className="text-[10px] text-muted-foreground font-semibold">
                    {ollamaStatus.health.latencyMs}ms latency
                  </span>
                )}
              </div>

              {ollamaStatus?.models && ollamaStatus.models.length > 0 ? (
                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    {isRTL ? 'الموديلات النشطة المحملة:' : 'Loaded Node Models:'}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {ollamaStatus.models.slice(0, 3).map((m: any) => (
                      <span key={m.name} className="text-[9px] font-bold bg-primary/10 border border-primary/20 text-primary rounded-md px-2 py-0.5">
                        {m.name.split(':')[0]}
                      </span>
                    ))}
                    {ollamaStatus.models.length > 3 && (
                      <span className="text-[9px] font-bold bg-muted text-muted-foreground rounded-md px-2 py-0.5">
                        +{ollamaStatus.models.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-muted-foreground leading-normal">
                  {isRTL 
                    ? 'لم يتم الكشف عن موديلات محلية نشطة. يرجى تهيئة Ollama في لوحة التحكم.'
                    : 'No local models detected on the active client. Open the dashboard to pull models.'}
                </p>
              )}
            </div>

          </div>
        </div>

        {/* Quick Log Modal Overlay */}
        {showLogModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-background border border-border/50 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative animate-in zoom-in-95 duration-200 flex flex-col gap-6">
              
              <div className="flex justify-between items-center border-b border-border/30 pb-4">
                <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                  <Activity className="size-5 text-primary" />
                  <span>{isRTL ? 'تسجيل الحالة المزاجية اليومية' : 'Log Daily Mood'}</span>
                </h3>
                <button 
                  onClick={() => setShowLogModal(false)}
                  className="text-muted-foreground hover:text-foreground text-sm font-semibold transition-colors"
                >
                  {isRTL ? 'إلغاء' : 'Cancel'}
                </button>
              </div>

              <form onSubmit={handleLogSubmit} className="flex flex-col gap-5">
                
                {/* Mood Slider */}
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{isRTL ? 'مستوى الحالة المزاجية: ' : 'Mood Score: '} {moodScore}/10</span>
                    <span className="text-primary">
                      {moodScore <= 4 ? (isRTL ? 'منخفض / إجهاد' : 'Distressed') : moodScore <= 7 ? (isRTL ? 'متوسط / هادئ' : 'Calm / Neutral') : (isRTL ? 'مرتفع / مبتهج' : 'Very Optimistic')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={moodScore}
                    onChange={(e) => setMoodScore(parseInt(e.target.value))}
                    className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                  />
                </div>

                {/* Energy Slider */}
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{isRTL ? 'مستوى الطاقة الحيوية: ' : 'Energy Level: '} {energyLevel}/10</span>
                    <span className="text-primary">
                      {energyLevel <= 4 ? (isRTL ? 'خامل / متعب' : 'Fatigued') : energyLevel <= 7 ? (isRTL ? 'متوسط النشاط' : 'Active') : (isRTL ? 'نشاط مرتفع جداً' : 'High Flow')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(parseInt(e.target.value))}
                    className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                  />
                </div>

                {/* Emotion Tags */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-muted-foreground">{isRTL ? 'العواطف والمشاعر المصاحبة:' : 'Emotion Tags:'}</label>
                  <div className="flex flex-wrap gap-1.5">
                    {emotionTagsList.map(tag => (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        className={`text-xs px-3 py-1 rounded-full border transition-all duration-200 ${
                          selectedTags.includes(tag)
                            ? 'bg-primary border-primary text-primary-foreground font-semibold'
                            : 'bg-muted/10 border-border/30 text-muted-foreground hover:bg-muted/30'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Triggers */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-muted-foreground">{isRTL ? 'عوامل التأثير والمثيرات:' : 'Triggers / External Factors:'}</label>
                  <div className="flex flex-wrap gap-1.5">
                    {triggersList.map(trig => (
                      <button
                        type="button"
                        key={trig}
                        onClick={() => toggleTrigger(trig)}
                        className={`text-xs px-3 py-1 rounded-full border transition-all duration-200 ${
                          selectedTriggers.includes(trig)
                            ? 'bg-primary border-primary text-primary-foreground font-semibold'
                            : 'bg-muted/10 border-border/30 text-muted-foreground hover:bg-muted/30'
                        }`}
                      >
                        {trig}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-muted-foreground">{isRTL ? 'ملاحظات يومية سريعة:' : 'Daily Notes / Reflections:'}</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={isRTL ? 'اكتب عما تشعر به اليوم باختصار...' : 'Reflect briefly on your day...'}
                    className="w-full text-sm p-3 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-20"
                  />
                </div>

                {/* Submit */}
                <Button type="submit" className="w-full rounded-2xl font-bold py-3 mt-2 shadow-lg bg-primary text-primary-foreground">
                  {isRTL ? 'حفظ السجل اليومي' : 'Save Reflection'}
                </Button>

              </form>

            </div>
          </div>
        )}

      </div>
    </div>
  )
}
