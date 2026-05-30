'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  Camera,
  Globe,
  LogOut,
  Mail,
  Moon,
  Shield,
  Sun,
  User,
  Bell,
  Download,
  Trash2,
  Palette
} from 'lucide-react'
import { toast } from 'sonner'

interface ProfileClientProps {
  userId: string | null
}

export function ProfileClient({ userId }: ProfileClientProps) {
  const { t, isRTL, language, setLanguage } = useLanguage()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [user, setUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [theme, setTheme] = useState<string>('system')
  const [notifications, setNotifications] = useState(true)

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'system'
    setTheme(savedTheme)
    
    const fetchUser = async () => {
      const supabase = createClient()
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (currentUser) {
        setUser(currentUser)
        setEmail(currentUser.email || '')
        setName(currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || currentUser.email?.split('@')[0] || '')
        setAvatarUrl(currentUser.user_metadata?.avatar_url || currentUser.user_metadata?.picture)
      }
      setIsLoading(false)
    }
    fetchUser()
  }, [])

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error(language === 'ar' ? 'حجم الملف كبير جداً (الأقصى 5 ميجابايت)' : 'File too large (max 5MB)')
      return
    }

    setIsUploading(true)
    const toastId = toast.loading(language === 'ar' ? 'جاري رفع الصورة...' : 'Uploading avatar...')

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('chatId', 'avatars')

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (!res.ok) throw new Error('Upload failed')

      const { file: uploaded } = await res.json()
      const publicUrl = uploaded.url

      const supabase = createClient()
      const { error: authError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      })

      if (authError) throw authError

      setAvatarUrl(publicUrl)
      toast.success(language === 'ar' ? 'تم تحديث الصورة!' : 'Avatar updated!', { id: toastId })
      router.refresh()
    } catch (err) {
      console.error(err)
      toast.error(language === 'ar' ? 'فشل التحديث' : 'Failed to update', { id: toastId })
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.remove('light', 'dark')
    if (newTheme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      document.documentElement.classList.add(systemTheme)
    } else {
      document.documentElement.classList.add(newTheme)
    }
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const handleExportData = () => {
    toast.info(language === 'ar' ? 'جاري تحضير بياناتك...' : 'Preparing your data...')
    // TODO: Implement data export
  }

  const handleDeleteAccount = () => {
    const confirmed = window.confirm(
      language === 'ar' 
        ? 'هل أنت متأكد؟ سيتم حذف حسابك نهائياً.' 
        : 'Are you sure? This will permanently delete your account.'
    )
    if (confirmed) {
      toast.error(language === 'ar' ? 'هذه الميزة غير متاحة حالياً' : 'This feature is not available yet')
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">{t('loading')}</div>
      </div>
    )
  }

  const getInitials = (n: string, e: string | undefined) => {
    if (n && n !== 'User') {
      const names = n.split(' ')
      if (names.length > 1) return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase()
      return n.substring(0, 2).toUpperCase()
    }
    if (e) return e.split('@')[0].substring(0, 2).toUpperCase()
    return 'U'
  }

  return (
    <div className={cn("flex flex-col gap-6 max-w-2xl mx-auto pb-8", isRTL && "text-right")} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('profile')}</h1>
          <p className="text-muted-foreground mt-1">
            {language === 'ar' ? 'إدارة حسابك وتفضيلاتك' : 'Manage your account and preferences'}
          </p>
        </div>
        <Button variant="outline" onClick={handleLogout} className={cn("gap-2", isRTL && "flex-row-reverse")}>
          <LogOut className="size-4" />
          {t('logout')}
        </Button>
      </div>

      {/* Profile Card with Avatar */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary/20 to-primary/10" />
        <CardContent className="pt-0 pb-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 -mt-12">
            <div className="relative group">
              <Avatar className="size-24 border-4 border-background shadow-lg">
                <AvatarImage src={avatarUrl || undefined} alt={name} />
                <AvatarFallback className="text-2xl font-semibold bg-primary/10">{getInitials(name, email)}</AvatarFallback>
              </Avatar>
              <button
                onClick={handleAvatarClick}
                disabled={isUploading}
                className="absolute bottom-0 right-0 size-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:scale-105 disabled:opacity-50"
              >
                {isUploading ? (
                  <div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Camera className="size-4" />
                )}
              </button>
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-xl font-semibold">{name || email}</h2>
              <p className="text-sm text-muted-foreground flex items-center justify-center sm:justify-start gap-1">
                <Mail className="size-3" />
                {email}
              </p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleAvatarChange}
            className="hidden"
            aria-label="Upload Avatar"
          />
        </CardContent>
      </Card>

      {/* Account Settings */}
      <Card>
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2", isRTL && "flex-row-reverse")}>
            <User className="size-5" />
            {t('account')}
          </CardTitle>
          <CardDescription className={cn(isRTL && "text-right")}>
            {language === 'ar' ? 'معلومات حسابك الأساسية' : 'Your basic account information'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label className={cn(isRTL && "text-right")}>{t('fullName')}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={cn(isRTL && "text-right")}
              placeholder={language === 'ar' ? 'الاسم الكامل' : 'Full Name'}
            />
          </div>
          <div className="grid gap-2">
            <Label className={cn(isRTL && "text-right")}>{t('emailLabel')}</Label>
            <Input value={email} disabled className={cn(isRTL && "text-right bg-muted/50")} />
            <p className="text-xs text-muted-foreground">
              {language === 'ar' ? 'لتغيير البريد الإلكتروني، تواصل مع الدعم' : 'To change email, contact support'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2", isRTL && "flex-row-reverse")}>
            <Globe className="size-5" />
            {t('preferences')}
          </CardTitle>
          <CardDescription className={cn(isRTL && "text-right")}>
            {language === 'ar' ? 'تخصيص تجربتك' : 'Customize your experience'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Language */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn("size-10 rounded-lg flex items-center justify-center", isRTL && "flex-row-reverse")}>
                <Globe className="size-5 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium">{language === 'ar' ? 'اللغة' : 'Language'}</p>
                <p className="text-sm text-muted-foreground">{language === 'ar' ? 'اختر لغتك المفضلة' : 'Choose your preferred language'}</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant={language === 'en' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setLanguage('en')}
                className="min-w-[60px]"
              >
                English
              </Button>
              <Button
                variant={language === 'ar' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setLanguage('ar')}
                className="min-w-[60px]"
              >
                العربية
              </Button>
            </div>
          </div>

          <Separator />

          {/* Theme */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg flex items-center justify-center">
                <Palette className="size-5 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium">{language === 'ar' ? 'المظهر' : 'Theme'}</p>
                <p className="text-sm text-muted-foreground">{language === 'ar' ? 'اختر مظهر التطبيق' : 'Choose app appearance'}</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant={theme === 'light' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleThemeChange('light')}
                className="gap-1"
              >
                <Sun className="size-3.5" />
                {language === 'ar' ? 'فاتح' : 'Light'}
              </Button>
              <Button
                variant={theme === 'dark' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleThemeChange('dark')}
                className="gap-1"
              >
                <Moon className="size-3.5" />
                {language === 'ar' ? 'داكن' : 'Dark'}
              </Button>
              <Button
                variant={theme === 'system' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleThemeChange('system')}
              >
                {language === 'ar' ? 'النظام' : 'System'}
              </Button>
            </div>
          </div>

          <Separator />

          {/* Notifications */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg flex items-center justify-center">
                <Bell className="size-5 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium">{language === 'ar' ? 'الإشعارات' : 'Notifications'}</p>
                <p className="text-sm text-muted-foreground">{language === 'ar' ? 'تفعيل إشعارات التطبيق' : 'Enable app notifications'}</p>
              </div>
            </div>
            <Switch
              checked={notifications}
              onCheckedChange={setNotifications}
            />
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2", isRTL && "flex-row-reverse")}>
            <Shield className="size-5" />
            {t('security')}
          </CardTitle>
          <CardDescription className={cn(isRTL && "text-right")}>
            {language === 'ar' ? 'إعدادات الأمان والخصوصية' : 'Security and privacy settings'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{language === 'ar' ? 'كلمة المرور' : 'Password'}</p>
              <p className="text-sm text-muted-foreground">
                {language === 'ar' ? 'تحديث كلمة المرور' : 'Update your password'}
              </p>
            </div>
            <Button variant="outline" asChild>
              <a href="/auth/update-password">
                {language === 'ar' ? 'تحديث' : 'Update'}
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data & Privacy */}
      <Card>
        <CardHeader>
          <CardTitle className={cn("flex items-center gap-2", isRTL && "flex-row-reverse")}>
            <Download className="size-5" />
            {language === 'ar' ? 'البيانات والخصوصية' : 'Data & Privacy'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{language === 'ar' ? 'تصدير البيانات' : 'Export Data'}</p>
              <p className="text-sm text-muted-foreground">
                {language === 'ar' ? 'تحميل نسخة من بياناتك' : 'Download a copy of your data'}
              </p>
            </div>
            <Button variant="outline" onClick={handleExportData} className={cn("gap-2", isRTL && "flex-row-reverse")}>
              <Download className="size-4" />
              {language === 'ar' ? 'تصدير' : 'Export'}
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-destructive">{language === 'ar' ? 'حذف الحساب' : 'Delete Account'}</p>
              <p className="text-sm text-muted-foreground">
                {language === 'ar' ? 'حذف دائم لحسابك وبياناتك' : 'Permanently delete your account and data'}
              </p>
            </div>
            <Button variant="outline" onClick={handleDeleteAccount} className={cn("gap-2 text-destructive hover:text-destructive hover:bg-destructive/10", isRTL && "flex-row-reverse")}>
              <Trash2 className="size-4" />
              {language === 'ar' ? 'حذف' : 'Delete'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
