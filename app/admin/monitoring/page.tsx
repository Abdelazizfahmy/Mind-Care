import { count } from 'drizzle-orm'

import { db } from '@/lib/db'
import { chats, messages, users } from '@/lib/db/schema'

import { MonitoringClient } from '@/components/monitoring-client'

export default async function AdminMonitoringPage() {
  const [totalUsers] = await db.select({ value: count() }).from(users)
  const [totalChats] = await db.select({ value: count() }).from(chats)
  const [totalMessages] = await db.select({ value: count() }).from(messages)

  return <MonitoringClient totalUsers={totalUsers.value} totalChats={totalChats.value} totalMessages={totalMessages.value} />
}
