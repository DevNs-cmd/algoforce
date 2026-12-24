import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Sparkles, X } from 'lucide-react'
import { trackChristmasEvent } from './christmasAnalytics'

const DISMISS_STORAGE_KEY = 'af_christmas_magic_2026_dismissed'

export default function ChristmasPopup() {
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (mq) setReducedMotion(mq.matches)
  }, [])

  useEffect(() => {
    if (location.pathname !== '/') {
      setOpen(false)
      return
    }
    if (localStorage.getItem(DISMISS_STORAGE_KEY) === 'true') return

    const timer = setTimeout(() => {
      setOpen(true)
      trackChristmasEvent('popup_impression')
    }, 2600)

    return () => clearTimeout(timer)
  }, [location.pathname])

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_STORAGE_KEY, 'true')
    setOpen(false)
  }

  const handleExplore = () => {
    localStorage.setItem(DISMISS_STORAGE_KEY, 'true')
    trackChristmasEvent('popup_click')
    setOpen(false)
    navigate('/christmas')
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AlgoForce Presents Christmas Magic 2026"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/50 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#FCF8F0] border border-[#E5DEC9] shadow-2xl overflow-hidden text-stone-900">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close seasonal popup"
          className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/95 border border-stone-200 flex items-center justify-center text-stone-600 hover:text-stone-900"
        >
          <X size={16} />
        </button>

        {/* Festive 3D Artwork Header */}
        <div className="relative bg-gradient-to-b from-[#1B4332] to-[#133325] text-white px-6 pt-7 pb-6 text-center overflow-hidden">
          {!reducedMotion && (
            <div aria-hidden="true" className="absolute inset-0 opacity-30 pointer-events-none">
              <span className="absolute top-4 left-8 w-1.5 h-1.5 rounded-full bg-[#E9C46A] animate-pulse" />
              <span className="absolute top-10 right-12 w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="absolute bottom-5 left-16 w-1.5 h-1.5 rounded-full bg-white" />
            </div>
          )}

          <div className="relative inline-flex items-center justify-center gap-2 mb-2">
            <img
              src="/christmas/santa-claus.jpg"
              alt="3D Santa Claus"
              className="w-20 h-20 rounded-2xl object-cover border-2 border-[#E9C46A]/60 shadow-lg bg-white"
            />
            <img
              src="/christmas/gift-box-3d.jpg"
              alt="3D Christmas Gift Box"
              className="w-16 h-16 rounded-2xl object-cover border-2 border-[#E9C46A]/60 shadow-lg bg-white -ml-4 mt-4"
            />
          </div>

          <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-[#E9C46A] font-semibold">
            ALGOFORCE PRESENTS
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold mt-1 tracking-tight">
            CHRISTMAS MAGIC 2026
          </h2>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7 text-center space-y-3.5">
          <p className="text-sm sm:text-base font-semibold text-[#9E2A2B] font-serif">
            &ldquo;Someone deserves a little Christmas surprise.&rdquo;
          </p>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            Create your own personalized Christmas greeting and share the happiness.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleExplore}
              className="flex-1 py-3 px-5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Sparkles size={15} />
              EXPERIENCE THE MAGIC
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="py-3 px-4 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-xs font-semibold transition"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
