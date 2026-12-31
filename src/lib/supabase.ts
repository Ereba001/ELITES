import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** False in local-only mode: the app runs, but every `supabase.*` call throws. */
export const isSupabaseConfigured = Boolean(url && anonKey)

if (!isSupabaseConfigured) {
  // Fail loudly in dev; Vercel build fails if env is missing at build time.
  console.error(
    '[supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY - copy .env.example to .env',
  )
}

const client =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      })
    : null

/** Typed stand-in: importing `supabase` never constructs a junk client; first use throws. */
const unconfigured = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    throw new Error(
      `[supabase] Supabase is not configured (supabase.${String(prop)} was accessed). ` +
        'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env - see .env.example.',
    )
  },
})

export const supabase: SupabaseClient = client ?? unconfigured
