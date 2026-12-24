import { useEffect, useState } from 'react'

export default function SnowfallOverlay({ count = 24, className = '' }) {
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    setReducedMotion(mq.matches)
    const onChange = (e) => setReducedMotion(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  if (reducedMotion) return null

  const flakes = Array.from({ length: count }, (_, idx) => {
    const left = ((idx * 37) % 100) + (idx % 3) * 0.4
    const size = 4 + (idx % 5) * 1.5
    const duration = 9 + (idx % 7) * 1.6
    const delay = (idx % 8) * -1.4
    const opacity = 0.28 + (idx % 4) * 0.14
    return { id: idx, left, size, duration, delay, opacity }
  })

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden select-none ${className}`}
    >
      <style>{`
        @keyframes af-snow-fall {
          0% { transform: translate3d(0, -10%, 0); }
          50% { transform: translate3d(10px, 50vh, 0); }
          100% { transform: translate3d(-8px, 105vh, 0); }
        }
      `}</style>
      {flakes.map((f) => (
        <span
          key={f.id}
          style={{
            position: 'absolute',
            top: '-16px',
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            borderRadius: '9999px',
            backgroundColor: '#C59B27',
            opacity: f.opacity,
            animation: `af-snow-fall ${f.duration}s linear ${f.delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}
