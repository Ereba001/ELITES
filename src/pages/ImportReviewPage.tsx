import { Inbox, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Badge, Button, Card, EmptyState, SectionLabel } from '@/components/ui'
import { useGame } from '@/features/game/store'
import { DEFAULT_CATEGORIES } from '@/features/game/defaultQuestions'
import type { QuestionType } from '@/features/game/types'

interface StoredRow {
  text: string
  category: string
  type: QuestionType
}

interface DraftRow extends StoredRow {
  id: string
}

const TYPE_LABEL: Record<QuestionType, string> = {
  general: 'General',
  personal: 'Personal',
  ask_someone: 'Ask someone',
}

const TYPE_TONE: Record<QuestionType, 'default' | 'accent' | 'pink'> = {
  general: 'default',
  personal: 'accent',
  ask_someone: 'pink',
}

function draftKey(code: string): string {
  return `elites_import_draft:${code}`
}

function isStoredRow(value: unknown): value is StoredRow {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return (
    typeof row.text === 'string' &&
    typeof row.category === 'string' &&
    (row.type === 'general' || row.type === 'personal' || row.type === 'ask_someone')
  )
}

function readDraft(code: string | null | undefined): StoredRow[] {
  if (!code) return []
  try {
    const raw = sessionStorage.getItem(draftKey(code))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isStoredRow)
  } catch {
    return []
  }
}

function clearDraft(code: string): void {
  sessionStorage.removeItem(draftKey(code))
}

export function ImportReviewPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const session = useGame((s) => (sessionId ? s.sessions[sessionId] : undefined))
  const myId = useGame((s) => s.myId)
  const importQuestions = useGame((s) => s.importQuestions)

  const [rows, setRows] = useState<DraftRow[]>(() =>
    readDraft(sessionId).map((row) => ({ ...row, id: crypto.randomUUID() })),
  )
  const [initialMissing] = useState(() => readDraft(sessionId).length === 0)

  const categoryOptions = useMemo(() => {
    const options = new Set<string>()
    for (const category of session?.categories ?? []) options.add(category)
    for (const row of rows) if (row.category) options.add(row.category)
    for (const category of DEFAULT_CATEGORIES) options.add(category)
    return [...options]
  }, [session, rows])

  if (!sessionId || !session) return <Navigate to="/app" replace />

  const isHost = session.hostId === myId || !session.hostId

  const header = (
    <Card className="hero-glow p-6">
      <h1 className="text-2xl font-bold text-ink">Review import</h1>
      <p className="mt-1.5 text-sm text-muted leading-relaxed">
        Edit categories, drop what you don&apos;t want, then add them to {session.name}.
      </p>
    </Card>
  )

  if (initialMissing) {
    return (
      <div className="flex flex-col gap-6 pt-2">
        {header}
        <EmptyState
          icon={<Inbox size={22} />}
          title="Nothing to review"
          description="No parsed questions are waiting. Import a file or paste some text first."
          action={
            <Button onClick={() => navigate(`/s/${session.code}/import`)}>Back to import</Button>
          }
        />
      </div>
    )
  }

  const total = rows.length
  const anyEmpty = rows.some((row) => !row.category.trim())
  const canCommit = total > 0 && !anyEmpty && isHost

  const counts = new Map<string, number>()
  for (const row of rows) {
    const key = row.category.trim() || 'uncategorized'
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const updateRow = (id: string, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const handleImport = () => {
    if (!canCommit) return
    importQuestions(
      session.code,
      rows.map(({ text, category, type }) => ({ text, category, type })),
    )
    clearDraft(session.code)
    toast.success(`Added ${total} ${total === 1 ? 'question' : 'questions'}`)
    navigate(`/s/${session.code}/manage`)
  }

  const handleDiscard = () => {
    if (!window.confirm('Discard these questions? This cannot be undone.')) return
    clearDraft(session.code)
    toast.success('Import discarded')
    navigate(`/s/${session.code}/import`)
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      {header}

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm text-muted">
          {total} {total === 1 ? 'question' : 'questions'}
        </span>
        {[...counts].map(([category, count]) => (
          <span
            key={category}
            className="rounded-full border border-line bg-black/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-[#0060cc]"
          >
            {category} · {count}
          </span>
        ))}
      </div>

      <section>
        <SectionLabel>Questions</SectionLabel>
        {total === 0 ? (
          <EmptyState
            icon={<Inbox size={22} />}
            title="No questions left"
            description="You removed every row. Go back and import again."
            action={
              <Button variant="secondary" onClick={() => navigate(`/s/${session.code}/import`)}>
                Back to import
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((row) => {
              const isNew =
                row.category !== '' &&
                !session.categories.some((c) => c.toLowerCase() === row.category.toLowerCase())
              return (
                <li
                  key={row.id}
                  className="rounded-2xl border border-line bg-elevated px-4 py-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="flex-1 text-sm leading-relaxed text-ink">{row.text}</p>
                    <button
                      type="button"
                      aria-label="Remove question"
                      onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                      className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-[#FF3D8A]/15 hover:text-[#c2185b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <Badge tone={TYPE_TONE[row.type]}>{TYPE_LABEL[row.type]}</Badge>
                    {isNew && <Badge tone="warning">New</Badge>}
                    <span className="min-w-0 flex-1" />
                    <select
                      aria-label="Category"
                      value={row.category}
                      onChange={(e) => updateRow(row.id, { category: e.target.value })}
                      className="rounded-lg border border-line bg-elevated px-2 py-1 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/50"
                    >
                      {row.category === '' && (
                        <option value="" disabled>
                          Choose category
                        </option>
                      )}
                      {categoryOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-3">
        <Button fullWidth disabled={!canCommit} onClick={handleImport}>
          Add {total} {total === 1 ? 'question' : 'questions'}
        </Button>
        {!isHost && <p className="text-center text-[13px] font-medium text-muted">Host only</p>}
        {isHost && anyEmpty && (
          <p className="text-center font-mono text-[11px] text-[#FBBF24]">
            Choose a category for every question.
          </p>
        )}
        <div className="flex gap-3">
          <Button variant="danger" className="flex-1" onClick={handleDiscard}>
            Discard
          </Button>
          <Button
            variant="ghost"
            className="flex-1"
            onClick={() => navigate(`/s/${session.code}/import`)}
          >
            Back
          </Button>
        </div>
      </div>
    </div>
  )
}
