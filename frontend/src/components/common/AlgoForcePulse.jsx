import { useEffect, useState } from 'react'
import { Bell, BellOff, CheckCircle2, Info, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import {
  enableWebPushNotifications,
  getCurrentPushSubscription,
  isIosDevice,
  isStandaloneMode,
  isWebPushSupported,
  registerRootServiceWorker,
} from '../../utils/webPush'

const DISMISS_KEY = 'af_pulse_prompt_dismissed_until'

export default function AlgoForcePulse() {
  const { session, isStaff } = useAuth()
  const [visible, setVisible] = useState(false)
  const [permission, setPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  )
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  const iosNotStandalone = isIosDevice() && !isStandaloneMode()
  const supported = isWebPushSupported()

  useEffect(() => {
    if (typeof window === 'undefined') return

    // Register root SW silently (never asks for notification permission on load)
    if ('serviceWorker' in navigator) {
      registerRootServiceWorker().catch(() => {})
    }

    const checkState = async () => {
      if (typeof Notification !== 'undefined') {
        setPermission(Notification.permission)
      }
      const existing = await getCurrentPushSubscription().catch(() => null)
      if (existing) {
        setSubscribed(true)
        setVisible(false)
        return
      }

      // If permission was already granted earlier, refresh subscription silently
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && supported) {
        enableWebPushNotifications({ accessToken: session?.access_token })
          .then(() => {
            setSubscribed(true)
            setVisible(false)
          })
          .catch(() => {})
        return
      }

      const dismissedUntil = Number(localStorage.getItem(DISMISS_KEY) || 0)
      if (Date.now() < dismissedUntil) return

      const timer = setTimeout(() => setVisible(true), 2200)
      return () => clearTimeout(timer)
    }

    checkState()
  }, [session?.access_token, supported])

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000))
    setVisible(false)
  }

  const handleEnable = async () => {
    setBusy(true)
    setStatusMsg('')
    try {
      const defaultTopics = isStaff
        ? ['ai_news', 'tech_announcements', 'daily_briefings', 'product_updates', 'workforce']
        : ['ai_news', 'tech_announcements', 'daily_briefings', 'product_updates']

      await enableWebPushNotifications({
        accessToken: session?.access_token,
        topics: defaultTopics,
      })
      setPermission('granted')
      setSubscribed(true)
      setStatusMsg('AlgoForce Pulse enabled! You will receive alerts directly in Chrome.')
      setTimeout(() => setVisible(false), 2400)
    } catch (err) {
      if (typeof Notification !== 'undefined') setPermission(Notification.permission)
      setStatusMsg(err.message || 'Unable to enable notifications.')
    } finally {
      setBusy(false)
    }
  }

  if (!supported && !iosNotStandalone) return null
  if (subscribed) return null

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => setVisible(true)}
        aria-label="Open AlgoForce Pulse Notifications"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-slate-200 shadow-lg text-xs font-semibold text-[#0A2A43] hover:border-[#2563EB] transition"
      >
        <Bell size={14} className="text-[#2563EB]" />
        <span className="hidden sm:inline">Alerts</span>
      </button>
    )
  }

  return (
    <aside
      aria-label="AlgoForce Pulse Notifications"
      className="fixed bottom-4 left-3 right-3 sm:left-5 sm:right-auto sm:w-[360px] z-40 rounded-2xl bg-white border border-slate-200 shadow-[0_18px_45px_-12px_rgba(10,42,67,0.22)] p-4 text-slate-900"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center flex-shrink-0">
            {permission === 'denied' ? <BellOff size={18} /> : <Bell size={18} />}
          </div>
          <div>
            <p className="text-xs font-bold text-[#0A2A43]">AlgoForce Pulse</p>
            <p className="text-[11px] text-slate-500">Real-time browser alerts</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss notification prompt"
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X size={15} />
        </button>
      </div>

      {iosNotStandalone ? (
        <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-[#0A2A43] flex items-center gap-1.5">
            <Info size={14} className="text-[#2563EB]" />
            iPhone / iPad Safari Requirement
          </p>
          <p className="text-[11px] leading-relaxed">
            Apple requires adding this site to your Home Screen (Share → <strong>Add to Home Screen</strong>) before web push notifications can be enabled on iOS/iPadOS.
          </p>
        </div>
      ) : permission === 'denied' ? (
        <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
          Notifications are currently blocked in Chrome. Click the site settings icon in Chrome&apos;s address bar → <strong>Notifications → Allow</strong>, then reload.
        </div>
      ) : (
        <>
          <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
            Get breaking AI breakthroughs, daily briefings, startup updates, and product alerts directly in Chrome—no app install required.
          </p>

          {statusMsg && (
            <p className="mt-2 text-[11px] font-medium text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 size={13} />
              {statusMsg}
            </p>
          )}

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleEnable}
              className="flex-1 py-2 px-3 rounded-xl bg-[#0A2A43] hover:bg-[#071f32] text-white text-xs font-semibold transition disabled:opacity-50"
            >
              {busy ? 'Connecting...' : 'Enable Notifications'}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            >
              Maybe Later
            </button>
          </div>
        </>
      )}
    </aside>
  )
}
