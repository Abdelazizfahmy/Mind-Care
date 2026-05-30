import { createClient } from '@supabase/supabase-js'
import { config as loadEnv } from 'dotenv'

loadEnv({ path: '.env.docker', override: false })
loadEnv({ path: '.env.local', override: false })

export const authBaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://localhost:8000'
export const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
export const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
export const adminEmail =
  process.env.LOCAL_ADMIN_EMAIL ?? 'admin@codebyatta.com'
export const adminPassword =
  process.env.LOCAL_ADMIN_PASSWORD ?? 'ATTAatta.1'

export function createPublicClient() {
  return createClient(authBaseUrl, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

export function createServiceClient() {
  return createClient(authBaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

export function randomEmail(prefix = 'auth-e2e') {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return `${prefix}-${suffix}@example.com`
}

export async function createConfirmedUser(
  email = randomEmail('user'),
  password = 'Mindcare.Auth.123!'
) {
  const adminClient = createServiceClient()
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  })

  if (error) {
    throw error
  }

  return { adminClient, email, password, user: data.user }
}
