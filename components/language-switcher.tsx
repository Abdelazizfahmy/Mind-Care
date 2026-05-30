'use client'

import { Globe } from 'lucide-react'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'

import { Button } from './ui/button'

export function LanguageSwitcher() {
  const { language, setLanguage, isRTL, t } = useLanguage()

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en')
  }

  return (
    <Button
      variant="ghost"
      className={cn(
        "h-9 px-2.5 rounded-lg border border-sidebar-border bg-sidebar/50 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all",
        "relative overflow-hidden group gap-1.5"
      )}
      onClick={toggleLanguage}
      title={language === 'en' ? t('switchToArabic') : t('switchToEnglish')}
      aria-label={language === 'en' ? t('switchToArabic') : t('switchToEnglish')}
    >
      <Globe className="size-4 shrink-0 transition-transform group-hover:scale-110" />
      <span className="text-xs font-bold uppercase tracking-wide leading-none">
        {language === 'en' ? 'ar' : 'en'}
      </span>
    </Button>
  )
}
export default LanguageSwitcher
