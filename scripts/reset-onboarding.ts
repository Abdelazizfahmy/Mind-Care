import { eq } from 'drizzle-orm'

import { db } from '../lib/db'
import { userProfiles } from '../lib/db/schema'

async function reset() {
  const userId = 'c97d0a33-7c35-4b56-bb2a-b205216c8d06'
  console.log(`Resetting onboarding status for user: ${userId}...`)
  await db.delete(userProfiles).where(eq(userProfiles.userId, userId))
  console.log('Successfully deleted user profile. Onboarding will trigger on next visit!')
}

reset().catch(console.error)
