import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  CheckCircle2,
  Copy,
  Download,
  Film,
  ImagePlus,
  MessageSquareHeart,
  Palette,
  Redo2,
  Share2,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Wand2,
} from 'lucide-react'
import {
  CHRISTMAS_FORMATS,
  CHRISTMAS_TEMPLATES,
  DECORATION_LIBRARY,
  FONT_OPTIONS,
  MESSAGE_MOODS,
} from '../features/christmas/christmasData'
import { trackChristmasEvent } from '../features/christmas/christmasAnalytics'
import {
  exportAnimatedCardVideo,
  exportCardPng,
} from '../features/christmas/cardCanvasRenderer'
import SnowfallOverlay from '../features/christmas/SnowfallOverlay'
import ChristmasCardPreview from '../features/christmas/ChristmasCardPreview'
import ChristmasGallery from '../features/christmas/ChristmasGallery'

const INITIAL_TEMPLATE = CHRISTMAS_TEMPLATES[0]

const INITIAL_STATE = {
  templateId: INITIAL_TEMPLATE.id,
  format: 'portrait',
  senderName: '',
  recipientName: '',
  mainGreeting: INITIAL_TEMPLATE.defaultGreeting,
  message:
    'Christmas is more than a celebration. It’s about the people, memories and little moments that make life special.',
  signature: 'With warmth,',
  fontId: INITIAL_TEMPLATE.fontId,
  fontSize: 62,
  textColor: INITIAL_TEMPLATE.textColor,
  textAlign: 'center',
  bgColor: INITIAL_TEMPLATE.bgColor,
  decorations: INITIAL_TEMPLATE.defaultDecorations,
  photoUrl: null,
  photoZoom: 1,
  photoOffsetX: 0,
  photoOffsetY: 0,
}

