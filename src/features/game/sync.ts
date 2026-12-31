import { useGame } from './store'
import type { Session } from './types'

const SYNC_CHANNEL_NAME = 'elites-store-sync'
const LIVE_TABS_KEY = 'elites_live_tabs'
const HEARTBEAT_MS = 2000
const OWNED_MS = 5000
const STALE_MS = 30000

const MY_TAB_ID = crypto.randomUUID()

interface SyncMessage {
  tabId: string
  session: Session
}

let initialized = false
let channel: BroadcastChannel | null = null
let applyingRemote = false
let lastSyncedSessions = ''
let heartbeatTimer: ReturnType<typeof setInterval> | null = null
let tabStorageKey: string | null = null

function readLiveTabs(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LIVE_TABS_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed as Record<string, number>
  } catch {
    return {}
  }
}

function pruneLiveTabs(tabs: Record<string, number>, now: number): Record<string, number> {
  const alive: Record<string, number> = {}
  for (const [id, seen] of Object.entries(tabs)) {
    if (typeof seen === 'number' && now - seen < STALE_MS) alive[id] = seen
  }
  return alive
}

/**
 * Resolves this document's tab id, minting a fresh one when a duplicated tab
 * still shares the id of another live document (heartbeat < 5s old).
 */
export function ensureUniqueTabId(tabKey: string): string {
  tabStorageKey = tabKey
  const now = Date.now()
  let id = sessionStorage.getItem(tabKey)
  const live = pruneLiveTabs(readLiveTabs(), now)
  const ownedByLiveTab = id !== null && typeof live[id] === 'number' && now - live[id] < OWNED_MS
  if (!id || ownedByLiveTab) {
    id = crypto.randomUUID()
    sessionStorage.setItem(tabKey, id)
  }
  live[id] = now
  localStorage.setItem(LIVE_TABS_KEY, JSON.stringify(live))
  startHeartbeat()
  return id
}

function startHeartbeat(): void {
  if (heartbeatTimer !== null) return
  const beat = () => {
    if (tabStorageKey === null) return
    const now = Date.now()
    const live = pruneLiveTabs(readLiveTabs(), now)
    const id = sessionStorage.getItem(tabStorageKey)
    if (id) live[id] = now
    localStorage.setItem(LIVE_TABS_KEY, JSON.stringify(live))
  }
  heartbeatTimer = setInterval(beat, HEARTBEAT_MS)
  window.addEventListener('beforeunload', () => {
    if (heartbeatTimer !== null) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
    if (tabStorageKey === null) return
    const id = sessionStorage.getItem(tabStorageKey)
    if (!id) return
    const live = pruneLiveTabs(readLiveTabs(), Date.now())
    delete live[id]
    localStorage.setItem(LIVE_TABS_KEY, JSON.stringify(live))
  })
}

/** Wires BroadcastChannel sync; called once from store.ts module scope. */
export function init(): void {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  lastSyncedSessions = JSON.stringify(useGame.getState().sessions)

  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(SYNC_CHANNEL_NAME)
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      const msg = event.data
      if (!msg || msg.tabId === MY_TAB_ID || typeof msg.session?.code !== 'string') return
      const session = msg.session
      applyingRemote = true
      try {
        useGame.setState((s) => ({ sessions: { ...s.sessions, [session.code]: session } }))
      } finally {
        applyingRemote = false
        lastSyncedSessions = JSON.stringify(useGame.getState().sessions)
      }
    }
  }

  useGame.subscribe((state, prev) => {
    if (applyingRemote || state.sessions === prev.sessions) return
    const snapshot = JSON.stringify(state.sessions)
    if (snapshot === lastSyncedSessions) return
    lastSyncedSessions = snapshot
    if (!channel) return
    for (const [code, session] of Object.entries(state.sessions)) {
      if (prev.sessions[code] !== session) {
        const msg: SyncMessage = { tabId: MY_TAB_ID, session }
        channel.postMessage(msg)
      }
    }
  })
}
