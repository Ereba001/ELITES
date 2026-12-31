import { ArrowLeft, Check, ListChecks, ListX, Lock, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Badge, Button, Card, Chip, EmptyState, Input, SectionLabel } from '@/components/ui'
import { useGame } from '@/features/game/store'
import type { QuestionType } from '@/features/game/types'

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

export function ManagePage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'categories' ? 'categories' : 'questions'
  const session = useGame((s) => (sessionId ? s.sessions[sessionId] : undefined))
  const myId = useGame((s) => s.myId)
  const addCategory = useGame((s) => s.addCategory)
  const removeCategory = useGame((s) => s.removeCategory)
  const addQuestion = useGame((s) => s.addQuestion)
  const removeQuestion = useGame((s) => s.removeQuestion)
  const clearQuestions = useGame((s) => s.clearQuestions)
  const generateDefaultQuestions = useGame((s) => s.generateDefaultQuestions)

  const [filter, setFilter] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [questionType, setQuestionType] = useState<QuestionType>('general')
  const [categorySelect, setCategorySelect] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [clearArmed, setClearArmed] = useState(false)

  useEffect(() => {
    if (!clearArmed) return
    const timer = window.setTimeout(() => setClearArmed(false), 4000)
    return () => window.clearTimeout(timer)
  }, [clearArmed])

  if (!sessionId || !session) return <Navigate to="/app" replace />

  const isHost = session.hostId === myId || !session.hostId
  const activeFilter = filter && session.categories.includes(filter) ? filter : ''
  const total = session.questions.length
  const filtered = activeFilter
    ? session.questions.filter((q) => q.category === activeFilter)
    : session.questions
  const unused = session.questions.filter((q) => !q.used).length
  const selectedCategory = session.categories.includes(categorySelect)
    ? categorySelect
    : (session.categories[0] ?? '')

  const handleAddQuestion = (event: FormEvent) => {
    event.preventDefault()
    const text = questionText.trim()
    if (!text) {
      toast.error('Enter question text.')
      return
    }
    if (!selectedCategory) {
      toast.error('Add a category first.')
      return
    }
    addQuestion(session.code, text, selectedCategory, questionType)
    setQuestionText('')
    toast.success('Question added')
  }

  const handleRemoveQuestion = (questionId: string) => {
    removeQuestion(session.code, questionId)
    toast.success('Question deleted')
  }

  const handleClearAll = () => {
    if (total === 0) return
    if (!clearArmed) {
      setClearArmed(true)
      return
    }
    clearQuestions(session.code)
    setClearArmed(false)
    toast.success(`Cleared ${total} ${total === 1 ? 'question' : 'questions'}`)
  }

  const handleGenerateDefaults = () => {
    const count = generateDefaultQuestions(session.code)
    if (count > 0) toast.success(`Added ${count} questions to your deck`)
    else toast.error('Could not generate questions just now')
  }

  const handleAddCategory = (event: FormEvent) => {
    event.preventDefault()
    const name = newCategoryName.trim()
    if (!name) {
      toast.error('Enter a category name.')
      return
    }
    if (session.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      toast.error('Already exists.')
      return
    }
    addCategory(session.code, name)
    setNewCategoryName('')
    toast.success(`Added "${name}"`)
  }

  const handleRemoveCategory = (category: string) => {
    if (session.categories.length <= 1) {
      toast.error('Keep at least one category')
      return
    }
    const count = session.questions.filter((q) => q.category === category).length
    const message =
      count > 0
        ? `Remove "${category}"? Its ${count} question${count === 1 ? '' : 's'} will be removed too.`
        : `Remove "${category}"?`
    if (!window.confirm(message)) return
    removeCategory(session.code, category)
    toast.success('Category removed')
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      <Card className="hero-glow p-6">
        <button
          type="button"
          onClick={() => navigate(`/s/${session.code}`)}
          className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0060cc] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
        >
          <ArrowLeft size={13} />
          Back to session
        </button>
        <h1 className="text-2xl font-bold text-ink">Manage</h1>
        <p className="mt-1 text-sm text-muted">{session.name}</p>
      </Card>

      <div className="flex gap-2">
        <Chip selected={tab === 'questions'} onClick={() => setSearchParams({})}>
          Questions
        </Chip>
        <Chip
          selected={tab === 'categories'}
          onClick={() => setSearchParams({ tab: 'categories' })}
        >
          Categories
        </Chip>
      </div>

      {tab === 'questions' ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Chip size="sm" selected={activeFilter === ''} onClick={() => setFilter('')}>
              All
            </Chip>
            {session.categories.map((category) => (
              <Chip
                key={category}
                size="sm"
                selected={activeFilter === category}
                onClick={() => setFilter(category)}
              >
                {category}
              </Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-muted">
              {filtered.length}/{total} · {unused} unused
            </p>
            {isHost && total > 0 && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                aria-label="Clear all questions"
                onClick={handleClearAll}
              >
                {clearArmed
                  ? `Tap again to clear ${total} ${total === 1 ? 'question' : 'questions'}`
                  : 'Clear all'}
              </Button>
            )}
          </div>

          {total === 0 ? (
            <EmptyState
              icon={<ListChecks size={22} />}
              title="No questions yet"
              description={
                isHost
                  ? 'Generate a starter deck, import a file, or add your first question below.'
                  : 'The host has not added questions yet.'
              }
              action={
                isHost ? (
                  <Button type="button" onClick={handleGenerateDefaults}>
                    Generate default questions
                  </Button>
                ) : undefined
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<ListX size={22} />}
              title="Nothing here"
              description={`No questions in ${activeFilter}.`}
            />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {filtered.map((question) => (
                <li
                  key={question.id}
                  className="flex items-start gap-3 rounded-2xl border border-line bg-elevated px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={TYPE_TONE[question.type]}>{TYPE_LABEL[question.type]}</Badge>
                      {question.used && (
                        <Badge tone="success">
                          <Check size={10} className="mr-1" />
                          Asked
                        </Badge>
                      )}
                    </div>
                    <p
                      className={`mt-1.5 text-sm leading-relaxed ${
                        question.used ? 'text-muted' : 'text-ink'
                      }`}
                    >
                      {question.text}
                    </p>
                    <p className="mt-1 text-[13px] font-medium text-muted">{question.category}</p>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      aria-label="Delete question"
                      onClick={() => handleRemoveQuestion(question.id)}
                      className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-[#FF3D8A]/15 hover:text-[#c2185b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {isHost ? (
            <form
              onSubmit={handleAddQuestion}
              className="sticky bottom-20 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface/95 p-4 backdrop-blur"
            >
              <Input
                label="New question"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="What is your..."
              />
              <div className="flex gap-2">
                <select
                  aria-label="Category"
                  value={selectedCategory}
                  onChange={(e) => setCategorySelect(e.target.value)}
                  className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/50"
                >
                  {session.categories.length === 0 && <option value="">No categories</option>}
                  {session.categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Type"
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as QuestionType)}
                  className="h-12 rounded-xl border border-line bg-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/50"
                >
                  <option value="general">general</option>
                  <option value="personal">personal</option>
                  <option value="ask_someone">ask someone</option>
                </select>
              </div>
              <Button type="submit" fullWidth>
                <Plus size={16} />
                Add question
              </Button>
            </form>
          ) : (
            <Card>
              <p className="text-[13px] font-semibold text-muted">
                Host only
              </p>
              <p className="mt-1.5 text-sm text-muted">
                Only the session host can add or remove questions.
              </p>
            </Card>
          )}
        </>
      ) : (
        <>
          {!isHost ? (
            <>
              <p className="text-[13px] font-semibold text-muted">
                Host only
              </p>
              <EmptyState
                icon={<Lock size={22} />}
                title="Host only"
                description="Only the session host can manage categories."
                action={
                  <Button variant="secondary" onClick={() => setSearchParams({})}>
                    Back to questions
                  </Button>
                }
              />
            </>
          ) : (
            <>
              <p className="text-[13px] text-muted">
                Removing a category also removes its questions.
              </p>
              <div className="flex flex-wrap gap-2.5">
                {session.categories.map((category) => {
                  const count = session.questions.filter((q) => q.category === category).length
                  return (
                    <div
                      key={category}
                      className="flex items-center gap-2 rounded-xl border border-line bg-elevated py-2 pl-3.5 pr-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{category}</p>
                        <p className="text-[13px] font-medium text-muted">
                          {count} {count === 1 ? 'question' : 'questions'}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${category}`}
                        onClick={() => handleRemoveCategory(category)}
                        className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-[#FF3D8A]/15 hover:text-[#c2185b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  )
                })}
              </div>

              <Card>
                <SectionLabel>Add category</SectionLabel>
                <form onSubmit={handleAddCategory} className="flex flex-col gap-3">
                  <Input
                    label="Category name"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Favorites"
                  />
                  <Button type="submit" fullWidth>
                    <Plus size={16} />
                    Add category
                  </Button>
                </form>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  )
}
