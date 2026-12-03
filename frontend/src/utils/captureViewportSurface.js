/**
 * Device capability detection and lightweight DOM-to-Canvas viewport snapper
 * designed to run inside a single 60fps frame (<5ms typical) with zero external libs.
 */

const MAX_CAPTURE_TIME_MS = 18

/**
 * Detects slow phones / bandwidth-constrained mobile devices where full physics shatter
 * should degrade cleanly to a static still-image transition.
 */
export function isSlowDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  if (conn) {
    if (conn.saveData) return true
    if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g' || conn.effectiveType === '3g') {
      return true
    }
  }

  const isTouchOrSmall =
    navigator.maxTouchPoints > 0 || window.matchMedia?.('(max-width: 768px)')?.matches

  if (isTouchOrSmall) {
    const cores = navigator.hardwareConcurrency
    const mem = navigator.deviceMemory
    if (typeof cores === 'number' && cores <= 4) return true
    if (typeof mem === 'number' && mem <= 3) return true
  }

  return false
}

/**
 * Returns the transition mode:
 * - 'reduced': honors prefers-reduced-motion with instant navigation (zero motion)
 * - 'still': slow phone fallback rendering a crisp static cracked-glass frame without animation
 * - 'shatter': full 60fps crystalline fracture + shard gravity reveal
 */
export function getGlassTransitionMode() {
  if (typeof window === 'undefined') return 'reduced'
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return 'reduced'
  if (isSlowDevice()) return 'still'
  return 'shatter'
}

function parseColorAlpha(color) {
  if (!color || color === 'transparent' || color === 'rgba(0, 0, 0, 0)') return 0
  const rgbaMatch = color.match(/rgba?\([^)]+,\s*([0-9.]+)\s*\)/)
  if (rgbaMatch) return parseFloat(rgbaMatch[1])
  return 1
}

function getBorderRadii(style, w, h) {
  const maxR = Math.min(w / 2, h / 2)
  return [
    Math.min(parseFloat(style.borderTopLeftRadius) || 0, maxR),
    Math.min(parseFloat(style.borderTopRightRadius) || 0, maxR),
    Math.min(parseFloat(style.borderBottomRightRadius) || 0, maxR),
    Math.min(parseFloat(style.borderBottomLeftRadius) || 0, maxR),
  ]
}

function traceRoundedRect(ctx, x, y, w, h, radii) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, radii)
    return
  }
  const [tl, tr, br, bl] = radii
  ctx.beginPath()
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + w - tr, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr)
  ctx.lineTo(x + w, y + h - br)
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h)
  ctx.lineTo(x + bl, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl)
  ctx.lineTo(x, y + tl)
  ctx.quadraticCurveTo(x, y, x + tl, y)
  ctx.closePath()
}

function extractRotation(transformStr) {
  if (!transformStr || transformStr === 'none') return 0
  try {
    const m = new DOMMatrix(transformStr)
    if (Math.abs(m.b) > 0.001 || Math.abs(m.c) > 0.001) {
      return Math.atan2(m.b, m.a)
    }
  } catch (_) {}
  return 0
}

function drawGradientOrSolidBg(ctx, style, x, y, w, h) {
  const bgImg = style.backgroundImage
  if (bgImg && bgImg.startsWith('linear-gradient')) {
    const colors = bgImg.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/g)
    if (colors && colors.length >= 2) {
      const grad = ctx.createLinearGradient(x, y, x, y + h)
      grad.addColorStop(0, colors[0])
      grad.addColorStop(1, colors[colors.length - 1])
      ctx.fillStyle = grad
      ctx.fill()
      return true
    }
  }
  const bgCol = style.backgroundColor
  if (parseColorAlpha(bgCol) > 0.005) {
    ctx.fillStyle = bgCol
    ctx.fill()
    return true
  }
  return false
}

function drawDotMatrixTexture(ctx, x, y, w, h) {
  ctx.save()
  ctx.fillStyle = 'rgba(10, 42, 67, 0.10)'
  const step = 22
  const startX = Math.floor(x / step) * step
  const startY = Math.floor(y / step) * step
  for (let py = startY; py < y + h; py += step) {
    for (let px = startX; px < x + w; px += step) {
      ctx.fillRect(px, py, 1.4, 1.4)
    }
  }
  ctx.restore()
}

function drawImageFitted(ctx, img, x, y, w, h, objectFit) {
  const nw = img.naturalWidth
  const nh = img.naturalHeight
  if (!nw || !nh) return

  let dx = x
  let dy = y
  let dw = w
  let dh = h

  if (objectFit === 'contain') {
    const scale = Math.min(w / nw, h / nh)
    dw = nw * scale
    dh = nh * scale
    dx = x + (w - dw) / 2
    dy = y + (h - dh) / 2
  } else if (objectFit === 'cover') {
    const scale = Math.max(w / nw, h / nh)
    const sw = w / scale
    const sh = h / scale
    const sx = (nw - sw) / 2
    const sy = (nh - sh) / 2
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
    return
  }

  ctx.drawImage(img, dx, dy, dw, dh)
}

