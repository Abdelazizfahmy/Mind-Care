'use client'

import Link from 'next/link'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function AdminPageClient() {
  const { t, isRTL } = useLanguage()
  return (
    <div className={cn("flex flex-col gap-4", isRTL && "text-right")} dir={isRTL ? 'rtl' : 'ltr'}>
      <h1 className="text-3xl font-bold tracking-tight">{t('adminDashboard')}</h1>
      <p className="text-muted-foreground">{t('adminPanel')}</p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className={cn(isRTL && "text-right")}>{t('userManagement')}</CardTitle>
            <CardDescription className={cn(isRTL && "text-right")}>{t('userManagementDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button asChild className="flex-1">
              <Link href="/admin/users">{t('manageUsers')}</Link>
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className={cn(isRTL && "text-right")}>{t('monitoring')}</CardTitle>
            <CardDescription className={cn(isRTL && "text-right")}>{t('monitoringDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button asChild variant="outline" className="flex-1">
              <Link href="/admin/monitoring">{t('viewMetrics')}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
