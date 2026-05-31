'use client'

import { useEffect, useRef, useState } from 'react'

import {
  FileText,
  HelpCircle,
  LucideIcon,
  Newspaper,
  Scale,
  Search
} from 'lucide-react'

import { useLanguage } from '@/lib/contexts/language-context'
import type { TranslationKey } from '@/lib/i18n/translations'
import { cn } from '@/lib/utils'

import { Button } from './ui/button'

// Constants for timing delays
const FOCUS_OUT_DELAY_MS = 100 // Delay to ensure focus has actually moved

interface ActionCategory {
  icon: LucideIcon
  key: string
}

const actionCategories: ActionCategory[] = [
  {
    icon: Search,
    key: 'research'
  },
  {
    icon: Scale,
    key: 'compare'
  },
  {
    icon: Newspaper,
    key: 'latest'
  },
  {
    icon: FileText,
    key: 'summarize'
  },
  {
    icon: HelpCircle,
    key: 'explain'
  }
]

const promptSamplesEn: Record<string, string[]> = {
  research: [
    'Research the efficacy of CBT for acute panic disorder',
    'What are the latest clinical findings on ADHD treatment?',
    'Research natural interventions for stress management',
    'What does medical literature say about chronic fatigue syndrome?'
  ],
  compare: [
    'Compare ACT therapy vs Cognitive Behavioral Therapy (CBT)',
    'Efficacy comparison of SSRIs vs talk therapy for depression',
    'Compare mindfulness meditation vs deep breathing exercises',
    'What is the difference between bipolar I and bipolar II disorder?'
  ],
  latest: [
    'Latest psychiatric treatments and FDA approvals',
    'Recent breakthroughs in neuroplasticity research',
    'Latest clinical guidelines for general anxiety disorder',
    'What are the newest findings in gut-brain axis and mental health?'
  ],
  summarize: [
    'Summarize DSM-5 diagnostic criteria for major depressive disorder',
    'Summarize this health article: https://www.who.int/news-room/fact-sheets',
    'Provide an executive summary of clinical guidelines for sleep hygiene',
    'Summarize recent study findings on meditation and cortisol reduction'
  ],
  explain: [
    'Explain neuroplasticity simply to a patient',
    'How does the amygdala trigger the panic response?',
    'What is cognitive reframing in positive psychology?',
    'Explain the role of serotonin and dopamine in mood regulation'
  ]
}

const promptSamplesAr: Record<string, string[]> = {
  research: [
    'ابحث في مدى فعالية العلاج المعرفي السلوكي في علاج اضطراب الهلع الحاد',
    'ما هي أحدث النتائج السريرية حول علاج تشتت الانتباه وفرط الحركة؟',
    'ابحث في التدخلات الطبيعية والتمارين لإدارة الضغوط النفسية',
    'ماذا يقول الأدب الطبي عن متلازمة التعب المزمن؟'
  ],
  compare: [
    'قارن بين العلاج بالقبول والالتزام (ACT) والعلاج المعرفي السلوكي (CBT)',
    'مقارنة فعالية مضادات الاكتئاب (SSRIs) مقابل العلاج بالكلام',
    'قارن بين التأمل اليقظ وتمارين التنفس العميق للحد من القلق',
    'ما الفرق بين الاضطراب ثنائي القطب من النوع الأول والنوع الثاني؟'
  ],
  latest: [
    'أحدث العلاجات النفسية وموافقة هيئة الغذاء والدواء (FDA)',
    'أحدث الطفرات العلمية في أبحاث المرونة العصبية للدماغ',
    'أحدث الإرشادات السريرية للتعامل مع اضطراب القلق العام',
    'ما هي أحدث النتائج حول محور الأمعاء والدماغ والصحة النفسية؟'
  ],
  summarize: [
    'لخص معايير التشخيص الدليل التشخيصي (DSM-5) للاكتئاب الحاد',
    'لخص هذه المقالة الصحية: https://www.who.int/news-room/fact-sheets',
    'قدم ملخصاً تنفيذياً للإرشادات السريرية لنظافة وجودة النوم',
    'لخص نتائج دراسة حديثة حول التأمل وخفض هرمون الكورتيزول'
  ],
  explain: [
    'اشرح مفهوم المرونة العصبية (Neuroplasticity) ببساطة للمريض',
    'كيف تحفز اللوزة الدماغية (Amygdala) استجابة الهلع والقلق؟',
    'ما هو إعادة التأطير المعرفي في علم النفس الإيجابي؟',
    'اشرح دور السيروتونين والدوبامين في تنظيم الحالة المزاجية'
  ]
}

