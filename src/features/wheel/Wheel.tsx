import { useEffect, useRef } from 'react'

const SEGMENT_COLORS = [
  '#7C5CFF', '#2563EB', '#0D9488', '#16A34A', '#F59E0B',
  '#EA580C', '#E11D48', '#DB2777', '#4F46E5', '#0891B2',
]

const SIZE = 260
const CENTER = SIZE / 2
const RADIUS = CENTER - 8
const HUB_RADIUS = 44
const LABEL_R = RADIUS * 0.64
const MAX_LINE = 14
const WRAP_THRESHOLD = 11

function shortLabel(name: string): string {
  const t = name.trim()
  if (t.length <= MAX_LINE) return t
  return `${t.slice(0, MAX_LINE - 1).trimEnd()}…`
}

function wrapLabel(name: string): string[] {
  const t = name.trim().replace(/\s+/g, ' ')
  if (t.length <= WRAP_THRESHOLD) return [t]
  const words = t.split(' ')
  if (words.length > 1) {
    let best: [string, string] | null = null
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ')
      const b = words.slice(i).join(' ')
      if (a.length <= MAX_LINE && b.length <= MAX_LINE) {
        const gap = Math.abs(a.length - b.length)
        if (!best || gap < Math.abs(best[0].length - best[1].length)) best = [a, b]
      }
    }
    if (best) return best
    let i = 1
    while (i < words.length && words.slice(0, i + 1).join(' ').length <= MAX_LINE) i++
    const a = words.slice(0, i).join(' ')
    const b = words.slice(i).join(' ')
    if (!b) return [shortLabel(a)]
    return [shortLabel(a), shortLabel(b)]
  }
  return [shortLabel(t)]
}

interface WheelProps {
  categories: string[]
  rotation: number
  spinning: boolean
  highlight: string | null
  onSpinEnd: () => void
}

export function Wheel({ categories, rotation, spinning, highlight, onSpinEnd }: WheelProps) {
  const n = Math.max(categories.length, 1)
  const segment = 360 / n
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onSpinEndRef = useRef(onSpinEnd)

  useEffect(() => {
    onSpinEndRef.current = onSpinEnd
  })

  useEffect(() => {
    if (!spinning) return
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => onSpinEndRef.current(), 4300)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [spinning, rotation])

  const fontSize = n <= 6 ? 13 : n <= 8 ? 12 : n <= 10 ? 11 : 10
  const lineHeight = Math.round(fontSize * 1.2)

  const wheelTransform = {
    transform: `rotate(${rotation}deg)`,
    transformOrigin: `${CENTER}px ${CENTER}px`,
    transition: spinning
      ? 'transform 4.2s cubic-bezier(0.12, 0.78, 0.12, 1)'
      : 'none',
  }

  const isDimmed = (name: string) =>
    highlight !== null && highlight !== name && !spinning

  const arcs = categories.map((name, i) => {
    const start = i * segment
    const end = start + segment
    const startRad = ((start - 90) * Math.PI) / 180
    const endRad = ((end - 90) * Math.PI) / 180
    const x1 = CENTER + RADIUS * Math.cos(startRad)
    const y1 = CENTER + RADIUS * Math.sin(startRad)
    const x2 = CENTER + RADIUS * Math.cos(endRad)
    const y2 = CENTER + RADIUS * Math.sin(endRad)
    const large = segment > 180 ? 1 : 0
    const matched = highlight !== null && highlight === name && !spinning
    return (
      <g
        key={name}
        opacity={isDimmed(name) ? 0.42 : 1}
        style={{
          transition: 'opacity 0.4s, filter 0.4s',
          filter: matched ? 'brightness(1.1)' : undefined,
        }}
      >
        <path
          d={`M ${CENTER} ${CENTER} L ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 ${large} 1 ${x2} ${y2} Z`}
          fill={SEGMENT_COLORS[i % SEGMENT_COLORS.length]}
          stroke="#0A0A0F"
          strokeWidth="2"
        />
      </g>
    )
  })

  const labels = categories.map((name, i) => {
    const start = i * segment
    const mid = start + segment / 2
    const midRad = ((mid - 90) * Math.PI) / 180
    const lx = CENTER + LABEL_R * Math.cos(midRad)
    const ly = CENTER + LABEL_R * Math.sin(midRad)
    let rot = mid - 90
    if (rot > 90 && rot < 270) rot += 180
    const lines = wrapLabel(name)
    return (
      <g key={name} opacity={isDimmed(name) ? 0.42 : 1} style={{ transition: 'opacity 0.4s' }}>
        <text
          x={lx}
          y={ly}
          transform={`rotate(${rot} ${lx} ${ly})`}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#FFFFFF"
          fontSize={fontSize}
          fontWeight={800}
          letterSpacing="0.02em"
          stroke="rgba(0,0,0,0.4)"
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ pointerEvents: 'none', paintOrder: 'stroke' }}
        >
          {lines.length === 1
            ? lines[0]
            : lines.map((line, j) => (
                <tspan key={`${name}-${j}`} x={lx} dy={j === 0 ? -lineHeight / 2 : lineHeight}>
                  {line}
                </tspan>
              ))}
        </text>
      </g>
    )
  })

  return (
    <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="h-full w-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.28)]"
        role="img"
        aria-label="Category wheel"
      >
        <defs>
          <radialGradient id="wheelHubGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0A84FF" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#0A84FF" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0A84FF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS + 5}
          fill="#14141C"
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="1.5"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS + 3}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.5"
        />
        <g style={wheelTransform}>{arcs}</g>
        <circle
          cx={CENTER}
          cy={CENTER}
          r={HUB_RADIUS}
          fill="#14141C"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="2"
        />
        <circle cx={CENTER} cy={CENTER} r={HUB_RADIUS - 3} fill="url(#wheelHubGlow)" />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={7}
          fill="#0A84FF"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.5"
        />
        <g style={wheelTransform}>{labels}</g>
        <g
          style={{
            filter:
              'drop-shadow(0 2px 6px rgba(0,0,0,0.45)) drop-shadow(0 0 6px rgba(255,255,255,0.35))',
          }}
        >
          <path
            d={`M ${CENTER} -4 L ${CENTER - 12} -24 L ${CENTER + 12} -24 Z`}
            fill="#F5F5F7"
            stroke="#0A0A0F"
            strokeWidth="2"
            transform="translate(0, 16)"
          />
        </g>
      </svg>
    </div>
  )
}
