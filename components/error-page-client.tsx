'use client'

import Link from 'next/link'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ErrorPageClientProps {
  errorMessage: string | null
}

export function ErrorPageClient({ errorMessage }: ErrorPageClientProps) {
  const { t, isRTL } = useLanguage()

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className={cn("text-2xl", isRTL && "text-right")}>
                {t('errorSomethingWentWrong')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {errorMessage ? (
                <p className={cn("text-sm text-muted-foreground", isRTL && "text-right")}>
                  {t('errorCode')}: {errorMessage}
                </p>
              ) : (
                <p className={cn("text-sm text-muted-foreground", isRTL && "text-right")}>
                  {t('errorUnspecified')}
                </p>
              )}
              <div className="mt-4 text-center">
                <Link href="/" className="text-sm underline underline-offset-4 hover:text-primary">
                  {isRTL ? 'العودة إلى الرئيسية ←' : `← ${t('backToHome')}`}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
