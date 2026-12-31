import type { Session } from '@/features/game/types'
import { api } from '@/lib/api'
import { isSupabaseConfigured } from '@/lib/supabase'
import { hashSession } from './rows'

export type PushHandler = (code: string, session: Session) => void | Promise<void>

let handler: PushHandler | null = null

export function registerPushHandler(next: PushHandler): void {
  handler = next
}

export function getPushHandler(): PushHandler | null {
  return handler
}

const lastSent = new Map<string, string>()

export function markSynced(code: string, session: Session): void {
  lastSent.set(code, hashSession(session))
}

export async function pushSession(code: string, session: Session): Promise<void> {
  if (!isSupabaseConfigured) return
  const hash = hashSession(session)
  if (lastSent.get(code) === hash) return
  try {
    await api.sessions.push(code, session)
    lastSent.set(code, hash)
  } catch (error) {
    console.warn('[sync] push failed; will retry next tick', code, error)
  }
}

registerPushHandler(pushSession)
