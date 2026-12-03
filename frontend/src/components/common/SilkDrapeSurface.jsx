import { useEffect, useRef, useState } from 'react'
import { getGlassTransitionMode } from '../../utils/captureViewportSurface'

const COLS = 18
const ROWS = 11
const SOLVER_ITERS = 3
const DAMPING = 0.965
const GRAVITY = 0.18
const PULL_RADIUS = 260
const PULL_STRENGTH = 0.42

function createClothGrid(width, height) {
  const pts = []
  const padX = width * 0.02
  const usableW = width - padX * 2
  const topY = 8
  const usableH = height - 22

  for (let r = 0; r < ROWS; r += 1) {
    const rowFrac = r / (ROWS - 1)
    for (let c = 0; c < COLS; c += 1) {
      const colFrac = c / (COLS - 1)
      const x = padX + colFrac * usableW
      // Slight natural catenary sag in resting state so it reads immediately as hanging silk
      const sag = Math.sin(colFrac * Math.PI) * rowFrac * 20
      const y = topY + rowFrac * usableH + sag
      pts.push({
        x,
        y,
        ox: x,
        oy: y,
        restX: padX + colFrac * usableW,
        restY: topY + rowFrac * usableH,
        pinned: r === 0,
      })
    }
  }

  const links = []
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const idx = r * COLS + c
      if (c < COLS - 1) {
        const right = idx + 1
        links.push({
          a: idx,
          b: right,
          len: Math.hypot(pts[right].x - pts[idx].x, pts[right].y - pts[idx].y),
          stiffness: 0.72,
        })
      }
      if (r < ROWS - 1) {
        const down = idx + COLS
        links.push({
          a: idx,
          b: down,
          len: Math.hypot(pts[down].x - pts[idx].x, pts[down].y - pts[idx].y),
          stiffness: 0.85,
        })
      }
    }
  }

  return { pts, links }
}

