import {
  Ban,
  BarChart3,
  ClipboardList,
  Copy,
  ListChecks,
  LogIn,
  MapPin,
  Pause,
  Pencil,
  Play,
  QrCode,
  Share2,
  Square,
  Trash2,
  Upload,
} from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Avatar, Badge, Button, Card, SectionLabel, Sheet } from '@/components/ui'
import { useGame } from '@/features/game/store'
import type { Session, SessionStatus } from '@/features/game/types'
import { formatDate, formatTime, joinUrl, statusLabel } from '@/lib/utils'

const STATUS_TONE: Record<SessionStatus, 'default' | 'cyan' | 'success' | 'warning' | 'pink'> = {
  draft: 'default',
  scheduled: 'cyan',
  live: 'success',
  paused: 'warning',
  completed: 'default',
  cancelled: 'pink',
}

type Confirming = 'delete' | 'cancel' | null

function isHost(session: Session, myId: string): boolean {
  return session.hostId === myId || !session.hostId
}

function eventTimestamp(session: Session): number {
  if (!session.date) return session.createdAt
  const ts = new Date(`${session.date}T${session.time || '00:00'}`).getTime()
  return Number.isNaN(ts) ? session.createdAt : ts
}

export function SessionDetailsPage() {
  const sessionId = useParams().sessionId
  const session = useGame((s) => (sessionId ? s.sessions[sessionId] : undefined))
  const myId = useGame((s) => s.myId)
  const startSession = useGame((s) => s.startSession)
  const generateDefaultQuestions = useGame((s) => s.generateDefaultQuestions)
  const pauseSession = useGame((s) => s.pauseSession)
  const resumeSession = useGame((s) => s.resumeSession)
  const endSession = useGame((s) => s.endSession)
  const updateSession = useGame((s) => s.updateSession)
  const deleteSession = useGame((s) => s.deleteSession)
  const joinSession = useGame((s) => s.joinSession)
  const profile = useGame((s) => s.profile)
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState<Confirming>(null)

  if (!session) return <Navigate to="/app" replace />

  const host = isHost(session, myId)
  const ts = eventTimestamp(session)
  const status = session.status
  const canManage = status === 'draft' || status === 'scheduled'
  const revealCode = !canManage
  const needsQuestions = canManage && session.questions.length === 0
  const inPlayers = session.players.some((p) => p.id === myId)
  const canRejoin = (status === 'live' || status === 'paused') && !inPlayers

  function rejoin() {
    const result = joinSession(session!.code, profile.name || 'Guest')
    if (result.ok) {
      toast.success('Rejoined the game')
      navigate(`/s/${session!.code}/lobby`)
    } else {
      toast.error(result.error ?? 'Could not rejoin just now')
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(session!.code)
      toast.success('Code copied')
    } catch {
      toast.error('Could not copy the code.')
    }
  }

  async function shareInvite() {
    const url = joinUrl(session!.code)
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: session!.name, url })
        return
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Invite link copied')
    } catch {
      toast.error('Could not copy the invite link.')
    }
  }

  function confirmAction() {
    if (!confirming) return
    if (confirming === 'delete') {
      deleteSession(session!.code)
      toast.success('Session deleted')
      setConfirming(null)
      navigate('/history')
      return
    }
    updateSession(session!.code, { status: 'cancelled' })
    toast.success('Session cancelled')
    setConfirming(null)
    navigate('/history')
  }

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div>
        <Badge tone={STATUS_TONE[status]}>
          {status === 'live' && (
            <span className="live-dot mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#34D399]" />
          )}
          {statusLabel(status)}
        </Badge>
        <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-ink">
          {session.name}
        </h1>
        {session.description && (
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{session.description}</p>
        )}
      </div>

      {canRejoin && (
        <Button fullWidth size="lg" onClick={rejoin}>
          <LogIn size={18} />
          Rejoin game
        </Button>
      )}

      <Card className="hero-glow flex flex-col gap-3">
        <div className="flex flex-col gap-2 text-sm text-muted">
          <p className="flex items-center gap-2">
            <Play size={15} className="shrink-0 text-[#0060cc]" aria-hidden="true" />
            {formatDate(ts)} · {formatTime(ts)}
          </p>
          {session.venue && (
            <p className="flex items-center gap-2">
              <MapPin size={15} className="shrink-0 text-[#0060cc]" aria-hidden="true" />
              {session.venue}
            </p>
          )}
        </div>

        {revealCode ? (
          <>
            <div className="rounded-xl border border-line bg-surface px-4 py-3">
              <p className="text-[13px] font-semibold text-muted">
                Room code
              </p>
              <p className="mt-1 font-mono text-xl font-bold tracking-[0.14em] text-ink">
                {session.code}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={copyCode}>
                <Copy size={16} />
                Copy code
              </Button>
              <Button variant="secondary" onClick={shareInvite}>
                <Share2 size={16} />
                Share
              </Button>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-surface px-4 py-3">
            <p className="text-sm font-semibold text-ink">No room code yet</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Your room code, join link and QR code appear here as soon as the
              event goes live.
            </p>
          </div>
        )}
      </Card>

      <Card>
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {session.players.slice(0, 5).map((player) => (
              <div key={player.id} className="rounded-full ring-2 ring-elevated">
                <Avatar name={player.name} id={player.id} size={32} />
              </div>
            ))}
          </div>
          <div>
            <p className="text-[15px] font-semibold text-ink">
              {session.players.length} joined
            </p>
            <p className="text-xs text-muted">
              {session.players.map((p) => p.name).slice(0, 3).join(', ')}
              {session.players.length > 3 ? '…' : ''}
            </p>
          </div>
        </div>
      </Card>

      {host ? (
        <div className="flex flex-col gap-3">
          <SectionLabel>Host controls</SectionLabel>

          {canManage && (
            <>
              {needsQuestions && (
                <Card className="border-dashed">
                  <p className="text-sm font-semibold text-ink">
                    Your question deck is empty
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    Generate a starter deck picked at random from our question
                    sources, import your own, or write a few by hand.
                  </p>
                  <Button
                    fullWidth
                    className="mt-3"
                    onClick={() => {
                      const count = generateDefaultQuestions(session.code)
                      if (count > 0) toast.success(`Added ${count} questions to your deck`)
                      else toast.error('Could not generate questions just now')
                    }}
                  >
                    Generate default questions
                  </Button>
                </Card>
              )}
              <Button
                fullWidth
                size="lg"
                onClick={() => {
                  if (!startSession(session.code)) {
                    toast.error('Add some questions to your deck before going live')
                    return
                  }
                  toast.success('Session is live')
                  navigate(`/s/${session.code}/lobby`)
                }}
              >
                <Play size={18} />
                Start session
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => navigate(`/s/${session.code}/edit`)}>
                  <Pencil size={16} />
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate(`/s/${session.code}/manage`)}
                >
                  <ListChecks size={16} />
                  Questions
                </Button>
              </div>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate(`/s/${session.code}/import`)}
              >
                <Upload size={16} />
                Import questions
              </Button>
            </>
          )}

          {status === 'live' && (
            <>
              <Button
                fullWidth
                size="lg"
                onClick={() => navigate(`/s/${session.code}/play`)}
              >
                <Play size={18} />
                Open game
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  onClick={() => navigate(`/s/${session.code}/lobby`)}
                >
                  <QrCode size={16} />
                  Lobby
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    pauseSession(session.code)
                    toast.success('Session paused')
                  }}
                >
                  <Pause size={16} />
                  Pause
                </Button>
              </div>
            </>
          )}

          {status === 'paused' && (
            <>
              <Button
                fullWidth
                size="lg"
                onClick={() => {
                  resumeSession(session.code)
                  toast.success('Session resumed')
                }}
              >
                <Play size={18} />
                Resume
              </Button>
              <Button
                variant="danger"
                fullWidth
                onClick={() => {
                  endSession(session.code)
                  toast.success('Session ended')
                  navigate(`/s/${session.code}/summary`)
                }}
              >
                <Square size={16} />
                End session
              </Button>
            </>
          )}

          {(status === 'completed' || status === 'cancelled') && (
            <>
              <Button
                fullWidth
                size="lg"
                onClick={() => navigate(`/s/${session.code}/summary`)}
              >
                <BarChart3 size={18} />
                View summary
              </Button>
              <Button variant="danger" fullWidth onClick={() => setConfirming('delete')}>
                <Trash2 size={16} />
                Delete session
              </Button>
            </>
          )}

          {canManage && (
            <div className="mt-2 border-t border-line pt-4">
              <Button variant="ghost" fullWidth onClick={() => setConfirming('cancel')}>
                <Ban size={16} />
                Cancel session
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <SectionLabel>You are a guest</SectionLabel>
          {status === 'live' ? (
            <Button fullWidth size="lg" onClick={() => navigate(`/s/${session.code}/play`)}>
              <Play size={18} />
              Go to game
            </Button>
          ) : status === 'paused' ? (
            <Button
              fullWidth
              size="lg"
              onClick={() => navigate(`/s/${session.code}/lobby`)}
            >
              <ClipboardList size={18} />
              Go to lobby
            </Button>
          ) : status === 'completed' || status === 'cancelled' ? (
            <div className="rounded-2xl border border-line bg-elevated px-5 py-6 text-center">
              <p className="text-sm font-semibold text-ink">This session has ended</p>
              <p className="mt-1 text-xs text-muted">Thanks for playing.</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-elevated px-5 py-6 text-center">
              <p className="text-sm font-semibold text-ink">Waiting for the host</p>
              <p className="mt-1 text-xs text-muted">
                The session starts once the host opens the game.
              </p>
            </div>
          )}
        </div>
      )}

      <Sheet
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title={confirming === 'delete' ? 'Delete session?' : 'Cancel session?'}
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-muted">
            {confirming === 'delete'
              ? `“${session.name}” and its questions will be removed. This cannot be undone.`
              : `“${session.name}” will be marked cancelled. Players will see it as ended.`}
          </p>
          <Button variant="danger" fullWidth onClick={confirmAction}>
            {confirming === 'delete' ? 'Delete session' : 'Cancel session'}
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setConfirming(null)}>
            Keep session
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
