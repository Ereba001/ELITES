import { useEffect } from 'react'
import { useGame } from '@/features/game/store'
import { api } from '@/lib/api'
import { isSupabaseConfigured, publicSupabase } from '@/lib/supabase'
import { getPushHandler, markSynced } from './push'
import { parseRow, type SessionRow } from './rows'

export function RealtimeSync() {
  useEffect(() => {
    if (!isSupabaseConfigured) return

    const pendingInitialSync = new Set(Object.keys(useGame.getState().sessions))
    const resolvingInitialSync = new Set<string>()
    const reportedLookupErrors = new Set<string>()

    const reconcileInitialSession = async (code: string) => {
      if (!pendingInitialSync.has(code) || resolvingInitialSync.has(code)) return
      resolvingInitialSync.add(code)
      try {
        const remote = await api.sessions.find(code)
        if (remote) markSynced(code, remote)
        pendingInitialSync.delete(code)
        reportedLookupErrors.delete(code)
      } catch (error) {
        if (!reportedLookupErrors.has(code)) {
          console.error('[sync] initial session lookup failed; will retry', code, error)
          reportedLookupErrors.add(code)
        }
      } finally {
        resolvingInitialSync.delete(code)
      }
    }

    const channel = publicSupabase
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
          const applied = useGame.getState().sessions[parsed.code]
          if (applied) markSynced(parsed.code, applied)
        },
      )
      .subscribe((status, error) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error('[sync] realtime subscription failed', status, error)
        }
      })

    for (const code of pendingInitialSync) void reconcileInitialSession(code)

    const timer = window.setInterval(() => {
      const push = getPushHandler()
      if (!push) return
      const sessions = useGame.getState().sessions
      for (const [code, session] of Object.entries(sessions)) {
        if (pendingInitialSync.has(code)) {
          void reconcileInitialSession(code)
          continue
        }
        void push(code, session)
      }
    }, 2000)

    return () => {
      window.clearInterval(timer)
      void publicSupabase.removeChannel(channel)
    }
  }, [])

  return null
}
