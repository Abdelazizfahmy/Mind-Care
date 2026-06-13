'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { User } from '@supabase/supabase-js'
import {
  Activity,
  BookOpen,
  Brain,
  Cpu,
  History,
  LayoutDashboard,
  Pill,
  Plus,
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
  const router = useRouter()

  return (
    <Sidebar side={isRTL ? 'right' : 'left'} variant="sidebar" collapsible="offcanvas">
      <SidebarHeader className="flex flex-row justify-between items-center">
        <div
          onClick={() => router.push('/')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              router.push('/')
            }
          }}
          role="link"
          tabIndex={0}
          className="flex items-center gap-2 px-2 py-3 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring rounded-md"
          aria-label={t('appName')}
        >
          <IconLogo className={cn('size-5')} />
          <span className="font-semibold text-sm">{t('appName')}</span>
        </div>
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

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/memory" className="flex items-center gap-2">
                <History className="size-4" />
                <span>{t('longTermMemory')}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/ollama" className="flex items-center gap-2">
                <Cpu className="size-4" />
                <span>{t('ollamaDashboard')}</span>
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
