import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

const STORAGE_KEY = 'af_cookie_consent_v1'
const CONSENT_VERSION = 'v1.0'

const API_BASE = import.meta.env.DEV
  ? '/api'
  : `${import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com'}/api`

const ConsentContext = createContext(null)

function getOrCreateSessionId() {
  try {
    let sid = sessionStorage.getItem('af_consent_sid')
    if (!sid) {
      sid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
      sessionStorage.setItem('af_consent_sid', sid)
    }
    return sid
  } catch {
    return null
  }
}

export async function recordConsentEvent(payload) {
  try {
    if (supabase) {
      await supabase.from('consent_records').insert({
        session_id: getOrCreateSessionId(),
        consent_type: payload.consentType,
        consent_version: CONSENT_VERSION,
        essential_accepted: payload.essentialAccepted ?? true,
        functional_accepted: Boolean(payload.functionalAccepted),
        analytics_accepted: Boolean(payload.analyticsAccepted),
        marketing_accepted: Boolean(payload.marketingAccepted),
        privacy_acknowledged: Boolean(payload.privacyAcknowledged),
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 240) : null,
      })
      return
    }
    await fetch(`${API_BASE}/operations/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        consentVersion: CONSENT_VERSION,
        sessionId: getOrCreateSessionId(),
        ...payload,
      }),
    })
  } catch {
    // Non-blocking audit log
  }
}

export function ConsentProvider({ children }) {
  const [consent, setConsent] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })
  const [bannerOpen, setBannerOpen] = useState(() => !consent)
  const [customizing, setCustomizing] = useState(false)

  // Dynamically load non-essential AdSense script ONLY after explicit marketing consent
  useEffect(() => {
    if (!consent?.marketing) return
    if (document.getElementById('af-adsense-script')) return
    const script = document.createElement('script')
    script.id = 'af-adsense-script'
    script.async = true
    script.crossOrigin = 'anonymous'
    script.src =
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9511996003332864'
    document.head.appendChild(script)
  }, [consent?.marketing])

  const persist = (prefs) => {
    const next = {
      essential: true,
      functional: Boolean(prefs.functional),
      analytics: Boolean(prefs.analytics),
      marketing: Boolean(prefs.marketing),
      version: CONSENT_VERSION,
      timestamp: new Date().toISOString(),
    }
    setConsent(next)
    setBannerOpen(false)
    setCustomizing(false)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage quota
    }
    recordConsentEvent({
      consentType: 'cookie_preferences',
      essentialAccepted: true,
      functionalAccepted: next.functional,
      analyticsAccepted: next.analytics,
      marketingAccepted: next.marketing,
      privacyAcknowledged: true,
    })
  }

  const acceptAll = () => persist({ functional: true, analytics: true, marketing: true })
  const rejectNonEssential = () => persist({ functional: false, analytics: false, marketing: false })
  const openPreferences = () => {
    setCustomizing(true)
    setBannerOpen(true)
  }

  return (
    <ConsentContext.Provider
      value={{
        consent,
        bannerOpen,
        customizing,
        setCustomizing,
        setBannerOpen,
        acceptAll,
        rejectNonEssential,
        savePreferences: persist,
        openPreferences,
        consentVersion: CONSENT_VERSION,
      }}
    >
      {children}
    </ConsentContext.Provider>
  )
}

export function useConsent() {
  const ctx = useContext(ConsentContext)
  if (!ctx) {
    return {
      consent: null,
      bannerOpen: false,
      customizing: false,
      setCustomizing: () => {},
      setBannerOpen: () => {},
      acceptAll: () => {},
      rejectNonEssential: () => {},
      savePreferences: () => {},
      openPreferences: () => {},
      consentVersion: CONSENT_VERSION,
    }
  }
  return ctx
}
