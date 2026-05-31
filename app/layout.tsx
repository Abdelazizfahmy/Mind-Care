import type { Metadata, Viewport } from 'next'
import { Inter as FontSans, Cairo as FontArabic } from 'next/font/google'

import { Analytics } from '@vercel/analytics/next'
import { eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { LanguageProvider } from '@/lib/contexts/language-context'
import { UserProvider } from '@/lib/contexts/user-context'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { hasSupabaseServerConfig } from '@/lib/supabase/env'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

import { SidebarProvider } from '@/components/ui/sidebar'
import { Toaster } from '@/components/ui/sonner'

import AppSidebar from '@/components/app-sidebar'
import ArtifactRoot from '@/components/artifact/artifact-root'
import Header from '@/components/header'
import { KeyboardShortcutHandler } from '@/components/keyboard-shortcut-handler'
import { OnboardingWrapper } from '@/components/onboarding-wrapper'
import { ThemeProvider } from '@/components/theme-provider'

import './globals.css'

const fontSans = FontSans({
  subsets: ['latin'],
  variable: '--font-sans'
})

const fontArabic = FontArabic({
  subsets: ['arabic'],
  variable: '--font-arabic',
  weight: ['300', '400', '500', '600', '700', '800']
})

const title = 'MindCare'
const description =
  'AI-powered research engine with deep web crawling, intelligent search, and generative UI — powered by local Firecrawl & SearXNG.'

export const metadata: Metadata = {
  metadataBase: new URL('http://localhost:3100'),
  title,
  description,
  openGraph: {
    title,
    description
  },
  twitter: {
    title,
    description,
    card: 'summary_large_image',
    creator: '@miiura'
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1
}

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  const isCloudDeployment = process.env.MINDCARE_CLOUD_DEPLOYMENT === 'true'
  let user = null
  let dbRole = 'user'

  if (hasSupabaseServerConfig()) {
    const supabase = await createClient()
    const {
      data: { user: supabaseUser }
    } = await supabase.auth.getUser()
    user = supabaseUser

    if (user) {
      try {
        const dbUser = await db
          .select()
          .from(users)
          .where(eq(users.id, user.id))
          .limit(1)
        if (dbUser.length > 0) {
          dbRole = dbUser[0].role
        }
      } catch (e) {
        console.error('Failed to fetch user role', e)
      }
    }
  }

  const userId = user?.id ?? (await getCurrentUserId())

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          'fixed inset-0 flex flex-col font-sans antialiased overflow-hidden',
          fontSans.variable,
          fontArabic.variable
        )}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            <UserProvider hasUser={!!userId}>
              <SidebarProvider defaultOpen={false}>
                {userId && <AppSidebar user={user} dbRole={dbRole} />}
                <KeyboardShortcutHandler />
                <OnboardingWrapper userId={userId} />
                <div className="flex flex-col flex-1 min-w-0">
                  <Header user={user} dbRole={dbRole} />
                  <main className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
                    <ArtifactRoot>{children}</ArtifactRoot>
                  </main>
                </div>
              </SidebarProvider>
            </UserProvider>
            <Toaster />
            {isCloudDeployment && <Analytics />}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
