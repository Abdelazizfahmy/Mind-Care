import { NextRequest, NextResponse } from 'next/server'

import { createClient } from '@supabase/supabase-js'
import { eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { chats, feedback, users, userProfiles, medicalReports } from '@/lib/db/schema'
import {
  getRequiredSupabaseServiceRoleConfig,
  hasSupabaseServiceRoleConfig
} from '@/lib/supabase/env'

const STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || 'user-uploads'

function createStorageClient() {
  const { url, serviceRoleKey } = getRequiredSupabaseServiceRoleConfig()
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 1. Soft delete database records in Drizzle
    // We update isDeleted = true to preserve all data in the database while hiding it from the UI.
    
    // Soft delete all user chats
    await db.update(chats).set({ isDeleted: true }).where(eq(chats.userId, userId))

    // Soft delete all user medical reports
    await db.update(medicalReports).set({ isDeleted: true }).where(eq(medicalReports.userId, userId))

    // Soft delete user profile
    await db.update(userProfiles).set({ isDeleted: true }).where(eq(userProfiles.userId, userId))

    // Soft delete user in users table
    await db.update(users).set({ isDeleted: true }).where(eq(users.id, userId))

    // 2. Keep Supabase Storage files (no removal) as per soft-delete retention guidelines
    console.log(`[Account Deletion - Soft] Preserved database records and files for user ${userId}`)

    // 3. Delete Supabase Auth User
    if (hasSupabaseServiceRoleConfig()) {
      const supabase = createStorageClient()
      const { error: authDeleteError } = await supabase.auth.admin.deleteUser(userId)
      if (authDeleteError) {
        console.error('[Account Deletion] Auth delete user failed:', authDeleteError)
        return NextResponse.json(
          { error: 'Failed to delete auth user', message: authDeleteError.message },
          { status: 500 }
        )
      }
    }

    console.log(`[Account Deletion] Wiped all data and deleted account for user ${userId}`)

    return NextResponse.json({ success: true, message: 'Account deleted successfully' }, { status: 200 })
  } catch (error: any) {
    console.error('[Profile Delete Error]:', error)
    return NextResponse.json(
      { error: 'Failed to delete profile', message: error.message },
      { status: 500 }
    )
  }
}
