import { useEffect, useRef, useState } from 'react'
import { getGlassTransitionMode } from '../../utils/captureViewportSurface'

const GRID_SCALE = 8
const DAMPING = 0.968

/**
 * Renders a static still-frame water ripple surface on slow phones or reduced motion.
 */
function drawStillPondFrame(ctx, width, height) {
  ctx.clearRect(0, 0, width, height)

  const baseGrad = ctx.createLinearGradient(0, 0, width, height)
  baseGrad.addColorStop(0, '#eef4fc')
  baseGrad.addColorStop(0.5, '#e5effb')
  baseGrad.addColorStop(1, '#edf2fc')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, width, height)

  const cx = width * 0.52
  const cy = height * 0.44
  const rings = [55, 110, 175, 250, 335, 430]

  for (let i = 0; i < rings.length; i += 1) {
    const r = rings[i]
    const alpha = Math.max(0.05, 0.24 - i * 0.032)
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.4
    ctx.strokeStyle =
      i % 2 === 0
        ? `rgba(37, 99, 235, ${alpha.toFixed(3)})`
        : `rgba(154, 77, 255, ${(alpha * 0.9).toFixed(3)})`
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(cx + 1.5, cy + 1.5, r + 2, 0, Math.PI * 2)
    ctx.lineWidth = 1
    ctx.strokeStyle = `rgba(10, 42, 67, ${(alpha * 0.55).toFixed(3)})`
    ctx.stroke()
  }
}

/**
 * Interactive 60fps 2D wave-equation pond ripple backdrop matching AlgoForce colors.
 * Renders a single static ripple frame on slow phones or prefers-reduced-motion.
 */
