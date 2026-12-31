import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { CameraOff, Keyboard, QrCode, ScanLine } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button, Input } from '@/components/ui'
import { api } from '@/lib/api'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useGame, normalizeCode } from '@/features/game/store'
import { cn } from '@/lib/utils'

type JoinMode = 'code' | 'scan'

interface DetectedBarcode {
  rawValue: string
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike
}

function sanitizeCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 7)
}

function extractCode(text: string): string | null {
  try {
    const url = new URL(text)
    const fromQuery = url.searchParams.get('code')
    if (fromQuery) return sanitizeCode(fromQuery)
  } catch {
    // not a URL — fall through to pattern matching
  }
  const match = /[?&]code=([^&\s]+)/i.exec(text)
  if (match) {
    try {
      return sanitizeCode(decodeURIComponent(match[1]))
    } catch {
      return sanitizeCode(match[1])
    }
  }
  const bare = text.trim().toUpperCase()
  if (/^EL-?[A-Z0-9]{4}$/.test(bare)) return sanitizeCode(bare)
  return null
}


export function JoinPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const joinSession = useGame((s) => s.joinSession)
  const setActive = useGame((s) => s.setActive)
  const profile = useGame((s) => s.profile)

  const initialCode = sanitizeCode(searchParams.get('code') ?? '')
  const [mode, setMode] = useState<JoinMode>('code')
  const [codeInput, setCodeInput] = useState(initialCode)
  const [nameInput, setNameInput] = useState(profile.name)
  const [codeError, setCodeError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [scanAttempt, setScanAttempt] = useState(0)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const pendingFocusRef = useRef<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.get('code')) return
    const nameEl = document.getElementById('join-name')
    const nameEmpty = !(nameEl instanceof HTMLInputElement) || !nameEl.value.trim()
    document.getElementById(nameEmpty ? 'join-name' : 'join-code')?.focus()
  }, [])

  useEffect(() => {
    const target = pendingFocusRef.current
    if (!target) return
    pendingFocusRef.current = null
    document.getElementById(target)?.focus()
  }, [mode])

  useEffect(() => {
    if (cameraError) document.getElementById('join-code')?.focus()
  }, [cameraError])

  useEffect(() => {
    if (mode !== 'scan') return

    let cancelled = false
    let stream: MediaStream | null = null
    let timeoutId: number | undefined
    let attachedVideo: HTMLVideoElement | null = null
    let failures = 0
    let foreignToastShown = false

    const canvas = document.createElement('canvas')

    async function detectWithZxing(video: HTMLVideoElement): Promise<string | null> {
      const width = video.videoWidth
      const height = video.videoHeight
      if (!width || !height) return null
      const scale = Math.min(1, 640 / width)
      canvas.width = Math.max(1, Math.round(width * scale))
      canvas.height = Math.max(1, Math.round(height * scale))
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return null
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const { readBarcodes } = await import('zxing-wasm/reader')
      const results = await readBarcodes(frame, {
        formats: ['QRCode'],
        tryHarder: true,
      })
      return results.length > 0 ? (results[0].text || null) : null
    }

    function capture(extracted: string) {
      setCodeInput(extracted)
      setCodeError(null)
      setMode('code')
      toast.success('Code captured. Confirm your name and join.')
    }

    function stopStream() {
      stream?.getTracks().forEach((track) => track.stop())
      stream = null
      if (attachedVideo) attachedVideo.srcObject = null
    }

    async function run() {
      const media = navigator.mediaDevices
      if (!media?.getUserMedia) {
        setCameraError('Camera requires a secure connection (HTTPS).')
        return
      }
      try {
        stream = await media.getUserMedia({ video: { facingMode: 'environment' } })
      } catch {
        if (!cancelled) {
          setCameraError('Camera access was denied or is unavailable.')
        }
        return
      }
      if (cancelled || !stream) {
        stream?.getTracks().forEach((track) => track.stop())
        return
      }

      const video = videoRef.current
      if (!video) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      video.srcObject = stream
      attachedVideo = video
      void video.play().catch(() => undefined)

      let detector: BarcodeDetectorLike | null = null
      const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
        .BarcodeDetector
      if (Ctor) {
        try {
          detector = new Ctor({ formats: ['qr_code'] })
        } catch {
          detector = null
        }
      }

      async function tick() {
        if (cancelled) return
        try {
          const current = videoRef.current
          if (current && current.readyState >= 2) {
            let text: string | null = null
            if (detector) {
              const found = await detector.detect(current)
              text = found.length > 0 ? found[0].rawValue || null : null
            } else {
              text = await detectWithZxing(current)
            }
            if (cancelled) return
            if (text) {
              const extracted = extractCode(text)
              if (extracted) {
                capture(extracted)
                return
              }
              if (!foreignToastShown) {
                foreignToastShown = true
                toast.error("That QR code isn't an ELITES invite")
              }
            }
          }
          failures = 0
        } catch {
          if (cancelled) return
          failures += 1
          if (failures >= 5) {
            stopStream()
            setCameraError(
              'The QR reader failed to start. Enter the room code manually instead.',
            )
            return
          }
        }
        if (!cancelled) {
          timeoutId = window.setTimeout(() => void tick(), 400)
        }
      }

      void tick()
    }

    void run()

    return () => {
      cancelled = true
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
      stream?.getTracks().forEach((track) => track.stop())
      if (attachedVideo) attachedVideo.srcObject = null
    }
  }, [mode, scanAttempt])

  function onCodeChange(event: ChangeEvent<HTMLInputElement>) {
    setCodeInput(sanitizeCode(event.target.value))
    if (codeError) setCodeError(null)
  }

  function onNameChange(event: ChangeEvent<HTMLInputElement>) {
    setNameInput(event.target.value)
    if (nameError) setNameError(null)
  }

  function switchMode(next: JoinMode) {
    if (next === 'scan' && mode !== 'scan') {
      setCameraError(null)
    }
    setMode(next)
  }

  function goToManualEntry() {
    pendingFocusRef.current = 'join-code'
    setMode('code')
  }

  function retryCamera() {
    setCameraError(null)
    setScanAttempt((attempt) => attempt + 1)
  }

  async function completeJoin(resolved: string) {
    setActive(resolved)
    const target = useGame.getState().sessions[resolved]
    toast.success(`Joined ${target?.name ?? 'session'}`)
    navigate(`/s/${resolved}/lobby`)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const raw = codeInput.trim()
    const name = nameInput.trim()

    let firstInvalid: 'code' | 'name' | null = null
    if (!raw) {
      setCodeError('Enter the room code.')
      firstInvalid = 'code'
    } else {
      setCodeError(null)
    }
    if (!name) {
      setNameError('Your name is required.')
      firstInvalid = firstInvalid ?? 'name'
    } else {
      setNameError(null)
    }
    if (firstInvalid) {
      document
        .getElementById(firstInvalid === 'code' ? 'join-code' : 'join-name')
        ?.focus()
      return
    }

    let result: ReturnType<typeof joinSession>
    if (isSupabaseConfigured) {
      try {
        const remote = await api.sessions.find(raw)
        if (!remote) {
          await new Promise((r) => setTimeout(r, 1500))
          const retriedRemote = await api.sessions.find(raw)
          if (!retriedRemote) {
            setCodeError("That session isn't online yet. The host may have just created it — try again in a moment.")
            toast.error('Session not found')
            document.getElementById('join-code')?.focus()
            return
          }
        }
      } catch (error) {
        console.error('[join] session lookup failed', error)
        const message = 'Could not connect to the session server. Please try again.'
        setCodeError(message)
        toast.error(message)
        document.getElementById('join-code')?.focus()
        return
      }
      result = joinSession(raw, name)
    } else {
      result = joinSession(raw, name)
    }

    if (result.ok) {
      await completeJoin(normalizeCode(raw))
      return
    }

    if (result.error === 'No session found with that code.') {
      setCodeError("That session isn't online yet. The host may have just created it — try again in a moment.")
      toast.error('Session not found')
      document.getElementById('join-code')?.focus()
      return
    }

    const message = result.error ?? 'Could not join that session.'
    setCodeError(message)
    toast.error(message)
    document.getElementById('join-code')?.focus()
  }

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div>
        <h1 className="text-3xl font-bold">Join a session</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Scan the host's QR or enter the room code.
        </p>
      </div>

      <div
        role="group"
        aria-label="Join method"
        className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-black/[0.04] p-1"
      >
        {(['code', 'scan'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            onClick={() => switchMode(option)}
            className={cn(
              'inline-flex h-11 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2',
              mode === option
                ? 'bg-accent/25 text-ink'
                : 'text-muted hover:bg-black/[0.04] dark:hover:bg-white/[0.07] hover:text-ink',
            )}
          >
            {option === 'code' ? (
              <>
                <Keyboard size={14} /> Enter code
              </>
            ) : (
              <>
                <ScanLine size={14} /> Scan QR
              </>
            )}
          </button>
        ))}
      </div>

      {mode === 'scan' ? (
        cameraError ? (
          <div className="flex flex-col gap-3">
            <div className="glass flex flex-col items-center gap-3 rounded-card p-6 text-center">
              <CameraOff size={36} className="text-muted" />
              <p className="text-sm font-semibold text-ink">Camera unavailable</p>
              <p className="max-w-72 text-xs leading-relaxed text-muted">
                {cameraError}
              </p>
            </div>
            <Input
              label="Room code"
              id="join-code"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="EL-0000"
              maxLength={7}
              value={codeInput}
              onChange={onCodeChange}
              error={codeError ?? undefined}
              className="text-center font-mono uppercase tracking-[0.2em]"
            />
            <Button variant="secondary" fullWidth onClick={goToManualEntry}>
              <Keyboard size={16} /> Enter code manually
            </Button>
            <Button variant="ghost" fullWidth onClick={retryCamera}>
              <ScanLine size={16} /> Try camera again
            </Button>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl border border-line bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="aspect-square w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-5">
              <div className="h-52 w-52 rounded-3xl border-2 border-accent-2/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
              <p className="rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-semibold text-white">
                Point at the host&apos;s QR code
              </p>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-4 py-3">
              <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="text-xs font-semibold text-white">Scanning…</span>
            </div>
          </div>
        )
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="hero-glow flex flex-col gap-4 rounded-card p-5"
        >
          <Input
            label="Room code"
            id="join-code"
            value={codeInput}
            onChange={onCodeChange}
            placeholder="EL-0000"
            maxLength={7}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            error={codeError ?? undefined}
            className="h-16 text-center font-mono text-2xl font-semibold uppercase tracking-[0.2em]"
          />
          <Input
            label="Your name"
            id="join-name"
            value={nameInput}
            onChange={onNameChange}
            placeholder="e.g. Maya"
            autoComplete="name"
            error={nameError ?? undefined}
          />
          <Button type="submit" size="lg" fullWidth>
            Join room
          </Button>
        </form>
      )}

      <p className="flex items-center justify-center gap-2 text-center text-xs text-muted">
        <QrCode size={14} /> Hosts find their QR inside the lobby
      </p>
    </div>
  )
}
