import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { captureViewportSurface, getGlassTransitionMode } from '../../utils/captureViewportSurface'
import { preloadCoreRoutes, preloadRoute } from '../../utils/routePreload'

const GlassShatterContext = createContext({
  triggerTransition: () => {},
})

export const useGlassShatter = () => useContext(GlassShatterContext)

const PORTAL_PREFIXES = ['/workspace', '/admin', '/nexus', '/ai-builder', '/labs-portal', '/client']

const CRACK_DURATION_MS = 140
const SHATTER_TOTAL_MS = 900
const STILL_HOLD_MS = 240
const GRAVITY_PX_S2 = 2100

const PRISM_EDGE_COLORS = [
  'rgba(154, 77, 255, 0.34)', // AlgoForce accent purple
  'rgba(37, 99, 235, 0.28)',  // Enterprise restraint blue
  'rgba(10, 42, 67, 0.26)',   // Primary deep navy
]

function isExcludedRoute(pathname) {
  return PORTAL_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

function deterministicJitter(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function polygonCentroid(pts) {
  let sx = 0
  let sy = 0
  for (let i = 0; i < pts.length; i += 1) {
    sx += pts[i][0]
    sy += pts[i][1]
  }
  const n = pts.length || 1
  return [sx / n, sy / n]
}

function polygonBounds(pts, vw, vh) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let i = 0; i < pts.length; i += 1) {
    if (pts[i][0] < minX) minX = pts[i][0]
    if (pts[i][1] < minY) minY = pts[i][1]
    if (pts[i][0] > maxX) maxX = pts[i][0]
    if (pts[i][1] > maxY) maxY = pts[i][1]
  }
  const bx = Math.max(0, Math.floor(minX))
  const by = Math.max(0, Math.floor(minY))
  const right = Math.min(vw, Math.ceil(maxX))
  const bottom = Math.min(vh, Math.ceil(maxY))
  return [bx, by, right - bx, bottom - by]
}

/**
 * Generates an organic tempered-glass mesh radiating cleanly from the exact click origin.
 * Covers 100% of [0..vw, 0..vh] with zero gaps at t=0.
 */
