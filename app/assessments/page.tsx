'use client'

import React, { useEffect,useState } from 'react'
import Link from 'next/link'

import {
  AlertTriangle,
  Award,
  Brain,
  Calendar,
  CheckCircle,
  ChevronRight,
  ClipboardList,
  Heart,
  HelpCircle,
  History,
  Lock,
  RefreshCw,
  Sparkles,
  TrendingUp} from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'

import { Button } from '@/components/ui/button'

interface AssessmentLog {
  id: string
  assessmentType: string
  totalScore: number
  severityLevel: string
  administeredAt: string
  responses: any
}

export default function AssessmentsPage() {
  const { t, isRTL } = useLanguage()
  const [activeTab, setActiveTab] = useState<'clinical' | 'personality' | 'history'>('clinical')
  const [activeScale, setActiveScale] = useState<'PHQ9' | 'GAD7' | 'BIG5' | 'MBTI' | null>(null)
  
  // History logs
  const [clinicalLogs, setClinicalLogs] = useState<AssessmentLog[]>([])
  const [personalityLogs, setPersonalityLogs] = useState<AssessmentLog[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  // Questionnaire responses state
  const [responses, setResponses] = useState<Record<string, number | string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [scoreResult, setScoreResult] = useState<{ totalScore: number; severityLevel: string; suicidalIdeation?: boolean } | null>(null)

  // Question databases
  const phq9Questions = [
    { id: '1', text: isRTL ? '1. قلة اهتمام أو متعة في أداء الأشياء؟' : '1. Little interest or pleasure in doing things?' },
    { id: '2', text: isRTL ? '2. الشعور بالضيق، أو الاكتئاب، أو اليأس؟' : '2. Feeling down, depressed, or hopeless?' },
    { id: '3', text: isRTL ? '3. صعوبة النوم، أو الاستيقاظ المتكرر، أو كثرة النوم؟' : '3. Trouble falling or staying asleep, or sleeping too much?' },
    { id: '4', text: isRTL ? '4. الشعور بالتعب أو قلة الطاقة؟' : '4. Feeling tired or having little energy?' },
    { id: '5', text: isRTL ? '5. ضعف الشهية، أو الإفراط في تناول الطعام؟' : '5. Poor appetite or overeating?' },
    { id: '6', text: isRTL ? '6. الشعور بالسوء تجاه نفسك (الفشل، أو خيبة أمل لعائلتك)؟' : '6. Feeling bad about yourself — or that you are a failure?' },
    { id: '7', text: isRTL ? '7. صعوبة التركيز في القراءة أو مشاهدة التلفاز؟' : '7. Trouble concentrating on things, such as reading?' },
    { id: '8', text: isRTL ? '8. البطء الشديد في الحركة والكلام، أو التململ والنشاط الزائد؟' : '8. Moving or speaking so slowly that others have noticed?' },
    { id: '9', text: isRTL ? '9. أفكار بأنك ستكون أفضل حالاً لو كنت ميتاً، أو إيذاء نفسك؟' : '9. Thoughts that you would be better off dead, or of hurting yourself?' }
  ]

  const gad7Questions = [
    { id: '1', text: isRTL ? '1. الشعور بالعصبية، أو القلق، أو التوتر الشديد؟' : '1. Feeling nervous, anxious, or on edge?' },
    { id: '2', text: isRTL ? '2. عدم القدرة على التوقف عن القلق أو التحكم فيه؟' : '2. Not being able to stop or control worrying?' },
    { id: '3', text: isRTL ? '3. القلق الزائد عن الحد حول أمور مختلفة؟' : '3. Worrying too much about different things?' },
    { id: '4', text: isRTL ? '4. صعوبة الاسترخاء والهدوء؟' : '4. Trouble relaxing?' },
    { id: '5', text: isRTL ? '5. الضيق الشديد لدرجة تجعل من الصعب الجلوس ساكناً؟' : '5. Being so restless that it is hard to sit still?' },
    { id: '6', text: isRTL ? '6. سرعة الانفعال والغضب الشديد؟' : '6. Becoming easily annoyed or irritable?' },
    { id: '7', text: isRTL ? '7. الشعور بالخوف كأن شيئاً فظيعاً قد يحدث؟' : '7. Feeling afraid as if something awful might happen?' }
  ]

  const big5Questions = [
    { id: 'q1', text: isRTL ? '1. أنا شخص اجتماعي، مليء بالنشاط والحديث.' : '1. I am outgoing, sociable, and energetic.', trait: 'extraversion' },
    { id: 'q2', text: isRTL ? '2. أنا شخص أميل إلى انتقاد الآخرين أحياناً.' : '2. I tend to find fault with others.', trait: 'agreeableness' }, // reverse
    { id: 'q3', text: isRTL ? '3. أنا شخص أقوم بعملي بدقة متناهية ومنظم للغاية.' : '3. I do a thorough, highly organized job.', trait: 'conscientiousness' },
    { id: 'q4', text: isRTL ? '4. أنا شخص أصاب بالقلق والتوتر بسهولة.' : '4. I get depressed, blue, and anxious easily.', trait: 'neuroticism' },
    { id: 'q5', text: isRTL ? '5. أنا شخص أمتلك خيالاً واسعاً وأهتم بالفنون والأفكار الجديدة.' : '5. I have an active imagination and value artistic ideas.', trait: 'openness' }
  ]

  const mbtiQuestions = [
    { id: 'm1', text: isRTL ? '1. في المناسبات الاجتماعية، تفضل غالباً:' : '1. At social events, you usually prefer to:', options: [{ val: 'A', text: isRTL ? 'التفاعل بنشاط مع الكثيرين (E)' : 'Interact with many people (E)' }, { val: 'B', text: isRTL ? 'الحديث الهادئ مع عدد قليل (I)' : 'Have quiet chats with a few (I)' }] },
    { id: 'm2', text: isRTL ? '2. أنت شخص يميل إلى أن يكون:' : '2. You consider yourself more:', options: [{ val: 'A', text: isRTL ? 'واقعياً وعملياً بالحقائق (S)' : 'Realistic and practical (S)' }, { val: 'B', text: isRTL ? 'تخيلياً وحدسياً بالأفكار (N)' : 'Imaginative and intuitive (N)' }] },
    { id: 'm3', text: isRTL ? '3. عند اتخاذ قرار حاسم، فإنك تتبع:' : '3. When making a decision, you follow:', options: [{ val: 'A', text: isRTL ? 'المنطق والحجج العقلانية (T)' : 'Objective logic and facts (T)' }, { val: 'B', text: isRTL ? 'المشاعر والتعاطف مع الآخرين (F)' : 'Feelings and empathy (F)' }] },
    { id: 'm4', text: isRTL ? '4. تفضل أن تسير حياتك اليومية بأسلوب:' : '4. You prefer to live your daily life in a:' , options: [{ val: 'A', text: isRTL ? 'منظم ومخطط له مسبقاً (J)' : 'Planned and structured way (J)' }, { val: 'B', text: isRTL ? 'تلقائي ومرن للتغيرات (P)' : 'Spontaneous and adaptable way (P)' }] }
  ]

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true)
      const [clinRes, persRes] = await Promise.all([
        fetch('/api/assessments/clinical'),
        fetch('/api/assessments/personality')
      ])

      if (clinRes.ok) {
        const cLogs = await clinRes.json()
        setClinicalLogs(cLogs)
      }
      if (persRes.ok) {
        const pLogs = await persRes.json()
        setPersonalityLogs(pLogs)
      }
    } catch (err) {
      console.error('Error fetching history:', err)
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchHistory()
  }, [])

  const handleResponseChange = (qId: string, val: number | string) => {
    setResponses(prev => ({
      ...prev,
      [qId]: val
    }))
  }

  const checkRetakeLimit = (type: string) => {
    const logs = type === 'PHQ9' || type === 'GAD7' ? clinicalLogs : personalityLogs
    const matchingLogs = logs.filter(l => l.assessmentType === type)
    if (matchingLogs.length === 0) return false

    const latestDate = new Date(matchingLogs[0].administeredAt)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - latestDate.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    return diffDays < 7
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeScale) return

    const questionsList = activeScale === 'PHQ9' ? phq9Questions : activeScale === 'GAD7' ? gad7Questions : activeScale === 'BIG5' ? big5Questions : mbtiQuestions
    const unanswered = questionsList.some(q => responses[q.id] === undefined)

    if (unanswered) {
      toast.error(isRTL ? 'الرجاء الإجابة على جميع الأسئلة للمتابعة' : 'Please answer all questions to complete screening')
      return
    }

    try {
      setSubmitting(true)
      const isClinical = activeScale === 'PHQ9' || activeScale === 'GAD7'
      const endpoint = isClinical ? '/api/assessments/clinical' : '/api/assessments/personality'
      
      const payloadResponses = isClinical
        ? Object.entries(responses).map(([k, v]) => ({ questionId: k, score: Number(v) }))
        : responses

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessmentType: activeScale,
          responses: payloadResponses
        })
      })

      if (res.ok) {
        const data = await res.json()
        const isInformal = checkRetakeLimit(activeScale)
        
        toast.success(
          isInformal
            ? (isRTL ? 'تم التسجيل كاختبار تجريبي غير رسمي لتكرار الفحص!' : 'Logged as an informal trial due to close re-take interval!')
            : (isRTL ? 'تم ملء الاستبيان وتحديث نتائجك بنجاح!' : 'Screening completed and scores updated successfully!')
        )

        // Dynamically request MHS refresh
        await fetch('/api/mental-health/score')

        if (isClinical) {
          const score = data.assessment.totalScore
          const severity = data.assessment.severityLevel
          setScoreResult({
            totalScore: score,
            severityLevel: severity,
            suicidalIdeation: data.suicidalIdeation
          })
        } else {
          setScoreResult({
            totalScore: 100,
            severityLevel: data.resultSummary || 'Completed'
          })
        }

        setResponses({})
        fetchHistory()
      } else {
        toast.error('Failed to submit screening')
      }
    } catch (err) {
      console.error('Error submitting assessment:', err)
      toast.error('An error occurred during submission')
    } finally {
      setSubmitting(false)
    }
  }

  const getClinicalBadgeColor = (sev: string) => {
    const s = sev.toLowerCase()
    if (s.includes('severe') || s.includes('extremely')) return 'bg-rose-500/10 text-rose-500 border-rose-500/20'
    if (s.includes('moderate')) return 'bg-orange-500/10 text-orange-500 border-orange-500/20'
    if (s.includes('mild')) return 'bg-amber-500/10 text-amber-500 border-amber-500/20'
    return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-muted/20 to-background p-6 md:p-10">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        
        {/* Header */}
        <div className="border-b border-border/40 pb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <ClipboardList className="size-8 text-primary" />
              <span>{isRTL ? 'مركز التقييمات الإكلينيكية والشخصية' : 'Assessment Center'}</span>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isRTL 
                ? 'استبيانات تشخيصية معتمدة علمياً لقياس مستويات القلق والتوتر وتحديد أبعاد شخصيتك بأمان وسرية.' 
                : 'Clinically validated screening scales to measure distress, stress, and outline your personality traits.'}
            </p>
          </div>
          
          {/* Tab buttons */}
          <div className="flex bg-muted/40 border border-border/20 rounded-full p-1 self-start shrink-0">
            <button
              onClick={() => { setActiveTab('clinical'); setActiveScale(null); setScoreResult(null); }}
              className={`text-xs px-4 py-2 rounded-full font-medium transition-all ${
                activeTab === 'clinical' ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isRTL ? 'الفحص الإكلينيكي' : 'Clinical Screening'}
            </button>
            <button
              onClick={() => { setActiveTab('personality'); setActiveScale(null); setScoreResult(null); }}
              className={`text-xs px-4 py-2 rounded-full font-medium transition-all ${
                activeTab === 'personality' ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isRTL ? 'تحليل الشخصية' : 'Personality Profiling'}
            </button>
            <button
              onClick={() => { setActiveTab('history'); setActiveScale(null); setScoreResult(null); fetchHistory(); }}
              className={`text-xs px-4 py-2 rounded-full font-medium transition-all ${
                activeTab === 'history' ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isRTL ? 'سجل الفحوصات' : 'Screening History'}
            </button>
          </div>
        </div>

        {/* PHQ-9 Suicidal Ideation Warning Overlay */}
        {scoreResult?.suicidalIdeation && (
          <div className="rounded-3xl border border-rose-500/30 bg-rose-500/5 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-bounce">
            <div className="flex items-start gap-4">
              <div className="p-2 rounded-2xl bg-rose-500/10 text-rose-500 mt-1 md:mt-0">
                <AlertTriangle className="size-6" />
              </div>
              <div>
                <h3 className="font-semibold text-rose-500 text-base">
                  {isRTL ? 'مستوى أمان حرج - نحن هنا من أجلك' : 'Critical Distress Trigger - Immediate Support'}
                </h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-xl">
                  {isRTL 
                    ? 'لقد سجلت مؤشرات تشير إلى أفكار صعبة. يرجى التواصل فوراً مع خطوط الدعم النفسي الطارئة في بلدك، ونحن معك خطوة بخطوة.' 
                    : 'The screening results indicate elevated stress patterns. Please reach out immediately to emergency helper networks.'}
                </p>
              </div>
            </div>
            <Link href="/pharmacology#hotlines">
              <Button variant="destructive" className="rounded-full gap-2">
                <Heart className="size-4 fill-white" />
                <span>{isRTL ? 'أرقام الدعم العاجل' : 'Get Helpline Support'}</span>
              </Button>
            </Link>
          </div>
        )}

        {/* Main Tab Content */}
        {activeScale === null ? (
          
          // TAB 1 & 2 SELECTOR CARDS
          activeTab === 'history' ? (
            
            // HISTORY VIEW
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-6">
              <h2 className="font-bold text-base text-foreground border-b border-border/30 pb-3 flex items-center gap-2">
                <History className="size-5 text-primary" />
                <span>{isRTL ? 'سجل الفحوصات النفسية والسريرية المكتملة' : 'My Completed Screening Records'}</span>
              </h2>

              <div className="flex flex-col gap-4">
                {loadingHistory ? (
                  <p className="text-center py-6 text-xs text-muted-foreground">{isRTL ? 'جاري تحميل السجل النفسي...' : 'Loading history records...'}</p>
                ) : [...clinicalLogs, ...personalityLogs].length > 0 ? (
                  [...clinicalLogs, ...personalityLogs].map((log) => {
                    const isClinical = log.assessmentType === 'PHQ9' || log.assessmentType === 'GAD7'
                    const now = new Date()
                    const logDate = new Date(log.administeredAt)
                    const diffDays = Math.ceil(Math.abs(now.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24))
                    const isInformal = diffDays < 7 && logsBeforeThis(log.assessmentType, log.administeredAt, isClinical ? clinicalLogs : personalityLogs)

                    return (
                      <div key={log.id} className="p-4 rounded-2xl bg-muted/20 border border-border/10 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="text-sm font-semibold text-foreground">
                              {log.assessmentType === 'PHQ9' ? 'PHQ-9 (Depression)' : log.assessmentType === 'GAD7' ? 'GAD-7 (Anxiety)' : log.assessmentType === 'BIG5' ? 'Big Five Profile' : 'MBTI Personality Type'}
                            </strong>
                            {isInformal && (
                              <span className="text-[9px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-full font-medium">
                                {isRTL ? 'تجريبي غير رسمي' : 'Informal Trial'}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1.5 font-medium">
                            <Calendar className="size-3" />
                            {new Date(log.administeredAt).toLocaleString()}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-muted-foreground font-semibold">
                            {isClinical ? `${isRTL ? 'النتيجة: ' : 'Score: '} ${log.totalScore}` : ''}
                          </span>
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${getClinicalBadgeColor(log.severityLevel)}`}>
                            {log.severityLevel}
                          </span>
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-12 text-xs text-muted-foreground border border-dashed border-border rounded-3xl">
                    {isRTL ? 'لا يوجد استبيانات مكتملة بعد.' : 'No diagnostic records completed.'}
                  </div>
                )}
              </div>
            </div>

          ) : (
            
            // CARDS SELECTOR
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {activeTab === 'clinical' ? (
                <>
                  {/* PHQ-9 Card */}
                  <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col justify-between gap-5 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <div>
                      <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider">Clinical Scale</span>
                      <h3 className="text-xl font-bold text-foreground mt-3">PHQ-9 (Depression Scale)</h3>
                      <p className="text-muted-foreground text-xs leading-relaxed mt-2">
                        {isRTL 
                          ? 'استبيان تشخيصي مكون من 9 أسئلة لمراقبة مستوى وشدة الاكتئاب وفق المعايير الطبية المعتمدة.' 
                          : 'Standardized 9-question scale used by clinicians to assess severity of depressive symptoms.'}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between border-t border-border/10 pt-4 mt-1">
                      {checkRetakeLimit('PHQ9') && (
                        <span className="text-[10px] text-amber-500 font-semibold flex items-center gap-1">
                          <Lock className="size-3" />
                          <span>{isRTL ? 'معاد تكراره قريباً (تجريبي)' : 'Retaking soon (Informal)'}</span>
                        </span>
                      )}
                      <Button onClick={() => setActiveScale('PHQ9')} size="sm" className="rounded-full gap-1 ml-auto">
                        <span>{isRTL ? 'ابدأ الفحص' : 'Start Test'}</span>
                        <ChevronRight className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* GAD-7 Card */}
                  <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col justify-between gap-5 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <div>
                      <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider">Clinical Scale</span>
                      <h3 className="text-xl font-bold text-foreground mt-3">GAD-7 (Anxiety Scale)</h3>
                      <p className="text-muted-foreground text-xs leading-relaxed mt-2">
                        {isRTL 
                          ? 'مقياس إكلينيكي مكون من 7 أسئلة لتقييم مستويات القلق والتوتر العصبي العام بدقة.' 
                          : 'Highly validated 7-question clinical scale to screen and measure Generalized Anxiety Disorder.'}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between border-t border-border/10 pt-4 mt-1">
                      {checkRetakeLimit('GAD7') && (
                        <span className="text-[10px] text-amber-500 font-semibold flex items-center gap-1">
                          <Lock className="size-3" />
                          <span>{isRTL ? 'معاد تكراره قريباً (تجريبي)' : 'Retaking soon (Informal)'}</span>
                        </span>
                      )}
                      <Button onClick={() => setActiveScale('GAD7')} size="sm" className="rounded-full gap-1 ml-auto">
                        <span>{isRTL ? 'ابدأ الفحص' : 'Start Test'}</span>
                        <ChevronRight className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Big Five Card */}
                  <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col justify-between gap-5 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <div>
                      <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider">OCEAN Profile</span>
                      <h3 className="text-xl font-bold text-foreground mt-3">Big Five Personality</h3>
                      <p className="text-muted-foreground text-xs leading-relaxed mt-2">
                        {isRTL 
                          ? 'يقيس السمات الخمس الأساسية للشخصية: الانفتاح، والضمير، والانبساط، والتوافق، والعصابية.' 
                          : 'Map your core psychological dimensions: Openness, Conscientiousness, Extraversion, Agreeableness, and Neuroticism.'}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between border-t border-border/10 pt-4 mt-1">
                      <Button onClick={() => setActiveScale('BIG5')} size="sm" className="rounded-full gap-1 ml-auto">
                        <span>{isRTL ? 'ابدأ الاستبيان' : 'Start Profiling'}</span>
                        <ChevronRight className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* MBTI Card */}
                  <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col justify-between gap-5 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <div>
                      <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider">Jungian Indicator</span>
                      <h3 className="text-xl font-bold text-foreground mt-3">Jungian Type Indicator (MBTI)</h3>
                      <p className="text-muted-foreground text-xs leading-relaxed mt-2">
                        {isRTL 
                          ? 'مؤشر نمط الشخصية القائم على التناقضات الأربعة للحصول على نمط الـ 16 شخصية الشهير.' 
                          : 'Tally your introversion vs extraversion, logic vs feelings, to identify your 16 personality archetype.'}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between border-t border-border/10 pt-4 mt-1">
                      <Button onClick={() => setActiveScale('MBTI')} size="sm" className="rounded-full gap-1 ml-auto">
                        <span>{isRTL ? 'ابدأ الاستبيان' : 'Start Profiling'}</span>
                        <ChevronRight className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </>
              )}

            </div>
          )

        ) : (
          
          // QUESTIONNAIRE LAYOUT
          <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-6 relative">
            <div className="flex justify-between items-center border-b border-border/30 pb-4">
              <div>
                <h3 className="font-bold text-lg text-foreground">
                  {activeScale === 'PHQ9' && 'PHQ-9 (Depression Screening)'}
                  {activeScale === 'GAD7' && 'GAD-7 (Anxiety Screening)'}
                  {activeScale === 'BIG5' && 'Big Five Personality (OCEAN Profile)'}
                  {activeScale === 'MBTI' && 'Jungian Type Indicator Questionnaire'}
                </h3>
                {checkRetakeLimit(activeScale) && (
                  <p className="text-[10px] text-amber-500 font-semibold mt-1">
                    {isRTL ? '⚠️ هذا التكرار سريع (أقل من 7 أيام). سيتم حفظه كـ "استبيان تجريبي" في سجلات المتابعة.' : '⚠️ Quick re-take. This submission will be cached as an "Informal Trial".'}
                  </p>
                )}
              </div>
              <button
                onClick={() => { setActiveScale(null); setScoreResult(null); setResponses({}); }}
                className="text-xs text-muted-foreground hover:text-foreground font-semibold"
              >
                {isRTL ? 'العودة' : 'Back'}
              </button>
            </div>

            {scoreResult ? (
              // RESULT VIEW
              <div className="py-6 flex flex-col items-center justify-center gap-6 animate-in fade-in duration-300">
                <div className="size-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                  <CheckCircle className="size-10" />
                </div>
                <div className="text-center">
                  <h4 className="font-bold text-xl text-foreground">{isRTL ? 'اكتمل الفحص بنجاح!' : 'Screening Successfully Completed!'}</h4>
                  {activeScale === 'PHQ9' || activeScale === 'GAD7' ? (
                    <div className="mt-4 flex flex-col items-center gap-2">
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold text-primary">{scoreResult.totalScore}</span>
                        <span className="text-xs text-muted-foreground">/{activeScale === 'PHQ9' ? '27' : '21'}</span>
                      </div>
                      <span className={`text-xs px-3 py-1 rounded-full font-semibold border ${getClinicalBadgeColor(scoreResult.severityLevel)}`}>
                        {isRTL ? 'مستوى الشدة: ' : 'Severity Level: '}
                        {scoreResult.severityLevel}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-muted-foreground mt-2 max-w-md">
                      {scoreResult.severityLevel}
                    </p>
                  )}
                </div>

                <div className="flex gap-3 w-full max-w-sm mt-4">
                  <Button
                    onClick={() => { setActiveScale(null); setScoreResult(null); }}
                    className="flex-1 rounded-2xl py-3 font-semibold bg-primary text-primary-foreground"
                  >
                    {isRTL ? 'العودة للمركز' : 'Back to Center'}
                  </Button>
                  <Link href="/dashboard" className="flex-1">
                    <Button variant="outline" className="w-full rounded-2xl py-3 font-semibold">
                      {isRTL ? 'لوحة المتابعة' : 'Go to Dashboard'}
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              // QUESTIONS LIST FORM
              <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-6"
                aria-label={
                  activeScale === 'PHQ9'
                    ? (isRTL ? 'استبيان فحص الاكتئاب' : 'Depression Screening Form')
                    : activeScale === 'GAD7'
                    ? (isRTL ? 'استبيان فحص القلق' : 'Anxiety Screening Form')
                    : activeScale === 'BIG5'
                    ? (isRTL ? 'استبيان تحليل الشخصية الخمسة الكبار' : 'Big Five Personality Profiling Form')
                    : (isRTL ? 'استبيان مؤشر نمط الشخصية' : 'MBTI Personality Profiling Form')
                }
              >
                
                {/* 1. Likert scales (PHQ-9 and GAD-7) */}
                {(activeScale === 'PHQ9' || activeScale === 'GAD7') && (
                  <div className="flex flex-col gap-5">
                    {(activeScale === 'PHQ9' ? phq9Questions : gad7Questions).map((q) => (
                      <div key={q.id} className="p-4 rounded-2xl bg-muted/10 border border-border/10 flex flex-col gap-3">
                        <p className="text-sm font-semibold text-foreground/90">{q.text}</p>
                        <div className="grid grid-cols-4 gap-2 text-center text-xs">
                          {[
                            { val: 0, text: isRTL ? 'أبداً' : 'Not at all' },
                            { val: 1, text: isRTL ? 'لعدة أيام' : 'Several days' },
                            { val: 2, text: isRTL ? 'أكثر من نصف الأيام' : 'More than half' },
                            { val: 3, text: isRTL ? 'كل يوم تقريباً' : 'Nearly every day' }
                          ].map(opt => (
                            <button
                              type="button"
                              key={opt.val}
                              onClick={() => handleResponseChange(q.id, opt.val)}
                              className={`p-2.5 rounded-xl border transition-all duration-200 ${
                                responses[q.id] === opt.val
                                  ? 'bg-primary border-primary text-primary-foreground font-semibold shadow-sm'
                                  : 'bg-muted/20 border-border/30 text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <span>{opt.val}</span>
                              <span className="block text-[10px] mt-0.5 opacity-90 leading-tight">{opt.text}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. Big Five OCEAN (Likert 1-5) */}
                {activeScale === 'BIG5' && (
                  <div className="flex flex-col gap-5">
                    {big5Questions.map((q) => (
                      <div key={q.id} className="p-4 rounded-2xl bg-muted/10 border border-border/10 flex flex-col gap-3">
                        <p className="text-sm font-semibold text-foreground/90">{q.text}</p>
                        <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                          {[
                            { val: 1, text: isRTL ? 'أعارض بشدة' : 'Disagree strongly' },
                            { val: 2, text: isRTL ? 'أعارض قليلاً' : 'Disagree a little' },
                            { val: 3, text: isRTL ? 'محايد' : 'Neutral' },
                            { val: 4, text: isRTL ? 'أوافق قليلاً' : 'Agree a little' },
                            { val: 5, text: isRTL ? 'أوافق بشدة' : 'Agree strongly' }
                          ].map(opt => (
                            <button
                              type="button"
                              key={opt.val}
                              onClick={() => handleResponseChange(q.id, opt.val)}
                              className={`p-2 rounded-xl border transition-all duration-200 ${
                                responses[q.id] === opt.val
                                  ? 'bg-primary border-primary text-primary-foreground font-semibold shadow-sm'
                                  : 'bg-muted/20 border-border/30 text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <span>{opt.val}</span>
                              <span className="block text-[8px] mt-0.5 leading-tight">{opt.text}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. MBTI Forced choice */}
                {activeScale === 'MBTI' && (
                  <div className="flex flex-col gap-5">
                    {mbtiQuestions.map((q) => (
                      <div key={q.id} className="p-4 rounded-2xl bg-muted/10 border border-border/10 flex flex-col gap-3">
                        <p className="text-sm font-semibold text-foreground/90">{q.text}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left text-xs">
                          {q.options.map(opt => (
                            <button
                              type="button"
                              key={opt.val}
                              onClick={() => handleResponseChange(q.id, opt.val)}
                              className={`p-3 rounded-xl border transition-all duration-200 ${
                                responses[q.id] === opt.val
                                  ? 'bg-primary border-primary text-primary-foreground font-semibold shadow-sm'
                                  : 'bg-muted/20 border-border/30 text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              {opt.text}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl py-3.5 font-bold shadow-lg bg-primary text-primary-foreground mt-2"
                >
                  {submitting 
                    ? (isRTL ? 'جاري حساب النتائج وتحديث المتابعة المركبة...' : 'Submitting & recalculating MHS...') 
                    : (isRTL ? 'إرسال التقييم وحفظ النتائج' : 'Submit & Calc Assessment')}
                </Button>

              </form>
            )}

          </div>
        )}

      </div>
    </div>
  )
}

function logsBeforeThis(type: string, date: string, logs: AssessmentLog[]) {
  const currentLogs = logs.filter(l => l.assessmentType === type)
  const idx = currentLogs.findIndex(l => l.administeredAt === date)
  return idx < currentLogs.length - 1
}
