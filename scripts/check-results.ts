import { desc } from 'drizzle-orm'

import { db } from '../lib/db'
import { doctors,personalityProfiles, userProfiles } from '../lib/db/schema'

async function check() {
  console.log('--- USER PROFILES ---')
  const profiles = await db.select().from(userProfiles)
  console.log(JSON.stringify(profiles, null, 2))

  console.log('\n--- PERSONALITY PROFILES ---')
  const pProfiles = await db.select().from(personalityProfiles)
  console.log(JSON.stringify(pProfiles, null, 2))

  console.log('\n--- SEEDED DOCTORS COUNT ---')
  const docs = await db.select().from(doctors)
  console.log(`Total doctors: ${docs.length}`)
  if (docs.length > 0) {
    console.log('First doctor sample:', docs[0])
  }
}

check().catch(console.error)