function buildShatterMesh(vw, vh, impactX, impactY) {
  const cxOrigin = Math.max(0, Math.min(vw, impactX))
  const cyOrigin = Math.max(0, Math.min(vh, impactY))
  const maxR = Math.hypot(Math.max(cxOrigin, vw - cxOrigin), Math.max(cyOrigin, vh - cyOrigin)) + 48

  const spokeCount = vw < 640 ? 9 : 12
  const ringFracs = [0, 0.14, 0.36, 0.68, 1.05]

  const rings = []
  const crackSegments = []

  for (let rIdx = 0; rIdx < ringFracs.length; rIdx += 1) {
    if (rIdx === 0) {
      rings.push([[cxOrigin, cyOrigin]])
      continue
    }
    const baseR = ringFracs[rIdx] * maxR
    const pts = []
    for (let sIdx = 0; sIdx < spokeCount; sIdx += 1) {
      const seed = rIdx * 37 + sIdx * 13 + cxOrigin * 0.01
      const angleJitter = (deterministicJitter(seed) - 0.5) * ((Math.PI * 2) / spokeCount) * 0.42
      const angle = (sIdx / spokeCount) * Math.PI * 2 + angleJitter
      const radScale = rIdx === ringFracs.length - 1 ? 1.15 : 0.78 + deterministicJitter(seed + 5) * 0.44
      const r = baseR * radScale
      const px = cxOrigin + Math.cos(angle) * r
      const py = cyOrigin + Math.sin(angle) * r
      pts.push([px, py])
    }
    rings.push(pts)
  }

  const rawPolygons = []

  // Inner fan triangles around impact point
  for (let sIdx = 0; sIdx < spokeCount; sIdx += 1) {
    const next = (sIdx + 1) % spokeCount
    const p1 = rings[1][sIdx]
    const p2 = rings[1][next]
    rawPolygons.push([rings[0][0], p1, p2])
    crackSegments.push({ x1: cxOrigin, y1: cyOrigin, x2: p1[0], y2: p1[1], dist: 0 })
    crackSegments.push({
      x1: p1[0],
      y1: p1[1],
      x2: p2[0],
      y2: p2[1],
      dist: Math.hypot(p1[0] - cxOrigin, p1[1] - cyOrigin),
    })
  }

  // Concentric quadrilateral glass plates split with alternating crystalline diagonals
  for (let rIdx = 1; rIdx < rings.length - 1; rIdx += 1) {
    const inner = rings[rIdx]
    const outer = rings[rIdx + 1]
    for (let sIdx = 0; sIdx < spokeCount; sIdx += 1) {
      const next = (sIdx + 1) % spokeCount
      const a = inner[sIdx]
      const b = inner[next]
      const c = outer[next]
      const d = outer[sIdx]

      const distA = Math.hypot(a[0] - cxOrigin, a[1] - cyOrigin)
      crackSegments.push({ x1: a[0], y1: a[1], x2: d[0], y2: d[1], dist: distA })
      if (rIdx < rings.length - 2) {
        crackSegments.push({
          x1: d[0],
          y1: d[1],
          x2: c[0],
          y2: c[1],
          dist: Math.hypot(d[0] - cxOrigin, d[1] - cyOrigin),
        })
      }

      if ((rIdx + sIdx) % 2 === 0) {
        rawPolygons.push([a, b, c])
        rawPolygons.push([a, c, d])
        crackSegments.push({ x1: a[0], y1: a[1], x2: c[0], y2: c[1], dist: distA })
      } else {
        rawPolygons.push([a, b, d])
        rawPolygons.push([b, c, d])
        crackSegments.push({ x1: b[0], y1: b[1], x2: d[0], y2: d[1], dist: distA })
      }
    }
  }

  const shards = []
  for (let i = 0; i < rawPolygons.length; i += 1) {
    const pts = rawPolygons[i]
    const [bx, by, bw, bh] = polygonBounds(pts, vw, vh)
    if (bw <= 1 || bh <= 1) continue

    const [cx, cy] = polygonCentroid(pts)
    const dx = cx - cxOrigin
    const dy = cy - cyOrigin
    const dist = Math.hypot(dx, dy) || 1
    const nx = dx / dist
    const ny = dy / dist

    const seed = i * 19.3 + cxOrigin * 0.03
    const impulse = (140 + (1 - Math.min(dist / maxR, 1)) * 280) * (0.8 + deterministicJitter(seed) * 0.45)
    const tangent = (deterministicJitter(seed + 7) - 0.5) * 140

    const localPath = new Path2D()
    for (let pIdx = 0; pIdx < pts.length; pIdx += 1) {
      const lx = pts[pIdx][0] - cx
      const ly = pts[pIdx][1] - cy
      if (pIdx === 0) localPath.moveTo(lx, ly)
      else localPath.lineTo(lx, ly)
    }
    localPath.closePath()

    shards.push({
      cx,
      cy,
      bx,
      by,
      bw,
      bh,
      localPath,
      vx: nx * impulse - ny * tangent,
      vy: ny * impulse + nx * tangent + 90,
      omega: (deterministicJitter(seed + 13) - 0.5) * 3.8,
      delay: Math.min(85, (dist / maxR) * 85),
      tiltGlow: 0.08 + deterministicJitter(seed + 29) * 0.14,
      edgeColor: PRISM_EDGE_COLORS[i % PRISM_EDGE_COLORS.length],
    })
  }

  return { cxOrigin, cyOrigin, maxR, shards, crackSegments }
}

/**
 * Draws a single still architectural cracked-glass frame on slow phones (0 animation frames).
 */
