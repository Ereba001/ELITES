import { useEffect } from 'react'
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { buildDefaultQuestions, DEFAULT_CATEGORIES } from './defaultQuestions'
import { ensureUniqueTabId, init } from './sync'
import type {
  Invitation,
  Profile,
  Question,
  QuestionType,
  Round,
  Session,
} from './types'

function randomItem<T>(items: T[]): T {
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  const value = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0
  return items[value % items.length]
}

const TAB_ID_KEY = 'elites_tab_player_id'

/** Index of the current spinner, normalized for legacy sessions missing turnIndex. */
function currentTurnIndex(session: Session): number {
  const n = session.players.length
  if (n === 0) return 0
  const t = session.turnIndex
  return Number.isFinite(t) ? ((t % n) + n) % n : 0
}

/** Turn index after a round completes: next player still in the session. */
function advanceTurnIndex(session: Session): number {
  const n = session.players.length
  if (n === 0) return 0
  return (currentTurnIndex(session) + 1) % n
}

/** Id of the player whose turn it is to spin, or null when no players remain. */
export function spinnerId(session: Session): string | null {
  const n = session.players.length
  if (n === 0) return null
  return session.players[currentTurnIndex(session)].id
}

/** Name of the current spinner, or null when no players remain. */
export function spinnerName(session: Session): string | null {
  const n = session.players.length
  if (n === 0) return null
  return session.players[currentTurnIndex(session)].name
}

function tabPlayerId(): string {
  return ensureUniqueTabId(TAB_ID_KEY)
}

interface CreateInput {
  name: string
  description: string
  date: string
  time: string
  venue: string
  categories: string[]
}

interface GameState {
  profile: Profile
  sessions: Record<string, Session>
  activeCode: string | null
  myId: string
  setProfile: (name: string, email?: string, guest?: boolean) => void
  createSession: (input: CreateInput) => string
  updateSession: (code: string, patch: Partial<Session>) => void
  upsertSession: (code: string, session: Session) => void
  deleteSession: (code: string) => void
  joinSession: (code: string, name: string) => { ok: boolean; error?: string }
  leaveSession: (code: string) => void
  setActive: (code: string | null) => void
  startSession: (code: string) => boolean
  generateDefaultQuestions: (code: string) => number
  pauseSession: (code: string) => void
  resumeSession: (code: string) => void
  endSession: (code: string) => void
  spin: (code: string) => string | null
  revealQuestion: (code: string) => void
  markAnswered: (code: string) => boolean
  skipRound: (code: string) => void
  invite: (code: string, toId: string) => void
  respondInvitation: (code: string, invitationId: string, accept: boolean) => void
  addCategory: (code: string, category: string) => void
  removeCategory: (code: string, category: string) => void
  addQuestion: (code: string, text: string, category: string, type: QuestionType) => void
  removeQuestion: (code: string, questionId: string) => void
  clearQuestions: (code: string) => void
  importQuestions: (code: string, questions: Array<{ text: string; category: string; type: QuestionType }>) => void
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      profile: { name: '', email: '', guest: true },
      sessions: {},
      activeCode: null,
      myId: typeof window !== 'undefined' ? tabPlayerId() : '',

      setProfile: (name, email = '', guest = false) =>
        set({ profile: { name, email, guest } }),

      createSession: (input) => {
        let code = ''
        const existing = get().sessions
        do {
          code = generateCode()
        } while (existing[code])

        const session: Session = {
          code,
          hostId: get().myId,
          name: input.name.trim(),
          description: input.description.trim(),
          date: input.date,
          time: input.time,
          venue: input.venue.trim(),
          status: 'draft',
          categories: input.categories.length > 0 ? input.categories : [...DEFAULT_CATEGORIES],
          questions: [],
          players: [
            {
              id: get().myId,
              name: get().profile.name?.trim() || 'Host',
              joinedAt: Date.now(),
            },
          ],
          round: null,
          turnIndex: 0,
          history: [],
          invitations: [],
          stats: { revealed: 0, answered: 0, skipped: 0, invitesSent: 0, invitesAccepted: 0 },
          createdAt: Date.now(),
          startedAt: null,
          endedAt: null,
        }

        set((s) => ({
          sessions: { ...s.sessions, [code]: session },
          activeCode: code,
        }))
        return code
      },

      updateSession: (code, patch) =>
        set((s) => {
          const session = s.sessions[code]
          if (!session) return s
          return { sessions: { ...s.sessions, [code]: { ...session, ...patch } } }
        }),

      upsertSession: (code, session) =>
        set((s) => {
          const existing = s.sessions[code]
          if (existing) {
            return { sessions: { ...s.sessions, [code]: { ...existing, ...session } } }
          }
          return { sessions: { ...s.sessions, [code]: session } }
        }),

      deleteSession: (code) =>
        set((s) => {
          const sessions = { ...s.sessions }
          delete sessions[code]
          return { sessions, activeCode: s.activeCode === code ? null : s.activeCode }
        }),

