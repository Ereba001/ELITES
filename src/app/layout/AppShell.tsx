import { House, Layers, QrCode, User, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useGame } from '@/features/game/store'
import { cn } from '@/lib/utils'

const tabs = [
  { to: '/app', label: 'Home', icon: HomeIcon, end: true },
  { to: '/history', label: 'My Sessions', icon: HistoryIcon, end: false },
  { to: '/profile', label: 'Profile', icon: UserIcon, end: false },
]

export function AppShell() {
  const online = useOnline()
  const navigate = useNavigate()
  const location = useLocation()
  const activeCode = useGame((s) => s.activeCode)
  const sessions = useGame((s) => s.sessions)
  const myId = useGame((s) => s.myId)
  const leaveSession = useGame((s) => s.leaveSession)

  const activeSession = activeCode ? sessions[activeCode] : null
  const gameInProgress =
    !!activeSession &&
    (activeSession.status === 'live' || activeSession.status === 'paused') &&
    activeSession.players.some((p) => p.id === myId)

  const playMatch = /^\/s\/([^/]+)\/play\/?$/.exec(location.pathname)
  const onPlayRoute = playMatch !== null
  const playSession = onPlayRoute ? (sessions[playMatch[1] ?? ''] ?? null) : null
  const barSession = onPlayRoute ? playSession : activeSession
  const showLeaveBar = onPlayRoute
    ? !!barSession &&
      (barSession.status === 'live' || barSession.status === 'paused')
    : gameInProgress

  const handleLeave = () => {
    const code = barSession?.code ?? activeCode
    if (!code) return
    leaveSession(code)
    navigate('/app')
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-lg flex-col">
      <header className="flex items-center justify-between px-5 pt-5 pb-1">
        <Link
          to="/app"
          className="font-display text-lg font-semibold tracking-[-0.02em] text-ink"
        >
          ELITES
        </Link>
        {!online && (
          <span className="flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[13px] font-medium text-warning">
            <WifiOff size={12} />
            You are offline
          </span>
        )}
      </header>

      <main className="flex-1 px-5 pt-4 pb-28">
        <Outlet />
      </main>

      {showLeaveBar && barSession ? (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-glass backdrop-blur-[20px]">
          <div className="mx-auto flex h-16 max-w-lg items-center justify-between gap-3 px-5 pb-[env(safe-area-inset-bottom)]">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-ink">
                {barSession.name || barSession.code}
              </p>
              <p className="truncate text-[13px] font-medium text-muted">
                Round {barSession.history.length + 1} ·{' '}
                {barSession.players.length}{' '}
                {barSession.players.length === 1 ? 'player' : 'players'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLeave}
              className="h-10 shrink-0 rounded-full border border-line px-4 text-[13px] font-medium text-[#c2185b] transition active:scale-95 dark:text-[#ff6b9d]"
            >
              Leave game
            </button>
          </div>
        </nav>
      ) : !onPlayRoute ? (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-glass backdrop-blur-[20px]">
          <div className="relative mx-auto flex h-16 max-w-lg items-stretch justify-between px-2 pb-[env(safe-area-inset-bottom)]">
            {tabs.slice(0, 2).map(({ to, label, icon: Icon, end }) => (
              <TabLink key={to} to={to} label={label} icon={<Icon />} end={end} />
            ))}

            {/* Center raised JOIN FAB — PRD §4: Join (+) is the prominent action */}
            <NavLink
              to="/join"
              aria-label="Join a session"
              className={({ isActive }) =>
                cn(
                  'bg-accent -mt-5 flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white shadow-[0_8px_24px_rgba(0,113,227,0.35)] transition active:scale-95',
                  isActive && 'ring-2 ring-white/60',
                )
              }
            >
              <QrIcon />
            </NavLink>

            {tabs.slice(2).map(({ to, label, icon: Icon, end }) => (
              <TabLink key={to} to={to} label={label} icon={<Icon />} end={end} />
            ))}
          </div>
        </nav>
      ) : null}
    </div>
  )
}

function TabLink({
  to,
  label,
  icon,
  end,
}: {
  to: string
  label: string
  icon: React.ReactNode
  end: boolean
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex min-w-11 flex-col items-center justify-center gap-0.5 px-3 text-[11px] font-medium transition ${
          isActive ? 'text-accent' : 'text-muted'
        }`
      }
    >
      {icon}
      {label}
    </NavLink>
  )
}

function useOnline(): boolean {
  const [online, setOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

function HomeIcon() {
  return <House size={20} />
}

function HistoryIcon() {
  return <Layers size={20} />
}

function UserIcon() {
  return <User size={20} />
}

function QrIcon() {
  return <QrCode size={24} />
}
