import { getCurrentUserId } from '@/lib/auth/get-current-user'

import { ProfileClient } from '@/components/profile-client'

export default async function ProfilePage() {
  // Rebuild trigger touch comment
  const userId = await getCurrentUserId()
  return <ProfileClient userId={userId ?? null} />
}
