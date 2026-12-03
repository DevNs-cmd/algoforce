import { useEffect, useMemo, useRef, useState } from 'react'
import { getGlassTransitionMode } from '../../utils/captureViewportSurface'

/**
 * Renders headline text where each letter independently turns in 3D toward the cursor
 * at 60fps (using cached letter positions and GPU-only transforms).
 * Degrades to static unsplit text on slow phones and prefers-reduced-motion.
 */
const FollowText = ({
  text,
  scopeRef,
  className = '',
  maxTiltDeg = 32,
  proximityRadius = 240,
  highlightColor = '#2563EB',
  secondaryColor = '#9A4DFF',
}) => {
  const rootRef = useRef(null)
  const letterRefs = useRef([])
  const [isAnimated, setIsAnimated] = useState(() => getGlassTransitionMode() === 'shatter')

  useEffect(() => {
    setIsAnimated(getGlassTransitionMode() === 'shatter')
  }, [])

  const words = useMemo(() => text.split(' '), [text])

  useEffect(() => {
    if (!isAnimated) return undefined
    const root = rootRef.current
    const scope = scopeRef?.current || root
    if (!root || !scope) return undefined

    let centers = []
    const measureLetters = () => {
      centers = letterRefs.current.map((el) => {
        if (!el) return null
        const r = el.getBoundingClientRect()
        return {
          cx: r.left + r.width * 0.5,
          cy: r.top + r.height * 0.5,
        }
      })
    }

    measureLetters()

    const state = {
      active: false,
      tx: 0,
      ty: 0,
      cx: 0,
      cy: 0,
      rafId: null,
    }

    const applyTransforms = () => {
      let needsMore = false
      if (state.active) {
        const dx = state.tx - state.cx
        const dy = state.ty - state.cy
        state.cx += dx * 0.18
        state.cy += dy * 0.18
        if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35) {
          needsMore = true
        }
      }

      for (let i = 0; i < letterRefs.current.length; i += 1) {
        const el = letterRefs.current[i]
        const pos = centers[i]
        if (!el || !pos) continue

        if (!state.active) {
          el.style.transform = ''
          el.style.color = ''
          continue
        }

        const vx = state.cx - pos.cx
        const vy = state.cy - pos.cy
        const dist = Math.hypot(vx, vy)
        const normX = Math.max(-1, Math.min(1, vx / 320))
        const normY = Math.max(-1, Math.min(1, vy / 240))

        const rotY = normX * maxTiltDeg
        const rotX = -normY * (maxTiltDeg * 0.72)
        const rotZ = normX * normY * 9
        const proximity = Math.max(0, 1 - dist / proximityRadius)
        const scale = 1 + proximity * 0.12

        el.style.transform = `perspective(650px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`

        if (proximity > 0.48) {
          el.style.color = i % 2 === 0 ? highlightColor : secondaryColor
        } else {
          el.style.color = ''
        }
      }

      if (needsMore && state.active) {
        state.rafId = requestAnimationFrame(applyTransforms)
      } else {
        state.rafId = null
      }
    }

    const scheduleFrame = () => {
      if (!state.rafId) {
        state.rafId = requestAnimationFrame(applyTransforms)
      }
    }

    let releaseTimer = null

    const updateTarget = (clientX, clientY, autoReleaseMs = 0) => {
      if (!state.active) {
        measureLetters()
        state.cx = clientX
        state.cy = clientY
      }
      state.active = true
      state.tx = clientX
      state.ty = clientY
      scheduleFrame()
      if (releaseTimer) clearTimeout(releaseTimer)
      if (autoReleaseMs > 0) {
        releaseTimer = window.setTimeout(() => {
          state.active = false
          scheduleFrame()
        }, autoReleaseMs)
      }
    }

    const handlePointerMove = (e) => {
      updateTarget(e.clientX, e.clientY)
    }

    const handlePointerDown = (e) => {
      updateTarget(e.clientX, e.clientY, e.pointerType === 'touch' ? 950 : 0)
    }

    const handleTouchMove = (e) => {
      const touch = e.touches?.[0]
      if (touch) updateTarget(touch.clientX, touch.clientY, 950)
    }

    const handlePointerLeave = (e) => {
      if (e.pointerType === 'touch' || releaseTimer) return
      state.active = false
      scheduleFrame()
    }

    const handleResizeOrScroll = () => {
      if (state.active) measureLetters()
    }

    scope.addEventListener('pointermove', handlePointerMove, { passive: true })
    scope.addEventListener('pointerdown', handlePointerDown, { passive: true })
    scope.addEventListener('touchstart', handleTouchMove, { passive: true })
    scope.addEventListener('touchmove', handleTouchMove, { passive: true })
    scope.addEventListener('pointerleave', handlePointerLeave, { passive: true })
    window.addEventListener('resize', handleResizeOrScroll, { passive: true })
    window.addEventListener('scroll', handleResizeOrScroll, { passive: true })

    return () => {
      if (state.rafId) cancelAnimationFrame(state.rafId)
      if (releaseTimer) clearTimeout(releaseTimer)
      scope.removeEventListener('pointermove', handlePointerMove)
      scope.removeEventListener('pointerdown', handlePointerDown)
      scope.removeEventListener('touchstart', handleTouchMove)
      scope.removeEventListener('touchmove', handleTouchMove)
      scope.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('resize', handleResizeOrScroll)
      window.removeEventListener('scroll', handleResizeOrScroll)
    }
  }, [isAnimated, scopeRef, maxTiltDeg, proximityRadius, highlightColor, secondaryColor])

  if (!isAnimated) {
    return <span className={className}>{text}</span>
  }

  let runningIdx = 0
  return (
    <span ref={rootRef} className={className} aria-label={text} data-follow-text="true">
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch) => {
            const idx = runningIdx
            runningIdx += 1
            return (
              <span
                key={idx}
                ref={(el) => {
                  letterRefs.current[idx] = el
                }}
                aria-hidden="true"
                className="inline-block transition-[color] duration-150"
                style={{ willChange: 'transform', transformOrigin: 'center center' }}
              >
                {ch}
              </span>
            )
          })}
          {wIdx < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  )
}

export default FollowText
