'use client'

// import Link from 'next/link' // No longer needed directly here for Sign In button
import React, { useState } from 'react'
import { usePathname } from 'next/navigation'

import { User } from '@supabase/supabase-js'

import { useLanguage } from '@/lib/contexts/language-context'
import { cn } from '@/lib/utils'

import { useSidebar } from '@/components/ui/sidebar'

import { Button } from './ui/button'
// import { Button } from './ui/button' // No longer needed directly here for Sign In button
import GuestMenu from './guest-menu' // Import the new GuestMenu component
import LanguageSwitcher from './language-switcher'

interface HeaderProps {
  user: User | null
  dbRole?: string
}

export const Header: React.FC<HeaderProps> = ({ user, dbRole = 'user' }) => {
  const { open } = useSidebar()
  const { isRTL } = useLanguage()
  const pathname = usePathname()
  const isRootPage = pathname === '/'

  return (
    <>
      <header
        className={cn(
          'absolute top-0 p-2 md:p-3 flex justify-between items-center z-10 backdrop-blur-sm lg:backdrop-blur-none bg-background/80 lg:bg-transparent transition-[width] duration-200 ease-linear',
          open ? 'md:w-[calc(100%-var(--sidebar-width))]' : 'md:w-full',
          'w-full',
          isRTL ? 'left-0' : 'right-0'
        )}
      >
        {/* This div can be used for a logo or title on the left if needed */}
        <div></div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          {!user && <GuestMenu />}
        </div>
      </header>
    </>
  )
}

export default Header