interface ActionButtonsProps {
  onSelectPrompt: (prompt: string) => void
  onCategoryClick: (category: string) => void
  inputRef?: React.RefObject<HTMLTextAreaElement>
  className?: string
}

export function ActionButtons({
  onSelectPrompt,
  onCategoryClick,
  inputRef,
  className
}: ActionButtonsProps) {
  const { t, language } = useLanguage()
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const getCategoryLabel = (key: string): string => {
    switch (key) {
      case 'research': return t('actionResearch')
      case 'compare': return t('actionCompare')
      case 'latest': return t('actionLatest')
      case 'summarize': return t('actionSummarize')
      case 'explain': return t('actionExplain')
      default: return key
    }
  }

  const handleCategoryClick = (category: ActionCategory) => {
    const label = getCategoryLabel(category.key)
    setActiveCategory(category.key)
    onCategoryClick(label)
  }

  const handlePromptClick = (prompt: string) => {
    setActiveCategory(null)
    onSelectPrompt(prompt)
  }

  const resetToButtons = () => {
    setActiveCategory(null)
  }

  // Handle Escape key and clicks outside (including focus loss)
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeCategory) {
        resetToButtons()
      }
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        if (activeCategory) {
          // Check if click is not on the input field
          if (!inputRef?.current?.contains(e.target as Node)) {
            resetToButtons()
          }
        }
      }
    }

    const handleFocusOut = () => {
      // Check if focus is moving outside both the container and input
      setTimeout(() => {
        const activeElement = document.activeElement
        if (
          activeCategory &&
          !containerRef.current?.contains(activeElement) &&
          activeElement !== inputRef?.current
        ) {
          resetToButtons()
        }
      }, FOCUS_OUT_DELAY_MS)
    }

    document.addEventListener('keydown', handleEscape)
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('focusout', handleFocusOut)

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('focusout', handleFocusOut)
    }
  }, [activeCategory, inputRef])

  // Calculate max height needed for samples (4 items * ~40px + padding)
  const containerHeight = 'min-h-[180px]'
  const promptSamples = language === 'ar' ? promptSamplesAr : promptSamplesEn

  return (
    <div
      ref={containerRef}
      className={cn('relative', containerHeight, className)}
    >
      <div className="relative h-full">
        {/* Action buttons */}
        <div
          className={cn(
            'absolute inset-0 flex items-start justify-center pt-2 transition-opacity duration-300',
            activeCategory ? 'opacity-0 pointer-events-none' : 'opacity-100'
          )}
        >
          <div className="flex flex-wrap justify-center gap-2 px-2 max-w-full">
            {actionCategories.map(category => {
              const Icon = category.icon
              const label = getCategoryLabel(category.key)
              return (
                <Button
                  key={category.key}
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    'flex items-center gap-1.5 md:gap-2 whitespace-nowrap rounded-full',
                    'text-xs md:text-sm px-3 py-2 md:px-4 md:py-2.5',
                    'hover:bg-accent hover:text-accent-foreground transition-all',
                    'shadow-sm hover:shadow-md'
                  )}
                  onClick={() => handleCategoryClick(category)}
                >
                  <Icon className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                  <span className="font-medium">{label}</span>
                </Button>
              )
            })}
          </div>
        </div>

        {/* Prompt samples */}
        <div
          className={cn(
            'absolute inset-0 py-1 space-y-1.5 overflow-y-auto transition-opacity duration-300',
            !activeCategory ? 'opacity-0 pointer-events-none' : 'opacity-100',
            'scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent'
          )}
        >
          {activeCategory &&
            promptSamples[activeCategory]?.map((prompt, index) => (
              <button
                key={index}
                type="button"
                className={cn(
                  'w-full px-3 py-2.5 md:py-3 rounded-lg text-sm md:text-base',
                  'hover:bg-accent/80 active:bg-accent transition-colors',
                  'flex items-start gap-2.5 md:gap-3 group',
                  language === 'ar' ? 'text-right' : 'text-left'
                )}
                onClick={() => handlePromptClick(prompt)}
              >
                <Search className="h-4 w-4 md:h-[18px] md:w-[18px] text-muted-foreground flex-shrink-0 group-hover:text-foreground transition-colors mt-0.5" />
                <span className="line-clamp-2 leading-relaxed">{prompt}</span>
              </button>
            ))}
        </div>
      </div>
    </div>
  )
}
