'use client'

import { useEffect, useState } from 'react'

import { useLanguage } from '@/lib/contexts/language-context'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/index'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function UpdatePasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  const { t, isRTL } = useLanguage()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSessionReady, setIsSessionReady] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const supabase = createClient()

    const initializeRecoverySession = async () => {
      const hashParams = new URLSearchParams(window.location.hash.slice(1))
      const accessToken = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')

      try {
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          })

          if (error) {
            throw error
          }

          window.history.replaceState({}, document.title, window.location.pathname)
        } else {
          const {
            data: { session }
          } = await supabase.auth.getSession()

          if (!session) {
            throw new Error('Recovery session is missing or has expired.')
          }
        }

        setIsSessionReady(true)
      } catch (error: unknown) {
        setError(error instanceof Error ? error.message : t('authErrorOccurred'))
      }
    }

    void initializeRecoverySession()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isSessionReady) {
      return
    }

    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      window.location.assign('/')
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{t('updatePasswordTitle')}</CardTitle>
          <CardDescription>
            {t('updatePasswordDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleForgotPassword}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="password" className={cn(isRTL && 'text-right')}>{t('newPasswordLabel')}</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder={t('newPasswordLabel')}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={cn(isRTL && 'text-right')}
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || !isSessionReady}
              >
                {isLoading ? t('saving') : t('submitUpdatePassword')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
