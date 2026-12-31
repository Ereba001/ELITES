import { useState, type FormEvent } from 'react'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button, Input } from '@/components/ui'
import { useGame } from '@/features/game/store'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type AuthMode = 'signin' | 'signup'

interface FieldErrors {
  name?: string
  email?: string
  password?: string
  confirm?: string
}

function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0
}

interface PasswordFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  show: boolean
  onToggle: () => void
  error?: string
  hint?: string
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  show,
  onToggle,
  error,
  hint,
}: PasswordFieldProps) {
  return (
    <div className="relative">
      <Input
        id={id}
        name={id}
        label={label}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder="At least 8 characters"
        error={error}
        hint={hint}
        className="pr-12"
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-[44px] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const profile = useGame((s) => s.profile)
  const setProfile = useGame((s) => s.setProfile)

  const [mode, setMode] = useState<AuthMode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [switching, setSwitching] = useState(false)

  const hasProfile = profile.name.trim().length > 0
  const showWelcome = hasProfile && !switching
  const isSignUp = mode === 'signup'

  function clearError(field: keyof FieldErrors) {
    setFormError(null)
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next: FieldErrors = { ...prev }
      delete next[field]
      return next
    })
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    if (isSignUp && name.trim().length < 2) next.name = 'Enter at least 2 characters'
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      next.email = 'Enter your email'
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      next.email = 'Enter a valid email address'
    }
    if (password.length < 8) next.password = 'Password must be at least 8 characters'
    if (isSignUp && confirm !== password) next.confirm = 'Passwords don’t match'
    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    setFormError(null)
    if (hasErrors(nextErrors)) return

    setSubmitting(true)
    try {
      const result = isSignUp
        ? await api.auth.signUp({ name: name.trim(), email: email.trim(), password })
        : await api.auth.signIn({ email: email.trim(), password })

      if (!result.ok) {
        const message = result.error ?? 'Something went wrong. Please try again.'
        setFormError(message)
        toast.error(message)
        return
      }

      toast.success(isSignUp ? 'Account created' : 'Signed in')
      navigate('/')
    } finally {
      setSubmitting(false)
    }
  }

  function handleGuest() {
    const trimmedName = name.trim()
    if (trimmedName.length >= 2) {
      setProfile(trimmedName, '', true)
      toast.success(`Welcome, ${trimmedName}`)
      navigate('/')
      return
    }
    setErrors((prev) => ({
      ...prev,
      name: 'Name required to continue as guest — at least 2 characters',
    }))
  }

  function handleSwitchAccount() {
    setName(profile.name)
    setEmail(profile.email)
    setPassword('')
    setConfirm('')
    setShowPassword(false)
    setErrors({})
    setFormError(null)
    setSwitching(true)
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col px-6 pt-6 pb-12">
      <Link
        to="/"
        aria-label="Back to home"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-[#c7c7cc] dark:hover:border-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ArrowLeft size={20} />
      </Link>

      <header className="mt-12 mb-9">
        <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">
          ELITES
        </h1>
        <p className="mt-3 text-lg font-medium tracking-[-0.015em] text-muted">
          Spin a category. Ask someone.
        </p>
      </header>

      {showWelcome ? (
        <section className="rounded-[18px] border border-line bg-elevated p-6">
          <h2 className="text-2xl font-semibold leading-snug tracking-[-0.03em]">
            Welcome back, {profile.name}
          </h2>
          <p className="mt-2 text-sm text-muted">You&apos;re signed in on this device.</p>
          <Button size="lg" fullWidth className="mt-6" onClick={() => navigate('/')}>
            <span className="min-w-0 truncate">Continue as {profile.name}</span>
          </Button>
          <button
            type="button"
            onClick={handleSwitchAccount}
            className="mt-4 h-11 w-full rounded-full text-sm font-medium text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Use a different account
          </button>
        </section>
      ) : (
        <>
          {hasProfile && (
            <button
              type="button"
              onClick={() => setSwitching(false)}
              className="mb-5 inline-flex h-11 items-center gap-1.5 self-start rounded-full px-3 text-sm font-medium text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div
              role="group"
              aria-label="Auth mode"
              className="grid grid-cols-2 gap-1 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]"
            >
              <button
                type="button"
                aria-pressed={mode === 'signin'}
                onClick={() => {
                  setMode('signin')
                  setErrors({})
                  setFormError(null)
                }}
                className={cn(
                  'h-10 rounded-full text-sm font-medium transition-all',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  mode === 'signin'
                    ? 'bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-white/15'
                    : 'text-muted hover:text-ink',
                )}
              >
                Sign in
              </button>
              <button
                type="button"
                aria-pressed={mode === 'signup'}
                onClick={() => {
                  setMode('signup')
                  setErrors({})
                  setFormError(null)
                }}
                className={cn(
                  'h-10 rounded-full text-sm font-medium transition-all',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  mode === 'signup'
                    ? 'bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-white/15'
                    : 'text-muted hover:text-ink',
                )}
              >
                Sign up
              </button>
            </div>

            <Input
              label="Display name"
              name="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                clearError('name')
              }}
              placeholder="e.g. Alex"
              autoComplete="name"
              hint={isSignUp ? undefined : 'Only used to continue as guest'}
              error={errors.name}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                clearError('email')
              }}
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
            />
            <PasswordField
              id="password"
              label="Password"
              value={password}
              onChange={(value) => {
                setPassword(value)
                clearError('password')
              }}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              show={showPassword}
              onToggle={() => setShowPassword((prev) => !prev)}
              error={errors.password}
            />
            {isSignUp && (
              <PasswordField
                id="confirm"
                label="Confirm password"
                value={confirm}
                onChange={(value) => {
                  setConfirm(value)
                  clearError('confirm')
                }}
                autoComplete="new-password"
                show={showPassword}
                onToggle={() => setShowPassword((prev) => !prev)}
                error={errors.confirm}
                hint="Must match your password"
              />
            )}

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-[#ff3d8a]/30 bg-[#ff3d8a]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#c2185b] dark:text-[#ff7aa8]"
              >
                {formError}
              </p>
            )}

            <Button type="submit" size="lg" fullWidth className="mt-1" loading={submitting}>
              {isSignUp ? 'Create account' : 'Sign in'}
            </Button>

            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-line" />
              <span className="text-xs font-medium text-muted">or</span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <Button type="button" variant="secondary" size="lg" fullWidth onClick={handleGuest}>
              Continue as guest
            </Button>

            <p className="mt-2 text-center text-[12px] leading-relaxed text-muted">
              Your password never leaves this device until the backend is connected.
            </p>
          </form>
        </>
      )}
    </div>
  )
}
