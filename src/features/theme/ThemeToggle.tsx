import { Monitor, Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTheme, type Theme } from './ThemeContext'

const ORDER: Theme[] = ['light', 'dark', 'system']

const ICONS = {
  light: Sun,
  dark: Moon,
  system: Monitor,
} as const

function nextTheme(current: Theme): Theme {
  const index = ORDER.indexOf(current)
  return ORDER[(index + 1) % ORDER.length]
}

/**
 * Compact cycling theme control: light → dark → system → light.
 * Pill shaped, built from semantic tokens so it reads correctly in both themes.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const Icon = ICONS[theme]

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme(theme))}
      aria-label="Toggle theme"
      title="Toggle theme"
      className={cn(
        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
        'border border-line bg-elevated text-ink',
        'transition-colors duration-150 hover:text-accent hover:border-accent/40',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2',
        'active:scale-[0.97]',
        className,
      )}
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" focusable="false" />
    </button>
  )
}
