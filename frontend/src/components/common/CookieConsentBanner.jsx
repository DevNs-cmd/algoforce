import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import { useConsent } from '../../contexts/ConsentContext'

export default function CookieConsentBanner() {
  const {
    consent,
    bannerOpen,
    customizing,
    setCustomizing,
    setBannerOpen,
    acceptAll,
    rejectNonEssential,
    savePreferences,
  } = useConsent()

  const [functional, setFunctional] = useState(Boolean(consent?.functional))
  const [analytics, setAnalytics] = useState(Boolean(consent?.analytics))
  const [marketing, setMarketing] = useState(Boolean(consent?.marketing))

  useEffect(() => {
    setFunctional(Boolean(consent?.functional))
    setAnalytics(Boolean(consent?.analytics))
    setMarketing(Boolean(consent?.marketing))
  }, [consent])

  if (!bannerOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-consent-title"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-xl max-h-[82vh] overflow-y-auto z-[999999] rounded-2xl bg-white/95 backdrop-blur-xl border border-[#dce3ec] shadow-[0_24px_55px_-12px_rgba(10,42,67,0.32)] p-4 sm:p-5 text-[#0A2A43]"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center flex-shrink-0">
            <ShieldCheck size={17} />
          </span>
          <h2 id="cookie-consent-title" className="text-sm font-bold text-[#0A2A43]">
            Cookie &amp; Privacy Preferences
          </h2>
        </div>
        {consent && (
          <button
            type="button"
            onClick={() => setBannerOpen(false)}
            aria-label="Close cookie preferences"
            className="p-1 rounded-lg text-slate-400 hover:text-[#0A2A43] hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <p className="text-xs text-[#4A5769] leading-relaxed mb-3.5">
        AlgoForce uses essential cookies for authentication and security. Optional functional, analytics, and advertising cookies are only activated with your consent. Read our{' '}
        <Link to="/cookie-policy" className="text-[#2563EB] underline font-medium">
          Cookie Policy
        </Link>{' '}
        and{' '}
        <Link to="/privacy-policy" className="text-[#2563EB] underline font-medium">
          Privacy Policy
        </Link>
        .
      </p>

      {customizing && (
        <div className="mb-4 space-y-2.5 rounded-xl bg-[#f8f9fb] border border-[#e3e8f0] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-[#0A2A43] block">Essential Cookies</span>
              <span className="text-[11px] text-[#5A6678]">Required for session security &amp; login.</span>
            </div>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              Always Active
            </span>
          </div>

          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <div>
              <span className="font-semibold text-[#0A2A43] block">Functional Preferences</span>
              <span className="text-[11px] text-[#5A6678]">Remembers workspace &amp; UI choices.</span>
            </div>
            <input
              type="checkbox"
              checked={functional}
              onChange={(e) => setFunctional(e.target.checked)}
              className="h-4 w-4 accent-[#0A2A43] rounded"
            />
          </label>

          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <div>
              <span className="font-semibold text-[#0A2A43] block">Analytics</span>
              <span className="text-[11px] text-[#5A6678]">Helps us understand aggregate usage.</span>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="h-4 w-4 accent-[#0A2A43] rounded"
            />
          </label>

          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <div>
              <span className="font-semibold text-[#0A2A43] block">Advertising &amp; Marketing</span>
              <span className="text-[11px] text-[#5A6678]">Controls third-party AdSense embeds.</span>
            </div>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="h-4 w-4 accent-[#0A2A43] rounded"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={acceptAll}
          className="px-4 py-2 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={rejectNonEssential}
          className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0A2A43] border border-[#dce3ec] text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        >
          Reject Non-Essential
        </button>
        {customizing ? (
          <button
            type="button"
            onClick={() => savePreferences({ functional, analytics, marketing })}
            className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            Save Preferences
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCustomizing(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#4A5769] hover:text-[#0A2A43] hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <SlidersHorizontal size={13} />
            <span>Customize</span>
          </button>
        )}
      </div>
    </div>
  )
}
