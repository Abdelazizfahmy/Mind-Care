'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

import { Language, TranslationKey, translations } from '../i18n/translations'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: TranslationKey, replacements?: Record<string, string | number>) => string
  isRTL: boolean
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en')
  const [mounted, setMounted] = useState(false)

  // Load language from localStorage once mounted
  useEffect(() => {
    const savedLang = localStorage.getItem('mind_care_lang') as Language
    if (savedLang === 'en' || savedLang === 'ar') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLanguageState(savedLang)
    } else {
      // Default browser language detection
      const browserLang = navigator.language.split('-')[0]
      if (browserLang === 'ar') {
         
        setLanguageState('ar')
      }
    }
     
    setMounted(true)
  }, [])

  const setLanguage = (lang: Language) => {
    setLanguageState(lang)
    localStorage.setItem('mind_care_lang', lang)
  }

  // Update HTML tag dir & lang attributes dynamically
  useEffect(() => {
    if (!mounted) return
    const dir = language === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.dir = dir
    document.documentElement.lang = language
  }, [language, mounted])

  const t = (key: TranslationKey, replacements?: Record<string, string | number>): string => {
    const langDict = translations[language] || translations.en
    let text = langDict[key] || translations.en[key] || String(key)

    if (replacements) {
      Object.entries(replacements).forEach(([k, v]) => {
        text = text.replace(`{${k}}`, String(v))
      })
    }

    return text
  }

  const isRTL = language === 'ar'

  // Avoid Hydration mismatch: return children wrapper with default dir before client-side hydration
  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRTL }}>
      <div dir={mounted ? (language === 'ar' ? 'rtl' : 'ltr') : 'ltr'} className="contents">
        {children}
      </div>
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
