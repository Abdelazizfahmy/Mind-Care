'use client'

import { useLanguage } from '@/lib/contexts/language-context'
import type { User } from '@/lib/db/schema'
import { cn } from '@/lib/utils'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface AdminUsersClientProps {
  allUsers: User[]
}

export function AdminUsersClient({ allUsers }: AdminUsersClientProps) {
  const { t, isRTL } = useLanguage()

  return (
    <div className={cn("flex flex-col gap-4 w-full", isRTL && "text-right")} dir={isRTL ? 'rtl' : 'ltr'}>
      <h1 className="text-3xl font-bold tracking-tight">{t('userManagement')}</h1>
      
      <Card>
        <CardHeader>
          <CardTitle className={cn(isRTL && "text-right")}>{t('users')} ({allUsers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className={cn("w-full text-sm border-collapse", isRTL && "text-right")}>
              <thead className={cn("text-xs uppercase bg-muted/50", isRTL && "text-right")}>
                <tr>
                  <th className={cn("px-6 py-3 border-b", isRTL && "text-right")}>{t('email')}</th>
                  <th className={cn("px-6 py-3 border-b", isRTL && "text-right")}>{t('role')}</th>
                  <th className={cn("px-6 py-3 border-b", isRTL && "text-right")}>{t('createdAt')}</th>
                </tr>
              </thead>
              <tbody>
                {allUsers.map((user) => (
                  <tr key={user.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-6 py-4 font-medium">{user.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${user.role === 'admin' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">{new Date(user.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
