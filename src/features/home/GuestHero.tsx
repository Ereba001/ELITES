import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui'
import { ChevronRight } from 'lucide-react'

export function GuestHero() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [revealed, setRevealed] = useState(reduceMotion)

  useEffect(() => {
    if (reduceMotion) return
    const timer = setTimeout(() => setRevealed(true), 1500)
    return () => clearTimeout(timer)
  }, [reduceMotion])

  const skip = () => setRevealed(true)

  return (
    <div className="relative min-h-svh w-full flex flex-col items-center justify-center overflow-hidden">
      <img
        src="/hero.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,11,16,0.30) 0%, rgba(11,11,16,0.0) 36%, rgba(11,11,16,0.0) 64%, rgba(11,11,16,0.80) 100%)',
        }}
      />

      <motion.div
        className="absolute inset-0 z-20"
        initial={{ opacity: 1 }}
        animate={{ opacity: revealed ? 0 : 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={skip}
        style={{
          cursor: 'pointer',
          WebkitTapHighlightColor: 'transparent',
          pointerEvents: revealed ? 'none' : 'auto',
        }}
      >
        <span className="sr-only">Skip intro</span>
      </motion.div>

      <motion.div
        className="relative z-10 flex flex-col items-center text-center px-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="font-display text-[clamp(40px,10vw,56px)] leading-[1.05] tracking-[-0.035em] font-semibold text-white">
          ELITES
        </span>
      </motion.div>

      <motion.div
        className="relative z-10 flex flex-col items-center text-center px-6"
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 22 }}
        transition={{ delay: 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <h1 className="font-display text-[clamp(24px,5.5vw,32px)] leading-[1.1] tracking-[-0.02em] font-semibold text-white">
          A question game for game night
        </h1>
        <p className="mt-3 max-w-[26ch] text-sm leading-relaxed text-white/80">
          Spin a category. Ask someone. Go together.
        </p>
        <Button size="lg" className="mt-6" onClick={() => navigate('/new')}>
          Create a session
        </Button>
        <Link
          to="/join"
          className="mt-4 text-sm font-semibold text-accent underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Join with a code
          <ChevronRight size={16} className="-ml-1 shrink-0" aria-hidden="true" />
        </Link>
      </motion.div>
    </div>
  )
}
