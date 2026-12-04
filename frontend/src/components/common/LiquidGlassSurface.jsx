import { useEffect, useId, useRef, useState } from 'react'
import { getGlassTransitionMode } from '../../utils/captureViewportSurface'

/**
 * Renders a clean static still-frame liquid glass surface on slow phones or reduced motion.
 */
function drawStillLiquidGlass(ctx, width, height) {
  ctx.clearRect(0, 0, width, height)

  const baseGrad = ctx.createLinearGradient(0, 0, width, height)
  baseGrad.addColorStop(0, '#f4f8ff')
  baseGrad.addColorStop(0.5, '#edf4fe')
  baseGrad.addColorStop(1, '#f3f0ff')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, width, height)

  // Soft static caustic glass highlights matching AlgoForce palette
  const g1 = ctx.createRadialGradient(width * 0.22, height * 0.25, 10, width * 0.22, height * 0.25, width * 0.45)
  g1.addColorStop(0, 'rgba(37, 99, 235, 0.24)')
  g1.addColorStop(1, 'rgba(37, 99, 235, 0)')
  ctx.fillStyle = g1
  ctx.fillRect(0, 0, width, height)

  const g2 = ctx.createRadialGradient(width * 0.78, height * 0.65, 10, width * 0.78, height * 0.65, width * 0.42)
  g2.addColorStop(0, 'rgba(154, 77, 255, 0.22)')
  g2.addColorStop(1, 'rgba(154, 77, 255, 0)')
  ctx.fillStyle = g2
  ctx.fillRect(0, 0, width, height)

  // Subtle refractive glass ribbons
  for (let i = 0; i < 3; i += 1) {
    const yBase = height * (0.28 + i * 0.22)
    ctx.beginPath()
    for (let x = 0; x <= width; x += 24) {
      const t = x / Math.max(1, width)
      const y = yBase + Math.sin(t * Math.PI * 2.5 + i * 1.1) * 16
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.lineWidth = 2.4
    ctx.strokeStyle = i === 1 ? 'rgba(154, 77, 255, 0.28)' : 'rgba(37, 99, 235, 0.24)'
    ctx.stroke()
  }
}

/**
 * LiquidGlassSurface
 * 60fps optical liquid-glass refraction backdrop + SVG displacement filter for glass menus/docks
 * that bend content scrolling underneath, with a static still-image fallback on slow phones.
 */
