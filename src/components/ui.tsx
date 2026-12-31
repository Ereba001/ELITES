import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { avatarColor, cn, initials } from '@/lib/utils'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success'

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-hover active:scale-[0.98]',
  secondary:
    'bg-elevated text-ink border border-line hover:border-[#c7c7cc] dark:hover:border-white/25 hover:bg-black/[0.02] dark:hover:bg-white/[0.06] active:scale-[0.98]',
  ghost: 'bg-transparent text-muted hover:text-ink hover:bg-black/[0.05] dark:hover:bg-white/[0.06]',
  danger:
    'bg-[#ff3d8a]/10 text-[#c2185b] dark:text-[#ff6b9d] border border-[#ff3d8a]/25 hover:bg-[#ff3d8a]/18',
  success:
    'bg-[#34c759]/12 text-success border border-[#34c759]/30 hover:bg-[#34c759]/20',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
  fullWidth?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  size = 'md',
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-9 px-4 text-sm'
      : size === 'lg'
        ? 'h-12 px-6 text-[15px]'
        : 'h-11 px-5 text-[15px]'
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em] transition-all duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2',
        'disabled:pointer-events-none disabled:opacity-45',
        sizeClass,
        fullWidth && 'w-full',
        BUTTON_STYLES[variant],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  )
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const inputId = id ?? props.name
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[13px] font-medium text-muted"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full h-11 rounded-xl bg-surface px-4 text-[15px] text-ink placeholder:text-muted/60',
          'border transition-colors focus:outline-none focus:ring-2 focus:ring-accent/30',
          error ? 'border-[#ff3d8a]/60' : 'border-line focus:border-accent',
          className,
        )}
        aria-invalid={!!error}
        {...props}
      />
      {error && <p className="text-[13px] text-[#c2185b] dark:text-[#ff6b9d]">{error}</p>}
      {hint && !error && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  )
}

export function Card({
  children,
  className,
  onClick,
  as: As = 'div',
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
  as?: 'div' | 'button'
}) {
  return (
    <As
      onClick={onClick}
      className={cn(
        'rounded-[18px] bg-surface border border-line p-4',
        onClick && 'cursor-pointer transition-colors hover:border-[#c7c7cc] dark:hover:border-white/25 active:scale-[0.99]',
        onClick && As === 'button' && 'w-full text-left',
        className,
      )}
    >
      {children}
    </As>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        aria-label="Close"
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-t-3xl bg-surface border-t border-line pb-[env(safe-area-inset-bottom)] animate-[slideUp_0.28s_cubic-bezier(0.22,1,0.36,1)]">
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur px-5 pt-4 pb-3 border-b border-line">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/20 dark:bg-white/25" />
          {title && <h2 className="text-lg font-bold text-ink">{title}</h2>}
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
      <style>{`@keyframes slideUp { from { transform: translateY(40px); opacity: 0.6 } to { transform: translateY(0); opacity: 1 } }`}</style>
    </div>
  )
}

export function Avatar({
  name,
  id,
  size = 40,
  ring = false,
}: {
  name: string
  id: string
  size?: number
  ring?: boolean
}) {
  const color = avatarColor(id)
  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full font-bold text-white shrink-0',
        ring && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
      )}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${color}, ${color}99)`,
        fontSize: size * 0.36,
      }}
      aria-label={name}
    >
      {initials(name)}
    </div>
  )
}

export function Chip({
  selected,
  onClick,
  children,
  size = 'md',
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
  size?: 'sm' | 'md'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'rounded-full font-semibold transition-all duration-150 border',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2',
        size === 'sm' ? 'px-3 py-1.5 text-[12px]' : 'px-4 py-2 text-sm',
        selected
          ? 'bg-accent/10 border-accent text-accent'
          : 'bg-surface border-line text-muted hover:border-[#c7c7cc] dark:hover:border-white/25 hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}

export function Badge({
  children,
  tone = 'default',
}: {
  children: ReactNode
  tone?: 'default' | 'accent' | 'cyan' | 'pink' | 'success' | 'warning'
}) {
  const tones = {
    default: 'bg-black/[0.05] dark:bg-white/[0.06] text-muted border-line',
    accent: 'bg-accent/10 text-[#004999] dark:text-[#4da6ff] border-accent/25',
    cyan: 'bg-[#2997ff]/10 text-[#0060cc] dark:text-[#5ac8ff] border-[#2997ff]/25',
    pink: 'bg-[#ff3d8a]/10 text-[#c2185b] dark:text-[#ff6b9d] border-[#ff3d8a]/25',
    success: 'bg-[#34c759]/12 text-success border-[#34c759]/30',
    warning: 'bg-[#ff9500]/12 text-warning border-[#ff9500]/30',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]',
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-elevated border border-line text-muted">
        {icon}
      </div>
      <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[260px] text-sm text-muted leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-[18px] bg-elevated border border-line px-4 py-4 text-left">
      <div className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</div>
      <div className="mt-0.5 text-[13px] text-muted">{label}</div>
    </div>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3 text-[15px] font-semibold tracking-[-0.01em] text-ink">{children}</h2>
  )
}
