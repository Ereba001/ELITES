import { FileUp, History, Lock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button, Card, EmptyState, SectionLabel } from '@/components/ui'
import { useGame } from '@/features/game/store'
import type { QuestionType } from '@/features/game/types'
import { parseQuestionDocument } from '@/lib/csv'

const FORMATS = ['CSV', 'TXT', 'MD', 'TSV', 'PDF', 'DOCX', 'XLSX']
const SUPPORTED = new Set(['CSV', 'TXT', 'MD', 'TSV', 'PDF'])
const FILE_EXTENSIONS = ['.csv', '.txt', '.md', '.tsv', '.pdf']

interface DraftRow {
  text: string
  category: string
  type: QuestionType
}

function draftKey(code: string): string {
  return `elites_import_draft:${code}`
}

function isDraftRow(value: unknown): value is DraftRow {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return (
    typeof row.text === 'string' &&
    typeof row.category === 'string' &&
    (row.type === 'general' || row.type === 'personal' || row.type === 'ask_someone')
  )
}

function readDraft(code: string | null | undefined): DraftRow[] {
  if (!code) return []
  try {
    const raw = sessionStorage.getItem(draftKey(code))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isDraftRow)
  } catch {
    return []
  }
}

function writeDraft(code: string, rows: DraftRow[]): void {
  sessionStorage.setItem(draftKey(code), JSON.stringify(rows))
}

