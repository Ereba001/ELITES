import { useEffect, useState, type FormEvent } from 'react'
import { ChevronRight, LogIn, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Avatar, Badge, Button, Card, Input, SectionLabel, Stat } from '@/components/ui'
import { useGame } from '@/features/game/store'
import { ThemeToggle } from '@/features/theme/ThemeToggle'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FieldErrors {
  name?: string
  email?: string
}

export function ProfilePage() {
  const profile = useGame((s) => s.profile)
  const sessions = useGame((s) => s.sessions)
  const myId = useGame((s) => s.myId)
  const setProfile = useGame((s) => s.setProfile)

  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editErrors, setEditErrors] = useState<FieldErrors>({})
  const [resetArmed, setResetArmed] = useState(false)

  useEffect(() => {
    if (!resetArmed) return
    const timer = window.setTimeout(() => setResetArmed(false), 3000)
    return () => window.clearTimeout(timer)
  }, [resetArmed])

  const sessionList = Object.values(sessions)
  const hostedCount = sessionList.filter((s) => s.hostId === myId || !s.hostId).length
  const joinedCount = sessionList.filter((s) => s.players.some((p) => p.id === myId)).length

  const displayName = profile.name.trim() || 'Guest'

  function clearEditError(field: keyof FieldErrors) {
    setEditErrors((prev) => {
      if (!prev[field]) return prev
      const next: FieldErrors = { ...prev }
      delete next[field]
      return next
    })
  }

  function startEdit() {
    setEditName(profile.name)
    setEditEmail(profile.email)
    setEditErrors({})
    setEditing(true)
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FieldErrors = {}
    if (editName.trim().length < 2) next.name = 'Enter at least 2 characters'
    const trimmedEmail = editEmail.trim()
    if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
      next.email = 'Enter a valid email address'
    }
    setEditErrors(next)
    if (next.name || next.email) return

    setProfile(editName.trim(), trimmedEmail, profile.guest)
    setEditing(false)
    toast.success('Profile updated')
  }

  function handleResetProfile() {
    if (!resetArmed) {
      setResetArmed(true)
      return
    }
    setProfile('', '', true)
    setResetArmed(false)
    toast.success('Profile reset')
  }

  function handleClearAll() {
    const confirmed = window.confirm(
      'Clear all data? Every session and your profile on this device will be deleted. This cannot be undone.',
    )
    if (!confirmed) return
    useGame.persist.clearStorage()
    toast.success('All data cleared')
    window.location.reload()
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex items-center gap-4">
        <Avatar name={displayName} id={myId} size={72} ring />
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold">{displayName}</h1>
          <div className="mt-1.5">
            {profile.email ? (
              <p className="truncate text-sm text-muted">{profile.email}</p>
            ) : (
              <Badge>Guest</Badge>
            )}
          </div>
        </div>
      </div>

      {editing ? (
        <Card className="flex flex-col gap-4">
          <form onSubmit={saveProfile} className="flex flex-col gap-4" noValidate>
            <Input
              label="Display name"
              name="name"
              value={editName}
              onChange={(e) => {
                setEditName(e.target.value)
                clearEditError('name')
              }}
              placeholder="e.g. Alex"
              autoComplete="name"
              error={editErrors.name}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              value={editEmail}
              onChange={(e) => {
                setEditEmail(e.target.value)
                clearEditError('email')
              }}
              placeholder="you@example.com"
              autoComplete="email"
              hint="Optional"
              error={editErrors.email}
            />
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                Save changes
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Button variant="secondary" className="self-start" onClick={startEdit}>
          <Pencil size={16} />
          Edit profile
        </Button>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat value={hostedCount} label="Sessions hosted" />
        <Stat value={joinedCount} label="Sessions joined" />
      </div>

      <section>
        <SectionLabel>Settings</SectionLabel>
        <div className="overflow-hidden rounded-2xl border border-line bg-elevated">
          <div className="flex min-h-[64px] items-center justify-between gap-3 border-b border-line px-4 py-3.5">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-ink">Appearance</span>
              <span className="mt-0.5 block text-xs text-muted">
                Switch between light and dark theme
              </span>
            </span>
            <ThemeToggle />
          </div>

          <div className="flex flex-col gap-3 p-4">
            <div>
              <p className="text-sm font-semibold text-ink">Reset profile</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Clear your display name and email on this device. Your sessions stay.
              </p>
            </div>
            <Button
              variant={resetArmed ? 'danger' : 'secondary'}
              fullWidth
              onClick={handleResetProfile}
            >
              <RotateCcw size={16} />
              {resetArmed ? 'Click again to confirm' : 'Reset profile'}
            </Button>
          </div>

          <div className="border-t border-line p-4">
            <div>
              <p className="text-sm font-semibold text-ink">Clear all data</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Delete every session and your profile stored on this device.
              </p>
            </div>
            <Button variant="danger" fullWidth className="mt-3" onClick={handleClearAll}>
              <Trash2 size={16} />
              Clear all data
            </Button>
          </div>

          <Link
            to="/login"
            className="flex min-h-[64px] items-center justify-between gap-3 border-t border-line px-4 py-3.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-2"
          >
            <span className="flex min-w-0 items-center gap-3">
              <LogIn size={18} className="shrink-0 text-[#0060cc]" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink">
                  Sign in / switch account
                </span>
                <span className="mt-0.5 block text-xs text-muted">
                  Change the name used on this device
                </span>
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-muted" />
          </Link>
        </div>
      </section>
    </div>
  )
}
