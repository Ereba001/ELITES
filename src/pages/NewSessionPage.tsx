import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button, Chip, Input, SectionLabel } from '@/components/ui'
import { getPushHandler } from '@/features/sync/push'
import { useGame } from '@/features/game/store'
import { DEFAULT_CATEGORIES } from '@/features/game/defaultQuestions'

interface Errors {
  name?: string
  date?: string
  time?: string
}

export function NewSessionPage() {
  const createSession = useGame((s) => s.createSession)
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [venue, setVenue] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [creating, setCreating] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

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
    if (creating) return
    if (!validate()) return

    setCreating(true)
    try {
      const code = createSession({
        name: name.trim(),
        description: description.trim(),
        date,
        time,
        venue: venue.trim(),
        categories: selected,
      })
      const session = useGame.getState().sessions[code]
      getPushHandler()?.(code, session)
      toast.success('Session created')
      navigate(`/s/${code}`)
    } catch {
      setCreating(false)
      toast.error('Could not create the session. Try again.')
    }
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div>
        <SectionLabel>Host only</SectionLabel>
        <h1 className="font-display text-3xl font-bold leading-tight text-ink">New session</h1>
        <p className="mt-1.5 text-sm text-muted">Name it, pick a vibe, invite the table.</p>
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
            htmlFor="description"
            className="block text-[13px] font-medium text-muted"
          >
            Description
          </label>
          <textarea
            id="description"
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
            <p className="text-[13px] text-muted">Unselected = all 10 defaults</p>
            <span className="text-[13px] font-medium text-[#0060cc]">
              10 default · {selected.length || DEFAULT_CATEGORIES.length} active
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_CATEGORIES.map((category) => (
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

        <Button type="submit" fullWidth size="lg" loading={creating}>
          Create session
        </Button>
      </form>
    </div>
  )
}
