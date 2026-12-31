export type SessionStatus =
  | 'draft'
  | 'scheduled'
  | 'live'
  | 'paused'
  | 'completed'
  | 'cancelled'

export type QuestionType = 'general' | 'personal' | 'ask_someone'

export type RoundPhase = 'category' | 'revealed'

export interface Question {
  id: string
  text: string
  category: string
  type: QuestionType
  used: boolean
}

export interface Player {
  id: string
  name: string
  joinedAt: number
}

export interface Round {
  spinBy: string
  spinByName: string
  category: string
  phase: RoundPhase
  questionId: string | null
  startedAt: number
}

export interface Invitation {
  id: string
  questionId: string
  fromId: string
  fromName: string
  toId: string
  toName: string
  status: 'pending' | 'accepted' | 'declined'
  createdAt: number
}

export interface HistoryEntry {
  questionId: string
  text: string
  category: string
  type: QuestionType
  spinByName: string
  answeredAt: number
}

export interface Session {
  code: string
  hostId: string
  name: string
  description: string
  date: string
  time: string
  venue: string
  status: SessionStatus
  categories: string[]
  questions: Question[]
  players: Player[]
  turnIndex: number
  round: Round | null
  history: HistoryEntry[]
  invitations: Invitation[]
  stats: {
    revealed: number
    answered: number
    skipped: number
    invitesSent: number
    invitesAccepted: number
  }
  createdAt: number
  startedAt: number | null
  endedAt: number | null
}

export interface Profile {
  name: string
  email: string
  guest: boolean
}
