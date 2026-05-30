'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { User } from '@supabase/supabase-js'

import { Plus } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useLanguage } from '@/lib/contexts/language-context'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger
} from '@/components/ui/sidebar'

import { ChatHistorySection } from './sidebar/chat-history-section'
import { ChatHistorySkeleton } from './sidebar/chat-history-skeleton'
import { IconLogo } from './ui/icons'
import UserMenu from './user-menu'

interface AppSidebarProps {
  user: User | null
  dbRole?: string
}

export default function AppSidebar({ user, dbRole = 'user' }: AppSidebarProps) {
  const { t, isRTL } = useLanguage()

  return (
    <Sidebar side={isRTL ? 'right' : 'left'} variant="sidebar" collapsible="offcanvas">
      <SidebarHeader className="flex flex-row justify-between items-center">
        <Link href="/" className="flex items-center gap-2 px-2 py-3">
          <IconLogo className={cn('size-5')} />
          <span className="font-semibold text-sm">{t('appName')}</span>
        </Link>
        <SidebarTrigger />
      </SidebarHeader>
      <SidebarContent className="flex flex-col px-2 py-4 h-full">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/" className="flex items-center gap-2">
                <Plus className="size-4" />
                <span>{t('newChat')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="flex-1 overflow-y-auto">
          <Suspense fallback={<ChatHistorySkeleton />}>
            <ChatHistorySection />
          </Suspense>
        </div>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border px-2 py-2">
        {user && <UserMenu user={user} dbRole={dbRole} type="sidebar" />}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
