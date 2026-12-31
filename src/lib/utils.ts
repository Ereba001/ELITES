export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function generateSessionCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  const tail = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
  return `EL-${tail}`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const AVATAR_COLORS = [
  '#7C5CFF', '#22D3EE', '#FF3D8A', '#FBBF24', '#34D399',
  '#F472B6', '#60A5FA', '#A78BFA', '#FB923C', '#2DD4BF',
] as const

export function avatarColor(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function joinUrl(code: string): string {
  return `${window.location.origin}/join?code=${code}`
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: 'Draft',
    scheduled: 'Scheduled',
    live: 'Live',
    paused: 'Paused',
    completed: 'Finished',
    cancelled: 'Cancelled',
  }
  return map[status] ?? status.charAt(0).toUpperCase() + status.slice(1)
}
