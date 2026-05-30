const getEnvValue = (key: string) => process.env[key]?.trim() ?? ''

export const getSupabasePublicUrl = () => getEnvValue('NEXT_PUBLIC_SUPABASE_URL')

export const getSupabaseInternalUrl = () =>
  getEnvValue('SUPABASE_INTERNAL_URL')

export const getSupabaseServerUrl = () =>
  getSupabaseInternalUrl() || getSupabasePublicUrl()

export const getSupabaseAnonKey = () =>
  getEnvValue('NEXT_PUBLIC_SUPABASE_ANON_KEY')

export const getSupabaseServiceRoleKey = () =>
  getEnvValue('SUPABASE_SERVICE_ROLE_KEY')

export const hasSupabaseServerConfig = () =>
  Boolean(getSupabaseServerUrl() && getSupabaseAnonKey())

export const hasSupabaseServiceRoleConfig = () =>
  Boolean(getSupabaseServerUrl() && getSupabaseServiceRoleKey())

export const getSupabaseAuthStorageKey = () => {
  const url = getSupabasePublicUrl() || getSupabaseServerUrl()

  if (!url) {
    return ''
  }

  try {
    const hostname = new URL(url).hostname.split('.')[0]
    return `sb-${hostname}-auth-token`
  } catch {
    return ''
  }
}

export function getRequiredSupabaseServerConfig() {
  const url = getSupabaseServerUrl()
  const anonKey = getSupabaseAnonKey()

  if (!url || !anonKey) {
    throw new Error(
      'Missing SUPABASE_INTERNAL_URL or NEXT_PUBLIC_SUPABASE_URL, or NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    )
  }

  return { url, anonKey }
}

export function getRequiredSupabaseServiceRoleConfig() {
  const url = getSupabaseServerUrl()
  const serviceRoleKey = getSupabaseServiceRoleKey()

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Missing SUPABASE_INTERNAL_URL or NEXT_PUBLIC_SUPABASE_URL, or SUPABASE_SERVICE_ROLE_KEY.'
    )
  }

  return { url, serviceRoleKey }
}
