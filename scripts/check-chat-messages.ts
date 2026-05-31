import { eq } from 'drizzle-orm'
import { sql } from 'drizzle-orm'

import { db } from '../lib/db'

async function check() {
  console.log('--- SHOW TABLES ---')
  const tables = await db.execute(sql`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`)
  console.log(tables)

  console.log('--- CHATS ---')
  const chats = await db.execute(sql`SELECT * FROM chats ORDER BY created_at DESC LIMIT 5`)
  console.log(JSON.stringify(chats, null, 2))

  console.log('\n--- MESSAGES ---')
  const messages = await db.execute(sql`SELECT * FROM messages ORDER BY created_at DESC LIMIT 10`)
  console.log(JSON.stringify(messages, null, 2))
}

check().catch(console.error)
