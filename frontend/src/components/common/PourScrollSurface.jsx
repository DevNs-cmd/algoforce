import { useEffect, useRef, useState } from 'react'
import { getGlassTransitionMode } from '../../utils/captureViewportSurface'

const WAVE_COLS = 56
const SPRING_K = 0.032
const DAMPING = 0.945
const SPREAD = 0.22
const BUBBLE_COUNT = 12

/**
 * Renders a static still-frame liquid wave surface on slow phones or reduced motion.
 */
function drawStillPourFrame(ctx, width, height) {
  ctx.clearRect(0, 0, width, height)

  const baseGrad = ctx.createLinearGradient(0, 0, 0, height)
  baseGrad.addColorStop(0, '#ffffff')
  baseGrad.addColorStop(0.32, '#f5f9ff')
  baseGrad.addColorStop(1, '#e8f1fd')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, width, height)

  const waterTop = height * 0.36

  // Back purple-indigo wave
  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let x = 0; x <= width; x += 16) {
    const t = x / Math.max(1, width)
    const y =
      waterTop -
      10 +
      Math.sin(t * Math.PI * 3.2 + 0.8) * 16 +
      Math.cos(t * Math.PI * 1.6) * 8
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, height)
  ctx.closePath()
  const backGrad = ctx.createLinearGradient(0, waterTop - 16, 0, height)
  backGrad.addColorStop(0, 'rgba(154, 77, 255, 0.24)')
  backGrad.addColorStop(0.5, 'rgba(37, 99, 235, 0.20)')
  backGrad.addColorStop(1, 'rgba(10, 42, 67, 0.16)')
  ctx.fillStyle = backGrad
  ctx.fill()

  // Front AlgoForce blue liquid body
  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let x = 0; x <= width; x += 16) {
    const t = x / Math.max(1, width)
    const y =
      waterTop +
      8 +
      Math.sin(t * Math.PI * 2.6 - 0.5) * 14 +
      Math.cos(t * Math.PI * 4.2) * 5
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, height)
  ctx.closePath()
  const frontGrad = ctx.createLinearGradient(0, waterTop, 0, height)
  frontGrad.addColorStop(0, 'rgba(59, 130, 246, 0.34)')
  frontGrad.addColorStop(0.45, 'rgba(37, 99, 235, 0.26)')
  frontGrad.addColorStop(1, 'rgba(10, 42, 67, 0.22)')
  ctx.fillStyle = frontGrad
  ctx.fill()

  // Specular crest line
  ctx.beginPath()
  for (let x = 0; x <= width; x += 16) {
    const t = x / Math.max(1, width)
    const y =
      waterTop +
      8 +
      Math.sin(t * Math.PI * 2.6 - 0.5) * 14 +
      Math.cos(t * Math.PI * 4.2) * 5
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.58)'
  ctx.stroke()
}

/**
 * PourScrollSurface
 * Scrolling fills the section with translucent AlgoForce liquid, dynamic 1D wave physics,
 * and specular crests at 60fps, falling back to a still wave illustration on slow phones.
 */
