import { desc } from 'drizzle-orm'

import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'

import { AdminUsersClient } from '@/components/admin-users-client'

export default async function AdminUsersPage() {
  const allUsers = await db.select().from(users).orderBy(desc(users.createdAt))

  return <AdminUsersClient allUsers={allUsers} />
}
