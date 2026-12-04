import { useEffect, useMemo, useRef, useState } from 'react'
import { getGlassTransitionMode } from '../../utils/captureViewportSurface'

const DEFAULT_CARD = {
  width: 56,
  height: 64,
  radius: 8,
}

const DEFAULT_IMAGES = [
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1654110455429-cf322b40a906?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1584999734482-0361aecad844?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1586297135537-94bc9ba060aa?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1628157588553-5eeea00af15c?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1534126416832-a88fdf2911c2?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1695013079138-d39ea65ab0b6?w=900&auto=format&fit=crop&q=60',
  'https://images.unsplash.com/photo-1614321375197-c5083895b054?w=900&auto=format&fit=crop&q=60',
]

const TAU = Math.PI * 2
const FOCUS_ANGLE = (Math.PI * 3) / 2
const CARD_PERSPECTIVE = 1000
const STAGE_PERSPECTIVE = 2000
const HOVER_LERP = 0.15
const HOVER_REACH = 5
const HOVER_STRENGTH = 5
const HOVER_PARALLAX = 5
const ENTRY_CARDS = 2
const TOUCH_GAIN = 2.2
const WHEEL_CLAMP = 400
const PLACEHOLDER_COUNT = 12

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

const smoothstep = (t) => t * t * (3 - 2 * t)

function resolveSrc(item) {
  if (!item) return null
  if (typeof item === 'string') return item || null
  const src = item.src
  return typeof src === 'string' && src ? src : null
}

function placeholderFill(index) {
  const palettes = [
    'linear-gradient(150deg, #0A2A43, #2563EB)',
    'linear-gradient(150deg, #1E293B, #7C3AED)',
    'linear-gradient(150deg, #092941, #3B82F6)',
  ]
  return palettes[index % palettes.length]
}

function cardAngle(index, count) {
  return (index / Math.max(1, count)) * TAU + FOCUS_ANGLE
}

function makeCard(index, count) {
  return {
    angle: cardAngle(index, count),
    currentRotation: 0,
    targetRotation: 0,
    currentX: 0,
    targetX: 0,
    currentY: 0,
    targetY: 0,
    currentScale: 1,
    targetScale: 1,
  }
}

function syncCards(scene, count) {
  if (scene.cards.length === count) return
  const next = []
  for (let i = 0; i < count; i += 1) {
    const previous = scene.cards[i]
    if (previous) {
      previous.angle = cardAngle(i, count)
      next.push(previous)
    } else {
      next.push(makeCard(i, count))
    }
  }
  scene.cards = next
}

