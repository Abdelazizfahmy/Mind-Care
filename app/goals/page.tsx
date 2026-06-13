'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'

import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  FolderOpen,
  Plus,
  PlusCircle,
  Sparkles,
  Target,
  Trash2,
  TrendingUp} from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'

import { Button } from '@/components/ui/button'

interface Milestone {
  id: string
  title: string
  completed: boolean
}

interface TherapyGoal {
  id: string
  title: string
  description: string | null
  category: string
  targetDate: string | null
  status: string
  progressPercent: number
  milestones: Milestone[]
  streakDays: number
  createdAt: string
  updatedAt: string
}

export default function GoalsPage() {
  const { t, isRTL } = useLanguage()
  const [goals, setGoals] = useState<TherapyGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [activeCategory, setActiveCategory] = useState<string>('all')

  // Form State
  const [showAddModal, setShowAddModal] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('personal')
  const [targetDate, setTargetDate] = useState('')
  const [milestoneInput, setMilestoneInput] = useState('')
  const [milestonesList, setMilestonesList] = useState<string[]>([])

  const fetchGoals = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/goals')
      if (res.ok) {
        const data = await res.json()
        setGoals(data)
      }
    } catch (err) {
      console.error('Error fetching goals:', err)
      toast.error(isRTL ? 'فشل تحميل الأهداف العلاجية' : 'Failed to fetch therapy goals')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchGoals()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAddMilestone = () => {
    if (!milestoneInput.trim()) return
    setMilestonesList(prev => [...prev, milestoneInput.trim()])
    setMilestoneInput('')
  }

  const handleRemoveMilestone = (index: number) => {
    setMilestonesList(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error(isRTL ? 'عنوان الهدف مطلوب' : 'Goal title is required')
      return
    }

    try {
      setSubmitting(true)
      const formattedMilestones: Milestone[] = milestonesList.map((m, idx) => ({
        id: `ms_${Date.now()}_${idx}`,
        title: m,
        completed: false
      }))

      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          targetDate: targetDate || null,
          milestones: formattedMilestones
        })
      })

      if (res.ok) {
        toast.success(isRTL ? 'تم حفظ الهدف العلاجي بنجاح!' : 'Therapy goal added successfully!')
        setTitle('')
        setDescription('')
        setCategory('personal')
        setTargetDate('')
        setMilestonesList([])
        setShowAddModal(false)
        fetchGoals()
      } else {
        toast.error(isRTL ? 'فشل إنشاء الهدف العلاجي' : 'Failed to create therapy goal')
      }
    } catch (err) {
      console.error('Error submitting goal:', err)
      toast.error(isRTL ? 'حدث خطأ أثناء الاتصال بالخادم' : 'An error occurred during submission')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleMilestone = async (goal: TherapyGoal, milestoneId: string) => {
    const updatedMilestones = goal.milestones.map(m =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    )

    // Recalculate progress percentage
    const completedCount = updatedMilestones.filter(m => m.completed).length
    const progressPercent = goal.milestones.length > 0 
      ? Math.round((completedCount / goal.milestones.length) * 100)
      : 0

    const updatedStatus = progressPercent === 100 ? 'completed' : 'pending'

    try {
      const res = await fetch('/api/goals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: goal.id,
          milestones: updatedMilestones,
          progressPercent,
          status: updatedStatus
        })
      })

      if (res.ok) {
        // Update local state smoothly
        setGoals(prev => prev.map(g => g.id === goal.id 
          ? { ...g, milestones: updatedMilestones, progressPercent, status: updatedStatus } 
          : g
        ))
        
        // Silently update mood engine metrics
        fetch('/api/mental-health/score')
        
        toast.success(
          progressPercent === 100 
            ? (isRTL ? 'تهانينا! لقد حققت هدفك بالكامل 🎉' : 'Congratulations! Goal completed 🎉')
            : (isRTL ? 'تم تحديث التقدم بنجاح' : 'Progress updated successfully')
        )
      }
    } catch (err) {
      console.error('Error patching milestone:', err)
      toast.error(isRTL ? 'فشل تحديث التقدم' : 'Failed to update goal progress')
    }
  }

  const categories = [
    { id: 'all', name: isRTL ? 'الكل' : 'All' },
    { id: 'personal', name: isRTL ? 'شخصي' : 'Personal' },
    { id: 'clinical', name: isRTL ? 'سريري' : 'Clinical' },
    { id: 'professional', name: isRTL ? 'مهني' : 'Professional' },
    { id: 'health', name: isRTL ? 'صحي وجسدي' : 'Health & Vitality' },
    { id: 'family', name: isRTL ? 'عائلي واجتماعي' : 'Family & Social' }
  ]

  const filteredGoals = activeCategory === 'all'
    ? goals
    : goals.filter(g => g.category === activeCategory)

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-muted/20 to-background p-6 md:p-10 pb-24 relative">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        
        {/* Header */}
        <div className="border-b border-border/40 pb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <Target className="size-8 text-primary" />
              <span>{isRTL ? 'الأهداف العلاجية وجدول المتابعة' : 'Therapy Goals & Habit Planner'}</span>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isRTL 
                ? 'حدد أهدافك السلوكية والنفسية، وقسّمها لخطوات بسيطة وقابلة للقياس، وتابع إنجازاتك التدريجية.' 
                : 'Structure behavioral targets. Define progressive micro-milestones, track completion, and build long-term wellness.'}
            </p>
          </div>
          
          <Button 
            onClick={() => setShowAddModal(true)}
            className="rounded-full font-bold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-2 self-start md:self-center"
          >
            <Plus className="size-4" />
            <span>{isRTL ? 'إضافة هدف جديد' : 'New Therapy Goal'}</span>
          </Button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 border-b border-border/20 pb-4">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`text-xs px-4.5 py-2 rounded-full font-semibold transition-all border ${
                activeCategory === cat.id
                  ? 'bg-primary border-primary text-primary-foreground shadow-sm scale-102'
                  : 'bg-muted/10 border-border/30 text-muted-foreground hover:bg-muted/30 hover:text-foreground'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Goals Body */}
        {loading ? (
          <p className="text-center py-16 text-xs text-muted-foreground">{isRTL ? 'جاري تحميل الأهداف العلاجية...' : 'Loading goals...'}</p>
        ) : filteredGoals.length > 0 ? (
          <div className="grid grid-cols-1 gap-6">
            {filteredGoals.map((goal) => {
              const categoryDetails = categories.find(c => c.id === goal.category)
              const hasMilestones = goal.milestones && goal.milestones.length > 0
              
              return (
                <div 
                  key={goal.id}
                  className="p-6 rounded-3xl bg-background/60 border border-border/40 shadow-sm backdrop-blur-md flex flex-col gap-5 hover:border-primary/20 transition-all duration-300 group hover:shadow-md"
                >
                  {/* Top Bar */}
                  <div className="flex justify-between items-start gap-4 flex-wrap">
                    <div className="flex flex-col gap-1.5 max-w-[70%]">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full self-start">
                        {categoryDetails?.name || goal.category}
                      </span>
                      <h2 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors duration-200">{goal.title}</h2>
                      {goal.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{goal.description}</p>
                      )}
                    </div>

                    {/* Progress Circle / Badge */}
                    <div className="flex flex-col items-end gap-1.5">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        goal.status === 'completed'
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                          : 'bg-amber-500/10 border-amber-500/20 text-amber-500'
                      }`}>
                        {goal.status === 'completed' 
                          ? (isRTL ? 'مكتمل' : 'Completed') 
                          : (isRTL ? 'قيد المتابعة' : 'In Progress')}
                      </span>
                      {goal.targetDate && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="size-3 text-muted-foreground/60" />
                          {new Date(goal.targetDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress Slider Bar */}
                  <div className="flex flex-col gap-2 bg-muted/15 border border-border/10 p-4.5 rounded-2xl">
                    <div className="flex justify-between text-xs font-bold text-foreground/80">
                      <span>{isRTL ? 'مؤشر تحقيق الهدف:' : 'Goal Realization Meter:'}</span>
                      <span className="text-primary">{goal.progressPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-muted/50 rounded-full overflow-hidden border border-border/10">
                      <div 
                        style={{ width: `${goal.progressPercent}%` }}
                        className="h-full bg-primary transition-all duration-700 ease-out"
                      />
                    </div>
                  </div>

                  {/* Milestones list */}
                  {hasMilestones && (
                    <div className="flex flex-col gap-3">
                      <h3 className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                        <Award className="size-4 text-primary" />
                        <span>{isRTL ? 'الخطوات الجزئية والمهام المنجزة:' : 'Micro-Milestones Checklist:'}</span>
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {goal.milestones.map((ms) => (
                          <button
                            key={ms.id}
                            onClick={() => handleToggleMilestone(goal, ms.id)}
                            className={`p-3 rounded-2xl border text-right sm:text-start transition-all duration-200 flex items-center gap-3 ${
                              ms.completed
                                ? 'bg-emerald-500/5 border-emerald-500/20 text-foreground/85 shadow-none'
                                : 'bg-muted/5 border-border/20 hover:bg-muted/10 text-foreground/90'
                            }`}
                          >
                            <CheckCircle className={`size-5 shrink-0 ${
                              ms.completed ? 'text-emerald-500 fill-emerald-500/10' : 'text-muted-foreground/40'
                            }`} />
                            <span className={`text-xs font-medium truncate ${
                              ms.completed ? 'line-through text-muted-foreground/75' : ''
                            }`}>{ms.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-20 border border-dashed border-border rounded-3xl flex flex-col items-center gap-3 bg-background/30 backdrop-blur-sm">
            <Target className="size-12 text-muted/40 animate-pulse" />
            <span className="text-sm font-semibold text-muted-foreground">{isRTL ? 'لم تقم بتسجيل أي أهداف علاجية نشطة بعد.' : 'No active therapy goals added yet.'}</span>
            <Button onClick={() => setShowAddModal(true)} className="rounded-full mt-2" size="sm">
              <Plus className="size-4" />
              <span>{isRTL ? 'خطط لأول أهدافك العلاجية' : 'Create First Target'}</span>
            </Button>
          </div>
        )}

      </div>

      {/* Structured Add Goal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-background border border-border rounded-3xl p-6 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto" dir={isRTL ? 'rtl' : 'ltr'}>
            
            <div className="border-b border-border/30 pb-4">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Sparkles className="size-5.5 text-primary animate-pulse" />
                <span>{isRTL ? 'إضافة هدف علاجي جديد' : 'New Therapy Goal Target'}</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {isRTL 
                  ? 'أدخل البيانات لتنسيق خطة سلوكية متكاملة والبدء في تعقب مستويات الإنجاز.' 
                  : 'Outline your psychological goals, specify due parameters, and construct a structured weekly milestone list.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              
              {/* Goal Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground/80 flex items-center gap-1">
                  <span>{isRTL ? 'عنوان الهدف العلاجي الرئيسي' : 'Goal Title'}</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder={isRTL ? 'مثال: تقليل مستويات التوتر اليومية' : 'e.g. Reduce daily stress and panic markers'}
                  className="w-full text-sm px-4 py-3 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>

              {/* Goal Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-foreground/80">{isRTL ? 'التوضيح والخطوط الإرشادية' : 'Description / Strategy'}</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={isRTL ? 'صف التفاصيل وكيف ستقوم بتحقيق هذا... (مثال: ممارسة تمارين النفس العميق 10 دقائق صباحاً)' : 'Describe how you intend to realize this target... (e.g. complete 10-minute mindfulness breathing each morning)'}
                  className="w-full text-sm p-4 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary h-20 resize-none"
                />
              </div>

              {/* Category & Date Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground/80">{isRTL ? 'تصنيف الهدف' : 'Category'}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary text-foreground"
                  >
                    <option value="personal">{isRTL ? 'شخصي' : 'Personal'}</option>
                    <option value="clinical">{isRTL ? 'سريري / طبي' : 'Clinical / Medical'}</option>
                    <option value="professional">{isRTL ? 'مهني / دراسي' : 'Professional / Academic'}</option>
                    <option value="health">{isRTL ? 'صحي وبدني' : 'Health & Vitality'}</option>
                    <option value="family">{isRTL ? 'عائلي واجتماعي' : 'Family & Social'}</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-foreground/80">{isRTL ? 'تاريخ الإنجاز المستهدف' : 'Target Date'}</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full text-sm px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary text-foreground"
                  />
                </div>

              </div>

              {/* Milestones / Checklist */}
              <div className="flex flex-col gap-2 border-t border-border/10 pt-4">
                <label className="text-xs font-bold text-foreground/80 flex items-center gap-1">
                  <span>{isRTL ? 'تجزئة الهدف لمهام صغيرة (خطوات الإنجاز)' : 'Add Micro-Milestone steps'}</span>
                </label>
                
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={milestoneInput}
                    onChange={(e) => setMilestoneInput(e.target.value)}
                    placeholder={isRTL ? 'أضف خطوة... (مثال: تنزيل تطبيق التنفس)' : 'e.g. Download physiological breathing guide'}
                    className="flex-1 text-xs px-4 py-2.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddMilestone()
                      }
                    }}
                  />
                  <Button 
                    type="button" 
                    onClick={handleAddMilestone}
                    size="sm" 
                    className="rounded-xl font-bold bg-muted text-foreground hover:bg-muted/80 border border-border/20"
                  >
                    {isRTL ? 'إضافة' : 'Add'}
                  </Button>
                </div>

                {/* Added milestones list */}
                {milestonesList.length > 0 && (
                  <div className="flex flex-col gap-1.5 mt-2 bg-muted/10 p-3 rounded-2xl border border-border/10 max-h-36 overflow-y-auto">
                    {milestonesList.map((m, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-background border border-border/20 px-3 py-2 rounded-xl text-xs">
                        <span className="font-semibold text-foreground/85 truncate max-w-[85%]">{m}</span>
                        <button 
                          type="button"
                          onClick={() => handleRemoveMilestone(idx)}
                          className="text-rose-500 hover:text-rose-600 transition-colors p-1"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 mt-4 border-t border-border/20 pt-4">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl py-3 font-bold bg-primary text-primary-foreground"
                >
                  {submitting ? (isRTL ? 'جاري الحفظ...' : 'Saving...') : (isRTL ? 'حفظ الهدف العلاجي' : 'Save Target')}
                </Button>
                <Button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl py-3 font-bold bg-muted text-foreground hover:bg-muted/80 border border-border/30 px-5"
                >
                  {isRTL ? 'إلغاء' : 'Cancel'}
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  )
}
