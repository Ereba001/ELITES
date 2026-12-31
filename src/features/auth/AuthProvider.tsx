import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { AuthContext, type AuthState } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  // Local-only mode (no env vars) finishes loading immediately; the store
  // profile still decides signed-in state.
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured) return

    // Initial load once, outside the listener (research: supabase-realtime.md §6)
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      // Use the session argument directly - never call getSession() here
      setSession(next)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signOut = useCallback(async () => {
    // Local profile first: clears email, keeps guest flag (signed-in = profile.email).
    await api.auth.signOut()
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut()
      } catch {
        // Network/auth errors must never block the local sign-out path.
      }
    }
    setSession(null)
  }, [])

  const value: AuthState = {
    session,
    user: session?.user ?? null,
    loading,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