function drawInlineSvg(ctx, svgEl, rect, parentStyle) {
  const vbAttr = svgEl.getAttribute('viewBox')
  let vbX = 0
  let vbY = 0
  let vbW = rect.width || 24
  let vbH = rect.height || 24
  if (vbAttr) {
    const parts = vbAttr.trim().split(/[\s,]+/).map(Number)
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      ;[vbX, vbY, vbW, vbH] = parts
    }
  }

  const svgStyle = window.getComputedStyle(svgEl)
  const strokeColor = svgStyle.stroke && svgStyle.stroke !== 'none' ? svgStyle.stroke : parentStyle.color
  const fillColor = svgStyle.fill && svgStyle.fill !== 'none' ? svgStyle.fill : 'none'
  const strokeWidth = parseFloat(svgEl.getAttribute('stroke-width') || svgStyle.strokeWidth) || 2

  ctx.save()
  ctx.translate(rect.left, rect.top)
  ctx.scale(rect.width / vbW, rect.height / vbH)
  ctx.translate(-vbX, -vbY)
  ctx.strokeStyle = strokeColor
  ctx.fillStyle = fillColor
  ctx.lineWidth = strokeWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const shapes = svgEl.querySelectorAll('path, circle, rect, line, polyline, polygon')
  for (let i = 0; i < shapes.length; i += 1) {
    const shape = shapes[i]
    const tag = shape.tagName.toLowerCase()
    const path = new Path2D()
    if (tag === 'path') {
      const d = shape.getAttribute('d')
      if (!d) continue
      const p2d = new Path2D(d)
      if (fillColor !== 'none') ctx.fill(p2d)
      if (strokeColor !== 'none') ctx.stroke(p2d)
      continue
    } else if (tag === 'circle') {
      const cx = parseFloat(shape.getAttribute('cx') || 0)
      const cy = parseFloat(shape.getAttribute('cy') || 0)
      const r = parseFloat(shape.getAttribute('r') || 0)
      path.arc(cx, cy, r, 0, Math.PI * 2)
    } else if (tag === 'rect') {
      const rx = parseFloat(shape.getAttribute('x') || 0)
      const ry = parseFloat(shape.getAttribute('y') || 0)
      const rw = parseFloat(shape.getAttribute('width') || 0)
      const rh = parseFloat(shape.getAttribute('height') || 0)
      path.rect(rx, ry, rw, rh)
    } else if (tag === 'line') {
      path.moveTo(parseFloat(shape.getAttribute('x1') || 0), parseFloat(shape.getAttribute('y1') || 0))
      path.lineTo(parseFloat(shape.getAttribute('x2') || 0), parseFloat(shape.getAttribute('y2') || 0))
    } else if (tag === 'polyline' || tag === 'polygon') {
      const pts = (shape.getAttribute('points') || '').trim().split(/\s+/)
      pts.forEach((pt, idx) => {
        const [px, py] = pt.split(',').map(Number)
        if (Number.isNaN(px) || Number.isNaN(py)) return
        if (idx === 0) path.moveTo(px, py)
        else path.lineTo(px, py)
      })
      if (tag === 'polygon') path.closePath()
    }
    if (fillColor !== 'none') ctx.fill(path)
    if (strokeColor !== 'none') ctx.stroke(path)
  }

  ctx.restore()
}

/**
 * Renders the currently visible viewport DOM into an offscreen HTML5 Canvas within a tight frame budget.
 */
