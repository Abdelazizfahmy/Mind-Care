import { redirect } from 'next/navigation'

import { eq } from 'drizzle-orm'

import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { createClient } from '@/lib/supabase/server'

import { AdminScrollWrapper } from '@/components/admin-scroll-wrapper'

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1)

  if (!dbUser || dbUser.length === 0 || dbUser[0].role !== 'admin') {
    redirect('/')
  }

  return (
    <AdminScrollWrapper>
      {children}
    </AdminScrollWrapper>
  )
}
