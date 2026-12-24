import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  CheckCircle2,
  Download,
  Gift,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react'
import {
  MAGIC_CHARACTERS,
  MAGIC_COMPOSITIONS,
  MAGIC_DECORATIONS,
  MAGIC_FORMATS,
  MAGIC_MOODS,
  selectAutoComposition,
} from '../features/christmas/christmasMagicData'
import { trackChristmasEvent } from '../features/christmas/christmasAnalytics'
import { exportMagicCardPng } from '../features/christmas/cardMagicRenderer'
import SnowfallOverlay from '../features/christmas/SnowfallOverlay'
import MagicCardPreview from '../features/christmas/MagicCardPreview'
import ChristmasGallery from '../features/christmas/ChristmasGallery'

export default function ChristmasCanvas() {
  const prefersReducedMotion = useReducedMotion()

  // Under-10-second Creation State
  const [selectedCharacters, setSelectedCharacters] = useState(['santa'])
  const [selectedDecorations, setSelectedDecorations] = useState(['tree', 'gift'])
  const [senderName, setSenderName] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [selectedMood, setSelectedMood] = useState('heartwarming')
  const [customMessage, setCustomMessage] = useState(MAGIC_MOODS[0].message)
  const [format, setFormat] = useState('story')
  const [compositionOverride, setCompositionOverride] = useState(null)

  // Reveal & Export State
  const [hasStarted, setHasStarted] = useState(false)
  const [revealPhase, setRevealPhase] = useState('idle') // idle | revealing | revealed
  const [downloading, setDownloading] = useState(false)
  const [shareNote, setShareNote] = useState('')

  const studioRef = useRef(null)
  const revealRef = useRef(null)

  useEffect(() => {
    trackChristmasEvent('page_visit')
  }, [])

  const markCreationStarted = () => {
    if (!hasStarted) {
      setHasStarted(true)
      trackChristmasEvent('editor_start', { format })
    }
  }

  const toggleCharacter = (id) => {
    markCreationStarted()
    setSelectedCharacters((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id]
      }
      return [...prev, id]
    })
  }

  const toggleDecoration = (id) => {
    markCreationStarted()
    setSelectedDecorations((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id]
      }
      return [...prev, id]
    })
  }

  const handleMoodSelect = (moodObj) => {
    markCreationStarted()
    setSelectedMood(moodObj.id)
    setCustomMessage(moodObj.message)
  }

  const activeComposition =
    compositionOverride || selectAutoComposition(selectedCharacters, selectedDecorations)

  const handleCreateWish = (e) => {
    e.preventDefault()
    markCreationStarted()
    setShareNote('')
    trackChristmasEvent('card_completed', {
      templateId: activeComposition.id,
      format,
    })

    if (prefersReducedMotion) {
      setRevealPhase('revealed')
      setTimeout(() => revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80)
      return
    }

    setRevealPhase('revealing')
    setTimeout(() => revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
    setTimeout(() => {
      setRevealPhase('revealed')
    }, 1700)
  }

  const handleDownload = async () => {
    setDownloading(true)
    setShareNote('')
    try {
      const blob = await exportMagicCardPng({
        selectedCharacters,
        selectedDecorations,
        senderName,
        recipientName,
        message: customMessage,
        format,
        compositionOverride,
      })
      if (!blob) throw new Error('Export failed')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `algoforce-christmas-magic-2026-${format}.png`
      a.click()
      URL.revokeObjectURL(url)
      trackChristmasEvent('card_download', { templateId: activeComposition.id, format })
      setShareNote('High-resolution PNG saved! You can share it on Instagram Stories or WhatsApp.')
    } catch {
      setShareNote('Could not generate PNG in this browser.')
    } finally {
      setDownloading(false)
    }
  }

  const handleWhatsAppShare = async () => {
    trackChristmasEvent('whatsapp_share', { templateId: activeComposition.id, format })
    const whatsappText =
      'I created a little Christmas magic for you! Make your own personalized Christmas wish here: https://algoforceaii.com/christmas'

    // Try native device share with PNG image first if supported on mobile
    if (navigator.canShare) {
      try {
        const blob = await exportMagicCardPng({
          selectedCharacters,
          selectedDecorations,
          senderName,
          recipientName,
          message: customMessage,
          format,
          compositionOverride,
        })
        if (blob) {
          const file = new File([blob], 'algoforce-christmas-magic-2026.png', { type: 'image/png' })
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'AlgoForce Christmas Magic 2026',
              text: whatsappText,
              files: [file],
            })
            return
          }
        }
      } catch {
        // Fallback to WhatsApp URL below
      }
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank', 'noopener,noreferrer')
    setShareNote('Opened WhatsApp! Tip: Download the PNG card to attach your image directly.')
  }

  const handleCreateAnother = () => {
    setRevealPhase('idle')
    setShareNote('')
    studioRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#FCF8F0] text-stone-900 pt-24 pb-20 relative overflow-x-hidden">
      <Helmet>
        <title>AlgoForce Christmas Magic 2026 | Create Your Christmas Wish</title>
        <meta
          name="description"
          content="Create a personalized 3D Christmas greeting in under 10 seconds with AlgoForce Christmas Magic 2026 and share happiness."
        />
        <meta property="og:title" content="AlgoForce Christmas Magic 2026 | Create Your Christmas Wish" />
        <meta
          property="og:description"
          content="Create a little magic. Share a little happiness. Personalize your 3D Christmas wish and share on WhatsApp or Instagram."
        />
        <meta property="og:url" content="https://algoforceaii.com/christmas" />
        <meta property="og:image" content="https://algoforceaii.com/christmas/village-scene.jpg" />
      </Helmet>

      <SnowfallOverlay count={26} className="fixed inset-0 z-0" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Cinematic 3D Christmas Hero */}
        <section className="rounded-[28px] sm:rounded-[36px] bg-[#133325] text-white border border-[#24523E] shadow-[0_24px_60px_-16px_rgba(19,51,37,0.45)] overflow-hidden relative">
          <img
            src="/christmas/village-scene.jpg"
            alt="Snowy Christmas Village"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-7 sm:p-12 lg:p-14">
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-[#E9C46A]/40 text-[#E9C46A] text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.22em]">
                <Sparkles size={13} />
                ALGOFORCE CHRISTMAS MAGIC 2026
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight leading-[1.08]">
                Christmas magic is better when it&apos;s shared.
              </h1>

              <p className="text-sm sm:text-base text-stone-200 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Create something special for someone you care about. Choose your favourite Christmas characters, personalize your greeting and let the magic begin.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => studioRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition shadow-lg"
                >
                  <Gift size={16} />
                  CREATE YOUR CHRISTMAS WISH
                </button>
                <span className="text-xs text-[#E9C46A] font-medium">
                  Takes less than 10 seconds • No login required
                </span>
              </div>
            </div>

            {/* Hero 3D Characters Showcase */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="grid grid-cols-3 gap-3 items-end max-w-sm">
                <motion.img
                  src="/christmas/christmas-tree-3d.jpg"
                  alt="3D Christmas Tree"
                  animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full rounded-2xl bg-white p-1.5 shadow-xl border border-[#E9C46A]/40"
                />
                <motion.img
                  src="/christmas/santa-claus.jpg"
                  alt="3D Santa Claus"
                  animate={prefersReducedMotion ? undefined : { y: [0, -10, 0] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full rounded-2xl bg-white p-1.5 shadow-2xl border-2 border-[#E9C46A] scale-105"
                />
                <motion.img
                  src="/christmas/gift-box-3d.jpg"
                  alt="3D Gift Box"
                  animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full rounded-2xl bg-white p-1.5 shadow-xl border border-[#E9C46A]/40"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Under-10-Second Interactive Creation Studio */}
        <section ref={studioRef} className="rounded-[28px] bg-white border border-[#E5DEC9] shadow-sm p-6 sm:p-10 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#9E2A2B]">
              Create a little magic. Share a little happiness.
            </p>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#1B4332]">
              Create Your Wish in 10 Seconds
            </h2>
          </div>

          <form onSubmit={handleCreateWish} className="space-y-8">
            {/* STEP A — Select up to 3 Characters */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-[#1B4332]">
                  Step 1 — Select your Christmas characters <span className="text-xs font-normal text-stone-500">(choose up to 3)</span>
                </h3>
                <span className="text-xs font-mono font-semibold text-[#9E2A2B]">
                  {selectedCharacters.length}/3 selected
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {MAGIC_CHARACTERS.map((char) => {
                  const selected = selectedCharacters.includes(char.id)
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => toggleCharacter(char.id)}
                      className={`group relative rounded-2xl p-3 border text-center transition ${
                        selected
                          ? 'border-[#9E2A2B] bg-[#FCF8F0] ring-2 ring-[#9E2A2B]/25 shadow-sm'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      {selected && (
                        <CheckCircle2 size={16} className="absolute top-2.5 right-2.5 text-[#9E2A2B]" />
                      )}
                      <img
                        src={char.image}
                        alt={char.name}
                        className="w-20 h-20 mx-auto object-contain rounded-xl mb-2"
                      />
                      <div className="text-xs font-bold text-[#1B4332]">{char.name}</div>
                      <div className="text-[10px] text-stone-500">{char.tag}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* STEP B — Select up to 3 Decorations */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-[#1B4332]">
                  Step 2 — Select festive decorations <span className="text-xs font-normal text-stone-500">(choose up to 3)</span>
                </h3>
                <span className="text-xs font-mono font-semibold text-[#9E2A2B]">
                  {selectedDecorations.length}/3 selected
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {MAGIC_DECORATIONS.map((dec) => {
                  const selected = selectedDecorations.includes(dec.id)
                  return (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => toggleDecoration(dec.id)}
                      className={`relative rounded-2xl p-3 border text-center transition ${
                        selected
                          ? 'border-[#1B4332] bg-[#F2F7F4] ring-2 ring-[#1B4332]/20 shadow-sm'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      {selected && (
                        <CheckCircle2 size={14} className="absolute top-2 right-2 text-[#1B4332]" />
                      )}
                      <img
                        src={dec.image}
                        alt={dec.name}
                        loading="lazy"
                        className="w-14 h-14 mx-auto object-contain rounded-lg mb-1.5"
                      />
                      <div className="text-[11px] font-bold text-[#1B4332]">{dec.name}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* STEP C — Enter Names + Optional Mood & Format */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2 border-t border-stone-100">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-sm sm:text-base font-bold text-[#1B4332]">
                  Step 3 — Personalize your names
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Your name</label>
                    <input
                      type="text"
                      maxLength={50}
                      placeholder="e.g., Dev"
                      value={senderName}
                      onChange={(e) => {
                        markCreationStarted()
                        setSenderName(e.target.value)
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#9E2A2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Who are you wishing?</label>
                    <input
                      type="text"
                      maxLength={50}
                      placeholder="e.g., Someone Special"
                      value={recipientName}
                      onChange={(e) => {
                        markCreationStarted()
                        setRecipientName(e.target.value)
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#9E2A2B]"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1B4332]">Greeting Mood (Optional)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {MAGIC_MOODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleMoodSelect(m)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                          selectedMood === m.id
                            ? 'bg-[#1B4332] text-white'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={customMessage}
                  onChange={(e) => {
                    markCreationStarted()
                    setCustomMessage(e.target.value)
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* STEP D — Primary Create CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-stone-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-stone-600">Card Style:</span>
                {MAGIC_COMPOSITIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCompositionOverride(c)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                      activeComposition.id === c.id
                        ? 'bg-[#FCF8F0] border-[#9E2A2B] text-[#9E2A2B]'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition shadow-lg"
              >
                <Sparkles size={16} />
                CREATE MY CHRISTMAS WISH
              </button>
            </div>
          </form>
        </section>

        {/* Magical Reveal & Final Shareable Card */}
        <section ref={revealRef} className="scroll-mt-24">
          <AnimatePresence mode="wait">
            {revealPhase === 'revealing' && (
              <motion.div
                key="revealing"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="rounded-[28px] bg-[#133325] text-white p-10 sm:p-16 text-center space-y-5 shadow-2xl border border-[#E9C46A]/40"
              >
                <motion.div
                  animate={{ scale: [0.9, 1.08, 1], rotate: [0, -4, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="inline-flex items-center justify-center gap-3"
                >
                  <img
                    src="/christmas/santa-claus.jpg"
                    alt="Santa presenting gift"
                    className="w-24 h-24 rounded-2xl bg-white p-1 shadow-xl"
                  />
                  <img
                    src="/christmas/gift-box-3d.jpg"
                    alt="Opening Christmas gift"
                    className="w-20 h-20 rounded-2xl bg-white p-1 shadow-xl"
                  />
                </motion.div>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#E9C46A]">
                  Unwrapping Your Christmas Magic...
                </h2>
                <p className="text-xs sm:text-sm text-stone-200">
                  Composing your 3D characters, festive lights, and personalized greeting.
                </p>
              </motion.div>
            )}

            {revealPhase === 'revealed' && (
              <motion.div
                key="revealed"
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="rounded-[28px] bg-white border border-[#E5DEC9] p-6 sm:p-10 shadow-lg space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-100 pb-4">
                  <div>
                    <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#9E2A2B]">
                      Your Personalized Card is Ready
                    </span>
                    <h2 className="text-2xl font-serif font-bold text-[#1B4332]">
                      {activeComposition.name}
                    </h2>
                  </div>

                  {/* Format Switcher: Story 9:16 & Square 1:1 */}
                  <div className="flex gap-2">
                    {Object.values(MAGIC_FORMATS).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFormat(f.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                          format === f.id
                            ? 'bg-[#1B4332] text-white border-[#1B4332]'
                            : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        {f.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7">
                    <MagicCardPreview
                      selectedCharacters={selectedCharacters}
                      selectedDecorations={selectedDecorations}
                      senderName={senderName}
                      recipientName={recipientName}
                      message={customMessage}
                      format={format}
                      compositionOverride={compositionOverride}
                    />
                  </div>

                  {/* 3 Prominent Sharing Actions */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="rounded-2xl bg-[#FCF8F0] border border-[#EAE2D0] p-5 space-y-3">
                      <h3 className="text-sm font-bold text-[#1B4332]">Share Your Christmas Magic</h3>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        Send your wish directly on WhatsApp, or download the high-resolution PNG to post on Instagram Stories.
                      </p>

                      <button
                        type="button"
                        onClick={handleWhatsAppShare}
                        className="w-full py-3.5 px-5 rounded-xl bg-[#1B4332] hover:bg-[#143527] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition shadow-sm"
                      >
                        <Share2 size={15} />
                        SHARE ON WHATSAPP
                      </button>

                      <button
                        type="button"
                        disabled={downloading}
                        onClick={handleDownload}
                        className="w-full py-3.5 px-5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50"
                      >
                        <Download size={15} />
                        {downloading ? 'PREPARING PNG...' : 'DOWNLOAD CARD'}
                      </button>

                      <button
                        type="button"
                        onClick={handleCreateAnother}
                        className="w-full py-3 px-5 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-stone-700 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition"
                      >
                        <RotateCcw size={14} />
                        CREATE ANOTHER
                      </button>

                      {shareNote && (
                        <p className="text-xs font-medium text-[#1B4332] pt-1">{shareNote}</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Optional Moderated Christmas Wishes Gallery */}
        <ChristmasGallery
          currentCardConfig={{
            selectedCharacters,
            selectedDecorations,
            senderName,
            recipientName,
            message: customMessage,
            format,
            compositionId: activeComposition.id,
            compositionOverride,
          }}
        />

        {/* Tasteful AlgoForce Brand Signature Footer */}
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
                AlgoForce Christmas Magic 2026 • Create a little magic. Share a little happiness.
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
    </div>
  )
}
