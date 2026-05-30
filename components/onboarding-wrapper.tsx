'use client'

import { useEffect, useState } from 'react'

import { getUserProfile } from '@/lib/db/profile-actions'

import { OnboardingModal } from './onboarding-modal'

export function OnboardingWrapper({ userId }: { userId: string | null | undefined }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!userId || userId === 'anonymous-user' || userId === 'anonymous') return

    const checkProfile = async () => {
      try {
        const profile = await getUserProfile(userId)
        if (!profile || !profile.onboarded) {
          setOpen(true)
        }
      } catch (error) {
        console.error('Failed to check onboarding profile:', error)
      }
    }

    checkProfile()
  }, [userId])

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