      joinSession: (code, name) => {
        const myId = get().myId
        const trimmed = name.trim()
        let outcome: { ok: boolean; error?: string } = {
          ok: false,
          error: 'No session found with that code.',
        }
        set((s) => {
          const session = s.sessions[normalizeCode(code)]
          if (!session) return s
          if (session.status === 'completed' || session.status === 'cancelled') {
            outcome = { ok: false, error: 'That session has already ended.' }
            return s
          }
          if (!trimmed) {
            outcome = { ok: false, error: 'Enter your name to join.' }
            return s
          }
          const existing = session.players.find((p) => p.id === myId)
          const players = existing
            ? session.players.map((p) => (p.id === myId ? { ...p, name: trimmed } : p))
            : [...session.players, { id: myId, name: trimmed, joinedAt: Date.now() }]
          outcome = { ok: true }
          return {
            sessions: { ...s.sessions, [session.code]: { ...session, players } },
            activeCode: session.code,
          }
        })
        return outcome
      },

      leaveSession: (code) =>
        set((s) => {
          const session = s.sessions[code]
          if (!session) return s
          const players = session.players.filter((p) => p.id !== s.myId)
          let turnIndex = 0
          if (players.length > 0) {
            const oldSpinnerId = spinnerId(session)
            const kept = oldSpinnerId ? players.findIndex((p) => p.id === oldSpinnerId) : -1
            if (kept >= 0) {
              turnIndex = kept
            } else {
              // The spinner left: their slot now holds the next player (wraps safely).
              const leaverIndex = session.players.findIndex((p) => p.id === s.myId)
              const base = leaverIndex >= 0 ? leaverIndex : currentTurnIndex(session)
              turnIndex = base % players.length
            }
          }
          return {
            sessions: {
              ...s.sessions,
              [code]: { ...session, players, turnIndex },
            },
            activeCode: s.activeCode === code ? null : s.activeCode,
          }
        }),

      setActive: (code) => set({ activeCode: code }),

      startSession: (code) => {
        const session = get().sessions[code]
        if (!session) return false
        if (session.questions.length === 0) return false
        set((s) => {
          const current = s.sessions[code]
          if (!current) return s
          return {
            sessions: {
              ...s.sessions,
              [code]: {
                ...current,
                status: 'live',
                startedAt: current.startedAt ?? Date.now(),
                turnIndex: 0,
              },
            },
          }
        })
        return true
      },

      generateDefaultQuestions: (code) => {
        const session = get().sessions[code]
        if (!session) return 0
        const allowed = session.categories.length > 0 ? session.categories : DEFAULT_CATEGORIES
        const questions = buildDefaultQuestions().filter((q) => allowed.includes(q.category))
        get().updateSession(code, { questions })
        return questions.length
      },

      pauseSession: (code) => get().updateSession(code, { status: 'paused' }),
      resumeSession: (code) => get().updateSession(code, { status: 'live' }),

      endSession: (code) =>
        set((s) => {
          const session = s.sessions[code]
          if (!session) return s
          return {
            sessions: {
              ...s.sessions,
              [code]: { ...session, status: 'completed', endedAt: Date.now(), round: null },
            },
          }
        }),

      spin: (code) => {
        const session = get().sessions[code]
        if (!session || session.round || session.status !== 'live') return null
        if (get().myId !== spinnerId(session)) return null

        const eligible = session.categories.filter((category) =>
          session.questions.some((q) => q.category === category && !q.used),
        )
        if (eligible.length === 0) {
          get().endSession(code)
          return null
        }

        const category = randomItem(eligible)
        const me = session.players.find((p) => p.id === get().myId)
        const round: Round = {
          spinBy: get().myId,
          spinByName: me?.name ?? get().profile.name ?? 'Someone',
          category,
          phase: 'category',
          questionId: null,
          startedAt: Date.now(),
        }
        get().updateSession(code, { round })
        return category
      },

      revealQuestion: (code) => {
        const session = get().sessions[code]
        if (!session?.round || session.round.phase !== 'category') return
        if (get().myId !== spinnerId(session)) return

        const pool = session.questions.filter(
          (q) => q.category === session.round!.category && !q.used,
        )
        if (pool.length === 0) {
          get().skipRound(code)
          return
        }

        const question = randomItem(pool)
        get().updateSession(code, {
          questions: session.questions.map((q) =>
            q.id === question.id ? { ...q, used: true } : q,
          ),
          round: { ...session.round, phase: 'revealed', questionId: question.id },
          stats: { ...session.stats, revealed: session.stats.revealed + 1 },
        })
      },

