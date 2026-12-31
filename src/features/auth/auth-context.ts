import type { Session, User } from '@supabase/supabase-js'
import { createContext } from 'react'

export interface AuthState {
  session: Session | null
  user: User | null
  loading: boolean
  /**
   * Signs out of Supabase (when configured) and clears the local profile's
   * email via api.auth.signOut(). The guest flag is preserved, so the
   * profile-based signed-in semantics (guest vs email) stay intact.
   */
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState>({
  session: null,
  user: null,
  loading: true,
  signOut: async () => {
    // no-op default when no AuthProvider is mounted
  },
})
