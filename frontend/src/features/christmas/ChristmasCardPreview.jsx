import { useRef } from 'react'
import { ArrowDown, ArrowUp, RotateCw, Trash2 } from 'lucide-react'
import {
  CHRISTMAS_FORMATS,
  CHRISTMAS_TEMPLATES,
  DECORATION_LIBRARY,
  FONT_OPTIONS,
} from './christmasData'

export default function ChristmasCardPreview({
  state,
  selectedDecId,
  onSelectDec,
  onUpdateDec,
  onDeleteDec,
  onMoveDecLayer,
  interactive = true,
}) {
  const containerRef = useRef(null)
  const fmt = CHRISTMAS_FORMATS[state.format] || CHRISTMAS_FORMATS.portrait
  const tpl = CHRISTMAS_TEMPLATES.find((t) => t.id === state.templateId) || CHRISTMAS_TEMPLATES[0]
  const fontObj = FONT_OPTIONS.find((f) => f.id === state.fontId) || FONT_OPTIONS[0]

  const handlePointerDown = (e, dec) => {
    if (!interactive || !containerRef.current) return
    e.stopPropagation()
    onSelectDec?.(dec.id)

    const rect = containerRef.current.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const origX = dec.x
    const origY = dec.y

    const onMove = (moveEvent) => {
      const dx = ((moveEvent.clientX - startX) / rect.width) * 100
      const dy = ((moveEvent.clientY - startY) / rect.height) * 100
      onUpdateDec?.(dec.id, {
        x: Math.max(6, Math.min(94, Math.round(origX + dx))),
        y: Math.max(6, Math.min(94, Math.round(origY + dy))),
      })
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const selectedDec = (state.decorations || []).find((d) => d.id === selectedDecId)
  const hasPhoto = Boolean(state.photoUrl)
  const alignClass =
    state.textAlign === 'left'
      ? 'text-left items-start'
      : state.textAlign === 'right'
        ? 'text-right items-end'
        : 'text-center items-center'

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        onClick={() => interactive && onSelectDec?.(null)}
        style={{
          backgroundColor: state.bgColor || tpl.bgColor,
          color: state.textColor || tpl.textColor,
          fontFamily: fontObj.css,
        }}
        className={`relative w-full mx-auto overflow-hidden rounded-2xl shadow-[0_20px_50px_-14px_rgba(27,67,50,0.22)] border border-stone-200 select-none transition-all duration-300 ${
          fmt.aspectClass
        } ${state.format === 'landscape' ? 'max-w-[540px]' : state.format === 'story' ? 'max-w-[320px]' : 'max-w-[400px]'}`}
      >
        {/* Distinctive Template Frame */}
        {tpl.layout === 'heirloom-frame' || tpl.layout === 'gold-atelier' ? (
          <>
            <div
              style={{ borderColor: tpl.goldColor }}
              className="absolute inset-3 sm:inset-4 rounded-2xl border-2 pointer-events-none"
            />
            <div
              style={{ borderColor: tpl.accentColor }}
              className="absolute inset-5 sm:inset-6 rounded-xl border opacity-45 pointer-events-none"
            />
          </>
        ) : tpl.layout === 'frost-arch' ? (
          <div
            style={{ borderColor: tpl.goldColor }}
            className="absolute inset-3 sm:inset-4 rounded-3xl bg-white/60 border-2 pointer-events-none"
          />
        ) : tpl.layout === 'poster-typo' ? (
          <>
            <div style={{ backgroundColor: tpl.accentColor }} className="absolute top-3 left-4 right-4 h-1.5 rounded-full pointer-events-none" />
            <div style={{ backgroundColor: tpl.accentColor }} className="absolute bottom-3 left-4 right-4 h-1.5 rounded-full pointer-events-none" />
          </>
        ) : (
          <div className="absolute inset-3 sm:inset-4 rounded-2xl border border-stone-900/10 pointer-events-none" />
        )}

        {/* Draggable Decorations */}
        {(state.decorations || []).map((dec) => {
          const item = DECORATION_LIBRARY.find((d) => d.type === dec.type)
          const isSelected = interactive && selectedDecId === dec.id
          return (
            <div
              key={dec.id}
              onPointerDown={(e) => handlePointerDown(e, dec)}
              style={{
                left: `${dec.x}%`,
                top: `${dec.y}%`,
                transform: `translate(-50%, -50%) scale(${dec.scale || 1}) rotate(${dec.rotation || 0}deg)`,
              }}
              className={`absolute z-20 ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${
                isSelected ? 'ring-2 ring-[#9E2A2B] ring-offset-2 rounded-lg bg-white/50' : ''
              }`}
              title={interactive ? 'Drag to reposition' : undefined}
            >
              <span className="text-2xl sm:text-3xl leading-none block drop-shadow-xs">
                {item?.emoji || '✨'}
              </span>
            </div>
          )
        })}

        {/* Card Content */}
        <div className={`relative z-10 h-full w-full flex flex-col justify-center px-7 sm:px-10 py-8 ${alignClass}`}>
          {hasPhoto && (
            <div
              style={{ borderColor: tpl.goldColor }}
              className="w-36 h-24 sm:w-44 sm:h-28 rounded-2xl overflow-hidden border-2 mb-3 bg-white/80 shadow-xs flex-shrink-0"
            >
              <img
                src={state.photoUrl}
                alt="Personal holiday upload"
                style={{
                  transform: `scale(${state.photoZoom || 1}) translate(${state.photoOffsetX || 0}%, ${state.photoOffsetY || 0}%)`,
                }}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {state.recipientName?.trim() && (
            <p
              style={{ color: tpl.accentColor }}
              className="text-[10px] sm:text-xs font-sans font-bold uppercase tracking-[0.18em] mb-1.5"
            >
              For {state.recipientName.trim()}
            </p>
          )}

          <h3
            style={{
              fontSize: `${Math.max(20, Math.min(44, Math.round((state.fontSize || 64) * 0.48)))}px`,
            }}
            className="font-bold leading-tight mb-2.5 break-words max-w-full"
          >
            {state.mainGreeting || 'Merry Christmas'}
          </h3>

          <p className="text-xs sm:text-sm font-sans leading-relaxed opacity-90 max-w-xs break-words whitespace-pre-line">
            {state.message}
          </p>

          {(state.senderName?.trim() || state.signature?.trim()) && (
            <p style={{ color: tpl.accentColor }} className="mt-3 text-xs sm:text-sm font-semibold">
              {[state.signature?.trim(), state.senderName?.trim()].filter(Boolean).join(' ')}
            </p>
          )}
        </div>

        {/* Subtle Brand Attribution */}
        <div className="absolute bottom-3.5 left-0 right-0 text-center pointer-events-none z-10">
          <span className="text-[9px] font-sans font-semibold tracking-wide text-[#0A2A43]/55">
            Created with AlgoForce Christmas Canvas
          </span>
        </div>
      </div>

      {/* Selected Decoration Controls */}
      {interactive && selectedDec && (
        <div className="flex flex-wrap items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-stone-200 text-xs shadow-xs">
          <span className="font-semibold text-[#1B4332] mr-1">Decoration:</span>
          <button
            type="button"
            onClick={() => onUpdateDec?.(selectedDec.id, { scale: Math.min(2, Number(((selectedDec.scale || 1) + 0.15).toFixed(2))) })}
            className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 font-semibold"
          >
            + Size
          </button>
          <button
            type="button"
            onClick={() => onUpdateDec?.(selectedDec.id, { scale: Math.max(0.5, Number(((selectedDec.scale || 1) - 0.15).toFixed(2))) })}
            className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 font-semibold"
          >
            - Size
          </button>
          <button
            type="button"
            onClick={() => onUpdateDec?.(selectedDec.id, { rotation: ((selectedDec.rotation || 0) + 15) % 360 })}
            className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 font-semibold inline-flex items-center gap-1"
          >
            <RotateCw size={12} /> Rotate
          </button>
          <button
            type="button"
            onClick={() => onMoveDecLayer?.(selectedDec.id, 'up')}
            className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200"
            title="Bring Forward"
          >
            <ArrowUp size={12} />
          </button>
          <button
            type="button"
            onClick={() => onMoveDecLayer?.(selectedDec.id, 'down')}
            className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200"
            title="Send Backward"
          >
            <ArrowDown size={12} />
          </button>
          <button
            type="button"
            onClick={() => onDeleteDec?.(selectedDec.id)}
            className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold inline-flex items-center gap-1"
          >
            <Trash2 size={12} /> Remove
          </button>
        </div>
      )}
    </div>
  )
}
