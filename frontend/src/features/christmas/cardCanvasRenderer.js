import { CHRISTMAS_FORMATS, CHRISTMAS_TEMPLATES, FONT_OPTIONS } from './christmasData'

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/)
  const lines = []
  let current = ''
  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawDecorationVector(ctx, type, scale, rotation, accentColor, secondaryColor, goldColor) {
  ctx.save()
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.scale(scale, scale)

  if (type === 'tree') {
    ctx.fillStyle = secondaryColor
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(0, -48 + i * 22)
      ctx.lineTo(-26 - i * 8, -12 + i * 22)
      ctx.lineTo(26 + i * 8, -12 + i * 22)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = '#7F4F24'
    ctx.fillRect(-7, 32, 14, 16)
    ctx.fillStyle = goldColor
    ctx.beginPath()
    ctx.arc(0, -52, 6, 0, Math.PI * 2)
    ctx.fill()
  } else if (type === 'snowflake') {
    ctx.strokeStyle = accentColor
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      ctx.save()
      ctx.rotate((i * Math.PI) / 3)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, -34)
      ctx.moveTo(0, -20)
      ctx.lineTo(-9, -28)
      ctx.moveTo(0, -20)
      ctx.lineTo(9, -28)
      ctx.stroke()
      ctx.restore()
    }
  } else if (type === 'star') {
    ctx.fillStyle = goldColor
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 34 : 15
      const a = (i * Math.PI) / 5 - Math.PI / 2
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    ctx.closePath()
    ctx.fill()
  } else if (type === 'ornament') {
    ctx.strokeStyle = goldColor
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, -38)
    ctx.lineTo(0, -24)
    ctx.stroke()
    ctx.fillStyle = accentColor
    ctx.beginPath()
    ctx.arc(0, 4, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = goldColor
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-22, 4)
    ctx.lineTo(22, 4)
    ctx.stroke()
  } else if (type === 'gift') {
    ctx.fillStyle = accentColor
    drawRoundedRect(ctx, -26, -18, 52, 44, 6)
    ctx.fill()
    ctx.fillStyle = goldColor
    ctx.fillRect(-5, -18, 10, 44)
    ctx.fillRect(-26, -2, 52, 10)
    ctx.beginPath()
    ctx.arc(-8, -22, 7, 0, Math.PI * 2)
    ctx.arc(8, -22, 7, 0, Math.PI * 2)
    ctx.fill()
  } else if (type === 'lights') {
    ctx.strokeStyle = secondaryColor
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(-90, -10)
    ctx.quadraticCurveTo(0, 18, 90, -10)
    ctx.stroke()
    const bulbColors = [accentColor, goldColor, secondaryColor, accentColor, goldColor]
    for (let i = 0; i < 5; i++) {
      const bx = -70 + i * 35
      const by = i === 2 ? 4 : i === 1 || i === 3 ? 1 : -4
      ctx.fillStyle = bulbColors[i]
      ctx.beginPath()
      ctx.arc(bx, by + 6, 7, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    // Crisp emoji vector fallback for bell, ribbon, santa, reindeer, snowman, candle
    const map = {
      bell: '🔔',
      ribbon: '🎀',
      santa: '🎅',
      reindeer: '🦌',
      snowman: '⛄',
      candle: '🕯️',
    }
    ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(map[type] || '✨', 0, 0)
  }

  ctx.restore()
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export async function renderCardToCanvas(canvas, state, snowFrame = null) {
  const fmt = CHRISTMAS_FORMATS[state.format] || CHRISTMAS_FORMATS.portrait
  const tpl = CHRISTMAS_TEMPLATES.find((t) => t.id === state.templateId) || CHRISTMAS_TEMPLATES[0]
  const fontObj = FONT_OPTIONS.find((f) => f.id === state.fontId) || FONT_OPTIONS[0]

  canvas.width = fmt.width
  canvas.height = fmt.height
  const ctx = canvas.getContext('2d')
  const W = fmt.width
  const H = fmt.height

  // 1. Background
  ctx.fillStyle = state.bgColor || tpl.bgColor
  ctx.fillRect(0, 0, W, H)

  // 2. Distinctive Template Frame Artwork
  const pad = Math.round(W * 0.045)
  ctx.save()
  if (tpl.layout === 'heirloom-frame' || tpl.layout === 'gold-atelier') {
    ctx.strokeStyle = tpl.goldColor
    ctx.lineWidth = 4
    drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 28)
    ctx.stroke()
    ctx.strokeStyle = tpl.accentColor
    ctx.lineWidth = 1.5
    drawRoundedRect(ctx, pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2, 20)
    ctx.stroke()
  } else if (tpl.layout === 'frost-arch') {
    ctx.fillStyle = 'rgba(255,255,255,0.68)'
    drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 36)
    ctx.fill()
    ctx.strokeStyle = tpl.goldColor
    ctx.lineWidth = 3
    ctx.stroke()
  } else if (tpl.layout === 'poster-typo') {
    ctx.fillStyle = tpl.accentColor
    ctx.fillRect(pad, pad, W - pad * 2, 14)
    ctx.fillRect(pad, H - pad - 14, W - pad * 2, 14)
  } else {
    ctx.strokeStyle = 'rgba(10,42,67,0.14)'
    ctx.lineWidth = 2
    drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 24)
    ctx.stroke()
  }
  ctx.restore()

  // 3. Optional Local User Photo (clipped cleanly with zoom & pan)
  if (state.photoUrl) {
    try {
      const img = await loadImage(state.photoUrl)
      const boxW = Math.round(W * 0.44)
      const boxH = Math.round(H * 0.25)
      const boxX = Math.round((W - boxW) / 2)
      const boxY = Math.round(H * 0.21)

      ctx.save()
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24)
      ctx.clip()

      const zoom = state.photoZoom || 1
      const scale = Math.max(boxW / img.width, boxH / img.height) * zoom
      const dw = img.width * scale
      const dh = img.height * scale
      const ox = boxX + (boxW - dw) / 2 + ((state.photoOffsetX || 0) * boxW) / 100
      const oy = boxY + (boxH - dh) / 2 + ((state.photoOffsetY || 0) * boxH) / 100
      ctx.drawImage(img, ox, oy, dw, dh)
      ctx.restore()

      ctx.save()
      ctx.strokeStyle = tpl.goldColor
      ctx.lineWidth = 3
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24)
      ctx.stroke()
      ctx.restore()
    } catch {
      // Ignore invalid local image silently
    }
  }

  // 4. Decorations in Z-order
  const unitScale = W / 1080
  for (const dec of state.decorations || []) {
    ctx.save()
    ctx.translate((dec.x / 100) * W, (dec.y / 100) * H)
    drawDecorationVector(
      ctx,
      dec.type,
      (dec.scale || 1) * unitScale * 1.45,
      dec.rotation || 0,
      tpl.accentColor,
      tpl.secondaryColor,
      tpl.goldColor
    )
    ctx.restore()
  }

  // 5. Animated Snowfall (when exporting animated clip)
  if (snowFrame !== null) {
    ctx.save()
    ctx.fillStyle = 'rgba(197, 155, 39, 0.35)'
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 97 + snowFrame * 3) % (W - 80)) + 40
      const sy = ((i * 131 + snowFrame * (5 + (i % 4))) % (H - 80)) + 40
      ctx.beginPath()
      ctx.arc(sx, sy, 3 + (i % 4), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // 6. Typography & Personalized Text
  const contentWidth = W - pad * 3.2
  const textAlign = state.textAlign || 'center'
  const textX = textAlign === 'left' ? pad * 1.6 : textAlign === 'right' ? W - pad * 1.6 : W / 2
  const hasPhoto = Boolean(state.photoUrl)
  let cursorY = hasPhoto ? Math.round(H * 0.51) : Math.round(H * 0.34)

  ctx.save()
  ctx.textAlign = textAlign
  ctx.fillStyle = tpl.accentColor
  ctx.font = `700 ${Math.round(24 * unitScale)}px "Outfit", sans-serif`
  if (state.recipientName?.trim()) {
    ctx.fillText(`FOR ${state.recipientName.trim().toUpperCase()}`, textX, cursorY)
    cursorY += Math.round(46 * unitScale)
  }

  const baseGreetingSize = Number(state.fontSize || 64) * unitScale
  ctx.fillStyle = state.textColor || tpl.textColor
  ctx.font = `700 ${Math.round(baseGreetingSize)}px ${fontObj.css}`
  const greetingLines = wrapText(ctx, state.mainGreeting || 'Merry Christmas', contentWidth)
  for (const line of greetingLines.slice(0, 3)) {
    ctx.fillText(line, textX, cursorY)
    cursorY += Math.round(baseGreetingSize * 1.12)
  }

  cursorY += Math.round(16 * unitScale)
  const msgSize = Math.max(22, Math.round(baseGreetingSize * 0.44))
  ctx.font = `400 ${msgSize}px "Inter", "Outfit", sans-serif`
  ctx.fillStyle = state.textColor || tpl.textColor
  const msgLines = wrapText(ctx, state.message || '', contentWidth)
  for (const line of msgLines.slice(0, 6)) {
    ctx.fillText(line, textX, cursorY)
    cursorY += Math.round(msgSize * 1.48)
  }

  if (state.senderName?.trim() || state.signature?.trim()) {
    cursorY += Math.round(24 * unitScale)
    ctx.font = `600 ${Math.round(28 * unitScale)}px ${fontObj.css}`
    ctx.fillStyle = tpl.accentColor
    const sigText = [state.signature?.trim(), state.senderName?.trim()].filter(Boolean).join(' ')
    ctx.fillText(sigText, textX, Math.min(H - pad * 2.1, cursorY))
  }
  ctx.restore()

  // 7. Subtle Brand Signature (never overpowers user creation)
  ctx.save()
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(10, 42, 67, 0.52)'
  ctx.font = `600 ${Math.round(18 * unitScale)}px "Inter", sans-serif`
  ctx.fillText('Created with AlgoForce Christmas Canvas', W / 2, H - pad - Math.round(16 * unitScale))
  ctx.restore()
}

export async function exportCardPng(state) {
  const canvas = document.createElement('canvas')
  await renderCardToCanvas(canvas, state)
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0)
  })
}

export async function exportAnimatedCardVideo(state) {
  if (typeof MediaRecorder === 'undefined') return null
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : null
  if (!mimeType) return null

  const canvas = document.createElement('canvas')
  const stream = canvas.captureStream(24)
  const recorder = new MediaRecorder(stream, { mimeType })
  const chunks = []
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }

  const donePromise = new Promise((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }))
  })

  recorder.start()
  for (let frame = 0; frame < 48; frame++) {
    await renderCardToCanvas(canvas, state, frame)
    await new Promise((r) => setTimeout(r, 40))
  }
  recorder.stop()
  return donePromise
}
