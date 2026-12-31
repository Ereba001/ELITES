import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { useGame } from '@/features/game/store'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { RealtimeSync } from '@/features/sync/RealtimeSync'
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
      if (data.session?.user && !useGame.getState().profile.name) {
        const user = data.session.user
        const displayName =
          user.user_metadata?.full_name || user.email?.split('@')[0] || 'Guest'
        useGame.setState((s) => ({
          ...s,
          profile: { name: displayName, email: user.email ?? '', guest: false },
        }))
      }
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      // Use the session argument directly - never call getSession() here
      setSession(next)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signOut = useCallback(async () => {
    await api.auth.signOut()
    setSession(null)
  }, [])

  const value: AuthState = {
    session,
    user: session?.user ?? null,
    loading,
    signOut,
  }

  return (
    <AuthContext.Provider value={value}>
      <RealtimeSync />
      {children}
    </AuthContext.Provider>
  )
}
