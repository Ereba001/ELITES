/**
 * Single data-access layer for ELITES — the one swap point for the backend.
 *
 * Today every non-auth call delegates to the local zustand store (device-only,
 * no network). To go live, replace the method bodies with Supabase/REST calls:
 * signatures and return values stay identical, so no page or store caller needs
 * to change. See docs/BACKEND.md for table design + migration checklist.
 */
import { useGame } from '@/features/game/store'
import type { QuestionType, Session } from '@/features/game/types'

export interface SignUpInput {
  name: string
  email: string
  password: string
}

export interface SignInInput {
  email: string
  password: string
}

export interface AuthResult {
  ok: boolean
  error?: string
}

export interface CreateSessionInput {
  name: string
  description: string
  date: string
  time: string
  venue: string
  categories: string[]
}

export interface ImportQuestionInput {
  text: string
  category: string
  type: QuestionType
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const api = {
  auth: {
    /** Local adapter: validates and stores the profile. Never persists the password. */
    async signUp(input: SignUpInput): Promise<AuthResult> {
      const name = input.name.trim()
      const email = input.email.trim().toLowerCase()
      if (name.length < 2) return { ok: false, error: 'Name must be at least 2 characters.' }
      if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid email address.' }
      if (input.password.length < 8)
        return { ok: false, error: 'Password must be at least 8 characters.' }
      useGame.getState().setProfile(name, email, false)
      return { ok: true }
    },

    /** Local adapter: sign-in only checks format + known email; no secret is stored. */
    async signIn(input: SignInInput): Promise<AuthResult> {
      const email = input.email.trim().toLowerCase()
      if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid email address.' }
      if (input.password.length < 8)
        return { ok: false, error: 'Password must be at least 8 characters.' }
      const { profile, setProfile } = useGame.getState()
      setProfile(profile.name || email.split('@')[0], email, false)
      return { ok: true }
    },

    async signOut(): Promise<AuthResult> {
      const { profile, setProfile } = useGame.getState()
      setProfile(profile.name, '', profile.guest)
      return { ok: true }
    },
  },

  sessions: {
    // backend: POST /sessions
    create(input: CreateSessionInput): string {
      return useGame.getState().createSession(input)
    },

    // backend: POST /sessions/join
    join(code: string, name: string): { ok: boolean; error?: string } {
      return useGame.getState().joinSession(code, name)
    },

    // backend: DELETE /sessions/{code}/players/me
    leave(code: string): void {
      useGame.getState().leaveSession(code)
    },

    // backend: PATCH /sessions/{code}
    update(code: string, patch: Partial<Session>): void {
      useGame.getState().updateSession(code, patch)
    },

    // backend: DELETE /sessions/{code}
    delete(code: string): void {
      useGame.getState().deleteSession(code)
    },

    // backend: GET /sessions
    list(): Session[] {
      return Object.values(useGame.getState().sessions)
    },
  },

  questions: {
    // backend: POST /sessions/{code}/questions/import
    import(code: string, questions: ImportQuestionInput[]): void {
      useGame.getState().importQuestions(code, questions)
    },

    // backend: DELETE /sessions/{code}/questions
    clear(code: string): void {
      useGame.getState().clearQuestions(code)
    },
  },

  game: {
    // backend: POST /rpc/spin_round
    spin(code: string): string | null {
      return useGame.getState().spin(code)
    },

    // backend: POST /rpc/reveal_question
    reveal(code: string): void {
      useGame.getState().revealQuestion(code)
    },

    // backend: POST /rpc/mark_answered
    answer(code: string): void {
      useGame.getState().markAnswered(code)
    },

    // backend: POST /rpc/skip_round
    skip(code: string): void {
      useGame.getState().skipRound(code)
    },

    // backend: POST /sessions/{code}/invitations
    invite(code: string, toId: string): void {
      useGame.getState().invite(code, toId)
    },

    // backend: PATCH /invitations/{invitationId}
    respond(code: string, invitationId: string, accept: boolean): void {
      useGame.getState().respondInvitation(code, invitationId, accept)
    },
  },
}