function drawStillFractureOverlay(ctx, vw, vh, dpr, impactX, impactY) {
  ctx.save()
  ctx.scale(dpr, dpr)

  const mesh = buildShatterMesh(vw, vh, impactX, impactY)
  const { cxOrigin, cyOrigin, maxR, shards, crackSegments } = mesh

  // Draw frosted perimeter panes leaving the center impact aperture open to reveal the next page
  for (let i = 0; i < shards.length; i += 1) {
    const s = shards[i]
    const dist = Math.hypot(s.cx - cxOrigin, s.cy - cyOrigin)
    if (dist < maxR * 0.22) continue

    const paneAlpha = Math.min(0.68, 0.26 + (dist / maxR) * 0.45)
    ctx.save()
    ctx.translate(s.cx, s.cy)
    ctx.globalAlpha = paneAlpha
    ctx.fillStyle = '#eef2f7'
    ctx.fill(s.localPath)
    ctx.globalAlpha = Math.min(0.65, paneAlpha + 0.14)
    ctx.lineWidth = 1.15
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(154, 77, 255, 0.42)' : 'rgba(10, 42, 67, 0.30)'
    ctx.stroke(s.localPath)
    ctx.restore()
  }

  // Crisp hairline crack lines radiating from tap point
  ctx.lineWidth = 1.35
  ctx.strokeStyle = 'rgba(10, 42, 67, 0.42)'
  ctx.beginPath()
  for (let i = 0; i < crackSegments.length; i += 1) {
    const seg = crackSegments[i]
    ctx.moveTo(seg.x1, seg.y1)
    ctx.lineTo(seg.x2, seg.y2)
  }
  ctx.stroke()

  // Subtle AlgoForce violet/blue impact node
  const halo = ctx.createRadialGradient(cxOrigin, cyOrigin, 2, cxOrigin, cyOrigin, 68)
  halo.addColorStop(0, 'rgba(154, 77, 255, 0.24)')
  halo.addColorStop(0.5, 'rgba(37, 99, 235, 0.12)')
  halo.addColorStop(1, 'rgba(10, 42, 67, 0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(cxOrigin, cyOrigin, 68, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export const GlassShatterProvider = ({ children }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const canvasRef = useRef(null)
  const animStateRef = useRef(null)
  const rafRef = useRef(null)
  const timerRef = useRef(null)
  const [overlayMode, setOverlayMode] = useState(null)

  const cleanupActiveTransition = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    animStateRef.current = null
    setOverlayMode(null)
  }, [])

  // Gently preload primary marketing routes on capable devices
  useEffect(() => preloadCoreRoutes(), [])

  // Preload route chunks on link hover / touch intent so next page renders instantaneously behind glass
  useEffect(() => {
    const handlePreloadIntent = (e) => {
      const anchor = e.target?.closest?.('a[href]')
      if (!anchor || anchor.target === '_blank') return
      try {
        const url = new URL(anchor.href, window.location.href)
        if (url.origin === window.location.origin) {
          preloadRoute(url.pathname)
        }
      } catch (_) {}
    }

    document.addEventListener('pointerenter', handlePreloadIntent, { capture: true, passive: true })
    document.addEventListener('focusin', handlePreloadIntent, { capture: true, passive: true })
    return () => {
      document.removeEventListener('pointerenter', handlePreloadIntent, { capture: true })
      document.removeEventListener('focusin', handlePreloadIntent, { capture: true })
    }
  }, [])

  // Run physics or static still-frame rendering once canvas mounts
  useEffect(() => {
    const canvas = canvasRef.current
    const state = animStateRef.current
    if (!overlayMode || !canvas || !state) return undefined

    const { vw, vh, dpr, impactX, impactY, snapshot, mode } = state
    canvas.width = Math.max(1, Math.round(vw * dpr))
    canvas.height = Math.max(1, Math.round(vh * dpr))
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      cleanupActiveTransition()
      return undefined
    }

    // Slow phone fallback: render 1 crisp static image (0 animation frames) and unmount cleanly
    if (mode === 'still') {
      drawStillFractureOverlay(ctx, vw, vh, dpr, impactX, impactY)
      timerRef.current = window.setTimeout(cleanupActiveTransition, STILL_HOLD_MS)
      return cleanupActiveTransition
    }

    // Full 60fps Crystalline Fracture + Gravity Cascade
    const mesh = buildShatterMesh(vw, vh, impactX, impactY)
    const { cxOrigin, cyOrigin, maxR, shards, crackSegments } = mesh
    let startTime = null

    const drawFrame = (now) => {
      if (startTime === null) startTime = now
      const elapsed = Math.max(0, now - startTime)
      if (elapsed >= SHATTER_TOTAL_MS) {
        cleanupActiveTransition()
        return
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, vw, vh)

      if (elapsed < CRACK_DURATION_MS) {
        // Phase 1: Snap intact current page + rapid AlgoForce fracture spread from click origin
        if (snapshot) {
          ctx.drawImage(snapshot, 0, 0, vw, vh)
        }

        const p = Math.min(1, Math.max(0, elapsed / CRACK_DURATION_MS))
        const ease = 1 - Math.pow(1 - p, 3)
        const reach = ease * maxR * 1.05

        // Impact stress halo (#9A4DFF -> #2563EB)
        const haloR = Math.max(4, 14 + ease * 82)
        const grad = ctx.createRadialGradient(cxOrigin, cyOrigin, 2, cxOrigin, cyOrigin, haloR)
        grad.addColorStop(0, `rgba(154, 77, 255, ${(1 - p * 0.4) * 0.34})`)
        grad.addColorStop(0.55, `rgba(37, 99, 235, ${(1 - p * 0.5) * 0.16})`)
        grad.addColorStop(1, 'rgba(10, 42, 67, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cxOrigin, cyOrigin, haloR, 0, Math.PI * 2)
        ctx.fill()

        // Crisp dark navy + specular white crack lines spreading outward
        ctx.lineWidth = 1.6
        ctx.strokeStyle = 'rgba(10, 42, 67, 0.55)'
        ctx.beginPath()
        for (let i = 0; i < crackSegments.length; i += 1) {
          const seg = crackSegments[i]
          if (seg.dist > reach) continue
          ctx.moveTo(seg.x1, seg.y1)
          ctx.lineTo(seg.x2, seg.y2)
        }
        ctx.stroke()

        ctx.lineWidth = 0.9
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
        ctx.beginPath()
        for (let i = 0; i < crackSegments.length; i += 1) {
          const seg = crackSegments[i]
          if (seg.dist > reach) continue
          ctx.moveTo(seg.x1 + 0.8, seg.y1 + 0.8)
          ctx.lineTo(seg.x2 + 0.8, seg.y2 + 0.8)
        }
        ctx.stroke()
      } else {
        // Phase 2: Shards break loose and tumble downward, revealing the next page behind
        const fallElapsed = elapsed - CRACK_DURATION_MS
        const maxFallMs = SHATTER_TOTAL_MS - CRACK_DURATION_MS

        for (let i = 0; i < shards.length; i += 1) {
          const s = shards[i]
          const activeMs = fallElapsed - s.delay
          if (activeMs <= 0) {
            // Shard hasn't broken loose yet: keep stationary so no premature holes appear
            ctx.save()
            ctx.translate(s.cx, s.cy)
            ctx.clip(s.localPath)
            if (snapshot) {
              const sx = Math.min(snapshot.width - 1, Math.max(0, Math.floor(s.bx * dpr)))
              const sy = Math.min(snapshot.height - 1, Math.max(0, Math.floor(s.by * dpr)))
              const sw = Math.max(1, Math.min(snapshot.width - sx, Math.ceil(s.bw * dpr)))
              const sh = Math.max(1, Math.min(snapshot.height - sy, Math.ceil(s.bh * dpr)))
              ctx.drawImage(snapshot, sx, sy, sw, sh, s.bx - s.cx, s.by - s.cy, s.bw, s.bh)
            }
            ctx.strokeStyle = 'rgba(10, 42, 67, 0.25)'
            ctx.lineWidth = 1
            ctx.stroke(s.localPath)
            ctx.restore()
            continue
          }

          const tSec = activeMs / 1000
          const progress = Math.min(1, activeMs / (maxFallMs - s.delay))
          const alpha = progress < 0.58 ? 1 : Math.max(0, 1 - (progress - 0.58) / 0.42)
          if (alpha <= 0.01) continue

          const tx = s.vx * tSec
          const ty = s.vy * tSec + 0.5 * GRAVITY_PX_S2 * tSec * tSec
          if (s.cy + ty - s.bh * 0.75 > vh + 40) continue

          const rot = s.omega * tSec
          const scale = 1 - progress * 0.07

          ctx.save()
          ctx.globalAlpha = alpha
          ctx.translate(s.cx + tx, s.cy + ty)
          ctx.rotate(rot)
          ctx.scale(scale, scale)
          ctx.clip(s.localPath)

          if (snapshot) {
            const sx = Math.min(snapshot.width - 1, Math.max(0, Math.floor(s.bx * dpr)))
            const sy = Math.min(snapshot.height - 1, Math.max(0, Math.floor(s.by * dpr)))
            const sw = Math.max(1, Math.min(snapshot.width - sx, Math.ceil(s.bw * dpr)))
            const sh = Math.max(1, Math.min(snapshot.height - sy, Math.ceil(s.bh * dpr)))
            ctx.drawImage(snapshot, sx, sy, sw, sh, s.bx - s.cx, s.by - s.cy, s.bw, s.bh)
          }

          if (progress > 0.06) {
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.22, s.tiltGlow * (0.4 + progress))})`
            ctx.fillRect(s.bx - s.cx, s.by - s.cy, s.bw, s.bh)
          }

          // Crisp crystalline inner bevel along shard perimeter
          ctx.lineWidth = 2.0
          ctx.strokeStyle = s.edgeColor
          ctx.stroke(s.localPath)

          ctx.restore()
        }
      }

      rafRef.current = requestAnimationFrame(drawFrame)
    }

    rafRef.current = requestAnimationFrame(drawFrame)
    return cleanupActiveTransition
  }, [overlayMode, cleanupActiveTransition])

  const triggerTransition = useCallback(
    async (impactX, impactY, targetUrl, targetPathname) => {
      const mode = getGlassTransitionMode()

      if (mode === 'reduced') {
        navigate(targetUrl)
        return
      }

      cleanupActiveTransition()

      const vw = window.innerWidth
      const vh = window.innerHeight
      const maxDpr = vw * vh > 900000 ? 1.25 : 1.5
      const dpr = mode === 'still' ? Math.min(window.devicePixelRatio || 1, 1) : Math.min(window.devicePixelRatio || 1, maxDpr)

      // Snapshot current viewport immediately before route transition (skipped on slow phones)
      const snapshot = mode === 'shatter' ? captureViewportSurface(vw, vh, dpr) : null

      animStateRef.current = { vw, vh, dpr, impactX, impactY, snapshot, mode }
      setOverlayMode(mode)

      // Ensure target lazy page chunk is ready before revealing so the real next page sits behind
      await Promise.race([
        preloadRoute(targetPathname),
        new Promise((resolve) => window.setTimeout(resolve, 90)),
      ])

      navigate(targetUrl)
    },
    [navigate, cleanupActiveTransition]
  )

  // Capture clicks inside the Glass Shatter section (SixDivisions) only
  useEffect(() => {
    const handleDocumentClick = (e) => {
      if (e.defaultPrevented) return
      if (e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (location.pathname !== '/') return

      const shatterRoot = e.target?.closest?.('[data-glass-shatter-section="true"]')
      if (!shatterRoot) return
      if (e.target?.closest?.('[data-no-shatter="true"]')) return

      const anchor = e.target?.closest?.('a[href]')
      // Keep non-link interactive buttons (e.g. division switcher tabs 01..06) working normally
      if (!anchor && e.target?.closest?.('button')) return

      let targetFull = shatterRoot.dataset.shatterDefaultTarget || '/services'
      let targetPathname = targetFull.split('#')[0] || '/services'

      if (anchor) {
        if (anchor.target && anchor.target !== '_self') return
        if (anchor.hasAttribute('download') || anchor.dataset.noShatter === 'true') return

        let url
        try {
          url = new URL(anchor.href, window.location.href)
        } catch (_) {
          return
        }

        if (url.origin !== window.location.origin) return

        targetFull = `${url.pathname}${url.search}${url.hash}`
        targetPathname = url.pathname
        if (url.pathname === location.pathname && url.search === location.search) return
        if (isExcludedRoute(url.pathname)) return
      }

      const mode = getGlassTransitionMode()
      if (mode === 'reduced') {
        if (!anchor) navigate(targetFull)
        return
      }

      e.preventDefault()

      let impactX = e.clientX
      let impactY = e.clientY
      if (!impactX && !impactY) {
        const rect = (anchor || shatterRoot).getBoundingClientRect()
        impactX = rect.left + rect.width / 2
        impactY = rect.top + rect.height / 2
      }

      triggerTransition(impactX, impactY, targetFull, targetPathname)
    }

    document.addEventListener('click', handleDocumentClick, { capture: true })
    return () => document.removeEventListener('click', handleDocumentClick, { capture: true })
  }, [location.pathname, location.search, navigate, triggerTransition])

  return (
    <GlassShatterContext.Provider value={{ triggerTransition }}>
      {children}
      {overlayMode && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-glass-shatter-canvas="true"
          className="fixed inset-0 w-screen h-screen pointer-events-none z-[5000]"
        />
      )}
    </GlassShatterContext.Provider>
  )
}

export default GlassShatterProvider
