import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button, Chip, Input, SectionLabel } from '@/components/ui'
import { DEFAULT_CATEGORIES } from '@/features/game/defaultQuestions'
import { useGame } from '@/features/game/store'
import type { Session } from '@/features/game/types'

interface Errors {
  name?: string
  date?: string
  time?: string
}

export function SessionEditPage() {
  const sessionId = useParams().sessionId
  const session = useGame((s) => (sessionId ? s.sessions[sessionId] : undefined))

  if (!session) return <Navigate to="/app" replace />

  return <SessionEditForm session={session} />
}

function SessionEditForm({ session }: { session: Session }) {
  const updateSession = useGame((s) => s.updateSession)
  const navigate = useNavigate()

  const [name, setName] = useState(session.name)
  const [description, setDescription] = useState(session.description)
  const [date, setDate] = useState(session.date)
  const [time, setTime] = useState(session.time)
  const [venue, setVenue] = useState(session.venue)
  const [selected, setSelected] = useState<string[]>([...session.categories])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  const editable = session.status === 'draft' || session.status === 'scheduled'
  if (!editable) {
    return (
      <div className="flex flex-col gap-6 pt-2">
        <div>
          <SectionLabel>Host only</SectionLabel>
          <h1 className="font-display text-3xl font-bold leading-tight text-ink">
            Editing is closed
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Once an event goes live its details are locked, so nobody mid-game
            sees the plans change.
          </p>
        </div>
        <Button
          fullWidth
          size="lg"
          onClick={() => navigate(`/s/${session.code}`)}
        >
          Back to session
        </Button>
      </div>
    )
  }

  const allCategories = [
    ...DEFAULT_CATEGORIES,
    ...session.categories.filter((c) => !DEFAULT_CATEGORIES.includes(c)),
  ]

  function toggleCategory(category: string) {
    setSelected((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    )
  }

  function validate(): boolean {
    const next: Errors = {}
    if (name.trim().length < 3) next.name = 'Name must be at least 3 characters.'
    if (!date) next.date = 'Pick a date.'
    if (!time) next.time = 'Pick a time.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving) return
    if (!validate()) return

    setSaving(true)
    try {
      updateSession(session.code, {
        name: name.trim(),
        description: description.trim(),
        date,
        time,
        venue: venue.trim(),
        categories: selected.length > 0 ? selected : [...DEFAULT_CATEGORIES],
      })
      toast.success('Session saved')
      navigate(`/s/${session.code}`)
    } catch {
      setSaving(false)
      toast.error('Could not save the session. Try again.')
    }
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div>
        <SectionLabel>Host only</SectionLabel>
        <h1 className="font-display text-3xl font-bold leading-tight text-ink">Edit session</h1>
        <p className="mt-1.5 text-sm text-muted">Update the details.</p>
      </div>

      <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
        <Input
          label="Session name *"
          name="name"
          placeholder="Friday Night Hangout"
          value={name}
          error={errors.name}
          onChange={(e) => {
            setName(e.target.value)
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
          }}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="edit-description"
            className="block text-[13px] font-medium text-muted"
          >
            Description
          </label>
          <textarea
            id="edit-description"
            rows={3}
            placeholder="What is this night about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-none rounded-xl border border-line bg-elevated px-4 py-3 text-[15px] text-ink placeholder:text-muted/60 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/50"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Date *"
            name="date"
            type="date"
            value={date}
            error={errors.date}
            onChange={(e) => {
              setDate(e.target.value)
              if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }))
            }}
          />
          <Input
            label="Time *"
            name="time"
            type="time"
            value={time}
            error={errors.time}
            onChange={(e) => {
              setTime(e.target.value)
              if (errors.time) setErrors((prev) => ({ ...prev, time: undefined }))
            }}
          />
        </div>

        <Input
          label="Venue"
          name="venue"
          placeholder="Alex's place, rooftop, bar…"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
        />

        <div>
          <SectionLabel>Categories</SectionLabel>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-muted">Empty = keep all defaults</p>
            <span className="text-[13px] font-medium text-[#0060cc]">
              {selected.length} active
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {allCategories.map((category) => (
              <Chip
                key={category}
                selected={selected.includes(category)}
                onClick={() => toggleCategory(category)}
              >
                {category}
              </Chip>
            ))}
          </div>
        </div>

        <Button type="submit" fullWidth size="lg" loading={saving}>
          Save changes
        </Button>
        <Button
          type="button"
          variant="ghost"
          fullWidth
          onClick={() => navigate(`/s/${session.code}`)}
        >
          Cancel
        </Button>
      </form>
    </div>
  )
}
