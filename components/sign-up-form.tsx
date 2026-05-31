'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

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
import { IconFacebook, IconGoogleColored, IconLogo } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'

export function SignUpForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  const { t, isRTL } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    if (password !== repeatPassword) {
      setError(t('passwordsDoNotMatch'))
      setIsLoading(false)
      return
    }

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`
        }
      })
      if (error) throw error
      router.push('/auth/sign-up-success')
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : t('authErrorOccurred'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleSocialSignUp = async (provider: 'google' | 'facebook') => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/oauth`
        }
      })
      if (error) throw error
    } catch (error: unknown) {
      setError(
        error instanceof Error ? error.message : t('oAuthError')
      )
      setIsLoading(false)
    }
  }

  const handleGoogleSignUp = async () => {
    await handleSocialSignUp('google')
  }

  const handleFacebookSignUp = async () => {
    await handleSocialSignUp('facebook')
  }

  return (
    <div
      className={cn('flex flex-col items-center gap-6', className)}
      {...props}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl flex flex-col items-center justify-center gap-4">
            <IconLogo className="size-12" />
            {t('signUpTitle')}
          </CardTitle>
          <CardDescription>
            {t('signUpDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5">
              <Button
                variant="outline"
                type="button"
                className={cn(
                  "w-full flex items-center justify-center gap-2 h-10 rounded-lg",
                  "transition-all duration-200 ease-in-out",
                  "hover:bg-muted hover:shadow-md active:scale-[0.98]",
                  "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary",
                  isRTL && "flex-row-reverse"
                )}
                onClick={handleGoogleSignUp}
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <IconGoogleColored className="size-5 shrink-0" />
                )}
                <span className="font-medium">{t('googleLogin')}</span>
              </Button>
              <Button
                variant="outline"
                type="button"
                className={cn(
                  "w-full flex items-center justify-center gap-2 h-10 rounded-lg",
                  "text-white bg-[#1877F2] hover:bg-[#166FE5] border-none",
                  "shadow-sm hover:shadow-md transition-all duration-200 ease-in-out",
                  "active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1877F2]",
                  isRTL && "flex-row-reverse"
                )}
                onClick={handleFacebookSignUp}
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <IconFacebook className="size-5 shrink-0" />
                )}
                <span className="font-medium">{t('facebookLogin')}</span>
              </Button>
            </div>

            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-muted px-2 text-muted-foreground">{t('or')}</span>
              </div>
            </div>

            <form onSubmit={handleSignUp} className="flex flex-col gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email" className={cn(isRTL && 'text-right')}>{t('emailLabel')}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={cn(isRTL && 'text-right')}
                />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="password" className={cn(isRTL && 'order-last text-right')}>{t('passwordLabel')}</Label>
                </div>
                <PasswordInput
                  id="password"
                  type="password"
                  placeholder="********"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={cn(isRTL && 'text-right')}
                />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="repeat-password" className={cn(isRTL && 'order-last text-right')}>{t('confirmPasswordLabel')}</Label>
                </div>
                <PasswordInput
                  id="repeat-password"
                  type="password"
                  placeholder="********"
                  required
                  value={repeatPassword}
                  onChange={e => setRepeatPassword(e.target.value)}
                  className={cn(isRTL && 'text-right')}
                />
              </div>
              {error && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? t('registering') : t('submitSignup')}
              </Button>
            </form>
          </div>
          <div className="mt-6 text-center text-sm">
            {t('haveAccount')}{' '}
            <Link href="/auth/login" className="underline underline-offset-4">
              {t('login')}
            </Link>
          </div>
        </CardContent>
      </Card>
      <div className="text-center text-xs text-muted-foreground">
        <Link href="/" className="hover:underline">
          {isRTL ? 'العودة إلى الرئيسية ←' : `← ${t('backToHome')}`}
        </Link>
      </div>
    </div>
  )
}