const PondRippleSurface = ({ children, className = '' }) => {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const [isAnimated, setIsAnimated] = useState(() => getGlassTransitionMode() === 'shatter')

  useEffect(() => {
    setIsAnimated(getGlassTransitionMode() === 'shatter')
  }, [])

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return undefined

    let width = Math.max(300, Math.round(container.clientWidth))
    let height = Math.max(320, Math.round(container.clientHeight))
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    if (!isAnimated) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawStillPondFrame(ctx, width, height)
      return undefined
    }

    canvas.width = width
    canvas.height = height

    // Low-resolution wave simulation buffer upscaled smoothly by GPU bilinear filtering
    let simW = Math.max(48, Math.floor(width / GRID_SCALE))
    let simH = Math.max(36, Math.floor(height / GRID_SCALE))
    let buf1 = new Float32Array(simW * simH)
    let buf2 = new Float32Array(simW * simH)

    const offscreen = document.createElement('canvas')
    offscreen.width = simW
    offscreen.height = simH
    const offCtx = offscreen.getContext('2d')
    let imgData = offCtx.createImageData(simW, simH)

    const disturb = (px, py, radius = 3, strength = 220) => {
      const gx = Math.round(px / GRID_SCALE)
      const gy = Math.round(py / GRID_SCALE)
      for (let dy = -radius; dy <= radius; dy += 1) {
        const yy = gy + dy
        if (yy <= 1 || yy >= simH - 1) continue
        for (let dx = -radius; dx <= radius; dx += 1) {
          const xx = gx + dx
          if (xx <= 1 || xx >= simW - 1) continue
          const d2 = dx * dx + dy * dy
          if (d2 <= radius * radius) {
            const falloff = 1 - Math.sqrt(d2) / (radius + 0.5)
            buf1[yy * simW + xx] += strength * falloff
          }
        }
      }
    }

    // Seed initial gentle water drop so ripples are visible right away
    disturb(width * 0.5, height * 0.42, 4, 280)

    let lastX = -1
    let lastY = -1
    let idleTimer = 0
    let rafId = null

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const dist = lastX < 0 ? 20 : Math.hypot(x - lastX, y - lastY)
      if (dist >= 10) {
        disturb(x, y, 3, 195)
        lastX = x
        lastY = y
      }
    }

    const handlePointerDown = (e) => {
      const rect = container.getBoundingClientRect()
      disturb(e.clientX - rect.left, e.clientY - rect.top, 5, 360)
    }

    const handleTouchStart = (e) => {
      const touch = e.touches?.[0]
      if (!touch) return
      disturb(touch.clientX - rect.left, touch.clientY - rect.top, 5, 360)
      const rect = container.getBoundingClientRect()
      lastX = touch.clientX - rect.left
      lastY = touch.clientY - rect.top
    }

    const handleTouchMove = (e) => {
      const touch = e.touches?.[0]
      if (!touch) return
      const rect = container.getBoundingClientRect()
      const x = touch.clientX - rect.left
      const y = touch.clientY - rect.top
      const dist = lastX < 0 ? 20 : Math.hypot(x - lastX, y - lastY)
      if (dist >= 10) {
        disturb(x, y, 3, 210)
        lastX = x
        lastY = y
      }
    }

    const handlePointerLeave = () => {
      lastX = -1
      lastY = -1
    }

    const handleResize = () => {
      width = Math.max(300, Math.round(container.clientWidth))
      height = Math.max(320, Math.round(container.clientHeight))
      canvas.width = width
      canvas.height = height
      simW = Math.max(48, Math.floor(width / GRID_SCALE))
      simH = Math.max(36, Math.floor(height / GRID_SCALE))
      buf1 = new Float32Array(simW * simH)
      buf2 = new Float32Array(simW * simH)
      offscreen.width = simW
      offscreen.height = simH
      imgData = offCtx.createImageData(simW, simH)
    }

    container.addEventListener('pointermove', handlePointerMove, { passive: true })
    container.addEventListener('pointerdown', handlePointerDown, { passive: true })
    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('touchmove', handleTouchMove, { passive: true })
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true })
    window.addEventListener('resize', handleResize, { passive: true })

    const step = () => {
      idleTimer += 1
      if (idleTimer % 95 === 0) {
        disturb(width * (0.28 + ((idleTimer * 37) % 45) / 100), height * 0.45, 4, 210)
      }

      // 2D wave equation propagation
      for (let y = 1; y < simH - 1; y += 1) {
        const row = y * simW
        for (let x = 1; x < simW - 1; x += 1) {
          const i = row + x
          const val =
            ((buf1[i - 1] + buf1[i + 1] + buf1[i - simW] + buf1[i + simW]) * 0.5 - buf2[i]) *
            DAMPING
          buf2[i] = val
        }
      }

      // Swap buffers
      const tmp = buf1
      buf1 = buf2
      buf2 = tmp

      // Shade wave normals into AlgoForce water palette (#e9f1fc base, #0A2A43 troughs, #2563EB / #9A4DFF crests)
      const data = imgData.data
      for (let y = 1; y < simH - 1; y += 1) {
        const row = y * simW
        for (let x = 1; x < simW - 1; x += 1) {
          const i = row + x
          const nx = buf1[i - 1] - buf1[i + 1]
          const ny = buf1[i - simW] - buf1[i + simW]
          const slope = nx + ny
          const p = i * 4

          if (slope >= 0) {
            const crest = Math.min(1, slope * 0.012)
            // Specular highlight blending toward crisp white & subtle #9A4DFF violet caustic
            data[p] = Math.round(234 + crest * (255 - 234))
            data[p + 1] = Math.round(242 + crest * (248 - 242))
            data[p + 2] = Math.round(252 + crest * 3)
            data[p + 3] = 255
          } else {
            const trough = Math.min(1, -slope * 0.012)
            // Deepening toward #2563EB blue & #0A2A43 navy along wave troughs
            data[p] = Math.round(234 - trough * 135)
            data[p + 1] = Math.round(242 - trough * 98)
            data[p + 2] = Math.round(252 - trough * 40)
            data[p + 3] = 255
          }
        }
      }

      offCtx.putImageData(imgData, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(offscreen, 0, 0, width, height)

      rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      container.removeEventListener('pointermove', handlePointerMove)
      container.removeEventListener('pointerdown', handlePointerDown)
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      container.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('resize', handleResize)
    }
  }, [isAnimated])

  return (
    <div ref={containerRef} data-pond-surface="true" className={`relative overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-pond-canvas="true"
        className="pointer-events-none absolute inset-0 z-0 w-full h-full"
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

export default PondRippleSurface