      markAnswered: (code) => {
        const session = get().sessions[code]
        if (!session?.round || session.round.phase !== 'revealed' || !session.round.questionId)
          return false

        const myId = get().myId
        const invited = session.invitations.some(
          (i) => i.questionId === session.round!.questionId && i.toId === myId,
        )
        if (myId !== spinnerId(session) && !invited) return false

        const question = session.questions.find((q) => q.id === session.round!.questionId)
        if (!question) return false

        const history = [
          ...session.history,
          {
            questionId: question.id,
            text: question.text,
            category: question.category,
            type: question.type,
            spinByName: session.round.spinByName,
            answeredAt: Date.now(),
          },
        ]

        const remaining = session.questions.some((q) => !q.used)
        get().updateSession(code, {
          round: null,
          turnIndex: advanceTurnIndex(session),
          history,
          invitations: session.invitations.filter((i) => i.questionId !== question.id),
          stats: { ...session.stats, answered: session.stats.answered + 1 },
          ...(remaining ? {} : { status: 'completed' as const, endedAt: Date.now() }),
        })
        return true
      },

      skipRound: (code) => {
        const session = get().sessions[code]
        if (!session?.round) return
        if (get().myId !== spinnerId(session)) return
        get().updateSession(code, {
          round: null,
          turnIndex: advanceTurnIndex(session),
          invitations: [],
          stats: { ...session.stats, skipped: session.stats.skipped + 1 },
        })
      },

      invite: (code, toId) => {
        const session = get().sessions[code]
        if (!session?.round || session.round.phase !== 'revealed' || !session.round.questionId)
          return
        if (toId === get().myId) return

        const target = session.players.find((p) => p.id === toId)
        const me = session.players.find((p) => p.id === get().myId)
        if (!target) return

        const pending = session.invitations.some(
          (i) =>
            i.questionId === session.round!.questionId &&
            i.toId === toId &&
            i.status === 'pending',
        )
        if (pending) return

        const invitation: Invitation = {
          id: crypto.randomUUID(),
          questionId: session.round.questionId,
          fromId: get().myId,
          fromName: me?.name ?? get().profile.name ?? 'Someone',
          toId,
          toName: target.name,
          status: 'pending',
          createdAt: Date.now(),
        }
        get().updateSession(code, {
          invitations: [...session.invitations, invitation],
          stats: { ...session.stats, invitesSent: session.stats.invitesSent + 1 },
        })
      },

      respondInvitation: (code, invitationId, accept) => {
        const session = get().sessions[code]
        if (!session) return
        const invitation = session.invitations.find((i) => i.id === invitationId)
        if (!invitation || invitation.toId !== get().myId || invitation.status !== 'pending')
          return

        get().updateSession(code, {
          invitations: session.invitations.map((i) =>
            i.id === invitationId
              ? { ...i, status: accept ? ('accepted' as const) : ('declined' as const) }
              : i,
          ),
          stats: accept
            ? { ...session.stats, invitesAccepted: session.stats.invitesAccepted + 1 }
            : session.stats,
        })
      },

      addCategory: (code, category) => {
        const session = get().sessions[code]
        const trimmed = category.trim()
        if (!session || !trimmed) return
        if (session.categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) return
        get().updateSession(code, { categories: [...session.categories, trimmed] })
      },

      removeCategory: (code, category) => {
        const session = get().sessions[code]
        if (!session) return
        get().updateSession(code, {
          categories: session.categories.filter((c) => c !== category),
          questions: session.questions.filter((q) => q.category !== category),
        })
      },

      addQuestion: (code, text, category, type) => {
        const session = get().sessions[code]
        if (!session || !text.trim()) return
        const question: Question = {
          id: crypto.randomUUID(),
          text: text.trim(),
          category,
          type,
          used: false,
        }
        get().updateSession(code, { questions: [...session.questions, question] })
      },

      removeQuestion: (code, questionId) => {
        const session = get().sessions[code]
        if (!session) return
        get().updateSession(code, {
          questions: session.questions.filter((q) => q.id !== questionId),
        })
      },

      clearQuestions: (code) => {
        const session = get().sessions[code]
        if (!session) return
        get().updateSession(code, { questions: [] })
      },

      importQuestions: (code, questions) => {
        const session = get().sessions[code]
        if (!session) return
        const newCategories = new Set(session.categories)
        const additions = questions
          .filter((q) => q.text.trim())
          .map((q) => {
            newCategories.add(q.category)
            return {
              id: crypto.randomUUID(),
              text: q.text.trim(),
              category: q.category,
              type: q.type,
              used: false,
            }
          })
        get().updateSession(code, {
          questions: [...session.questions, ...additions],
          categories: Array.from(newCategories),
        })
      },
    }),
    {
      name: 'elites-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ profile: s.profile, sessions: s.sessions, activeCode: s.activeCode }),
    },
  ),
)

init()

function generateCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  const tail = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
  return `EL-${tail}`
}

export function normalizeCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (raw.startsWith('EL') && raw.length >= 6) return `EL-${raw.slice(2)}`
  if (raw.length === 4) return `EL-${raw}`
  return raw
}

export function useCrossTabSync() {
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === 'elites-store') void useGame.persist.rehydrate()
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])
}
