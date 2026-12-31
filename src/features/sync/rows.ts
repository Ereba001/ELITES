import type {
  HistoryEntry,
  Invitation,
  Player,
  Question,
  Round,
  Session,
  SessionStatus,
} from '@/features/game/types'

export interface SessionRow {
  code: string
  host_id: string
  name: string
  description: string
  date: string
  time: string
  venue: string
  status: SessionStatus
  turn_index: number
  categories: string[]
  players: Player[]
  questions: Question[]
  round: Round | null
  history: HistoryEntry[]
  invitations: Invitation[]
  stats: Session['stats']
  scheduled_at?: string | null
  created_at: number
  started_at: number | null
  ended_at: number | null
  updated_at?: string
}

export function rowFromSession(session: Session): SessionRow {
  return {
    code: session.code,
    host_id: session.hostId,
    name: session.name,
    description: session.description,
    date: session.date,
    time: session.time,
    venue: session.venue,
    status: session.status,
    turn_index: session.turnIndex,
    categories: session.categories,
    players: session.players,
    questions: session.questions,
    round: session.round,
    history: session.history,
    invitations: session.invitations,
    stats: session.stats,
    created_at: session.createdAt,
    started_at: session.startedAt,
    ended_at: session.endedAt,
    updated_at: new Date().toISOString(),
  }
}

export function parseRow(row: SessionRow): Session {
  return {
    code: row.code,
    hostId: row.host_id,
    name: row.name ?? '',
    description: row.description ?? '',
    date: row.date ?? '',
    time: row.time ?? '',
    venue: row.venue ?? '',
    status: row.status ?? 'draft',
    categories: row.categories ?? [],
    questions: row.questions ?? [],
    players: row.players ?? [],
    turnIndex: row.turn_index ?? 0,
    round: row.round ?? null,
    history: row.history ?? [],
    invitations: row.invitations ?? [],
    stats: row.stats ?? {
      revealed: 0,
      answered: 0,
      skipped: 0,
      invitesSent: 0,
      invitesAccepted: 0,
    },
    createdAt: row.created_at ?? Date.now(),
    startedAt: row.started_at ?? null,
    endedAt: row.ended_at ?? null,
  }
}

export function hashSession(session: Session): string {
  const json = JSON.stringify(session)
  let hash = 0x811c9dc5
  for (let i = 0; i < json.length; i++) {
    hash ^= json.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `fnv1a-${(hash >>> 0).toString(16)}`
}