export default function ChristmasCanvas() {
  const [cardState, setCardState] = useState(INITIAL_STATE)
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [activeToolTab, setActiveToolTab] = useState('templates') // templates | text | decorations | photo | suggestions
  const [selectedDecId, setSelectedDecId] = useState(null)
  const [selectedMood, setSelectedMood] = useState(MESSAGE_MOODS[0].mood)
  const [editorStarted, setEditorStarted] = useState(false)

  // Export & Reveal states
  const [exportingPng, setExportingPng] = useState(false)
  const [exportingVideo, setExportingVideo] = useState(false)
  const [revealOpen, setRevealOpen] = useState(false)
  const [shareNote, setShareNote] = useState('')
  const editorRef = useRef(null)
  const designsRef = useRef(null)

  useEffect(() => {
    trackChristmasEvent('page_visit')
  }, [])

  const pushState = (updater) => {
    if (!editorStarted) {
      setEditorStarted(true)
      trackChristmasEvent('editor_start', { templateId: cardState.templateId, format: cardState.format })
    }
    setPast((prev) => [...prev.slice(-24), cardState])
    setFuture([])
    setCardState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }))
  }

  const handleUndo = () => {
    if (past.length === 0) return
    const previous = past[past.length - 1]
    setPast((prev) => prev.slice(0, -1))
    setFuture((prev) => [cardState, ...prev])
    setCardState(previous)
  }

  const handleRedo = () => {
    if (future.length === 0) return
    const next = future[0]
    setFuture((prev) => prev.slice(1))
    setPast((prev) => [...prev, cardState])
    setCardState(next)
  }

  const applyTemplate = (tpl) => {
    pushState((prev) => ({
      ...prev,
      templateId: tpl.id,
      bgColor: tpl.bgColor,
      textColor: tpl.textColor,
      fontId: tpl.fontId,
      mainGreeting:
        prev.mainGreeting === INITIAL_TEMPLATE.defaultGreeting ||
        CHRISTMAS_TEMPLATES.some((t) => t.defaultGreeting === prev.mainGreeting)
          ? tpl.defaultGreeting
          : prev.mainGreeting,
      decorations: tpl.defaultDecorations.map((d) => ({ ...d, id: `${d.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` })),
    }))
    setSelectedDecId(null)
  }

  const addDecoration = (type) => {
    const id = `${type}-${Date.now()}`
    pushState((prev) => ({
      ...prev,
      decorations: [
        ...(prev.decorations || []),
        { id, type, x: 50, y: 24, scale: 1, rotation: 0 },
      ],
    }))
    setSelectedDecId(id)
  }

  const updateDecoration = (id, patch) => {
    setCardState((prev) => ({
      ...prev,
      decorations: (prev.decorations || []).map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }))
  }

  const deleteDecoration = (id) => {
    pushState((prev) => ({
      ...prev,
      decorations: (prev.decorations || []).filter((d) => d.id !== id),
    }))
    if (selectedDecId === id) setSelectedDecId(null)
  }

  const moveDecorationLayer = (id, direction) => {
    pushState((prev) => {
      const list = [...(prev.decorations || [])]
      const idx = list.findIndex((d) => d.id === id)
      if (idx === -1) return prev
      const targetIdx = direction === 'up' ? Math.min(list.length - 1, idx + 1) : Math.max(0, idx - 1)
      const [item] = list.splice(idx, 1)
      list.splice(targetIdx, 0, item)
      return { ...prev, decorations: list }
    })
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setShareNote('Please select a valid PNG, JPG, or WebP image file.')
      return
    }
    // Process strictly locally via FileReader (never uploaded to public storage)
    const reader = new FileReader()
    reader.onload = () => {
      pushState({
        photoUrl: String(reader.result),
        photoZoom: 1,
        photoOffsetX: 0,
        photoOffsetY: 0,
      })
    }
    reader.readAsDataURL(file)
  }

  const handleDownloadPng = async () => {
    setExportingPng(true)
    setShareNote('')
    try {
      const blob = await exportCardPng(cardState)
      if (!blob) throw new Error('Could not render PNG.')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `algoforce-christmas-2026-${cardState.format}.png`
      a.click()
      URL.revokeObjectURL(url)
      trackChristmasEvent('card_download', { templateId: cardState.templateId, format: cardState.format })
      trackChristmasEvent('card_completed', { templateId: cardState.templateId, format: cardState.format })
      setRevealOpen(true)
      setShareNote('High-resolution PNG downloaded!')
    } catch {
      setShareNote('Unable to export PNG in this browser.')
    } finally {
      setExportingPng(false)
    }
  }

  const handleDownloadAnimated = async () => {
    setExportingVideo(true)
    setShareNote('')
    try {
      const blob = await exportAnimatedCardVideo(cardState)
      if (!blob) {
        setShareNote('Animated video export is not supported in this browser; please use PNG download.')
        setExportingVideo(false)
        return
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `algoforce-christmas-2026-${cardState.format}.webm`
      a.click()
      URL.revokeObjectURL(url)
      trackChristmasEvent('card_download', { templateId: cardState.templateId, format: cardState.format })
      setShareNote('Animated WebM holiday card downloaded!')
    } catch {
      setShareNote('Animated export unavailable; PNG export is ready.')
    } finally {
      setExportingVideo(false)
    }
  }

  const handleWhatsAppShare = () => {
    trackChristmasEvent('whatsapp_share', { templateId: cardState.templateId, format: cardState.format })
    const text = [
      cardState.recipientName ? `For ${cardState.recipientName},` : '',
      cardState.mainGreeting,
      cardState.message,
      cardState.senderName ? `${cardState.signature || '—'} ${cardState.senderName}` : '',
      '\nCreated with AlgoForce Christmas Canvas 2026: https://www.algoforceaii.com/christmas',
    ]
      .filter(Boolean)
      .join('\n')
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
    setShareNote('Opened WhatsApp share! Tip: Download the PNG above to attach your card image directly.')
  }

  const handleNativeShare = async () => {
    setShareNote('')
    try {
      const blob = await exportCardPng(cardState)
      if (blob && navigator.canShare) {
        const file = new File([blob], 'algoforce-christmas-2026.png', { type: 'image/png' })
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'AlgoForce Christmas Canvas 2026',
            text: `${cardState.mainGreeting} — Created with AlgoForce Christmas Canvas`,
            files: [file],
          })
          return
        }
      }
      if (navigator.share) {
        await navigator.share({
          title: 'AlgoForce Christmas Canvas 2026',
          text: cardState.mainGreeting,
          url: 'https://www.algoforceaii.com/christmas',
        })
        return
      }
      await navigator.clipboard?.writeText('https://www.algoforceaii.com/christmas')
      setShareNote('Campaign link copied! Download the PNG to attach your card directly.')
    } catch {
      setShareNote('Share cancelled or unsupported; download the PNG above to share anywhere.')
    }
  }

  const activeMoodObj = MESSAGE_MOODS.find((m) => m.mood === selectedMood) || MESSAGE_MOODS[0]

  return (
    <div className="min-h-screen bg-[#FCF8F0] text-stone-900 pt-24 pb-20 relative overflow-x-hidden">
      <Helmet>
        <title>AlgoForce Christmas Canvas 2026 | Create Your Christmas Card</title>
        <meta
          name="description"
          content="Create a personalized Christmas greeting card with AlgoForce Christmas Canvas. Design it, decorate it and share happiness."
        />
        <meta property="og:title" content="AlgoForce Christmas Canvas 2026 | Create Your Christmas Card" />
        <meta
          property="og:description"
          content="Create a personalized Christmas greeting card with AlgoForce Christmas Canvas. Design it, decorate it and share happiness."
        />
        <meta property="og:url" content="https://www.algoforceaii.com/christmas" />
        <meta property="og:type" content="website" />
      </Helmet>

      <SnowfallOverlay count={26} className="fixed inset-0 z-0" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Editorial Hero */}
        <section className="rounded-[28px] sm:rounded-[36px] bg-white border border-[#E5DEC9] shadow-[0_20px_50px_-16px_rgba(27,67,50,0.12)] p-7 sm:p-12 text-center relative overflow-hidden">
          {/* Subtle Holiday Garland Top Strip */}
          <div className="flex items-center justify-center gap-4 mb-5 opacity-80" aria-hidden="true">
            {['#9E2A2B', '#E9C46A', '#1B4332', '#9E2A2B', '#E9C46A', '#1B4332'].map((c, idx) => (
              <span
                key={idx}
                style={{ backgroundColor: c }}
                className="w-2.5 h-2.5 rounded-full inline-block"
              />
            ))}
          </div>

          <p className="text-[11px] font-mono font-bold uppercase tracking-[0.24em] text-[#9E2A2B] mb-3">
            ALGOFORCE CHRISTMAS CANVAS 2026
          </p>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-[#1B4332] tracking-tight leading-tight max-w-4xl mx-auto">
            Your imagination. Your Christmas. Your canvas.
          </h1>
          <p className="text-sm sm:text-base text-stone-600 max-w-2xl mx-auto mt-4 leading-relaxed">
            Create a personalized Christmas card that feels like you. Design it, make it special and share a little happiness.
          </p>
          <p className="text-xs italic font-serif text-[#9E2A2B] mt-2">
            &ldquo;Christmas is more than a celebration. It&apos;s about the people, memories and little moments that make life special.&rdquo;
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-7">
            <button
              type="button"
              onClick={() => editorRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Sparkles size={16} />
              Start Creating
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveToolTab('templates')
                designsRef.current?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#FCF8F0] hover:bg-stone-100 border border-[#D8CEB8] text-[#1B4332] text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
            >
              Explore Designs
              <ArrowDown size={15} />
            </button>
          </div>

          {/* How It Works */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-10 pt-8 border-t border-stone-100 text-left">
            {[
              { step: '01', title: 'Choose a Canvas & Format', desc: 'Pick from 8 curated designs in Portrait, Landscape, Story (9:16), or Square.' },
              { step: '02', title: 'Personalize & Decorate', desc: 'Customize typography, drag-and-drop festive ornaments, and optionally add a local photo.' },
              { step: '03', title: 'Export & Share Warmth', desc: 'Download crisp PNG or animated clips and share directly on WhatsApp or the Wishes Gallery.' },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl bg-[#FCF8F0] border border-[#EAE2D0] p-4">
                <span className="text-[11px] font-mono font-bold text-[#9E2A2B]">{item.step}</span>
                <h2 className="text-sm font-bold text-[#1B4332] mt-1">{item.title}</h2>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Card Studio */}
        <section ref={editorRef} className="rounded-[28px] bg-white border border-stone-200 shadow-sm p-5 sm:p-8 space-y-6">
          <div ref={designsRef} className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
            <div>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#1B4332]">
                Interactive Christmas Card Studio
              </h2>
              <p className="text-xs text-stone-500">
                Changes update live. Drag any decoration directly on the card preview.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={past.length === 0}
                className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Undo2 size={13} /> Undo
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={future.length === 0}
                className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Redo2 size={13} /> Redo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Controls Panel (6 cols) */}
            <div className="lg:col-span-6 space-y-5">
              {/* Studio Tabs */}
              <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#FCF8F0] border border-[#EAE2D0]">
                {[
                  { id: 'templates', label: 'Templates', icon: Palette },
                  { id: 'text', label: 'Text & Style', icon: Type },
                  { id: 'decorations', label: 'Decorations', icon: Sparkles },
                  { id: 'photo', label: 'Photo', icon: ImagePlus },
                  { id: 'suggestions', label: 'Wishes', icon: MessageSquareHeart },
                ].map((t) => {
                  const Icon = t.icon
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveToolTab(t.id)}
                      className={`flex-1 min-w-[95px] py-2 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                        activeToolTab === t.id
                          ? 'bg-[#1B4332] text-white shadow-xs'
                          : 'text-stone-700 hover:bg-white'
                      }`}
                    >
                      <Icon size={13} />
                      <span>{t.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Tab 1: 8 Templates */}
              {activeToolTab === 'templates' && (
                <div className="grid grid-cols-2 gap-3">
                  {CHRISTMAS_TEMPLATES.map((tpl) => {
                    const active = cardState.templateId === tpl.id
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        className={`p-3.5 rounded-2xl border text-left transition ${
                          active
                            ? 'border-[#9E2A2B] bg-[#FCF8F0] ring-2 ring-[#9E2A2B]/20'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            style={{ backgroundColor: tpl.bgColor, borderColor: tpl.goldColor }}
                            className="w-7 h-7 rounded-lg border-2 flex items-center justify-center text-xs"
                          >
                            <span style={{ backgroundColor: tpl.accentColor }} className="w-2.5 h-2.5 rounded-full" />
                          </span>
                          {active && <CheckCircle2 size={14} className="text-[#9E2A2B]" />}
                        </div>
                        <div className="text-xs font-bold text-[#1B4332]">{tpl.name}</div>
                        <div className="text-[11px] text-stone-500">{tpl.subtitle}</div>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Tab 2: Personalize Text & Typography */}
              {activeToolTab === 'text' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Recipient Name</label>
                      <input
                        type="text"
                        maxLength={60}
                        placeholder="e.g., Sarah, Team, Family"
                        value={cardState.recipientName}
                        onChange={(e) => pushState({ recipientName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Sender Name</label>
                      <input
                        type="text"
                        maxLength={60}
                        placeholder="Your name"
                        value={cardState.senderName}
                        onChange={(e) => pushState({ senderName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">Main Greeting</label>
                    <input
                      type="text"
                      maxLength={90}
                      value={cardState.mainGreeting}
                      onChange={(e) => pushState({ mainGreeting: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">Personal Message</label>
                    <textarea
                      rows={3}
                      maxLength={360}
                      value={cardState.message}
                      onChange={(e) => pushState({ message: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Signature Line</label>
                      <input
                        type="text"
                        maxLength={40}
                        value={cardState.signature}
                        onChange={(e) => pushState({ signature: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Font Family</label>
                      <select
                        value={cardState.fontId}
                        onChange={(e) => pushState({ fontId: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs bg-white"
                      >
                        {FONT_OPTIONS.map((f) => (
                          <option key={f.id} value={f.id}>{f.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Greeting Size</label>
                      <input
                        type="range"
                        min={42}
                        max={86}
                        value={cardState.fontSize}
                        onChange={(e) => setCardState((prev) => ({ ...prev, fontSize: Number(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Text Color</label>
                      <input
                        type="color"
                        value={cardState.textColor}
                        onChange={(e) => pushState({ textColor: e.target.value })}
                        className="w-full h-8 rounded-lg border border-stone-200 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Card Background</label>
                      <input
                        type="color"
                        value={cardState.bgColor}
                        onChange={(e) => pushState({ bgColor: e.target.value })}
                        className="w-full h-8 rounded-lg border border-stone-200 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Alignment</label>
                      <div className="flex gap-1">
                        {[
                          { id: 'left', icon: AlignLeft },
                          { id: 'center', icon: AlignCenter },
                          { id: 'right', icon: AlignRight },
                        ].map((a) => {
                          const Icon = a.icon
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => pushState({ textAlign: a.id })}
                              className={`flex-1 p-1.5 rounded-lg border ${
                                cardState.textAlign === a.id
                                  ? 'bg-[#1B4332] text-white border-[#1B4332]'
                                  : 'bg-white text-stone-600 border-stone-200'
                              }`}
                            >
                              <Icon size={13} className="mx-auto" />
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Decoration Studio */}
              {activeToolTab === 'decorations' && (
                <div className="space-y-4">
                  <p className="text-xs text-stone-600">
                    Click any element to add it to your card, then drag, resize, rotate, or reorder layers on the preview.
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {DECORATION_LIBRARY.map((dec) => (
                      <button
                        key={dec.type}
                        type="button"
                        onClick={() => addDecoration(dec.type)}
                        className="p-3 rounded-xl bg-[#FCF8F0] hover:bg-stone-100 border border-[#EAE2D0] text-center transition space-y-1"
                      >
                        <span className="text-2xl block">{dec.emoji}</span>
                        <span className="text-[11px] font-semibold text-[#1B4332] block">{dec.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 4: Local Photo Upload & Crop */}
              {activeToolTab === 'photo' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#FCF8F0] border border-[#EAE2D0] space-y-3">
                    <p className="text-xs text-stone-600">
                      Upload a personal photo to frame inside your card. Photos stay locally in your browser and are never uploaded to public storage.
                    </p>
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4332] text-white text-xs font-semibold cursor-pointer hover:bg-[#143527]">
                      <ImagePlus size={14} />
                      <span>{cardState.photoUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                    {cardState.photoUrl && (
                      <button
                        type="button"
                        onClick={() => pushState({ photoUrl: null })}
                        className="ml-2 inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold"
                      >
                        <Trash2 size={13} /> Remove Photo
                      </button>
                    )}
                  </div>

                  {cardState.photoUrl && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl border border-stone-200 bg-white text-xs">
                      <div>
                        <label className="block font-semibold text-stone-600 mb-1">Crop Zoom</label>
                        <input
                          type="range"
                          min={1}
                          max={2.4}
                          step={0.05}
                          value={cardState.photoZoom}
                          onChange={(e) => setCardState((p) => ({ ...p, photoZoom: Number(e.target.value) }))}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-stone-600 mb-1">Pan Horizontal</label>
                        <input
                          type="range"
                          min={-30}
                          max={30}
                          value={cardState.photoOffsetX}
                          onChange={(e) => setCardState((p) => ({ ...p, photoOffsetX: Number(e.target.value) }))}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-stone-600 mb-1">Pan Vertical</label>
                        <input
                          type="range"
                          min={-30}
                          max={30}
                          value={cardState.photoOffsetY}
                          onChange={(e) => setCardState((p) => ({ ...p, photoOffsetY: Number(e.target.value) }))}
                          className="w-full"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 5: Editable Mood Suggestions */}
              {activeToolTab === 'suggestions' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {MESSAGE_MOODS.map((m) => (
                      <button
                        key={m.mood}
                        type="button"
                        onClick={() => setSelectedMood(m.mood)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                          selectedMood === m.mood
                            ? 'bg-[#9E2A2B] text-white'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {m.mood}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    {activeMoodObj.suggestions.map((msg, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          pushState({ message: msg })
                          setActiveToolTab('text')
                        }}
                        className="w-full text-left p-3.5 rounded-2xl bg-[#FCF8F0] hover:bg-stone-100 border border-[#EAE2D0] text-xs text-stone-700 leading-relaxed flex items-start gap-2.5"
                      >
                        <Wand2 size={14} className="text-[#9E2A2B] mt-0.5 flex-shrink-0" />
                        <span>{msg}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Live Preview & Export Panel (6 cols) */}
            <div className="lg:col-span-6 space-y-5">
              {/* Format Switcher */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {Object.values(CHRISTMAS_FORMATS).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => pushState({ format: fmt.id })}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition ${
                      cardState.format === fmt.id
                        ? 'bg-[#1B4332] text-white border-[#1B4332]'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {fmt.label} ({fmt.ratioLabel})
                  </button>
                ))}
              </div>

              <ChristmasCardPreview
                state={cardState}
                selectedDecId={selectedDecId}
                onSelectDec={setSelectedDecId}
                onUpdateDec={updateDecoration}
                onDeleteDec={deleteDecoration}
                onMoveDecLayer={moveDecorationLayer}
              />

              {/* Export & Share Actions */}
              <div className="rounded-2xl bg-[#FCF8F0] border border-[#EAE2D0] p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={exportingPng}
                    onClick={handleDownloadPng}
                    className="py-2.5 px-4 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    <Download size={14} />
                    {exportingPng ? 'Rendering PNG...' : 'Download High-Res PNG'}
                  </button>
                  <button
                    type="button"
                    disabled={exportingVideo}
                    onClick={handleDownloadAnimated}
                    className="py-2.5 px-4 rounded-xl bg-[#1B4332] hover:bg-[#143527] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    <Film size={14} />
                    {exportingVideo ? 'Recording Animation...' : 'Download Animated Clip'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5"
                  >
                    <Share2 size={13} />
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-xs font-semibold text-[#1B4332] inline-flex items-center justify-center gap-1.5"
                  >
                    <Share2 size={13} />
                    Share Card
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText('https://www.algoforceaii.com/christmas')
                      setShareNote('Campaign URL copied to clipboard!')
                    }}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-xs font-semibold text-stone-700 inline-flex items-center justify-center gap-1.5"
                  >
                    <Copy size={13} />
                    Copy Link
                  </button>
                </div>

                {shareNote && (
                  <p className="text-xs font-medium text-[#1B4332] text-center">{shareNote}</p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Curated Christmas Wishes Gallery */}
        <ChristmasGallery currentCardState={cardState} />

        {/* Tasteful Brand Signature Footer */}
        <footer className="rounded-3xl bg-white border border-stone-200 px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <img
              src="/algoforce-official-logo.png"
              alt="AlgoForce"
              className="h-7 w-auto object-contain"
            />
            <div>
              <p className="text-xs font-bold text-[#0A2A43]">An experience by AlgoForce</p>
              <p className="text-[11px] text-stone-500">
                AlgoForce Christmas Canvas 2026 • Create a little magic. Share a little happiness.
              </p>
            </div>
          </div>
          <Link
            to="/"
            className="px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#071f32] transition"
          >
            Visit AlgoForce.com →
          </Link>
        </footer>
      </div>

      {/* Final Card Reveal Modal */}
      {revealOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FCF8F0] border border-[#E5DEC9] rounded-3xl max-w-md w-full p-6 sm:p-8 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <Sparkles size={13} />
              Card Ready to Share!
            </div>
            <h3 className="text-2xl font-serif font-bold text-[#1B4332]">Your Christmas Card</h3>
            <div className="max-w-[260px] mx-auto">
              <ChristmasCardPreview state={cardState} interactive={false} />
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="flex-1 py-2.5 rounded-xl bg-[#1B4332] text-white text-xs font-semibold"
              >
                Share on WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setRevealOpen(false)}
                className="py-2.5 px-4 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
