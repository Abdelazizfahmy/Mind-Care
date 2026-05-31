import { sql } from 'drizzle-orm'

import { db } from '../lib/db'

async function check() {
  console.log('--- MESSAGE PARTS ---')
  const parts = await db.execute(sql`SELECT * FROM parts ORDER BY created_at DESC LIMIT 20`)
  console.log(JSON.stringify(parts, null, 2))
}

check().catch(console.error)
