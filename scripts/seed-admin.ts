import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import { existsSync } from 'node:fs'

dotenv.config({ path: '.env.local' })
dotenv.config({ path: '.env.docker' })

const isDockerRuntime = existsSync('/.dockerenv')

const supabaseUrl = isDockerRuntime
  ? process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  : process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_INTERNAL_URL
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const adminEmail = (process.env.LOCAL_ADMIN_EMAIL ?? 'admin@codebyatta.com')
  .trim()
  .toLowerCase()
const adminPassword = (process.env.LOCAL_ADMIN_PASSWORD ?? 'ATTAatta.1').trim()

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error(
    'Missing SUPABASE_INTERNAL_URL or NEXT_PUBLIC_SUPABASE_URL, or SUPABASE_SERVICE_ROLE_KEY in .env.docker/.env.local'
  )
  process.exit(1)
}

if (!adminEmail || !adminPassword) {
  console.error('Missing LOCAL_ADMIN_EMAIL or LOCAL_ADMIN_PASSWORD')
  process.exit(1)
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function seedAdmin() {
  console.log('Seeding super admin account...')

  // 1. Create or retrieve the user in auth.users
  const { data: adminUser, error: createUserError } =
    await supabaseAdmin.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true
    })

  let userId = adminUser?.user?.id

  if (createUserError) {
    if (
      createUserError.message.includes('already registered') ||
      createUserError.message.includes('already exists') ||
      createUserError.status === 422
    ) {
      console.log('Admin user already exists in auth.users. Retrieving ID...')

      const { data: usersData, error: listError } =
        await supabaseAdmin.auth.admin.listUsers()

      if (listError) {
        console.error('Error fetching users:', listError)
        process.exit(1)
      }

      const existing = usersData.users.find(u => u.email === adminEmail)

      if (!existing) {
        console.error('Could not find existing admin user.')
        process.exit(1)
      }
      userId = existing.id
    } else {
      console.error('Error creating admin user:', createUserError)
      process.exit(1)
    }
  }

  if (!userId) {
    console.error('Failed to get user ID.')
    process.exit(1)
  }

  const { error: updateUserError } =
    await supabaseAdmin.auth.admin.updateUserById(userId, {
      email: adminEmail,
      password: adminPassword,
      email_confirm: true
    })

  if (updateUserError) {
    console.error('Error updating admin auth user:', updateUserError)
    process.exit(1)
  }

  console.log(`Admin user ID: ${userId}`)

  // 2. Set the role to 'admin' in public.users
  const { error: updateError } = await supabaseAdmin.from('users').upsert({
    id: userId,
    email: adminEmail,
    role: 'admin',
    updated_at: new Date().toISOString()
  })

  if (updateError) {
    console.error('Error updating user role in public.users:', updateError)
    process.exit(1)
  }

  console.log(`Super admin seeded successfully for ${adminEmail}`)
}

seedAdmin().catch(err => {
  console.error(err)
  process.exit(1)
})
