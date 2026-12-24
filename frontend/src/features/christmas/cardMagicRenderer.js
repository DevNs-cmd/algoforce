import {
  MAGIC_CHARACTERS,
  MAGIC_DECORATIONS,
  MAGIC_FORMATS,
  selectAutoComposition,
} from './christmasMagicData'

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * Strips pure-white studio background from generated .jpg 3D assets cleanly
 * so characters and objects sit naturally on any festive card background.
 */
function stripWhiteStudioBg(img) {
  const off = document.createElement('canvas')
  off.width = img.width
  off.height = img.height
  const octx = off.getContext('2d')
  octx.drawImage(img, 0, 0)
  const imgData = octx.getImageData(0, 0, off.width, off.height)
  const d = imgData.data
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]
    const g = d[i + 1]
    const b = d[i + 2]
    if (r > 240 && g > 240 && b > 240) {
      d[i + 3] = 0
    } else if (r > 224 && g > 224 && b > 224) {
      const avg = (r + g + b) / 3
      d[i + 3] = Math.max(0, Math.min(255, Math.round((245 - avg) * 12)))
    }
  }
  octx.putImageData(imgData, 0, 0)
  return off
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

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/)
  const lines = []
  let current = ''
  for (const w of words) {
    const test = current ? `${current} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = w
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

export async function renderMagicCardToCanvas(canvas, {
  selectedCharacters = ['santa'],
  selectedDecorations = ['tree', 'gift'],
  senderName = '',
  recipientName = '',
  message = '',
  format = 'story',
  compositionOverride = null,
}) {
  const fmt = MAGIC_FORMATS[format] || MAGIC_FORMATS.story
  const comp = compositionOverride || selectAutoComposition(selectedCharacters, selectedDecorations)
  const W = fmt.width
  const H = fmt.height
  canvas.width = W
  canvas.height = H

  const ctx = canvas.getContext('2d')

  // 1. Festive Background
  ctx.fillStyle = comp.bgColor
  ctx.fillRect(0, 0, W, H)

  // Optional 3D Snowy Village top/backdrop strip
  if (comp.useVillageHeader) {
    try {
      const village = await loadImage('/christmas/village-scene.jpg')
      ctx.save()
      ctx.globalAlpha = comp.id === 'magical-night' ? 0.28 : 0.22
      const scale = Math.max(W / village.width, (H * 0.48) / village.height)
      const dw = village.width * scale
      const dh = village.height * scale
      ctx.drawImage(village, (W - dw) / 2, 0, dw, dh)
      ctx.restore()
    } catch {
      // Ignore gracefully
    }
  }

  // 2. Refined Gold & Forest Border
  const pad = Math.round(W * 0.048)
  ctx.save()
  ctx.strokeStyle = comp.goldColor
  ctx.lineWidth = 4
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 36)
  ctx.stroke()
  ctx.strokeStyle = comp.accentColor
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 1.5
  drawRoundedRect(ctx, pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2, 26)
  ctx.stroke()
  ctx.restore()

  // Subtle golden snowfall dots
  ctx.save()
  ctx.fillStyle = comp.goldColor
  for (let i = 0; i < 24; i++) {
    ctx.globalAlpha = 0.22 + (i % 3) * 0.1
    const sx = ((i * 137) % (W - pad * 3)) + pad * 1.5
    const sy = ((i * 193) % (H - pad * 3)) + pad * 1.5
    ctx.beginPath()
    ctx.arc(sx, sy, 3 + (i % 4), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // 3. Draw Selected Decorations at Top Corners (never overlapping text)
  const decAssets = selectedDecorations
    .slice(0, 3)
    .map((id) => MAGIC_DECORATIONS.find((d) => d.id === id))
    .filter(Boolean)

  const decPositions =
    decAssets.length === 1
      ? [{ x: W / 2, y: Math.round(H * 0.13) }]
      : decAssets.length === 2
        ? [
            { x: Math.round(W * 0.18), y: Math.round(H * 0.13) },
            { x: Math.round(W * 0.82), y: Math.round(H * 0.13) },
          ]
        : [
            { x: Math.round(W * 0.17), y: Math.round(H * 0.13) },
            { x: W / 2, y: Math.round(H * 0.115) },
            { x: Math.round(W * 0.83), y: Math.round(H * 0.13) },
          ]

  const decSize = format === 'story' ? 160 : 126
  for (let i = 0; i < decAssets.length; i++) {
    try {
      const img = await loadImage(decAssets[i].image)
      const source = decAssets[i].hasWhiteBackdrop ? stripWhiteStudioBg(img) : img
      const pos = decPositions[i]
      ctx.drawImage(source, pos.x - decSize / 2, pos.y - decSize / 2, decSize, decSize)
    } catch {
      // Skip broken asset safely
    }
  }

  // 4. Typography Block (Centered Safe Zone)
  const textStartY = format === 'story' ? Math.round(H * 0.27) : Math.round(H * 0.27)
  let cursorY = textStartY
  const contentWidth = W - pad * 3.4

  ctx.save()
  ctx.textAlign = 'center'

  ctx.fillStyle = comp.accentColor
  ctx.font = `800 ${format === 'story' ? 58 : 48}px "Outfit", sans-serif`
  ctx.fillText('MERRY CHRISTMAS!', W / 2, cursorY)
  cursorY += format === 'story' ? 70 : 54

  const toLabel = `To ${recipientName.trim() || 'Someone Special'},`
  ctx.fillStyle = comp.goldColor
  ctx.font = `600 ${format === 'story' ? 36 : 30}px Georgia, serif`
  ctx.fillText(toLabel, W / 2, cursorY)
  cursorY += format === 'story' ? 68 : 50

  ctx.fillStyle = comp.textColor
  ctx.font = `400 ${format === 'story' ? 36 : 28}px "Inter", "Outfit", sans-serif`
  const lines = wrapText(ctx, `"${message.trim()}"`, contentWidth)
  for (const line of lines.slice(0, 5)) {
    ctx.fillText(line, W / 2, cursorY)
    cursorY += format === 'story' ? 52 : 40
  }

  cursorY += format === 'story' ? 28 : 16
  ctx.fillStyle = comp.accentColor
  ctx.font = `600 ${format === 'story' ? 30 : 24}px Georgia, serif`
  ctx.fillText('With warm wishes,', W / 2, cursorY)
  cursorY += format === 'story' ? 42 : 34
  ctx.fillStyle = comp.textColor
  ctx.font = `700 ${format === 'story' ? 36 : 28}px "Outfit", sans-serif`
  ctx.fillText(senderName.trim() || 'A Friend', W / 2, cursorY)
  ctx.restore()

  // 5. Selected 3D Characters Stage (Bottom Safe Zone — zero text overlap)
  const charAssets = selectedCharacters
    .slice(0, 3)
    .map((id) => MAGIC_CHARACTERS.find((c) => c.id === id))
    .filter(Boolean)

  const charY = format === 'story' ? Math.round(H * 0.77) : Math.round(H * 0.76)
  const charSize =
    charAssets.length === 1
      ? format === 'story'
        ? 440
        : 270
      : charAssets.length === 2
        ? format === 'story'
          ? 340
          : 220
        : format === 'story'
          ? 275
          : 185

  const charXList =
    charAssets.length === 1
      ? [W / 2]
      : charAssets.length === 2
        ? [Math.round(W * 0.33), Math.round(W * 0.67)]
        : [Math.round(W * 0.23), W / 2, Math.round(W * 0.77)]

  for (let i = 0; i < charAssets.length; i++) {
    try {
      const img = await loadImage(charAssets[i].image)
      const source = charAssets[i].hasWhiteBackdrop ? stripWhiteStudioBg(img) : img
      ctx.drawImage(source, charXList[i] - charSize / 2, charY - charSize / 2, charSize, charSize)
    } catch {
      // Skip safely
    }
  }

  // 6. Subtle AlgoForce Signature at Bottom
  ctx.save()
  ctx.textAlign = 'center'
  ctx.fillStyle = comp.id === 'magical-night' ? 'rgba(255,253,248,0.68)' : 'rgba(10,42,67,0.58)'
  ctx.font = `600 ${format === 'story' ? 22 : 18}px "Inter", sans-serif`
  ctx.fillText('Created with AlgoForce Christmas Magic', W / 2, H - pad - 18)
  ctx.restore()
}

export async function exportMagicCardPng(config) {
  const canvas = document.createElement('canvas')
  await renderMagicCardToCanvas(canvas, config)
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0)
  })
}