const LiquidGlassSurface = ({ children, className = '' }) => {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const rawId = useId()
  const filterId = `algoforce-liquid-glass-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [isStatic, setIsStatic] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return undefined

    const mode = getGlassTransitionMode()
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (mode === 'still' || mode === 'reduced' || reduced) {
      setIsStatic(true)
      const ctx = canvas.getContext('2d')
      if (!ctx) return undefined

      const paintStatic = () => {
        const rect = container.getBoundingClientRect()
        const w = Math.max(1, Math.round(rect.width))
        const h = Math.max(1, Math.round(rect.height))
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawStillLiquidGlass(ctx, w, h)
      }

      paintStatic()
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(paintStatic) : null
      if (ro) ro.observe(container)
      return () => {
        if (ro) ro.disconnect()
      }
    }

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    let width = 1
    let height = 1
    let dpr = 1
    let scrollPhase = 0
    let targetScrollPhase = 0
    let pointerX = 0.5
    let pointerY = 0.45
    let targetPX = 0.5
    let targetPY = 0.45
    let inView = true
    let rafId = 0
    let time = 0

    const resize = () => {
      const rect = container.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const onScroll = () => {
      const rect = container.getBoundingClientRect()
      targetScrollPhase = -rect.top * 0.0028
    }

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect()
      targetPX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
      targetPY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
    }

    const onTouchMove = (e) => {
      if (!e.touches || !e.touches[0]) return
      const rect = container.getBoundingClientRect()
      targetPX = Math.max(0, Math.min(1, (e.touches[0].clientX - rect.left) / Math.max(1, rect.width)))
      targetPY = Math.max(0, Math.min(1, (e.touches[0].clientY - rect.top) / Math.max(1, rect.height)))
    }

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    if (ro) ro.observe(container)

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries[0]?.isIntersecting ?? true
              if (inView && !rafId) {
                rafId = requestAnimationFrame(tick)
              }
            },
            { rootMargin: '120px' }
          )
        : null
    if (io) io.observe(container)

    resize()
    onScroll()
    scrollPhase = targetScrollPhase

    window.addEventListener('scroll', onScroll, { passive: true })
    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('touchmove', onTouchMove, { passive: true })

    const tick = () => {
      if (!inView) {
        rafId = 0
        return
      }
      time += 0.016
      scrollPhase += (targetScrollPhase - scrollPhase) * 0.1
      pointerX += (targetPX - pointerX) * 0.08
      pointerY += (targetPY - pointerY) * 0.08

      ctx.clearRect(0, 0, width, height)

      // Base translucent glass canvas
      const baseGrad = ctx.createLinearGradient(0, 0, width, height)
      baseGrad.addColorStop(0, '#f4f8ff')
      baseGrad.addColorStop(0.55, '#ecf3fe')
      baseGrad.addColorStop(1, '#f3effe')
      ctx.fillStyle = baseGrad
      ctx.fillRect(0, 0, width, height)

      // Refractive caustic bloom tracking pointer + scroll
      const cx1 = width * (0.25 + (pointerX - 0.5) * 0.25)
      const cy1 = height * (0.3 + Math.sin(time + scrollPhase) * 0.08)
      const r1 = Math.max(width, height) * 0.42
      const g1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, r1)
      g1.addColorStop(0, 'rgba(37, 99, 235, 0.24)')
      g1.addColorStop(0.55, 'rgba(37, 99, 235, 0.08)')
      g1.addColorStop(1, 'rgba(37, 99, 235, 0)')
      ctx.fillStyle = g1
      ctx.fillRect(0, 0, width, height)

      const cx2 = width * (0.76 - (pointerX - 0.5) * 0.22)
      const cy2 = height * (0.64 + Math.cos(time * 0.9 - scrollPhase) * 0.08)
      const r2 = Math.max(width, height) * 0.38
      const g2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, r2)
      g2.addColorStop(0, 'rgba(154, 77, 255, 0.22)')
      g2.addColorStop(0.6, 'rgba(154, 77, 255, 0.06)')
      g2.addColorStop(1, 'rgba(154, 77, 255, 0)')
      ctx.fillStyle = g2
      ctx.fillRect(0, 0, width, height)

      // Bending refractive glass caustic ribbons synced to scrollPhase
      for (let i = 0; i < 4; i += 1) {
        const yBase = height * (0.18 + i * 0.21)
        ctx.beginPath()
        for (let x = 0; x <= width; x += 28) {
          const t = x / Math.max(1, width)
          const bend =
            Math.sin(t * Math.PI * 2.4 + time * 0.85 + scrollPhase * 1.6 + i * 0.9) * 18 +
            Math.cos(t * Math.PI * 4.0 - scrollPhase * 1.1) * 7
          const y = yBase + bend + (pointerY - 0.5) * 16
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.lineWidth = i % 2 === 0 ? 2.6 : 1.8
        ctx.strokeStyle =
          i % 2 === 0
            ? 'rgba(37, 99, 235, 0.26)'
            : 'rgba(154, 77, 255, 0.24)'
        ctx.stroke()
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      if (ro) ro.disconnect()
      if (io) io.disconnect()
      window.removeEventListener('scroll', onScroll)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('touchmove', onTouchMove)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      data-liquid-glass-surface="true"
      data-liquid-glass-mode={isStatic ? 'static' : 'animated'}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Optical SVG displacement filter for glass bars bending scrolled content underneath */}
      {!isStatic && (
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.012 0.018"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="14"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}
      <canvas
        ref={canvasRef}
        data-liquid-glass-canvas="true"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 w-full h-full"
      />
      <div
        className="relative z-10"
        style={!isStatic ? { '--liquid-glass-filter': `url(#${filterId})` } : undefined}
      >
        {children}
      </div>
    </div>
  )
}

export default LiquidGlassSurface
