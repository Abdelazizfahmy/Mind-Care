'use client'

import { useEffect, useState } from 'react'

import { useLanguage } from '@/lib/contexts/language-context'
import { getUserProfile } from '@/lib/db/profile-actions'

import { OnboardingModal } from './onboarding-modal'

export function OnboardingWrapper({ userId }: { userId: string | null | undefined }) {
  const [open, setOpen] = useState(false)
  const { language, setLanguage } = useLanguage()

  useEffect(() => {
    if (!userId || userId === 'anonymous-user' || userId === 'anonymous') return

    const checkProfile = async () => {
      try {
        const profile = await getUserProfile(userId)
        if (profile) {
          if (profile.language && profile.language !== language) {
            setLanguage(profile.language as any)
          }
          if (!profile.onboarded) {
            setOpen(true)
          }
        } else {
          setOpen(true)
        }
      } catch (error) {
        console.error('Failed to check onboarding profile:', error)
      }
    }

    checkProfile()
  }, [userId, language, setLanguage])

  if (!userId || userId === 'anonymous-user' || userId === 'anonymous') return null

  return (
    <OnboardingModal
      userId={userId}
      open={open}
      onOpenChange={setOpen}
      onComplete={() => setOpen(false)}
    />
  )
}
