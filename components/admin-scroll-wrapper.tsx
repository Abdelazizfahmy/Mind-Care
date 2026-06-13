'use client'

import { useRef } from 'react'

import { ArrowDown,ArrowUp } from 'lucide-react'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'

export function AdminScrollWrapper({ children }: { children: React.ReactNode }) {
  const { isRTL, language } = useLanguage()
  const isAr = language === 'ar'
  const containerRef = useRef<HTMLDivElement>(null)

  const scrollToTop = () => {
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToBottom = () => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: 'smooth'
      })
    }
  }

  return (
    <div
      ref={containerRef}
      className="flex h-full max-h-[calc(100vh-4.5rem)] w-full flex-col bg-muted/40 overflow-y-auto scrollbar-thin relative"
    >
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14 pb-24">
        <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
          {children}
        </main>
      </div>

      {/* Floating Scroll Assistant Bar for Admin Dashboard */}
      <div className={cn("fixed bottom-6 z-50 flex flex-col gap-2", isRTL ? "left-6" : "right-6")}>
        <Button
          onClick={scrollToTop}
          size="icon"
          variant="outline"
          className="size-10 rounded-full border-neutral-800 bg-neutral-950/80 backdrop-blur-md text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 shadow-lg hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
          title={isAr ? "صعود للأعلى" : "Scroll to Top"}
        >
          <ArrowUp className="size-5" />
        </Button>
        <Button
          onClick={scrollToBottom}
          size="icon"
          variant="outline"
          className="size-10 rounded-full border-neutral-800 bg-neutral-950/80 backdrop-blur-md text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 shadow-lg hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
          title={isAr ? "نزول للأسفل" : "Scroll to Bottom"}
        >
          <ArrowDown className="size-5" />
        </Button>
      </div>
    </div>
  )
}