function drawClothFrame(ctx, width, height, pts, pointer) {
  ctx.clearRect(0, 0, width, height)

  // Draw shaded silk quads matching AlgoForce palette (#0A2A43 navy, #9A4DFF purple, #2563EB blue, #e6edf8 ice silk)
  for (let r = 0; r < ROWS - 1; r += 1) {
    for (let c = 0; c < COLS - 1; c += 1) {
      const i0 = r * COLS + c
      const i1 = i0 + 1
      const i2 = i0 + COLS + 1
      const i3 = i0 + COLS

      const p0 = pts[i0]
      const p1 = pts[i1]
      const p2 = pts[i2]
      const p3 = pts[i3]

      // Estimate local fold slope for crisp directional silk lighting
      const dx = p1.x - p0.x - (p1.restX - p0.restX)
      const dy = p3.y - p0.y - (p3.restY - p0.restY)
      const pleat = Math.sin((c / (COLS - 1)) * Math.PI * 6 + dy * 0.09) * 0.65
      const light = Math.max(-1, Math.min(1, dx * 0.085 + dy * 0.075 + pleat * 0.55))

      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y)
      ctx.lineTo(p1.x, p1.y)
      ctx.lineTo(p2.x, p2.y)
      ctx.lineTo(p3.x, p3.y)
      ctx.closePath()

      // Base cool ice-indigo silk tone so white cards pop cleanly
      ctx.fillStyle = '#e7eef8'
      ctx.fill()

      if (light >= 0) {
        const highlight = 0.22 + light * 0.65
        ctx.fillStyle = `rgba(255, 255, 255, ${highlight.toFixed(3)})`
        ctx.fill()
        if (light > 0.35) {
          ctx.fillStyle = `rgba(154, 77, 255, ${((light - 0.35) * 0.14).toFixed(3)})`
          ctx.fill()
        }
      } else {
        const shadowAlpha = Math.min(0.28, Math.abs(light) * 0.28)
        ctx.fillStyle = `rgba(10, 42, 67, ${shadowAlpha.toFixed(3)})`
        ctx.fill()
      }

      // Iridescent AlgoForce purple/blue silk sheen around cursor pull
      if (pointer.active) {
        const cx = (p0.x + p2.x) * 0.5
        const cy = (p0.y + p2.y) * 0.5
        const dist = Math.hypot(cx - pointer.x, cy - pointer.y)
        if (dist < PULL_RADIUS) {
          const t = 1 - dist / PULL_RADIUS
          ctx.fillStyle =
            (r + c) % 2 === 0
              ? `rgba(154, 77, 255, ${(t * 0.20).toFixed(3)})`
              : `rgba(37, 99, 235, ${(t * 0.16).toFixed(3)})`
          ctx.fill()
        }
      }
    }
  }

  // Crisp woven silk warp/weft threads that visibly bend as you pull the cloth
  ctx.lineWidth = 0.9
  ctx.strokeStyle = 'rgba(10, 42, 67, 0.12)'
  ctx.beginPath()
  for (let r = 1; r < ROWS; r += 2) {
    for (let c = 0; c < COLS; c += 1) {
      const p = pts[r * COLS + c]
      if (c === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
  }
  for (let c = 1; c < COLS; c += 2) {
    for (let r = 0; r < ROWS; r += 1) {
      const p = pts[r * COLS + c]
      if (r === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
  }
  ctx.stroke()

  // Draped bottom hem accent + shadow below hem so the sheet visibly hangs
  ctx.beginPath()
  for (let c = 0; c < COLS; c += 1) {
    const p = pts[(ROWS - 1) * COLS + c]
    if (c === 0) ctx.moveTo(p.x, p.y + 4)
    else ctx.lineTo(p.x, p.y + 4)
  }
  ctx.lineWidth = 8
  ctx.strokeStyle = 'rgba(10, 42, 67, 0.08)'
  ctx.stroke()

  ctx.beginPath()
  for (let c = 0; c < COLS; c += 1) {
    const p = pts[(ROWS - 1) * COLS + c]
    if (c === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  }
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(154, 77, 255, 0.42)'
  ctx.stroke()

  for (let c = 0; c < COLS; c += 3) {
    const pin = pts[c]
    ctx.beginPath()
    ctx.arc(pin.x, pin.y, 2.8, 0, Math.PI * 2)
    ctx.fillStyle = c % 2 === 0 ? 'rgba(10, 42, 67, 0.55)' : 'rgba(37, 99, 235, 0.65)'
    ctx.fill()
  }
}

/**
 * Interactive 60fps Verlet silk cloth backdrop that hangs from top pins and pulls
 * smoothly toward the cursor. Renders a single static draped frame on slow phones.
 */
const SilkDrapeSurface = ({ children, className = '' }) => {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const contentRef = useRef(null)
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
    const dpr = Math.min(window.devicePixelRatio || 1, isAnimated ? 1.5 : 1)

    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let cloth = createClothGrid(width, height)

    // Slow phones / reduced motion: draw ONE still silk drape image (0 animation frames)
    if (!isAnimated) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawClothFrame(ctx, width, height, cloth.pts, { active: false, x: 0, y: 0 })
      return undefined
    }

    const pointer = { active: false, down: false, tapHoldUntil: 0, x: width * 0.5, y: height * 0.4 }
    let swayX = 0
    let swayY = 0
    let rafId = null
    let startTs = performance.now()

    const setPoint = (clientX, clientY) => {
      const rect = container.getBoundingClientRect()
      pointer.active = true
      pointer.x = clientX - rect.left
      pointer.y = clientY - rect.top
    }

    const handlePointerMove = (e) => {
      setPoint(e.clientX, e.clientY)
    }

    const handlePointerDown = (e) => {
      pointer.down = true
      pointer.tapHoldUntil = performance.now() + 650
      setPoint(e.clientX, e.clientY)
    }

    const handleTouchStart = (e) => {
      const touch = e.touches?.[0]
      if (!touch) return
      pointer.down = true
      pointer.tapHoldUntil = performance.now() + 650
      setPoint(touch.clientX, touch.clientY)
    }

    const handleTouchMove = (e) => {
      const touch = e.touches?.[0]
      if (!touch) return
      pointer.tapHoldUntil = performance.now() + 650
      setPoint(touch.clientX, touch.clientY)
    }

    const handlePointerUp = () => {
      pointer.down = false
    }

    const handlePointerLeave = () => {
      pointer.active = false
      pointer.down = false
    }

    const handleResize = () => {
      width = Math.max(300, Math.round(container.clientWidth))
      height = Math.max(320, Math.round(container.clientHeight))
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      cloth = createClothGrid(width, height)
    }

    container.addEventListener('pointermove', handlePointerMove, { passive: true })
    container.addEventListener('pointerdown', handlePointerDown, { passive: true })
    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('pointerup', handlePointerUp, { passive: true })
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true })
    window.addEventListener('resize', handleResize, { passive: true })

    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize)
      ro.observe(container)
    }

    const tick = (now) => {
      const t = (now - startTs) / 1000
      const { pts, links } = cloth
      const pullActive = pointer.active && (pointer.down || now < pointer.tapHoldUntil || !('ontouchstart' in window))

      // Verlet integration with subtle ambient breeze + cursor pull
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i]
        if (p.pinned) continue

        const vx = (p.x - p.ox) * DAMPING
        const vy = (p.y - p.oy) * DAMPING
        p.ox = p.x
        p.oy = p.y

        const breeze = Math.sin(t * 1.4 + p.restY * 0.015 + p.restX * 0.008) * 0.09
        // Gentle elastic pull back toward natural hanging rest column so cloth never collapses
        const restoreX = (p.restX - p.x) * 0.018
        const restoreY = (p.restY - p.y) * 0.006

        p.x += vx + breeze + restoreX
        p.y += vy + GRAVITY + restoreY

        if (pullActive) {
          const dx = pointer.x - p.x
          const dy = pointer.y - p.y
          const dist = Math.hypot(dx, dy)
          if (dist < PULL_RADIUS && dist > 1) {
            const boost = pointer.down || now < pointer.tapHoldUntil ? 1.5 : 1
            const pull = (1 - dist / PULL_RADIUS) * PULL_STRENGTH * boost
            p.x += dx * pull * 0.14
            p.y += dy * pull * 0.14
          }
        }
      }

      // Distance constraint relaxation
      for (let iter = 0; iter < SOLVER_ITERS; iter += 1) {
        for (let i = 0; i < links.length; i += 1) {
          const link = links[i]
          const a = pts[link.a]
          const b = pts[link.b]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.hypot(dx, dy) || 1
          const diff = ((link.len - dist) / dist) * link.stiffness

          if (a.pinned && !b.pinned) {
            b.x += dx * diff
            b.y += dy * diff
          } else if (!a.pinned && b.pinned) {
            a.x -= dx * diff
            a.y -= dy * diff
          } else if (!a.pinned && !b.pinned) {
            const half = diff * 0.5
            a.x -= dx * half
            a.y -= dy * half
            b.x += dx * half
            b.y += dy * half
          }
        }
      }

      // Subtle hanging sway on suspended content layer
      if (contentRef.current) {
        const targetX = pointer.active ? ((pointer.x / width) - 0.5) * 8 : 0
        const targetY = pointer.active ? ((pointer.y / height) - 0.5) * 5 : 0
        swayX += (targetX - swayX) * 0.12
        swayY += (targetY - swayY) * 0.12
        contentRef.current.style.transform = `perspective(1200px) rotateY(${(swayX * 0.28).toFixed(2)}deg) rotateX(${(-swayY * 0.28).toFixed(2)}deg) translate3d(${swayX.toFixed(1)}px, ${swayY.toFixed(1)}px, 0)`
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawClothFrame(ctx, width, height, pts, pointer)
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      ro?.disconnect()
      container.removeEventListener('pointermove', handlePointerMove)
      container.removeEventListener('pointerdown', handlePointerDown)
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('pointerup', handlePointerUp)
      container.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('resize', handleResize)
    }
  }, [isAnimated])

  return (
    <div ref={containerRef} data-silk-surface="true" className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-silk-canvas="true"
        className="pointer-events-none absolute inset-0 z-[1] w-full h-full"
      />
      <div
        ref={contentRef}
        className="relative z-10"
        style={{ transformOrigin: 'top center', willChange: isAnimated ? 'transform' : 'auto' }}
      >
        {children}
      </div>
    </div>
  )
}

export default SilkDrapeSurface
