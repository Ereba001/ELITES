import { useEffect } from 'react'
import { useGame } from '@/features/game/store'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { getPushHandler, markSynced } from './push'
import { parseRow, type SessionRow } from './rows'

export function RealtimeSync() {
  useEffect(() => {
    if (!isSupabaseConfigured) return

    const channel = supabase
      .channel('elites:sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sessions' },
        (payload) => {
          const row = payload.new as SessionRow | null
          if (!row?.code) return
          const parsed = parseRow(row)
          const store = useGame.getState()
          if (!store.sessions[parsed.code]) {
            store.upsertSession(parsed.code, parsed)
          } else {
            store.updateSession(parsed.code, parsed)
          }
          const applied = store.sessions[parsed.code]
          if (applied) markSynced(parsed.code, applied)
        },
      )
      .subscribe()

    const timer = window.setInterval(() => {
      const push = getPushHandler()
      if (!push) return
      const sessions = useGame.getState().sessions
      for (const [code, session] of Object.entries(sessions)) {
        void push(code, session)
      }
    }, 2000)

    return () => {
      window.clearInterval(timer)
      void supabase.removeChannel(channel)
    }
  }, [])

  return null
}
