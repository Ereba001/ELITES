import { Crown, History, ListChecks, Share2, Trash2, User } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Avatar, Button, Card, EmptyState, SectionLabel, Stat } from '@/components/ui'
import { useGame } from '@/features/game/store'
import { formatTime, joinUrl } from '@/lib/utils'

function formatDuration(startedAt: number | null, endedAt: number | null): string {
  if (!startedAt || !endedAt) return '—'
  const minutes = Math.round((endedAt - startedAt) / 60_000)
  return minutes < 1 ? '<1 min' : `${minutes} min`
}

export function SummaryPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const session = useGame((s) => (sessionId ? s.sessions[sessionId] : undefined))
  const myId = useGame((s) => s.myId)
  const deleteSession = useGame((s) => s.deleteSession)

  if (!sessionId || !session) return <Navigate to="/" replace />

  const isHost = session.hostId === myId || !session.hostId
  const isEndState = session.status === 'completed' || session.status === 'cancelled'
  const duration = formatDuration(session.startedAt, session.endedAt)

  const handleShare = async () => {
    const url = joinUrl(session.code)
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: session.name,
          text: `Join my ELITES session: ${session.name}`,
          url,
        })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.success('Join link copied')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(url)
        toast.success('Join link copied')
      } catch {
        toast.error('Could not share the link')
      }
    }
  }

  const handleDelete = () => {
    if (!window.confirm(`Delete "${session.name}"? This cannot be undone.`)) return
    deleteSession(session.code)
    toast.success('Session deleted')
    navigate('/history')
  }

  if (!isEndState && session.history.length === 0) {
    return (
      <div className="flex flex-col gap-6 pt-2">
        <Card className="p-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <ListChecks size={28} className="text-[#0060cc]" />
            <h1 className="text-xl font-bold text-ink">Nothing to summarize yet</h1>
            <p className="max-w-[260px] text-sm text-muted leading-relaxed">
              Answer some questions during the session and the summary will show up here.
            </p>
            <Button variant="secondary" onClick={() => navigate(`/s/${session.code}`)}>
              Back to session
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      <Card className="hero-glow">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0060cc]">
          Session complete
        </p>
        <h1 className="mt-2 text-3xl font-bold leading-tight text-ink">{session.name}</h1>
        <p className="mt-2.5 font-mono text-sm text-muted">
          {session.stats.answered} questions · {session.players.length} players · {duration}
        </p>
      </Card>

      <section>
        <SectionLabel>Stats</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={session.stats.revealed} label="Revealed" />
          <Stat value={session.stats.answered} label="Answered" />
          <Stat value={session.stats.skipped} label="Skipped" />
          <Stat value={session.stats.invitesAccepted} label="Invites accepted" />
        </div>
      </section>

      <section>
        <SectionLabel>Questions that came up</SectionLabel>
        {session.history.length === 0 ? (
          <EmptyState
            icon={<History size={22} />}
            title="No questions yet"
            description="Nothing was revealed during this session."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {session.history.map((entry, index) => (
              <li
                key={`${entry.questionId}-${index}`}
                className="rounded-2xl border border-line bg-elevated px-4 py-3.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full border border-line bg-black/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-[#0060cc]">
                    {entry.category}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted">
                    {formatTime(entry.answeredAt)}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink">{entry.text}</p>
                <p className="mt-1.5 text-xs text-muted">spun by {entry.spinByName}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionLabel>Players</SectionLabel>
        {session.players.length === 0 ? (
          <EmptyState
            icon={<User size={22} />}
            title="No players"
            description="Nobody joined this session."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {session.players.map((player) => (
              <li
                key={player.id}
                className="flex items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3"
              >
                <Avatar
                  name={player.name}
                  id={player.id}
                  size={40}
                  ring={player.id === session.hostId}
                />
                <span className="flex-1 truncate text-sm font-semibold text-ink">
                  {player.name}
                </span>
                {player.id === session.hostId && (
                  <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-warning">
                    <Crown size={14} />
                    Host
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-3">
        <Button fullWidth onClick={() => navigate('/new')}>
          New session
        </Button>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => void handleShare()}>
            <Share2 size={16} />
            Share
          </Button>
          <Button variant="ghost" className="flex-1" onClick={() => navigate('/')}>
            Home
          </Button>
        </div>
        {isHost && (
          <Button variant="danger" fullWidth onClick={handleDelete}>
            <Trash2 size={16} />
            Delete session
          </Button>
        )}
      </div>
    </div>
  )
}
