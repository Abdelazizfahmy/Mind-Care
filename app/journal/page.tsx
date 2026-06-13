'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'

import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Calendar,
  Frown,
  HelpCircle,
  History,
  Info,
  Plus,
  Smile,
  TrendingDown} from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'

import { Button } from '@/components/ui/button'

interface ThoughtRecord {
  id: string
  situation: string
  automaticThought: string
  emotion: string
  emotionIntensity: number
  cognitiveDistortion: string | null
  rationalResponse: string
  newEmotionIntensity: number
  date: string
}

export default function JournalPage() {
  const { t, isRTL } = useLanguage()
  const [records, setRecords] = useState<ThoughtRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<'log' | 'history' | 'guide'>('log')

  // Form State
  const [situation, setSituation] = useState('')
  const [automaticThought, setAutomaticThought] = useState('')
  const [emotion, setEmotion] = useState('')
  const [emotionIntensity, setEmotionIntensity] = useState(7)
  const [selectedDistortions, setSelectedDistortions] = useState<string[]>([])
  const [rationalResponse, setRationalResponse] = useState('')
  const [newEmotionIntensity, setNewEmotionIntensity] = useState(4)

  const distortionsList = [
    {
      id: 'all_or_nothing',
      name: isRTL ? 'التفكير الثنائي (يا أبيض يا أسود)' : 'All-or-Nothing Thinking',
      desc: isRTL ? 'رؤية الأمور في فئتين فقط دون درجات رمادية (مثل: إن لم أكن ممتازاً، فقد فشلت بالكامل).' : 'Viewing things in black-and-white categories. If you fall short of perfect, you see yourself as a total failure.'
    },
    {
      id: 'catastrophizing',
      name: isRTL ? 'تضخيم الأمور وتوقع الكارثة' : 'Catastrophizing',
      desc: isRTL ? 'المبالغة في تقدير احتمالية حدوث أسوأ سيناريو ممكن وتكبير حجم المشاكل.' : 'Exaggerating the importance of problems or minimizing the likelihood of things going well.'
    },
    {
      id: 'mind_reading',
      name: isRTL ? 'افتراض قراءة الأفكار' : 'Mind Reading',
      desc: isRTL ? 'الافتراض الجازم بأنك تعرف ما يفكر فيه الآخرون تجاهك دون أدلة حقيقية.' : 'Arbitrarily concluding that someone is reacting negatively to you, without bothering to check it out.'
    },
    {
      id: 'emotional_reasoning',
      name: isRTL ? 'الاستنتاج العاطفي المضلل' : 'Emotional Reasoning',
      desc: isRTL ? 'اعتقاد أن مشاعرك السلبية تعكس الحقيقة المطلقة (مثال: أشعر بالذنب، إذن أنا شخص سيئ فعلاً).' : 'Assuming that your negative emotions necessarily reflect the way things really are.'
    },
    {
      id: 'overgeneralization',
      name: isRTL ? 'التعميم الزائد المطلق' : 'Overgeneralization',
      desc: isRTL ? 'اعتبار حدث سلبي واحد بمثابة نمط مستمر وهزيمة نهائية لا تنتهي.' : 'Viewing a single negative event as a never-ending pattern of defeat.'
    },
    {
      id: 'personalization',
      name: isRTL ? 'الشخصنة وإلقاء اللوم' : 'Personalization',
      desc: isRTL ? 'تحميل نفسك المسؤولية الكاملة عن أحداث خارجة عن إرادتك بالكامل.' : 'Holding yourself personally responsible for an event that isn\'t entirely under your control.'
    },
    {
      id: 'should_statements',
      name: isRTL ? 'عبارات الإلزام الصارمة (يجب/ينبغي)' : 'Should Statements',
      desc: isRTL ? 'جلد الذات أو لوم الآخرين بقواعد حديدية صارمة تؤدي فقط للشعور بالذنب والغضب.' : 'Trying to motivate yourself or others with "shoulds" and "shouldn\'ts", leading to guilt and frustration.'
    },
    {
      id: 'labeling',
      name: isRTL ? 'إطلاق الأحكام والملصقات السلبية' : 'Labeling & Mislabeling',
      desc: isRTL ? 'توجيه شتائم أو أوصاف سلبية عامة لنفسك بدلاً من نقد سلوك معين (مثل: أنا فاشل بدلاً من أخطأت).' : 'An extreme form of overgeneralization. Instead of describing your error, you attach a negative label to yourself.'
    }
  ]

  const fetchThoughtRecords = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/thought-records')
      if (res.ok) {
        const data = await res.json()
        setRecords(data)
      }
    } catch (err) {
      console.error('Error fetching thought records:', err)
      toast.error(isRTL ? 'فشل تحميل سجل الأفكار النفسية' : 'Failed to fetch thought records')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchThoughtRecords()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDistortionToggle = (id: string) => {
    setSelectedDistortions(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!situation || !automaticThought || !emotion || !rationalResponse) {
      toast.error(isRTL ? 'الرجاء ملء جميع الحقول المطلوبة للمتابعة السلوكية' : 'Please fill all required CBT guided fields')
      return
    }

    try {
      setSubmitting(true)
      const res = await fetch('/api/thought-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          situation,
          automaticThought,
          emotion,
          emotionIntensity,
          cognitiveDistortion: selectedDistortions.join(', '),
          rationalResponse,
          newEmotionIntensity
        })
      })

      if (res.ok) {
        toast.success(
          isRTL 
            ? 'تم حفظ المذكرات السلوكية وإعادة حساب المؤشر النفسي المركب!' 
            : 'CBT thought log recorded successfully! MHS score recalculated.'
        )
        // Reset form
        setSituation('')
        setAutomaticThought('')
        setEmotion('')
        setEmotionIntensity(7)
        setSelectedDistortions([])
        setRationalResponse('')
        setNewEmotionIntensity(4)
        
        // Refresh scoring engine score silently
        await fetch('/api/mental-health/score')
        
        fetchThoughtRecords()
        setActiveTab('history')
      } else {
        toast.error('Failed to submit thought record')
      }
    } catch (err) {
      console.error('Error submitting thought record:', err)
      toast.error('An error occurred during submission')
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
              <BookOpen className="size-8 text-primary" />
              <span>{isRTL ? 'مذكرات العلاج المعرفي السلوكي (CBT)' : 'CBT Thought Journal'}</span>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isRTL 
                ? 'أعد هيكلة أفكارك السلبية. رصد التشوهات الإدراكية وواجهها بالأدلة العقلانية لتحسين صحتك النفسية.' 
                : 'Structure your reflections. Pinpoint cognitive distortions, challenge automatic thoughts, and ease distress.'}
            </p>
          </div>
          
          {/* Tabs Selector */}
          <div className="flex bg-muted/40 border border-border/20 rounded-full p-1 self-start shrink-0">
            <button
              onClick={() => setActiveTab('log')}
              className={`text-xs px-4 py-2 rounded-full font-medium transition-all ${
                activeTab === 'log' ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isRTL ? 'سجل فكرة جديدة' : 'Log Thought'}
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`text-xs px-4 py-2 rounded-full font-medium transition-all ${
                activeTab === 'history' ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isRTL ? 'سجل المذكرات السلوكية' : 'Journal History'}
            </button>
            <button
              onClick={() => setActiveTab('guide')}
              className={`text-xs px-4 py-2 rounded-full font-medium transition-all ${
                activeTab === 'guide' ? 'bg-primary text-primary-foreground font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isRTL ? 'دليل التشوهات النفسية' : 'Distortions Guide'}
            </button>
          </div>
        </div>

        {/* Tab content log */}
        {activeTab === 'log' && (
          <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-6 relative">
            
            <div className="border-b border-border/20 pb-4">
              <h2 className="font-bold text-base text-foreground flex items-center gap-2">
                <BrainCircuit className="size-5 text-primary" />
                <span>{isRTL ? 'تمرين فحص وإعادة بناء الأفكار (نموذج 5 أعمدة ممتد)' : 'Thought Reconstruction Guided Worksheet'}</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL 
                  ? 'هذا التمرين مصمم لمساعدتك على فك الارتباط التلقائي بين الموقف الصعب وتضخيم الاستجابة الانفعالية الحادة.' 
                  : 'Write down a stressful event, identify automatic assumptions, highlight thinking biases, and craft rational views.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              
              {/* Columns Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Column 1: The Situation */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                    <span>{isRTL ? '1. الموقف الحقيقي المحدد' : '1. The Actual Situation'}</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    value={situation}
                    onChange={(e) => setSituation(e.target.value)}
                    required
                    placeholder={isRTL ? 'ماذا حدث بالضبط؟ (مثال: أرسلت بريداً لمديري ولم يرد عليّ طوال اليوم...)' : 'What specifically happened? (e.g. My boss did not reply to my email all afternoon...)'}
                    className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-24"
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {isRTL ? 'صف الحقائق الموضوعية فقط دون إطلاق أي استنتاجات سريعة.' : 'Describe factual triggers objectively. Keep assumptions out of this box.'}
                  </span>
                </div>

                {/* Column 2: Automatic Thought */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                    <span>{isRTL ? '2. الفكرة التلقائية السلبية' : '2. The Negative Automatic Thought'}</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    value={automaticThought}
                    onChange={(e) => setAutomaticThought(e.target.value)}
                    required
                    placeholder={isRTL ? 'ما هو أسوأ شيء أخبرك به عقلك فوراً؟ (مثال: سيفصلني من العمل بالتأكيد، هو يكرهني!)' : 'What is the immediate worst-case thought running in your mind? (e.g. He is going to fire me, I am terrible at my job!)'}
                    className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-24"
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {isRTL ? 'اكتب الأفكار الكامنة والافتراضات اللاواعية التي ظهرت تلقائياً.' : 'Extract implicit core worries or catastrophic self-talk here.'}
                  </span>
                </div>

                {/* Column 3: Initial Emotion & Intensity */}
                <div className="flex flex-col gap-4 p-4 rounded-2xl bg-muted/10 border border-border/10">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                      <span>{isRTL ? '3. طبيعة العاطفة المصاحبة' : '3. Accompanying Emotion'}</span>
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={emotion}
                      onChange={(e) => setEmotion(e.target.value)}
                      required
                      placeholder={isRTL ? 'مثال: خوف حاد، قلق، حزن، غضب...' : 'e.g. Sharp panic, worthlessness, anger, anxiety...'}
                      className="w-full text-sm px-4 py-2.5 bg-background border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{isRTL ? 'شدة العاطفة المبدئية: ' : 'Initial Emotion Intensity: '} {emotionIntensity}/10</span>
                      <span className="text-rose-500">
                        {emotionIntensity >= 8 ? (isRTL ? 'حاد جداً' : 'Extremely Intense') : emotionIntensity >= 5 ? (isRTL ? 'متوسط' : 'Moderate') : (isRTL ? 'خفيف' : 'Mild')}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={emotionIntensity}
                      onChange={(e) => setEmotionIntensity(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                    />
                  </div>
                </div>

                {/* Column 4: Rational Response */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-foreground/80 flex items-center gap-1">
                    <span>{isRTL ? '4. الرد العقلاني البديل بالأدلة والمنطق' : '4. The Rational Alternative View'}</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    value={rationalResponse}
                    onChange={(e) => setRationalResponse(e.target.value)}
                    required
                    placeholder={isRTL ? 'تحدّ الفكرة التلقائية بالحقائق (مثال: مديري مشغول للغاية اليوم، ولديه اجتماع إداري كبير. ولم ينتقد عملي سابقاً).' : 'Challenge automatic assumptions with objective reality (e.g. He is extremely busy today in the executive board meeting. He praised my task last week.)'}
                    className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary resize-none h-24"
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {isRTL ? 'اكتب تفسيراً عقلانياً بديلاً مبنياً على أدلة واقعية ملموسة.' : 'Formulate a balanced, fact-based interpretation that dissolves extreme biases.'}
                  </span>
                </div>

              </div>

              {/* Cognitive Distortions Checklist */}
              <div className="flex flex-col gap-3 border-t border-border/20 pt-5">
                <div>
                  <label className="text-xs font-bold text-foreground/80 flex items-center gap-2">
                    <BrainCircuit className="size-4 text-primary" />
                    <span>{isRTL ? 'حدد التشوهات المعرفية المصاحبة للفكرة (اختر ما تشعر بوجوده)' : 'Identify Cognitive Distortions'}</span>
                  </label>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isRTL ? 'التشوهات المعرفية هي خدع عقلية غير واعية تضخم مشاعر القلق والاكتئاب دون مبرر حقيقي.' : 'Biases and systematic errors in information processing that amplify negative emotional distress.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  {distortionsList.map(dist => (
                    <button
                      type="button"
                      key={dist.id}
                      onClick={() => handleDistortionToggle(dist.id)}
                      className={`p-3 rounded-2xl border text-right sm:text-start transition-all duration-200 flex flex-col gap-1.5 ${
                        selectedDistortions.includes(dist.id)
                          ? 'bg-primary/10 border-primary shadow-sm'
                          : 'bg-muted/10 border-border/30 hover:bg-muted/30'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold text-foreground">{dist.name}</span>
                        <input
                          type="checkbox"
                          checked={selectedDistortions.includes(dist.id)}
                          onChange={() => {}} // Controlled by button
                          className="size-3.5 accent-primary shrink-0"
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground leading-normal">{dist.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Re-evaluation Column (New Intensity Slider) */}
              <div className="border-t border-border/20 pt-5 flex flex-col gap-4 max-w-xl mx-auto w-full p-5 rounded-3xl bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-2xl bg-primary/10 text-primary">
                    <TrendingDown className="size-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      {isRTL ? '5. إعادة تقييم المشاعر بعد الرد البديل' : '5. Emotional Re-evaluation Intensity'}
                    </h3>
                    <p className="text-[10px] text-muted-foreground">
                      {isRTL ? 'قم بتقدير شدة انفعالك الآن بعد تفنيد الفكرة السلبية بالحقائق العقلية.' : 'Evaluate the distress level of your negative emotion after challenging it.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 mt-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{isRTL ? 'الشدة الجديدة للـعاطفة: ' : 'New Distress Level: '} {newEmotionIntensity}/10</span>
                    <span className="text-primary font-bold">
                      {newEmotionIntensity <= 3 ? (isRTL ? 'انحسار حاد (نجاح)' : 'Major Ease') : newEmotionIntensity <= 6 ? (isRTL ? 'تحسن خفيف' : 'Partial Relief') : (isRTL ? 'لم يتغير كثيراً' : 'Persistent')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={newEmotionIntensity}
                    onChange={(e) => setNewEmotionIntensity(parseInt(e.target.value))}
                    className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                  />
                </div>
              </div>

              {/* Submit Action */}
              <Button
                type="submit"
                disabled={submitting}
                className="w-full rounded-2xl py-3.5 font-bold shadow-lg bg-primary text-primary-foreground mt-4"
              >
                {submitting 
                  ? (isRTL ? 'جاري تشفير وحفظ المذكرات السلوكية...' : 'Encrypting & recording thought log...') 
                  : (isRTL ? 'حفظ ورصد الفكرة في السجل العلاجي' : 'Log Thought & Challenge Biases')}
              </Button>

            </form>
          </div>
        )}

        {/* Tab content history */}
        {activeTab === 'history' && (
          <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-6">
            
            <div className="border-b border-border/20 pb-4">
              <h2 className="font-bold text-base text-foreground flex items-center gap-2">
                <History className="size-5 text-primary" />
                <span>{isRTL ? 'سجل المذكرات السلوكية وإعادة البناء المعرفي' : 'CBT Reconstruction Logs History'}</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL 
                  ? 'شاهد تقدمك وجدول تطور مستويات تخفيف القلق والتوتر بمرور الوقت.' 
                  : 'Track emotional progress and intensity relief over time.'}
              </p>
            </div>

            <div className="flex flex-col gap-6">
              {loading ? (
                <p className="text-center py-10 text-xs text-muted-foreground">{isRTL ? 'جاري تحميل المذكرات النفسية العلاجية...' : 'Loading thought records...'}</p>
              ) : records.length > 0 ? (
                records.map((rec) => {
                  const relief = rec.emotionIntensity - rec.newEmotionIntensity
                  return (
                    <div 
                      key={rec.id} 
                      className="p-5 rounded-3xl bg-muted/15 border border-border/20 flex flex-col gap-4 relative overflow-hidden group hover:border-primary/20 transition-all duration-300"
                    >
                      {/* Top Row: Date & relief indicator */}
                      <div className="flex items-center justify-between border-b border-border/10 pb-3 flex-wrap gap-2">
                        <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-primary" />
                          {new Date(rec.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-muted-foreground font-bold">
                            {rec.emotion}:
                          </span>
                          <span className="text-xs font-semibold text-muted-foreground">
                            {rec.emotionIntensity}/10
                          </span>
                          <ArrowRight className="size-3 text-muted-foreground mx-0.5" />
                          <span className="text-xs font-bold text-primary">
                            {rec.newEmotionIntensity}/10
                          </span>

                          {relief > 0 ? (
                            <span className="text-[9px] bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold ml-1">
                              {isRTL ? `تحسن بمقدار: +${relief}` : `Relief: +${relief}`}
                            </span>
                          ) : (
                            <span className="text-[9px] bg-muted text-muted-foreground border border-border px-2 py-0.5 rounded-full font-bold ml-1">
                              {isRTL ? 'لا يوجد انخفاض' : 'Neutral'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Content Blocks */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        {/* Situation & Thought */}
                        <div className="flex flex-col gap-3">
                          <div className="p-3.5 rounded-2xl bg-background/50 border border-border/10 flex flex-col gap-1.5">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">{isRTL ? 'الموقف والحدث:' : 'Event / Trigger:'}</span>
                            <p className="text-xs text-foreground/80 leading-relaxed font-medium">{rec.situation}</p>
                          </div>

                          <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex flex-col gap-1.5">
                            <span className="text-[10px] font-bold text-rose-500 uppercase">{isRTL ? 'الفكرة التلقائية السلبية:' : 'Automatic Distorted Thought:'}</span>
                            <p className="text-xs text-foreground/80 leading-relaxed font-semibold italic">&ldquo;{rec.automaticThought}&rdquo;</p>
                          </div>
                        </div>

                        {/* Distortion & Rational Response */}
                        <div className="flex flex-col gap-3">
                          {rec.cognitiveDistortion && (
                            <div className="p-3 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex flex-col gap-1">
                              <span className="text-[10px] font-bold text-amber-500 uppercase">{isRTL ? 'التشوهات المرصودة:' : 'Detected Thinking Biases:'}</span>
                              <p className="text-xs text-foreground/80 font-bold">{rec.cognitiveDistortion.split(', ').map(x => distortionsList.find(dl => dl.id === x)?.name || x).join(' ، ')}</p>
                            </div>
                          )}

                          <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex flex-col gap-1.5">
                            <span className="text-[10px] font-bold text-emerald-500 uppercase">{isRTL ? 'الرد العقلاني البديل:' : 'Rational Evidence Challenge:'}</span>
                            <p className="text-xs text-foreground/90 leading-relaxed font-semibold">{rec.rationalResponse}</p>
                          </div>
                        </div>

                      </div>

                    </div>
                  )
                })
              ) : (
                <div className="text-center py-16 text-xs text-muted-foreground border border-dashed border-border rounded-3xl flex flex-col items-center gap-3">
                  <BookOpen className="size-10 text-muted/40 animate-pulse" />
                  <span>{isRTL ? 'لم تقم بتسجيل أي مذكرات علاجية بعد. جرب رصد أفكارك الآن!' : 'No CBT thought journals written yet. Log your first trigger!'}</span>
                  <Button onClick={() => setActiveTab('log')} className="rounded-full mt-2" size="sm">
                    <Plus className="size-4" />
                    <span>{isRTL ? 'سجل أول فكرة' : 'Create Thought Log'}</span>
                  </Button>
                </div>
              )}
            </div>

          </div>
        )}

        {/* Tab content guide */}
        {activeTab === 'guide' && (
          <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-6">
            
            <div className="border-b border-border/20 pb-4">
              <h2 className="font-bold text-base text-foreground flex items-center gap-2">
                <BrainCircuit className="size-5 text-primary" />
                <span>{isRTL ? 'دليل التشوهات المعرفية العشرة المعتمد في العلاج المعرفي' : 'Clinical Guide to Thinking Biases & Cognitive Errors'}</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL 
                  ? 'فهم التشوهات المعرفية الشائعة يساعدك على تفكيكها ووقف تأثيرها المزعج على حالتك النفسية اليومية.' 
                  : 'Understand structural thinking shortcuts that lead to irrational distress.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {distortionsList.map((dist, idx) => (
                <div 
                  key={dist.id} 
                  className="p-5 rounded-3xl bg-muted/15 border border-border/10 flex gap-4 items-start"
                >
                  <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-bold text-sm text-foreground">{dist.name}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{dist.desc}</p>
                    
                    <div className="mt-2.5 p-3 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex items-start gap-2">
                      <Info className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-muted-foreground leading-normal">
                        <strong>{isRTL ? 'كيف تواجه هذا التشوه؟ ' : 'Anti-distortion Strategy: '}</strong>
                        {dist.id === 'all_or_nothing' && (isRTL ? 'ابحث عن درجات الرمادي. استبدل كلمة "فشل بالكامل" بـ "حدث خطأ جزئي سأتعلم منه".' : 'Look for degrees of shades. Avoid qualifiers like "always" or "totally".')}
                        {dist.id === 'catastrophizing' && (isRTL ? 'اسأل نفسك: ما هي النسبة الحقيقية لحدوث هذا؟ وكيف سأتصرف إن حدث فعلاً؟' : 'Ask: what is the actual numerical probability? What is the realistic backup plan?')}
                        {dist.id === 'mind_reading' && (isRTL ? 'تذكر أنك لست عرافاً. اطلب توضيحاً صريحاً بدلاً من الغرق في التخمين والافتراض.' : 'Accept you are not psychic. Ask for explicit clarification rather than guessing.')}
                        {dist.id === 'emotional_reasoning' && (isRTL ? 'افصل بين شعورك والحقيقة. حقيقة شعورك بالخوف لا تعني أن الموقف خطير ومميت.' : 'Feelings are flags, not facts. A feeling of dread does not prove real threat.')}
                        {dist.id === 'overgeneralization' && (isRTL ? 'تذكر أن الفشل في موقف واحد لا يحدد قيمتك كإنسان، والماضي لا يساوي المستقبل.' : 'A single error is an isolated metric. Past results do not dictate future limits.')}
                        {dist.id === 'personalization' && (isRTL ? 'ارسم مخططاً دائرياً لجميع العوامل المؤثرة. ستجد أن مسؤوليتك هي جزء صغير جداً.' : 'Map multiple factors. Draw a pie chart of contributing variables to dilute self-blame.')}
                        {dist.id === 'should_statements' && (isRTL ? 'استبدل كلمة "يجب عليّ" بـ "أفضل أن" أو "من الجيد لو فعلت" لتخفيف الضغط النفسي.' : 'Swap rigid commands ("should", "must") with flexible terms ("I prefer to", "it would be helpful").')}
                        {dist.id === 'labeling' && (isRTL ? 'لا تصنف ذاتك بالملصقات. قل "لقد ارتكبت خطأ اليوم" بدلاً من "أنا غبي وفاشل".' : 'Separate behavior from identity. Criticize actions, not your overall human worth.')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

      </div>
    </div>
  )
}
