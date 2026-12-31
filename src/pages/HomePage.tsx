import {
  CalendarPlus,
  ChevronRight,
  Layers,
  Plus,
  QrCode,
  Upload,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, useNavigate } from 'react-router'
import { Avatar, Badge, Button, EmptyState, SectionLabel, Stat } from '@/components/ui'
import { useGame } from '@/features/game/store'
import type { Session, SessionStatus } from '@/features/game/types'
import { cn, formatDate, statusLabel } from '@/lib/utils'

const STATUS_TONE: Record<SessionStatus, 'default' | 'cyan' | 'success' | 'warning' | 'pink'> = {
  draft: 'default',
  scheduled: 'cyan',
  live: 'success',
  paused: 'warning',
  completed: 'default',
  cancelled: 'pink',
}

interface QuickAction {
  to: string
  label: string
  sub: string
  gradient: string
  icon: typeof Plus
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    to: '/new',
    label: 'Create',
    sub: 'Host a new night',
    gradient: 'bg-[linear-gradient(135deg,#7c5cff_0%,#b14bff_100%)]',
    icon: Plus,
  },
  {
    to: '/join',
    label: 'Join',
    sub: 'Enter a code',
    gradient: 'bg-[linear-gradient(135deg,#38bdf8_0%,#2563eb_100%)]',
    icon: QrCode,
  },
  {
    to: '/import',
    label: 'Import',
    sub: 'Bring questions',
    gradient: 'bg-[linear-gradient(135deg,#2dd4bf_0%,#0ea5e9_100%)]',
    icon: Upload,
  },
  {
    to: '/history',
    label: 'History',
    sub: 'Past sessions',
    gradient: 'bg-[linear-gradient(135deg,#fbbf24_0%,#f97316_100%)]',
    icon: Layers,
  },
]

function displayDate(session: Session): string {
  if (!session.date) return formatDate(session.createdAt)
  const ts = new Date(`${session.date}T00:00`).getTime()
  return formatDate(Number.isNaN(ts) ? session.createdAt : ts)
}

function timeGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function HomePage() {
  const profile = useGame((s) => s.profile)
  const sessions = useGame((s) => s.sessions)
  const activeCode = useGame((s) => s.activeCode)
  const myId = useGame((s) => s.myId)
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  const all = Object.values(sessions).sort((a, b) => b.createdAt - a.createdAt)
  const recent = all.slice(0, 3)
  const answers = all.reduce((sum, session) => sum + session.stats.answered, 0)
  const rounds = all.reduce((sum, session) => sum + session.history.length, 0)
  const hosted = all.filter((s) => s.hostId === myId || !s.hostId).length

  const active = activeCode ? sessions[activeCode] : undefined
  const displayName = profile.name.trim()
  const activeTarget =
    active && (active.status === 'live' ? `/s/${active.code}/play` : `/s/${active.code}/lobby`)
  const activeStatusLine = active
    ? active.status === 'live'
      ? 'Live now'
      : active.status === 'paused'
        ? 'Paused'
        : active.status === 'draft'
          ? 'Not started yet'
          : active.status === 'scheduled'
            ? `Scheduled for ${displayDate(active)}`
            : statusLabel(active.status)
    : ''
  const revealActiveCode =
    !!active && (active.status === 'live' || active.status === 'paused')

  const fadeUp = (delay: number) =>
    reduceMotion
      ? { initial: false as const, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.4,
            delay,
            ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
          },
        }

  return (
    <div className="flex flex-col gap-8 pt-2 pb-28">
      <header className="flex items-center gap-3">
        <Avatar name={displayName || 'ELITES'} id={myId} size={46} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-muted">{timeGreeting()}</p>
          <h1 className="truncate font-display text-xl font-bold tracking-[-0.025em] text-ink">
            {displayName
              ? all.length > 1
                ? `Welcome back, ${displayName}`
                : `Welcome, ${displayName}`
              : 'Ready for game night?'}
          </h1>
        </div>
        <span className="shrink-0 text-[13px] font-medium text-muted">
          {hosted} hosted
        </span>
      </header>

      <motion.section
        {...fadeUp(0)}
        aria-label={active ? 'Active session' : 'Start a new session'}
        className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#6d4aff_0%,#5b7cff_52%,#2997ff_100%)] p-5 text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-white/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-6 h-44 w-44 rounded-full bg-white/10 blur-2xl"
        />

        <div className="relative">
          {active && activeTarget ? (
            <>
              <p className="text-[13px] font-medium text-white/75">
                {activeStatusLine}
              </p>
              <h2 className="mt-3 font-display text-[26px] leading-tight font-bold tracking-[-0.03em]">
                {active.name}
              </h2>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/85">
                {revealActiveCode && (
                  <>
                    <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-[13px]">
                      {active.code}
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>
                  {active.players.length} {active.players.length === 1 ? 'player' : 'players'}
                </span>
              </p>
              <Link
                to={activeTarget}
                className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#4c2fd8] shadow-[0_4px_14px_rgba(0,0,0,0.18)] transition-all hover:bg-white/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {active.status === 'live' ? 'Resume' : 'Enter'}
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <h2 className="font-display text-[26px] leading-tight font-bold tracking-[-0.03em]">
                Start a new night
              </h2>
              <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-white/85">
                Spin a category. Ask someone. Go together.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link
                  to="/new"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#4c2fd8] shadow-[0_4px_14px_rgba(0,0,0,0.18)] transition-all hover:bg-white/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Plus size={16} aria-hidden="true" />
                  New session
                </Link>
                <Link
                  to="/join"
                  className="text-sm font-semibold text-white underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Join with a code
                </Link>
              </div>
            </>
          )}
        </div>
      </motion.section>

      <section>
        <SectionLabel>Quick actions</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          {QUICK_ACTIONS.map((action, index) => {
            const Icon = action.icon
            return (
              <motion.div key={action.to} {...fadeUp(0.06 + index * 0.05)}>
                <Link
                  to={action.to}
                  className={cn(
                    'group flex h-full min-h-[124px] flex-col justify-between rounded-[20px] p-4 text-white',
                    'transition-transform duration-150 active:scale-95',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2',
                    action.gradient,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/25"
                  >
                    <Icon size={19} strokeWidth={2.25} />
                  </span>
                  <span className="mt-5 block">
                    <span className="block text-[15px] font-semibold tracking-[-0.01em]">
                      {action.label}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-white/80">{action.sub}</span>
                  </span>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      <section aria-label="Stats">
        <div className="grid grid-cols-3 gap-3">
          <Stat value={all.length} label="Sessions" />
          <Stat value={answers} label="Answers" />
          <Stat value={rounds} label="Rounds" />
        </div>
      </section>

      <section>
        <SectionLabel>Recent sessions</SectionLabel>
        {all.length === 0 ? (
          <EmptyState
            icon={<CalendarPlus size={24} />}
            title="No sessions yet"
            description="Your sessions will show up here. Create your first one to get the table talking."
            action={<Button onClick={() => navigate('/new')}>Create your first session</Button>}
          />
        ) : (
          <ul className="overflow-hidden rounded-[18px] border border-line bg-surface">
            {recent.map((session, index) => (
              <li key={session.code} className={index > 0 ? 'border-t border-line' : ''}>
                <Link
                  to={`/s/${session.code}`}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium tracking-[-0.01em] text-ink">
                      {session.name}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                      {session.status !== 'draft' && session.status !== 'scheduled' && (
                        <>
                          <span className="font-mono">{session.code}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{displayDate(session)}</span>
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[session.status]}>{statusLabel(session.status)}</Badge>
                  <ChevronRight size={16} className="shrink-0 text-[#c7c7cc] dark:text-white/30" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
