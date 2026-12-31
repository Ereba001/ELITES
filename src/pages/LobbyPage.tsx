import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Copy, Crown, Pause, Play, Share2, UserPlus } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'sonner'
import { Avatar, Badge, Button, Input, SectionLabel, Sheet } from '@/components/ui'
import { api } from '@/lib/api'
import { useGame, normalizeCode } from '@/features/game/store'
import type { SessionStatus } from '@/features/game/types'
import { joinUrl, statusLabel } from '@/lib/utils'

const STATUS_TONE: Record<
  SessionStatus,
  'default' | 'cyan' | 'success' | 'warning' | 'pink'
> = {
  draft: 'default',
  scheduled: 'cyan',
  live: 'success',
  paused: 'warning',
  completed: 'default',
  cancelled: 'pink',
}


async function copyText(text: string, successMessage: string) {
  try {
    if (!navigator.clipboard) throw new Error('clipboard-unavailable')
    await navigator.clipboard.writeText(text)
    toast.success(successMessage)
  } catch {
    toast.error('Copying is not supported on this device')
  }
}

export function LobbyPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const session = useGame((s) => {
    if (!sessionId) return undefined
    return s.sessions[sessionId] ?? s.sessions[normalizeCode(sessionId)]
  })
  const myId = useGame((s) => s.myId)
  const startSession = useGame((s) => s.startSession)
  const generateDefaultQuestions = useGame((s) => s.generateDefaultQuestions)
  const pauseSession = useGame((s) => s.pauseSession)
  const resumeSession = useGame((s) => s.resumeSession)
  const endSession = useGame((s) => s.endSession)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [sessionLoading, setSessionLoading] = useState(false)

  useEffect(() => {
    if (!sessionId) return
    const normalized = normalizeCode(sessionId)
    if (useGame.getState().sessions[normalized]) {
      setSessionLoading(false)
      return
    }
    setSessionLoading(true)
    void api.sessions
      .find(sessionId)
      .catch((error: unknown) => {
        console.error('[lobby] session lookup failed', error)
        toast.error('Could not load this session. Please try again.')
      })
      .finally(() => setSessionLoading(false))
  }, [sessionId])

  if (!session) {
    if (sessionLoading) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <div className="h-12 w-12 rounded-full border-4 border-accent/30 border-t-accent animate-spin" />
          <p className="text-sm font-medium text-muted">Loading session…</p>
        </div>
      )
    }
    return <Navigate to="/app" replace />
  }

  const code = session.code
  const url = joinUrl(code)
  const isHost = session.hostId === myId || !session.hostId
  const guests = session.players.filter((p) => p.id !== session.hostId)
  const revealCode = session.status === 'live' || session.status === 'paused'
  const needsQuestions =
    (session.status === 'draft' || session.status === 'scheduled') &&
    session.questions.length === 0

  const shareLink = async () => {
    const shareData = {
      title: session.name,
      text: `Join "${session.name}" on ELITES with code ${code}`,
      url,
    }
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(shareData)
        return
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
    }
    await copyText(url, 'Join link copied')
  }

  const renderControls = () => {
    if (session.status === 'draft' || session.status === 'scheduled') {
      if (isHost) {
        return (
          <>
            {needsQuestions && (
              <div className="rounded-xl border border-dashed border-line bg-elevated px-4 py-3">
                <p className="text-sm font-semibold text-ink">Your deck is empty</p>
                <p className="mt-1 text-[13px] text-muted">
                  Generate a starter deck before you go live.
                </p>
                <Button
                  fullWidth
                  className="mt-3"
                  onClick={() => {
                    const count = generateDefaultQuestions(code)
                    if (count > 0) toast.success(`Added ${count} questions to your deck`)
                    else toast.error('Could not generate questions just now')
                  }}
                >
                  Generate default questions
                </Button>
              </div>
            )}
            <Button
              fullWidth
              onClick={() => {
                if (!startSession(code)) {
                  toast.error('Add some questions to your deck before going live')
                  return
                }
                toast.success('Session started')
              }}
            >
              <Play size={16} /> Start session
            </Button>
          </>
        )
      }
      return (
        <p className="flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 text-center text-sm text-muted">
          <span className="live-dot inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          Waiting for the host to start the session…
        </p>
      )
    }

    if (session.status === 'live') {
      return (
        <>
          <Button fullWidth onClick={() => navigate(`/s/${code}/play`)}>
            <Play size={16} /> Enter game
          </Button>
          {isHost && (
            <Button
              variant="ghost"
              fullWidth
              onClick={() => {
                pauseSession(code)
                toast.success('Session paused')
              }}
            >
              <Pause size={16} /> Pause
            </Button>
          )}
        </>
      )
    }

    if (session.status === 'paused') {
      if (isHost) {
        return (
          <>
            <Button
              fullWidth
              onClick={() => {
                resumeSession(code)
                toast.success('Session resumed')
              }}
            >
              <Play size={16} /> Resume
            </Button>
            <Button
              variant="ghost"
              fullWidth
              onClick={() => {
                endSession(code)
                navigate(`/s/${code}/summary`)
              }}
            >
              End session
            </Button>
          </>
        )
      }
      return (
        <p className="flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 text-center text-sm text-muted">
          <span className="live-dot inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
          Waiting for the host to resume the session…
        </p>
      )
    }

    return (
      <Button fullWidth onClick={() => navigate(`/s/${code}/summary`)}>
        View summary
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{session.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[session.status]}>
              {session.status === 'live' ? (
                <span className="flex items-center gap-1.5">
                  <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-success" />
                  Live
                </span>
              ) : (
                statusLabel(session.status)
              )}
            </Badge>
            {isHost && <Badge tone="accent">Host</Badge>}
          </div>
        </div>
        {revealCode && (
          <button
            type="button"
            onClick={() => copyText(code, 'Room code copied')}
            aria-label={`Copy room code ${code}`}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 font-mono text-xs text-ink transition hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
          >
            {code}
            <Copy size={12} />
          </button>
        )}
      </div>

      {revealCode && (
        <div className="hero-glow flex flex-col items-center gap-4 rounded-card p-5">
          <div className="rounded-xl bg-white p-3 shadow-[0_8px_28px_rgba(0,0,0,0.35)]">
            <QRCodeSVG
              value={url}
              size={180}
              bgColor="#FFFFFF"
              fgColor="#12121A"
              level="M"
              marginSize={0}
            />
          </div>
          <div className="text-center">
            <p className="font-mono text-3xl font-semibold tracking-widest text-ink">
              {code}
            </p>
            <p className="mt-1.5 text-xs text-muted">Scan to join</p>
          </div>
          <div className="flex w-full gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => copyText(url, 'Join link copied')}
            >
              <Copy size={16} /> Copy link
            </Button>
            <Button variant="secondary" className="flex-1" onClick={shareLink}>
              <Share2 size={16} /> Share
            </Button>
          </div>
        </div>
      )}

      {!revealCode && session.status !== 'completed' && session.status !== 'cancelled' && (
        <div className="rounded-card border border-dashed border-line bg-elevated px-4 py-5 text-center">
          <p className="text-sm font-semibold text-ink">No room code yet</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Your room code, join link and QR code appear here as soon as the
            event goes live.
          </p>
        </div>
      )}

      <section>
        <SectionLabel>Players · {session.players.length}</SectionLabel>
        <ul className="flex flex-col gap-2">
          {session.players.map((player) => (
            <li
              key={player.id}
              className="flex items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3"
            >
              <Avatar name={player.name} id={player.id} size={40} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                {player.name}
              </span>
              {player.id === myId && (
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[12px] font-medium text-[#004999]">
                  You
                </span>
              )}
              {player.id === session.hostId && (
                <>
                  <span className="text-[13px] font-medium text-muted">
                    Host
                  </span>
                  <Crown size={16} className="shrink-0 text-warning" />
                </>
              )}
            </li>
          ))}
        </ul>
        {guests.length === 0 && (
          <p className="mt-3 text-center text-xs text-muted">
            Waiting for players to join…
          </p>
        )}
      </section>

      <div className="mt-auto flex flex-col gap-3">
        {renderControls()}
        {revealCode && (
          <Button variant="secondary" fullWidth onClick={() => setInviteOpen(true)}>
            <UserPlus size={16} /> Invite friends
          </Button>
        )}
        <Link
          to={`/s/${code}`}
          className="inline-flex h-11 items-center justify-center gap-2 self-center rounded-lg px-3 text-sm font-semibold text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
        >
          <ArrowLeft size={16} /> Details
        </Link>
      </div>

      <Sheet open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite friends">
        <div className="flex flex-col gap-4">
          <Input
            label="Join link"
            id="invite-link"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => copyText(url, 'Join link copied')}
            >
              <Copy size={16} /> Copy link
            </Button>
            <Button variant="primary" className="flex-1" onClick={shareLink}>
              <Share2 size={16} /> Share
            </Button>
          </div>
          <div className="rounded-xl border border-line bg-elevated px-4 py-3 text-center">
            <p className="font-mono text-lg font-semibold tracking-widest text-ink">
              {code}
            </p>
            <p className="mt-1 text-xs text-muted">
              Share the link or this room code
            </p>
          </div>
        </div>
      </Sheet>
    </div>
  )
}
