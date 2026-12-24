import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Sparkles, X } from 'lucide-react'
import { trackChristmasEvent } from './christmasAnalytics'

const DISMISS_STORAGE_KEY = 'af_christmas_canvas_2026_dismissed'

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
    // Show ONLY on the homepage, never on /christmas or on every route change
    if (location.pathname !== '/') {
      setOpen(false)
      return
    }
    if (localStorage.getItem(DISMISS_STORAGE_KEY) === 'true') return

    const timer = setTimeout(() => {
      setOpen(true)
      trackChristmasEvent('popup_impression')
    }, 2800)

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
      aria-label="AlgoForce Presents Christmas Canvas 2026"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#FCF8F0] border border-[#E5DEC9] shadow-2xl overflow-hidden text-stone-900">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close seasonal greeting"
          className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/90 border border-stone-200 flex items-center justify-center text-stone-600 hover:text-stone-900"
        >
          <X size={16} />
        </button>

        {/* Minimal Illustrated Holiday Header */}
        <div className="relative bg-gradient-to-b from-[#1B4332] to-[#143527] text-white px-6 pt-8 pb-6 text-center overflow-hidden">
          {!reducedMotion && (
            <div aria-hidden="true" className="absolute inset-0 opacity-25 pointer-events-none">
              <span className="absolute top-3 left-8 w-1.5 h-1.5 rounded-full bg-[#E9C46A] animate-pulse" />
              <span className="absolute top-8 right-12 w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="absolute bottom-4 left-16 w-1.5 h-1.5 rounded-full bg-white" />
            </div>
          )}

          {/* Crisp SVG Tree Illustration */}
          <svg
            width="56"
            height="56"
            viewBox="0 0 64 64"
            fill="none"
            className="mx-auto mb-3"
            aria-hidden="true"
          >
            <circle cx="32" cy="10" r="3.5" fill="#E9C46A" />
            <path d="M32 14L18 32H46L32 14Z" fill="#52B788" />
            <path d="M32 24L14 46H50L32 24Z" fill="#40916C" />
            <rect x="28" y="46" width="8" height="9" rx="1.5" fill="#DDA15E" />
          </svg>

          <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-[#E9C46A] font-semibold">
            ALGOFORCE PRESENTS
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold mt-1 tracking-tight">
            Christmas Canvas 2026
          </h2>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7 text-center space-y-4">
          <p className="text-sm font-semibold text-[#9E2A2B] italic font-serif">
            &ldquo;Create a little magic. Share a little happiness.&rdquo;
          </p>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            Design your own personalized Christmas greeting card and share it with the people who matter.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleExplore}
              className="flex-1 py-3 px-5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <Sparkles size={15} />
              Create Your Christmas Card
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="py-3 px-4 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-xs sm:text-sm font-semibold transition"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
