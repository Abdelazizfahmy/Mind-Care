'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import { User } from '@supabase/supabase-js'
import { Camera, ChevronsUpDown, Link2, Loader2, LogOut, Palette, Settings, User as UserIcon } from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'
import { updateUserAvatar } from '@/lib/db/profile-actions'
import { createClient } from '@/lib/supabase/client'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar'

import { Button } from './ui/button'
import { ThemeMenuItems } from './theme-menu-items'

const resolveAvatarUrl = (url: string | null | undefined) => {
  if (!url) return undefined
  if (url.startsWith('http://supabase-kong:8000')) {
    return url.replace('http://supabase-kong:8000', 'http://localhost:8000')
  }
  return url
}

interface UserMenuProps {
  user: User
  dbRole?: string
  type?: 'header' | 'sidebar'
}

export default function UserMenu({ user, dbRole = 'user', type = 'header' }: UserMenuProps) {
  const { t, language, isRTL } = useLanguage()
  const router = useRouter()
  const { isMobile } = useSidebar()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(
    resolveAvatarUrl(user.user_metadata?.avatar_url || user.user_metadata?.picture)
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentAvatarUrl(resolveAvatarUrl(user.user_metadata?.avatar_url || user.user_metadata?.picture))
  }, [user.user_metadata?.avatar_url, user.user_metadata?.picture])

  const userName =
    user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'User'

  const getInitials = (name: string, email: string | undefined) => {
    if (name && name !== 'User') {
      const names = name.split(' ')
      if (names.length > 1) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase()
      }
      return name.substring(0, 2).toUpperCase()
    }
    if (email) {
      return email.split('@')[0].substring(0, 2).toUpperCase()
    }
    return 'U'
  }

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        language === 'ar'
          ? 'حجم الملف كبير جداً (الأقصى 5 ميجابايت)'
          : 'File too large (max 5MB)'
      )
      return
    }

    setIsUploading(true)
    const toastId = toast.loading(
      language === 'ar' ? 'جاري رفع الصورة الشخصية...' : 'Uploading avatar...'
    )

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('chatId', 'avatars')

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (!res.ok) {
        throw new Error('Upload failed')
      }

      const { file: uploaded } = await res.json()
      const publicUrl = uploaded.url

      // Update Supabase Auth user metadata
      const supabase = createClient()
      const { error: authError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      })

      if (authError) throw authError

      // Update DB user_profiles table
      await updateUserAvatar(user.id, publicUrl)

      setCurrentAvatarUrl(publicUrl)
      toast.success(
        language === 'ar'
          ? 'تم تحديث الصورة الشخصية بنجاح!'
          : 'Avatar updated successfully!',
        { id: toastId }
      )
      router.refresh()
    } catch (err: any) {
      console.error(err)
      toast.error(
        language === 'ar' ? 'فشل تحديث الصورة الشخصية' : 'Failed to update avatar',
        { id: toastId }
      )
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg"
        onChange={handleAvatarChange}
        className="hidden"
        aria-label="Upload Avatar"
      />
      <DropdownMenu>
        {type === 'sidebar' ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="w-full justify-between data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground border border-transparent hover:border-sidebar-border transition-all duration-200"
                  aria-label={userName}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Avatar className="size-8 rounded-full border border-sidebar-border">
                      <AvatarImage src={currentAvatarUrl} alt={userName} />
                      <AvatarFallback className="rounded-full text-xs font-semibold">
                        {getInitials(userName, user.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`grid flex-1 text-sm leading-tight group-data-[collapsible=icon]:hidden ${isRTL ? 'text-right' : 'text-left'}`}>
                      <span className="truncate font-semibold text-sidebar-foreground">
                        {userName}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </div>
                  </div>
                  <ChevronsUpDown className={`size-4 shrink-0 opacity-50 group-data-[collapsible=icon]:hidden ${isRTL ? 'mr-auto' : 'ml-auto'}`} />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : (
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative size-6 rounded-full" aria-label={userName}>
              <Avatar className="size-6">
                <AvatarImage src={currentAvatarUrl} alt={userName} />
                <AvatarFallback>{getInitials(userName, user.email)}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
        )}
        <DropdownMenuContent
          className="w-60"
          align={type === 'sidebar' ? (isMobile ? 'start' : (isRTL ? 'end' : 'start')) : 'end'}
          side={type === 'sidebar' ? (isMobile ? 'top' : (isRTL ? 'left' : 'right')) : 'bottom'}
          sideOffset={8}
          forceMount
        >
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none truncate">
                {userName}
              </p>
              <p className="text-xs leading-none text-muted-foreground truncate">
                {user.email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleAvatarClick} disabled={isUploading}>
            {isUploading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Camera className="mr-2 h-4 w-4" />
            )}
            <span>
              {language === 'ar' ? 'تغيير الصورة الشخصية' : 'Change Avatar'}
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push('/profile')}>
            <UserIcon className="mr-2 h-4 w-4" />
            <span>{t('profile')}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Palette className="mr-2 h-4 w-4" />
              <span>{t('theme')}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <ThemeMenuItems />
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          {dbRole === 'admin' && (
            <DropdownMenuItem onClick={() => router.push('/admin')}>
              <Settings className="mr-2 h-4 w-4" />
              <span>{t('adminPanel')}</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>{t('logout')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