export default function CircularGallery({
  images = DEFAULT_IMAGES,
  background = 'transparent',
  count = 20,
  ringRadius = 210,
  card,
  zoom = 4.2,
  zoomOffset = 0,
  scrollSensitivity = 5,
  smoothing = 10,
  style,
  className = '',
}) {
  const containerRef = useRef(null)
  const stageRef = useRef(null)
  const ringRef = useRef(null)
  const cardRefs = useRef([])

  const [size, setSize] = useState({ width: 0, height: 0 })
  const [pointerFine, setPointerFine] = useState(false)
  const [isStatic] = useState(() => {
    if (typeof window === 'undefined') return false
    const mode = getGlassTransitionMode()
    return mode === 'still' || mode === 'reduced'
  })

  const cardOpts = { ...DEFAULT_CARD, ...card }

  const source = useMemo(() => {
    const resolved = (images ?? []).map(resolveSrc).filter(Boolean)
    return resolved.length
      ? resolved
      : Array.from({ length: PLACEHOLDER_COUNT }, () => null)
  }, [images])

  const cardCount = Math.max(1, Math.round(count))
  const totalCards = Math.max(1, ENTRY_CARDS + (cardCount - 1))
  const entryFraction = ENTRY_CARDS / totalCards
  const spanDeg = ((cardCount - 1) * 360) / cardCount
  const lapProgress = (1 - entryFraction) * (cardCount / Math.max(1, cardCount - 1))

  const span = 2 * ringRadius + Math.hypot(cardOpts.width, cardOpts.height)
  const baseScale =
    size.width > 0 && size.height > 0 && span > 0
      ? Math.max(0.01, Math.min(1, Math.min(size.width, size.height) / span))
      : 1

  const scrollLerp = clamp(0.16 - clamp(smoothing, 0, 10) * 0.012, 0.03, 0.16)
  const scrollPerCard = 400 - clamp(scrollSensitivity, 0, 10) * 32
  const scrollTotalPx = Math.max(1, scrollPerCard * totalCards)

  const hoverRadius = (100 + HOVER_REACH * 80) * baseScale
  const zoomScale = clamp(zoom, 0.5, 20) * baseScale
  const lift = ringRadius * zoomScale + zoomOffset

  const scene = useRef({
    cards: [],
    parallax: {
      currentX: 0,
      targetX: 0,
      currentY: 0,
      targetY: 0,
      currentZ: 0,
      targetZ: 0,
    },
    ring: { x: 0, y: 0, rotation: 0, scale: 1 },
    progressTarget: 0,
    progressCurrent: 0,
    entry: 0,
  })

  const frame = useRef({
    count: cardCount,
    ringRadius,
    baseScale,
    hover: false,
    hoverRadius,
    falloff: 1,
    push: 0,
    grow: 0,
    tilt: 0,
    twist: 0,
    scrollLerp,
    scrollTotalPx,
    entryFraction,
    lapProgress,
    spanDeg,
    zoomScale,
    lift,
  })
  frame.current = {
    count: cardCount,
    ringRadius,
    baseScale,
    hover: pointerFine && !isStatic,
    hoverRadius,
    falloff: Math.max(1, hoverRadius / 2),
    push: HOVER_STRENGTH * 10,
    grow: HOVER_STRENGTH * 0.06,
    tilt: HOVER_PARALLAX * 3,
    twist: HOVER_PARALLAX,
    scrollLerp,
    scrollTotalPx,
    entryFraction,
    lapProgress,
    spanDeg,
    zoomScale,
    lift,
  }

  useEffect(() => {
    const node = containerRef.current
    if (!node) return undefined
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect
      setSize({ width: rect.width, height: rect.height })
    })
    observer.observe(node)
    setSize({ width: node.clientWidth, height: node.clientHeight })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const query = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setPointerFine(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const node = containerRef.current
    let raf = 0
    let last = 0
    let inView = true

    const paint = () => {
      const config = frame.current
      const state = scene.current
      const weight = 1 - state.entry

      const stage = stageRef.current
      if (stage) {
        const { currentX, currentY, currentZ } = state.parallax
        stage.style.transform = `rotate(${currentZ * weight}deg) rotateX(${
          currentX * weight
        }deg) rotateY(${currentY * weight}deg)`
      }

      const ringNode = ringRef.current
      if (ringNode) {
        const { x, y, rotation, scale } = state.ring
        ringNode.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg) scale(${scale})`
      }

      for (let i = 0; i < state.cards.length; i += 1) {
        const cardNode = cardRefs.current[i]
        if (!cardNode) continue
        const item = state.cards[i]
        const x = config.ringRadius * Math.cos(item.angle) + item.currentX * weight
        const y = config.ringRadius * Math.sin(item.angle) + item.currentY * weight
        const spin = (item.angle * 180) / Math.PI + 90
        const twistY = item.currentRotation * weight
        const scale = 1 + (item.currentScale - 1) * weight
        cardNode.style.transform = `perspective(${CARD_PERSPECTIVE}px) translate3d(${x}px, ${y}px, 0) rotate(${spin}deg) rotateY(${twistY}deg) scale(${scale})`
      }
    }

    if (isStatic) {
      const config = frame.current
      const state = scene.current
      syncCards(state, config.count)
      state.ring.scale = config.baseScale
      paint()
      return undefined
    }

    const tick = (now) => {
      if (!inView) {
        raf = 0
        return
      }
      raf = requestAnimationFrame(tick)
      const dt = last ? Math.min(0.064, (now - last) / 1000) : 1 / 60
      last = now

      const config = frame.current
      const state = scene.current
      syncCards(state, config.count)

      const sk = 1 - Math.pow(1 - config.scrollLerp, dt * 60)
      state.progressCurrent += (state.progressTarget - state.progressCurrent) * sk

      const lapEnd = config.entryFraction + config.lapProgress
      if (state.progressCurrent >= lapEnd) {
        state.progressCurrent -= config.lapProgress
        state.progressTarget -= config.lapProgress
      }

      const progress = state.progressCurrent
      const entry = smoothstep(clamp(progress / config.entryFraction, 0, 1))
      const ride =
        config.entryFraction < 1
          ? Math.max(0, (progress - config.entryFraction) / (1 - config.entryFraction))
          : 0
      state.entry = entry

      const k = 1 - Math.pow(1 - HOVER_LERP, dt * 60)
      const p = state.parallax
      p.currentX += (p.targetX - p.currentX) * k
      p.currentY += (p.targetY - p.currentY) * k
      p.currentZ += (p.targetZ - p.currentZ) * k

      for (const item of state.cards) {
        item.currentRotation += (item.targetRotation - item.currentRotation) * k
        item.currentScale += (item.targetScale - item.currentScale) * k
        item.currentX += (item.targetX - item.currentX) * k
        item.currentY += (item.targetY - item.currentY) * k
      }

      state.ring.x = 0
      state.ring.scale = config.baseScale + (config.zoomScale - config.baseScale) * entry
      state.ring.y = config.lift * entry
      state.ring.rotation = -ride * config.spanDeg

      paint()
    }

    const io =
      node && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries[0]?.isIntersecting ?? true
              if (inView && !raf) {
                last = 0
                raf = requestAnimationFrame(tick)
              }
            },
            { rootMargin: '120px' }
          )
        : null
    if (io) io.observe(node)

    raf = requestAnimationFrame(tick)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (io) io.disconnect()
    }
  }, [isStatic])

  useEffect(() => {
    if (isStatic) return undefined
    const node = containerRef.current
    if (!node) return undefined
    const state = scene.current

    const advance = (deltaPx) => {
      state.progressTarget = Math.max(
        0,
        state.progressTarget + deltaPx / frame.current.scrollTotalPx
      )
    }

    const spent = (delta) => delta < 0 && state.progressTarget <= 0

    const onWheel = (event) => {
      let delta = event.deltaY
      if (event.deltaMode === 1) delta *= 16
      else if (event.deltaMode === 2) delta *= node.clientHeight || 800
      delta = clamp(delta, -WHEEL_CLAMP, WHEEL_CLAMP)
      if (spent(delta)) return
      event.preventDefault()
      advance(delta)
    }

    let touchY = null
    const onTouchStart = (event) => {
      touchY = event.touches[0]?.clientY ?? null
    }
    const onTouchMove = (event) => {
      const y = event.touches[0]?.clientY
      if (y == null || touchY == null) return
      const delta = clamp((touchY - y) * TOUCH_GAIN, -WHEEL_CLAMP, WHEEL_CLAMP)
      touchY = y
      if (spent(delta)) return
      if (event.cancelable) event.preventDefault()
      advance(delta)
    }
    const onTouchEnd = () => {
      touchY = null
    }

    node.addEventListener('wheel', onWheel, { passive: false })
    node.addEventListener('touchstart', onTouchStart, { passive: true })
    node.addEventListener('touchmove', onTouchMove, { passive: false })
    node.addEventListener('touchend', onTouchEnd, { passive: true })
    node.addEventListener('touchcancel', onTouchEnd, { passive: true })
    return () => {
      node.removeEventListener('wheel', onWheel)
      node.removeEventListener('touchstart', onTouchStart)
      node.removeEventListener('touchmove', onTouchMove)
      node.removeEventListener('touchend', onTouchEnd)
      node.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [isStatic])

  const handleMove = (event) => {
    const config = frame.current
    const state = scene.current
    if (!config.hover) return
    const node = containerRef.current
    if (!node) return

    const rect = node.getBoundingClientRect()
    const centreX = rect.width / 2
    const centreY = rect.height / 2
    const pointerX = event.clientX - rect.left
    const pointerY = event.clientY - rect.top
    const percentX = centreX ? (pointerX - centreX) / centreX : 0
    const percentY = centreY ? (pointerY - centreY) / centreY : 0

    state.parallax.targetY = percentX * config.tilt
    state.parallax.targetX = -percentY * config.tilt
    state.parallax.targetZ = (percentX + percentY) * config.twist

    for (const item of state.cards) {
      const cardX =
        centreX +
        config.baseScale * (config.ringRadius * Math.cos(item.angle) + item.currentX)
      const cardY =
        centreY +
        config.baseScale * (config.ringRadius * Math.sin(item.angle) + item.currentY)
      const distance = Math.hypot(pointerX - cardX, pointerY - cardY)

      if (distance < config.hoverRadius) {
        const force = Math.max(0, 1 - distance / config.falloff)
        const move = config.push * force
        item.targetRotation = 180 * force
        item.targetScale = 1 + config.grow * force
        item.targetX = move * Math.cos(item.angle)
        item.targetY = move * Math.sin(item.angle)
      } else {
        item.targetRotation = 0
        item.targetScale = 1
        item.targetX = 0
        item.targetY = 0
      }
    }
  }

  const handleLeave = () => {
    const state = scene.current
    for (const item of state.cards) {
      item.targetRotation = 0
      item.targetScale = 1
      item.targetX = 0
      item.targetY = 0
    }
    state.parallax.targetX = 0
    state.parallax.targetY = 0
    state.parallax.targetZ = 0
  }

  return (
    <div
      ref={containerRef}
      data-circular-gallery="true"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background,
        touchAction: 'manipulation',
        ...style,
      }}
    >
      <div
        ref={stageRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transformStyle: 'preserve-3d',
          perspective: `${STAGE_PERSPECTIVE}px`,
          willChange: 'transform',
        }}
      >
        <div
          ref={ringRef}
          style={{
            position: 'relative',
            width: 0,
            height: 0,
            transformOrigin: 'center',
            willChange: 'transform',
          }}
        >
          {Array.from({ length: cardCount }, (_, index) => {
            const src = source[index % source.length]
            return (
              <div
                key={index}
                ref={(node) => {
                  cardRefs.current[index] = node
                }}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  marginLeft: -cardOpts.width / 2,
                  marginTop: -cardOpts.height / 2,
                  width: cardOpts.width,
                  height: cardOpts.height,
                  borderRadius: cardOpts.radius,
                  overflow: 'hidden',
                  transformOrigin: 'center center',
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'visible',
                  willChange: 'transform',
                  boxShadow: '0 8px 20px -6px rgba(10, 42, 67, 0.25)',
                }}
              >
                {src ? (
                  <img
                    src={src}
                    alt=""
                    draggable={false}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      userSelect: 'none',
                      backfaceVisibility: 'hidden',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      background: placeholderFill(index),
                      backfaceVisibility: 'hidden',
                    }}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