export function captureViewportSurface(vw, vh, dpr = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(vw * dpr))
  canvas.height = Math.max(1, Math.round(vh * dpr))
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.scale(dpr, dpr)

  // Paint root backdrop matching the active route's light or dark canvas
  const shell = document.getElementById('main-content')?.parentElement
  const rootBg = shell
    ? window.getComputedStyle(shell).backgroundColor
    : window.getComputedStyle(document.body).backgroundColor
  ctx.fillStyle = parseColorAlpha(rootBg) > 0.1 ? rootBg : '#f8f9fb'
  ctx.fillRect(0, 0, vw, vh)

  const startTime = performance.now()
  const range = document.createRange()

  function paintTextNodes(el, parentStyle, angle) {
    for (let i = 0; i < el.childNodes.length; i += 1) {
      const child = el.childNodes[i]
      if (child.nodeType !== Node.TEXT_NODE) continue
      const raw = child.textContent
      if (!raw || !raw.trim()) continue

      range.selectNodeContents(child)
      const rects = range.getClientRects()
      if (!rects || rects.length === 0) continue

      const fontSize = parentStyle.fontSize || '14px'
      const fontWeight = parentStyle.fontWeight || '400'
      const fontStyle = parentStyle.fontStyle || 'normal'
      const fontFamily = parentStyle.fontFamily || 'Inter, sans-serif'
      const color = parentStyle.color || '#0A2A43'
      const fontSizePx = parseFloat(fontSize) || 14

      ctx.save()
      ctx.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`
      ctx.fillStyle = color
      ctx.textBaseline = 'top'
      if ('letterSpacing' in ctx && parentStyle.letterSpacing && parentStyle.letterSpacing !== 'normal') {
        ctx.letterSpacing = parentStyle.letterSpacing
      }

      const trimmed = raw.replace(/\s+/g, ' ')
      if (rects.length === 1) {
        const r = rects[0]
        if (r.bottom >= -4 && r.top <= vh + 4 && r.right >= -4 && r.left <= vw + 4) {
          if (Math.abs(angle) > 0.002) {
            ctx.translate(r.left + r.width / 2, r.top + r.height / 2)
            ctx.rotate(angle)
            ctx.fillText(trimmed.trim(), -r.width / 2, -fontSizePx * 0.52)
          } else {
            ctx.fillText(trimmed.trim(), r.left, r.top + Math.max(0, (r.height - fontSizePx) * 0.42))
          }
        }
      } else {
        // Multi-line text node: walk word boundaries across client rects
        const visibleRects = []
        for (let rIdx = 0; rIdx < rects.length; rIdx += 1) {
          const r = rects[rIdx]
          if (r.width >= 1 && r.bottom >= -4 && r.top <= vh + 4) {
            visibleRects.push(r)
          }
        }
        const words = trimmed.trim().split(' ')
        let wordIdx = 0
        for (let rIdx = 0; rIdx < visibleRects.length && wordIdx < words.length; rIdx += 1) {
          const r = visibleRects[rIdx]
          let line = words[wordIdx]
          wordIdx += 1
          const isLastRect = rIdx === visibleRects.length - 1
          while (wordIdx < words.length) {
            const candidate = `${line} ${words[wordIdx]}`
            if (isLastRect || ctx.measureText(candidate).width <= r.width + 6) {
              line = candidate
              wordIdx += 1
            } else {
              break
            }
          }
          if (Math.abs(angle) > 0.002) {
            ctx.save()
            ctx.translate(r.left + r.width / 2, r.top + r.height / 2)
            ctx.rotate(angle)
            ctx.fillText(line, -r.width / 2, -fontSizePx * 0.52)
            ctx.restore()
          } else {
            ctx.fillText(line, r.left, r.top + Math.max(0, (r.height - fontSizePx) * 0.42))
          }
        }
      }

      ctx.restore()
    }
  }

  function paintNode(el, inheritedAngle = 0) {
    if (performance.now() - startTime > MAX_CAPTURE_TIME_MS) return
    if (el.nodeType !== Node.ELEMENT_NODE) return

    const tag = el.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'link') return
    if (el.hasAttribute('data-glass-shatter-ignore')) return

    const style = window.getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') return
    const opacity = parseFloat(style.opacity)
    if (opacity <= 0.004) return

    const rect = el.getBoundingClientRect()
    const clipsSelf = style.overflow === 'hidden' || style.overflow === 'clip' || style.overflowX === 'hidden'
    const hasSize = rect.width > 0 && rect.height > 0

    // Zero-size wrappers containing fixed/absolute children (Navigation, floating Hero cards)
    // still hold visible descendants unless they clip their own bounds.
    if (clipsSelf && !hasSize) return
    if (hasSize && (rect.bottom < -24 || rect.top > vh + 24 || rect.right < -24 || rect.left > vw + 24)) {
      return
    }

    const ownAngle = extractRotation(style.transform)
    const totalAngle = ownAngle || inheritedAngle

    ctx.save()
    if (opacity < 0.999) {
      ctx.globalAlpha = ctx.globalAlpha * opacity
    }

    // Card / box coordinates adjusted if element carries CSS rotation
    let boxX = rect.left
    let boxY = rect.top
    let boxW = rect.width
    let boxH = rect.height
    const boxCx = rect.left + rect.width / 2
    const boxCy = rect.top + rect.height / 2

    if (Math.abs(ownAngle) > 0.002 && el.offsetWidth > 0 && el.offsetHeight > 0) {
      boxW = el.offsetWidth
      boxH = el.offsetHeight
      boxX = -boxW / 2
      boxY = -boxH / 2
    }

    const radii = getBorderRadii(style, boxW, boxH)
    const hasBorder = parseFloat(style.borderTopWidth) > 0 && parseColorAlpha(style.borderTopColor) > 0.005
    const hasBg =
      parseColorAlpha(style.backgroundColor) > 0.005 ||
      (style.backgroundImage && style.backgroundImage !== 'none')

    // Paint box decoration (rotated around center when rotated)
    if (hasBg || hasBorder || el.classList.contains('saas-dot-matrix')) {
      ctx.save()
      if (Math.abs(ownAngle) > 0.002) {
        ctx.translate(boxCx, boxCy)
        ctx.rotate(ownAngle)
      }
      traceRoundedRect(ctx, boxX, boxY, boxW, boxH, radii)
      if (el.classList.contains('saas-canvas')) {
        const g = ctx.createRadialGradient(
          boxX + boxW * 0.5,
          boxY + boxH * 0.42,
          Math.max(1, boxW * 0.05),
          boxX + boxW * 0.5,
          boxY + boxH * 0.5,
          Math.max(2, Math.max(boxW, boxH) * 0.65)
        )
        g.addColorStop(0, 'rgba(255, 255, 255, 0.96)')
        g.addColorStop(0.56, 'rgba(248, 250, 252, 0.72)')
        g.addColorStop(1, 'rgba(241, 245, 249, 0.92)')
        ctx.fillStyle = g
        ctx.fill()
      } else if (el.classList.contains('saas-center-halo')) {
        const g = ctx.createRadialGradient(
          boxX + boxW * 0.5,
          boxY + boxH * 0.46,
          10,
          boxX + boxW * 0.5,
          boxY + boxH * 0.46,
          Math.max(12, Math.max(boxW, boxH) * 0.36)
        )
        g.addColorStop(0, 'rgba(255, 255, 255, 0.94)')
        g.addColorStop(0.6, 'rgba(255, 255, 255, 0.55)')
        g.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = g
        ctx.fill()
      } else if (hasBg) {
        drawGradientOrSolidBg(ctx, style, boxX, boxY, boxW, boxH)
      }

      if (el.classList.contains('saas-dot-matrix')) {
        drawDotMatrixTexture(ctx, Math.max(0, boxX), Math.max(0, boxY), Math.min(vw, boxW), Math.min(vh, boxH))
      }

      if (hasBorder) {
        ctx.strokeStyle = style.borderTopColor
        ctx.lineWidth = Math.max(1, parseFloat(style.borderTopWidth) || 1)
        ctx.stroke()
      }
      ctx.restore()
    }

    // Apply overflow clipping for descendants (e.g. Hero canvas cropping edge watermarks)
    if (clipsSelf) {
      if (Math.abs(ownAngle) > 0.002) {
        ctx.save()
        ctx.translate(boxCx, boxCy)
        ctx.rotate(ownAngle)
        traceRoundedRect(ctx, boxX, boxY, boxW, boxH, radii)
        ctx.restore()
        ctx.clip()
      } else {
        traceRoundedRect(ctx, rect.left, rect.top, rect.width, rect.height, radii)
        ctx.clip()
      }
    }

    // Paint leaf media / vector graphics / text
    if (tag === 'img') {
      if (el.complete && el.naturalWidth > 0) {
        ctx.save()
        if (style.filter && style.filter !== 'none') {
          ctx.filter = style.filter
        }
        if (Math.abs(totalAngle) > 0.002 && el.offsetWidth > 0 && el.offsetHeight > 0) {
          ctx.translate(boxCx, boxCy)
          ctx.rotate(totalAngle)
          drawImageFitted(ctx, el, -el.offsetWidth / 2, -el.offsetHeight / 2, el.offsetWidth, el.offsetHeight, style.objectFit)
        } else {
          drawImageFitted(ctx, el, rect.left, rect.top, rect.width, rect.height, style.objectFit)
        }
        ctx.restore()
      }
      ctx.restore()
      return
    }

    if (tag === 'video' && el.readyState >= 2) {
      try {
        ctx.drawImage(el, rect.left, rect.top, rect.width, rect.height)
      } catch (_) {}
      ctx.restore()
      return
    }

    if (tag === 'svg') {
      drawInlineSvg(ctx, el, rect, style)
      ctx.restore()
      return
    }

    // Paint text nodes directly owned by this element, then recurse
    if (el.childNodes.length > 0) {
      paintTextNodes(el, style, totalAngle)
    }

    for (let i = 0; i < el.children.length; i += 1) {
      paintNode(el.children[i], totalAngle)
    }

    ctx.restore()
  }

  const roots = Array.from(document.querySelectorAll('[data-shatter-root]')).sort((a, b) => {
    const order = { main: 0, nav: 1 }
    return (order[a.dataset.shatterRoot] ?? 0) - (order[b.dataset.shatterRoot] ?? 0)
  })
  if (roots.length > 0) {
    for (let i = 0; i < roots.length; i += 1) {
      paintNode(roots[i], 0)
    }
  } else {
    const main = document.getElementById('main-content')
    if (main) paintNode(main, 0)
  }

  return canvas
}
