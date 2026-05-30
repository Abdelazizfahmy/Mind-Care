import { db } from '../lib/db'
import { sql } from 'drizzle-orm'

async function check() {
  console.log('--- MESSAGE PARTS ---')
  const parts = await db.execute(sql`SELECT * FROM parts ORDER BY created_at DESC LIMIT 20`)
  console.log(JSON.stringify(parts, null, 2))
}

check().catch(console.error)
