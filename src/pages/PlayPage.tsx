import { ArrowLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Badge, Button, Card } from '@/components/ui'
import { spinnerId, spinnerName, useGame } from '@/features/game/store'
import type { QuestionType } from '@/features/game/types'
import { AskSomeoneSheet } from '@/features/play/AskSomeoneSheet'
import { Wheel } from '@/features/wheel/Wheel'
import { spinTargetRotation } from '@/features/wheel/spin'
import { cn } from '@/lib/utils'

const TYPE_LABELS: Record<QuestionType, string> = {
  general: 'General',
  personal: 'Personal',
  ask_someone: 'Ask someone',
}

const MICRO = 'text-[13px] font-medium'

export function PlayPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  const session = useGame((s) => (sessionId ? s.sessions[sessionId] : undefined))
  const myId = useGame((s) => s.myId)
  const spin = useGame((s) => s.spin)
  const revealQuestion = useGame((s) => s.revealQuestion)
  const markAnswered = useGame((s) => s.markAnswered)
  const skipRound = useGame((s) => s.skipRound)
  const respondInvitation = useGame((s) => s.respondInvitation)
  const resumeSession = useGame((s) => s.resumeSession)

  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [askOpen, setAskOpen] = useState(false)
  const [wheelSize, setWheelSize] = useState(260)
  const [trackedQuestionId, setTrackedQuestionId] = useState<string | null>(null)
  const seenInvitationIds = useRef<Set<string>>(new Set())

  const round = session?.round ?? null
  const code = session?.code
  const status = session?.status
  const questionId = round?.questionId ?? null

  const question =
    round && round.phase === 'revealed' && round.questionId
      ? (session?.questions.find((q) => q.id === round.questionId) ?? null)
      : null
  const isHost = !!session && (!session.hostId || session.hostId === myId)
  const isSpinner = !!session && myId === spinnerId(session)
  const turnSpinnerName = session ? spinnerName(session) : null
  const myInvitation =
    round?.phase === 'revealed' && questionId && session
      ? (session.invitations.find((i) => i.questionId === questionId && i.toId === myId) ?? null)
      : null
  const canAnswer = isSpinner || myInvitation?.status === 'accepted'
  const remaining = session ? session.questions.filter((q) => !q.used).length : 0
  const showWheel = !round || round.phase === 'category'
  const highlight =
    !spinning && round && round.phase === 'category' ? round.category : null

  // Render-phase adjustments (React's recommended pattern instead of
  // setState-in-effect): close Ask Someone when the active question changes
  // or the round ends, and never carry a stuck spin flag across rounds.
  if (questionId !== trackedQuestionId) {
    setTrackedQuestionId(questionId)
    setAskOpen(false)
  }
  if (!round && spinning) setSpinning(false)

  // Route to summary as soon as the session ends (pool exhausted / ended).
  useEffect(() => {
    if (code && (status === 'completed' || status === 'cancelled')) {
      navigate(`/s/${code}/summary`, { replace: true })
    }
  }, [code, status, navigate])

  // First-sight toast for a new pending invitation addressed to me.
  useEffect(() => {
    if (!session) return
    for (const invitation of session.invitations) {
      if (invitation.toId !== myId || seenInvitationIds.current.has(invitation.id)) continue
      seenInvitationIds.current.add(invitation.id)
      if (invitation.status === 'pending') {
        toast(`${invitation.fromName} invited you to take this question`)
      }
    }
  }, [session, myId])

  // Size the wheel to min(80vw, 320px).
  useEffect(() => {
    const fit = () => setWheelSize(Math.min(window.innerWidth * 0.8, 320))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  if (!sessionId || !session) return <Navigate to="/app" replace />

  if (session.status === 'draft' || session.status === 'scheduled') {
    return (
      <div className="flex flex-col gap-4 pt-2">
        <Card className="px-5 py-6">
          <h1 className="font-display text-2xl font-bold text-ink">
            {'Session hasn\u2019t started yet'}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Head to the lobby and start when everyone has joined.
          </p>
          <Button fullWidth className="mt-5" onClick={() => navigate(`/s/${sessionId}/lobby`)}>
            Go to lobby
          </Button>
        </Card>
      </div>
    )
  }

  if (session.status === 'paused') {
    return (
      <div className="flex flex-col gap-4 pt-2">
        <Card className="px-5 py-6">
          <Badge tone="warning">Paused</Badge>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink">Session paused</h1>
          <p className="mt-1.5 text-sm text-muted">
            {isHost ? 'Resume when everyone is ready.' : 'The host has paused the game.'}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            {isHost ? (
              <Button fullWidth onClick={() => resumeSession(sessionId)}>
                Resume
              </Button>
            ) : (
              <p className={cn(MICRO, 'text-center text-muted')}>Waiting for host…</p>
            )}
            <Button variant="ghost" fullWidth onClick={() => navigate(`/s/${sessionId}/lobby`)}>
              Leave
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  if (session.status === 'completed' || session.status === 'cancelled') {
    return <Navigate to={`/s/${session.code}/summary`} replace />
  }

  const handleSpin = () => {
    const category = spin(sessionId)
    if (!category) {
      const latest = useGame.getState().sessions[sessionId]
      if (latest?.status === 'completed' || latest?.status === 'cancelled') {
        navigate(`/s/${sessionId}/summary`, { replace: true })
      } else {
        toast.error('Could not spin right now')
      }
      return
    }
    setRotation((r) => spinTargetRotation(session.categories, category, r))
    setSpinning(true)
  }

  const handleReveal = () => {
    if (!isSpinner) return
    revealQuestion(sessionId)
  }

  const handleAnswered = () => {
    if (!canAnswer) return
    if (!markAnswered(sessionId)) {
      toast.error('The active question changed. Wait for the latest game state and try again.')
      return
    }
    toast.success('Answered. Nice one.')
  }

  const handleSkip = () => {
    if (!isSpinner) return
    skipRound(sessionId)
    toast('Round skipped')
  }

  const handleInvitation = (accept: boolean) => {
    if (!myInvitation) return
    respondInvitation(sessionId, myInvitation.id, accept)
    if (accept) toast.success('Invitation accepted. You can answer now.')
    else toast('Invitation declined')
  }

  return (
    <div className="flex flex-col gap-5 pt-1">
      <header className="flex items-center gap-2">
        <button
          aria-label="Back to lobby"
          className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.07] hover:text-ink"
          onClick={() => navigate(`/s/${sessionId}/lobby`)}
        >
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-ink">{session.name}</p>
          <p className={cn(MICRO, 'text-[#0060cc]')}>
            Round {session.history.length + 1}
          </p>
        </div>
        <p className="shrink-0 text-[11px] font-medium text-muted">
          {session.players.length} players · {session.stats.answered} answered · {remaining} left
        </p>
      </header>

      <div className="flex flex-col items-center gap-5">
        {showWheel && (
          <div style={{ width: wheelSize, height: wheelSize }}>
            <div
              style={{
                width: 260,
                height: 260,
                transform: `scale(${wheelSize / 260})`,
                transformOrigin: 'top left',
              }}
            >
              <Wheel
                categories={session.categories}
                rotation={rotation}
                spinning={spinning}
                highlight={highlight}
                onSpinEnd={() => setSpinning(false)}
              />
            </div>
          </div>
        )}

        {round === null && (
          <Card className="w-full px-5 py-6">
            {isSpinner ? (
              <>
                <p className="text-center text-sm text-muted">Spin to pick a category</p>
                <Button
                  fullWidth
                  size="lg"
                  className="mt-4 min-w-48"
                  disabled={status !== 'live'}
                  onClick={handleSpin}
                >
                  Spin
                </Button>
              </>
            ) : (
              <p className={cn(MICRO, 'text-center text-muted')}>
                Waiting for {turnSpinnerName ?? 'the next player'} to spin…
              </p>
            )}
          </Card>
        )}

        {round?.phase === 'category' && (
          <Card className="w-full px-5 py-6">
            <p className={cn(MICRO, 'text-[#0060cc]')}>Category</p>
            <p className="mt-2 font-display text-3xl font-bold text-ink">{round.category}</p>
            <p className="mt-1.5 text-sm text-muted">Spun by {round.spinByName}</p>

            {isSpinner ? (
              <>
                <Button fullWidth className="mt-5" onClick={handleReveal}>
                  Reveal Question
                </Button>
                <Button variant="ghost" fullWidth className="mt-2" onClick={handleSkip}>
                  Skip round
                </Button>
              </>
            ) : (
              <p className={cn(MICRO, 'mt-5 text-center text-muted')}>
                Waiting for {round.spinByName} to reveal…
              </p>
            )}
          </Card>
        )}
      </div>

      {round?.phase === 'revealed' && question && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <Card className="hero-glow px-5 py-6">
            {isSpinner ? (
              <p className="text-[13px] font-semibold text-[#0060cc]">
                {question.category} · {TYPE_LABELS[question.type]}
              </p>
            ) : (
              <Badge tone="accent">{question.category}</Badge>
            )}
            <p className="mt-3 font-display text-2xl font-bold leading-snug text-ink sm:text-[28px]">
              {question.text}
            </p>
            <p className="mt-4 text-sm text-muted">
              Asked of everyone · spun by {round.spinByName}
            </p>

            {isSpinner && (
              <div className="mt-5 flex flex-col gap-2.5">
                <div className="flex gap-2.5">
                  <Button className="flex-1" onClick={handleAnswered}>
                    Answered
                  </Button>
                  <Button variant="secondary" className="flex-1" onClick={() => setAskOpen(true)}>
                    Ask Someone
                  </Button>
                </div>
                <Button variant="ghost" fullWidth onClick={handleSkip}>
                  Skip
                </Button>
              </div>
            )}

            {!isSpinner && myInvitation?.status === 'pending' && (
              <div className="mt-5 flex flex-col gap-2.5">
                <p className={cn(MICRO, 'text-center text-muted')}>
                  {myInvitation.fromName} asked you to take this question
                </p>
                <div className="flex gap-2.5">
                  <Button variant="success" className="flex-1" onClick={() => handleInvitation(true)}>
                    Accept
                  </Button>
                  <Button variant="ghost" className="flex-1" onClick={() => handleInvitation(false)}>
                    Decline
                  </Button>
                </div>
              </div>
            )}

            {!isSpinner && myInvitation?.status === 'accepted' && (
              <div className="mt-5 flex flex-col gap-2.5">
                <Button fullWidth onClick={handleAnswered}>
                  Answered
                </Button>
                <p className={cn(MICRO, 'text-center text-muted')}>
                  Waiting for {round.spinByName} to answer…
                </p>
              </div>
            )}

            {!isSpinner && !myInvitation && (
              <p className={cn(MICRO, 'mt-5 text-center text-muted')}>
                Waiting for {round.spinByName} to answer…
              </p>
            )}

            {!isSpinner && myInvitation?.status === 'declined' && (
              <p className={cn(MICRO, 'mt-5 text-center text-muted')}>
                You declined this question
              </p>
            )}
          </Card>
        </motion.div>
      )}

      <AskSomeoneSheet
        sessionId={sessionId}
        open={askOpen}
        onClose={() => setAskOpen(false)}
      />
    </div>
  )
}