const PourScrollSurface = ({ children, className = '' }) => {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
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
        drawStillPourFrame(ctx, w, h)
      }

      paintStatic()
      const ro =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(paintStatic)
          : null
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

    const waveH = new Float32Array(WAVE_COLS)
    const waveV = new Float32Array(WAVE_COLS)
    const leftDeltas = new Float32Array(WAVE_COLS)
    const rightDeltas = new Float32Array(WAVE_COLS)

    // Pre-allocated bubbles (normalized x, y, radius, speed, phase)
    const bubbleX = new Float32Array(BUBBLE_COUNT)
    const bubbleY = new Float32Array(BUBBLE_COUNT)
    const bubbleR = new Float32Array(BUBBLE_COUNT)
    const bubbleSpd = new Float32Array(BUBBLE_COUNT)
    for (let i = 0; i < BUBBLE_COUNT; i += 1) {
      bubbleX[i] = (i + 0.5) / BUBBLE_COUNT
      bubbleY[i] = (i * 0.27) % 1
      bubbleR[i] = 2 + (i % 3) * 1.4
      bubbleSpd[i] = 0.0009 + (i % 4) * 0.0004
    }

    let targetFill = 0.25
    let currentFill = 0.2
    let lastScrollY = window.scrollY || 0
    let pourEnergy = 0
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

    const computeScrollProgress = () => {
      const rect = container.getBoundingClientRect()
      const vh = window.innerHeight || 800
      // Starts filling as section top enters lower 88% of viewport, completes around upper-mid
      const start = vh * 0.88
      const end = -rect.height * 0.25
      const raw = (start - rect.top) / Math.max(1, start - end)
      targetFill = Math.max(0.14, Math.min(0.92, raw))
    }

    const disturbWave = (normX, strength) => {
      const idx = Math.max(1, Math.min(WAVE_COLS - 2, Math.floor(normX * (WAVE_COLS - 1))))
      waveV[idx] += strength
      waveV[idx - 1] += strength * 0.5
      waveV[idx + 1] += strength * 0.5
    }

    const onScroll = () => {
      const sy = window.scrollY || 0
      const delta = sy - lastScrollY
      lastScrollY = sy
      computeScrollProgress()
      if (Math.abs(delta) > 1) {
        const clamped = Math.max(-18, Math.min(18, delta * 0.16))
        pourEnergy = Math.min(1, pourEnergy + Math.abs(clamped) * 0.05)
        // Slosh opposite ends + center pour ripple
        waveV[Math.floor(WAVE_COLS * 0.5)] += Math.abs(clamped) * 0.42
        waveV[2] -= clamped * 0.28
        waveV[WAVE_COLS - 3] += clamped * 0.28
      }
    }

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect()
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width)
      if (nx >= 0 && nx <= 1) {
        disturbWave(nx, 1.35)
      }
    }

    const onTouchMove = (e) => {
      if (!e.touches || !e.touches[0]) return
      const rect = container.getBoundingClientRect()
      const nx = (e.touches[0].clientX - rect.left) / Math.max(1, rect.width)
      if (nx >= 0 && nx <= 1) {
        disturbWave(nx, 1.8)
      }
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
    computeScrollProgress()
    currentFill = targetFill

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', computeScrollProgress, { passive: true })
    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('touchmove', onTouchMove, { passive: true })

    const stepWaves = () => {
      for (let i = 0; i < WAVE_COLS; i += 1) {
        const force = -SPRING_K * waveH[i]
        waveV[i] = (waveV[i] + force) * DAMPING
        waveH[i] += waveV[i]
      }
      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = 0; i < WAVE_COLS; i += 1) {
          if (i > 0) {
            leftDeltas[i] = SPREAD * (waveH[i] - waveH[i - 1])
            waveV[i - 1] += leftDeltas[i]
          }
          if (i < WAVE_COLS - 1) {
            rightDeltas[i] = SPREAD * (waveH[i] - waveH[i + 1])
            waveV[i + 1] += rightDeltas[i]
          }
        }
        for (let i = 0; i < WAVE_COLS; i += 1) {
          if (i > 0) waveH[i - 1] += leftDeltas[i]
          if (i < WAVE_COLS - 1) waveH[i + 1] += rightDeltas[i]
        }
      }
    }

    const tick = () => {
      if (!inView) {
        rafId = 0
        return
      }
      time += 0.025
      currentFill += (targetFill - currentFill) * 0.075
      pourEnergy *= 0.93

      // Gentle ambient tide
      waveV[Math.floor(WAVE_COLS * 0.25)] += Math.sin(time * 1.4) * 0.035
      waveV[Math.floor(WAVE_COLS * 0.75)] += Math.cos(time * 1.1) * 0.035
      stepWaves()

      ctx.clearRect(0, 0, width, height)

      // Subtle dry-paper top gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height)
      skyGrad.addColorStop(0, '#ffffff')
      skyGrad.addColorStop(1, '#f8fbff')
      ctx.fillStyle = skyGrad
      ctx.fillRect(0, 0, width, height)

      const waterTop = height * (1 - currentFill)
      const colStep = width / (WAVE_COLS - 1)

      // Subtle vertical pour stream from top center while scroll energy is active
      if (pourEnergy > 0.03 && waterTop > 12) {
        const streamX = width * 0.5 + Math.sin(time * 3) * 8
        const streamW = 6 + pourEnergy * 16
        const streamGrad = ctx.createLinearGradient(0, 0, 0, waterTop)
        streamGrad.addColorStop(0, `rgba(154, 77, 255, ${(pourEnergy * 0.34).toFixed(3)})`)
        streamGrad.addColorStop(1, `rgba(37, 99, 235, ${(pourEnergy * 0.48).toFixed(3)})`)
        ctx.fillStyle = streamGrad
        ctx.beginPath()
        ctx.roundRect(streamX - streamW * 0.5, 0, streamW, waterTop + 10, streamW * 0.5)
        ctx.fill()
      }

      // Back harmonic purple-blue wave
      ctx.beginPath()
      ctx.moveTo(0, height)
      for (let i = 0; i < WAVE_COLS; i += 1) {
        const x = i * colStep
        const t = i / (WAVE_COLS - 1)
        const ambient = Math.sin(t * 7.2 - time * 1.35) * 10 + Math.cos(t * 3.8 + time * 0.9) * 6
        const y = waterTop - 12 + ambient - waveH[i] * 0.55
        ctx.lineTo(x, y)
      }
      ctx.lineTo(width, height)
      ctx.closePath()
      const backGrad = ctx.createLinearGradient(0, waterTop - 24, 0, height)
      backGrad.addColorStop(0, 'rgba(154, 77, 255, 0.26)')
      backGrad.addColorStop(0.45, 'rgba(37, 99, 235, 0.22)')
      backGrad.addColorStop(1, 'rgba(10, 42, 67, 0.16)')
      ctx.fillStyle = backGrad
      ctx.fill()

      // Main luminous AlgoForce liquid wave
      ctx.beginPath()
      ctx.moveTo(0, height)
      for (let i = 0; i < WAVE_COLS; i += 1) {
        const x = i * colStep
        const t = i / (WAVE_COLS - 1)
        const ambient = Math.sin(t * 5.6 + time * 1.65) * 9
        const y = waterTop + ambient + waveH[i]
        ctx.lineTo(x, y)
      }
      ctx.lineTo(width, height)
      ctx.closePath()
      const liquidGrad = ctx.createLinearGradient(0, waterTop, 0, height)
      liquidGrad.addColorStop(0, 'rgba(59, 130, 246, 0.36)')
      liquidGrad.addColorStop(0.45, 'rgba(37, 99, 235, 0.28)')
      liquidGrad.addColorStop(1, 'rgba(10, 42, 67, 0.24)')
      ctx.fillStyle = liquidGrad
      ctx.fill()

      // Crisp blue/purple specular meniscus highlight along the wave crest
      ctx.beginPath()
      for (let i = 0; i < WAVE_COLS; i += 1) {
        const x = i * colStep
        const t = i / (WAVE_COLS - 1)
        const ambient = Math.sin(t * 5.6 + time * 1.65) * 9
        const y = waterTop + ambient + waveH[i]
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      const crestGrad = ctx.createLinearGradient(0, 0, width, 0)
      crestGrad.addColorStop(0, 'rgba(37, 99, 235, 0.55)')
      crestGrad.addColorStop(0.5, 'rgba(154, 77, 255, 0.65)')
      crestGrad.addColorStop(1, 'rgba(37, 99, 235, 0.55)')
      ctx.lineWidth = 3
      ctx.strokeStyle = crestGrad
      ctx.stroke()

      // Rising micro-bubbles inside filled area
      const fillHeight = Math.max(0, height - waterTop)
      if (fillHeight > 40) {
        for (let i = 0; i < BUBBLE_COUNT; i += 1) {
          bubbleY[i] -= bubbleSpd[i] * (1 + pourEnergy * 1.8)
          if (bubbleY[i] < 0.04) bubbleY[i] = 0.98
          const bx = bubbleX[i] * width + Math.sin(time * 1.8 + i) * 8
          const by = waterTop + 18 + bubbleY[i] * (fillHeight - 24)
          ctx.beginPath()
          ctx.arc(bx, by, bubbleR[i] * 1.25, 0, Math.PI * 2)
          ctx.fillStyle = i % 2 === 0 ? 'rgba(37, 99, 235, 0.28)' : 'rgba(154, 77, 255, 0.26)'
          ctx.fill()
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      if (ro) ro.disconnect()
      if (io) io.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', computeScrollProgress)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('touchmove', onTouchMove)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      data-pour-surface="true"
      data-pour-mode={isStatic ? 'static' : 'animated'}
      className={`relative overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        data-pour-canvas="true"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 w-full h-full"
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

export default PourScrollSurface