export function ImportPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const activeCode = useGame((s) => s.activeCode)
  const code = sessionId ?? activeCode
  const session = useGame((s) => (code ? s.sessions[code] : undefined))
  const myId = useGame((s) => s.myId)
  const fileRef = useRef<HTMLInputElement>(null)
  const pendingNav = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [draftCount] = useState(() => readDraft(code).length)
  const [paste, setPaste] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)
  const [picked, setPicked] = useState<{ name: string; count: number } | null>(null)

  useEffect(() => {
    return () => {
      if (pendingNav.current) clearTimeout(pendingNav.current)
    }
  }, [])

  if (!code) {
    return (
      <div className="flex flex-col gap-6 pt-2">
        <Card className="p-6">
          <p className="text-[13px] font-semibold text-muted">
            Host only
          </p>
          <h1 className="mt-2 text-2xl font-bold text-ink">Import questions</h1>
          <p className="mt-1.5 text-sm text-muted leading-relaxed">
            You review every question before anything is added.
          </p>
        </Card>
        <EmptyState
          icon={<History size={22} />}
          title="Pick a session first"
          description="Choose a session, then come back here to import questions into it."
          action={<Button onClick={() => navigate('/history')}>Go to history</Button>}
        />
      </div>
    )
  }

  if (!session) return <Navigate to={sessionId ? '/' : '/history'} replace />

  const isHost = session.hostId === myId || !session.hostId

  const ingest = (raw: string, fileName?: string) => {
    if (!raw.trim()) {
      const message = fileName ? `${fileName} is empty.` : 'Nothing to parse.'
      if (fileName) setFileError(message)
      toast.error(message)
      return
    }
    const parsed = parseQuestionDocument(raw, session.categories)
    if (parsed.length === 0) {
      const message = fileName
        ? `No questions found in ${fileName}.`
        : 'No questions found. Use lines of text, CSV/TSV columns (category,text), optional `Category:` headers, or [personal]/[ask_someone] tags.'
      if (fileName) setFileError(message)
      toast.error(message)
      return
    }
    setFileError(null)
    writeDraft(
      session.code,
      parsed.map(({ text, category, type }) => ({ text, category, type })),
    )
    const count = parsed.length
    const plural = count === 1 ? 'question' : 'questions'
    if (fileName) {
      setPicked({ name: fileName, count })
      toast.success(`${fileName} · ${count} ${plural} parsed`)
      if (pendingNav.current) clearTimeout(pendingNav.current)
      pendingNav.current = setTimeout(() => {
        navigate(`/s/${session.code}/import/review`)
      }, 500)
      return
    }
    toast.success(`${count} ${plural} parsed`)
    navigate(`/s/${session.code}/import/review`)
  }

  const handleFile = async (file: File) => {
    setFileError(null)
    setPicked(null)
    const lower = file.name.toLowerCase()
    if (!FILE_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      const message = 'Unsupported file type. Use CSV, TXT, MD, TSV, or PDF.'
      setFileError(message)
      toast.error(message)
      return
    }
    if (file.size === 0) {
      const message = `${file.name} is empty.`
      setFileError(message)
      toast.error(message)
      return
    }
    try {
      if (lower.endsWith('.pdf')) {
        const { extractPdfText, pdfToQuestionText } = await import('@/features/import/pdf')
        const text = pdfToQuestionText(await extractPdfText(file))
        if (!text.trim()) {
          const message = `No text found in ${file.name}. Scanned PDFs are not supported.`
          setFileError(message)
          toast.error(message)
          return
        }
        ingest(text, file.name)
        return
      }
      ingest(await file.text(), file.name)
    } catch {
      const message = `Could not read ${file.name}.`
      setFileError(message)
      toast.error(message)
    }
  }

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void handleFile(file)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files?.[0]
    if (file) void handleFile(file)
  }

  const handleParsePaste = () => ingest(paste)

  return (
    <div className="flex flex-col gap-6 pt-2">
      <Card className="p-6">
        <p className="text-[13px] font-semibold text-muted">
          Host only
        </p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Import questions</h1>
        <p className="mt-1.5 text-sm text-muted leading-relaxed">
          You review every question before anything is added.
        </p>
      </Card>

      {!isHost ? (
        <EmptyState
          icon={<Lock size={22} />}
          title="Host only"
          description="Only the session host can import questions."
          action={
            <Button variant="secondary" onClick={() => navigate(`/s/${session.code}`)}>
              Back to session
            </Button>
          }
        />
      ) : (
        <>
          {draftCount > 0 && (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {draftCount} {draftCount === 1 ? 'question' : 'questions'} waiting
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Parsed earlier. Finish reviewing to add them.
                  </p>
                </div>
                <Button size="sm" onClick={() => navigate(`/s/${session.code}/import/review`)}>
                  Resume review
                </Button>
              </div>
            </Card>
          )}

          <div
            className="hero-glow rounded-2xl"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            <div className="m-2.5 flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-5 py-9 text-center">
              <FileUp size={28} className="text-[#0060cc]" />
              <p className="text-sm font-semibold text-ink">Drop a file or browse</p>
              <div className="flex flex-wrap justify-center gap-2">
                {FORMATS.map((format) => {
                  const supported = SUPPORTED.has(format)
                  return (
                    <span
                      key={format}
                      title={supported ? undefined : 'Coming soon'}
                      aria-disabled={!supported}
                      className={
                        supported
                          ? 'rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted'
                          : 'cursor-not-allowed rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted/40'
                      }
                    >
                      {format}
                    </span>
                  )
                })}
              </div>
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                Browse files
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.txt,.md,.tsv,.pdf,text/csv,text/plain,application/pdf"
                className="hidden"
                onChange={handleFileInput}
              />
              <p className="text-[13px] font-medium text-muted">
                Supported now: CSV (category, question), TXT, MD, TSV, PDF. DOCX, XLSX
                coming soon.
              </p>
              {fileError ? (
                <p
                  role="alert"
                  className="max-w-full rounded-full border border-[#ff3d8a]/40 bg-[#ff3d8a]/10 px-3.5 py-1.5 font-mono text-[11px] leading-snug text-[#c2185b]"
                >
                  {fileError}
                </p>
              ) : (
                picked && (
                  <p className="rounded-full border border-line px-3.5 py-1.5 font-mono text-[11px] text-muted">
                    {picked.name} · {picked.count} {picked.count === 1 ? 'row' : 'rows'} parsed
                  </p>
                )
              )}
            </div>
          </div>

          <Card>
            <SectionLabel>Or paste text</SectionLabel>
            <textarea
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              aria-label="Questions text"
              rows={6}
              placeholder={
                'Category: Favorites\nWhat is your guilty pleasure?\n2. Who was your first crush? [personal]'
              }
              className="w-full rounded-xl border border-line bg-elevated px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/50"
            />
            <Button fullWidth className="mt-3" onClick={handleParsePaste}>
              Parse pasted text
            </Button>
          </Card>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => navigate(`/s/${session.code}/manage`)}
            >
              Write manually
            </Button>
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => navigate(`/s/${session.code}`)}
            >
              Back to session
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
