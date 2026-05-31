'use client'

import { Suspense } from 'react'
import Link from 'next/link'

import { User } from '@supabase/supabase-js'
import {
  Activity,
  Brain,
  LayoutDashboard,
  Pill,
  Plus,
  BookOpen,
  Target
} from 'lucide-react'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'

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
      <SidebarContent className="flex flex-col px-2 py-4 h-full gap-4">
        {/* Main Features Menu */}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/" className="flex items-center gap-2">
                <Plus className="size-4" />
                <span>{t('newChat')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard" className="flex items-center gap-2">
                <LayoutDashboard className="size-4" />
                <span>{t('dashboard')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/assessments" className="flex items-center gap-2">
                <Brain className="size-4" />
                <span>{t('assessments')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/tracking" className="flex items-center gap-2">
                <Activity className="size-4" />
                <span>{t('tracking')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/pharmacology" className="flex items-center gap-2">
                <Pill className="size-4" />
                <span>{t('pharmacology')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/journal" className="flex items-center gap-2">
                <BookOpen className="size-4" />
                <span>{t('journal')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/goals" className="flex items-center gap-2">
                <Target className="size-4" />
                <span>{t('goals')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <div className="border-t border-sidebar-border my-2" />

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
