import { createBrowserClient } from '@supabase/ssr'

import { getSupabaseAuthStorageKey } from './env'

export function createClient() {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    console.warn(
      'Supabase client configuration missing. Authentication features will be unavailable. ' +
        'To enable authentication, set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY at build time.'
    )
    throw new Error('Supabase not configured')
  }

  // Dynamic reverse-proxy override for mobile access on local network / Wi-Fi / Tailscale.
  // This routes all client-side Supabase requests through Next.js reverse proxy on port 3100,
  // bypassing any local firewall/port-8000 blockages.
  if (typeof window !== 'undefined') {
    url = window.location.origin + '/supabase-api'
    console.log('[Supabase Client] Client-side routing via Next.js Proxy:', url)
  }

  return createBrowserClient(url, key, {
    cookieOptions: {
      name: getSupabaseAuthStorageKey()
    }
  })
}
