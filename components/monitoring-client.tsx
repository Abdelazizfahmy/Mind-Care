'use client'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface MonitoringClientProps {
  totalUsers: number
  totalChats: number
  totalMessages: number
}

export function MonitoringClient({ totalUsers, totalChats, totalMessages }: MonitoringClientProps) {
  const { t, isRTL } = useLanguage()

  return (
    <div className={cn("flex flex-col gap-4 w-full", isRTL && "text-right")} dir={isRTL ? 'rtl' : 'ltr'}>
      <h1 className="text-3xl font-bold tracking-tight">{t('systemMonitoring')}</h1>
      
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className={cn("flex flex-row items-center justify-between space-y-0 pb-2", isRTL && "flex-row-reverse")}>
            <CardTitle className="text-sm font-medium">{t('totalUsers')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", isRTL && "text-right")}>{totalUsers}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className={cn("flex flex-row items-center justify-between space-y-0 pb-2", isRTL && "flex-row-reverse")}>
            <CardTitle className="text-sm font-medium">{t('totalChats')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", isRTL && "text-right")}>{totalChats}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className={cn("flex flex-row items-center justify-between space-y-0 pb-2", isRTL && "flex-row-reverse")}>
            <CardTitle className="text-sm font-medium">{t('totalMessages')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", isRTL && "text-right")}>{totalMessages}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
