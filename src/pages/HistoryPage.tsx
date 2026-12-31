import { CalendarX, ChevronRight, ListFilter, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Badge, Button, Card, Chip, EmptyState, Sheet } from '@/components/ui'
import { useGame } from '@/features/game/store'
import type { Session, SessionStatus } from '@/features/game/types'
import { formatDate, formatTime, statusLabel } from '@/lib/utils'

type Filter = 'all' | SessionStatus

const STATUS_TONE: Record<SessionStatus, 'default' | 'cyan' | 'success' | 'warning' | 'pink'> = {
  draft: 'default',
  scheduled: 'cyan',
  live: 'success',
  paused: 'warning',
  completed: 'default',
  cancelled: 'pink',
}

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'live', label: 'Live' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

function isHost(session: Session, myId: string): boolean {
  return session.hostId === myId || !session.hostId
}

function eventTimestamp(session: Session): number {
  if (!session.date) return session.createdAt
  const ts = new Date(`${session.date}T${session.time || '00:00'}`).getTime()
  return Number.isNaN(ts) ? session.createdAt : ts
}

export function HistoryPage() {
  const sessions = useGame((s) => s.sessions)
  const myId = useGame((s) => s.myId)
  const deleteSession = useGame((s) => s.deleteSession)
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('all')
  const [pendingDelete, setPendingDelete] = useState<Session | null>(null)

  const all = Object.values(sessions).sort((a, b) => b.createdAt - a.createdAt)
  const filtered = filter === 'all' ? all : all.filter((session) => session.status === filter)
  const activeLabel = FILTERS.find((f) => f.value === filter)?.label ?? 'All'

  function confirmDelete() {
    if (!pendingDelete) return
    deleteSession(pendingDelete.code)
    toast.success('Session deleted')
    setPendingDelete(null)
  }

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div>
        <h1 className="font-display text-3xl font-bold leading-tight text-ink">My Sessions</h1>
        <p className="mt-1.5 text-sm text-muted">Every session you hosted or joined.</p>
      </div>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {FILTERS.map((f) => (
          <span key={f.value} className="shrink-0">
            <Chip selected={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}
            </Chip>
          </span>
        ))}
      </div>

      {all.length === 0 ? (
        <EmptyState
          icon={<CalendarX size={24} />}
          title="No sessions yet"
          description="Sessions you host or join will show up here."
          action={<Button onClick={() => navigate('/new')}>Create your first session</Button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ListFilter size={24} />}
          title={`No ${activeLabel.toLowerCase()} sessions`}
          description="Try a different filter."
          action={
            <Button variant="secondary" onClick={() => setFilter('all')}>
              Show all sessions
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((session) => {
            const ts = eventTimestamp(session)
            const hosted = isHost(session, myId)
            const canDelete = session.status === 'draft' || session.status === 'completed'
            return (
              <Card key={session.code} className="flex items-center gap-1">
                <Link to={`/s/${session.code}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-ink">{session.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      {session.status !== 'draft' && session.status !== 'scheduled' && (
                        <>
                          <span className="font-mono">{session.code}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>
                        {formatDate(ts)} · {formatTime(ts)}
                      </span>
                      {hosted && <Badge tone="accent">Hosted</Badge>}
                      <span aria-hidden="true">·</span>
                      <span>{session.players.length} players</span>
                    </div>
                  </div>
                  <Badge tone={STATUS_TONE[session.status]}>{statusLabel(session.status)}</Badge>
                  <ChevronRight size={16} className="shrink-0 text-muted" />
                </Link>
                {canDelete && (
                  <button
                    type="button"
                    aria-label={`Delete ${session.name}`}
                    onClick={() => setPendingDelete(session)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.07] hover:text-[#c2185b] dark:hover:text-[#ff6b9d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <Sheet
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete session?"
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-muted">
            {pendingDelete
              ? `“${pendingDelete.name}” and its questions will be removed. This cannot be undone.`
              : ''}
          </p>
          <Button variant="danger" fullWidth onClick={confirmDelete}>
            Delete session
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setPendingDelete(null)}>
            Keep session
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
