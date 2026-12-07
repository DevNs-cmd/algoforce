const API_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com')

const EDGE_PUSH_URL = `${import.meta.env.VITE_SUPABASE_URL || 'https://uszfrhgcpmupazqhihak.supabase.co'}/functions/v1/push-subscribe`
const FALLBACK_VAPID_PUBLIC_KEY = 'BEAdRWNW3igiVSp6QlBEjbDDFf5UW8JLMrDzK0QhduTpO2w7ri_tbHpTDKH8jP0fvnTD5qRZ_Qt_E_N3pHwM-F4'

export const PULSE_TOPICS = [
  { id: 'ai_news', label: 'Important AI News' },
  { id: 'tech_announcements', label: 'Major Tech Announcements' },
  { id: 'daily_briefings', label: 'Daily AI Briefings' },
  { id: 'startup_opportunities', label: 'Startup Opportunities' },
  { id: 'events', label: 'Relevant Events' },
  { id: 'product_updates', label: 'AlgoForce Product Updates' },
  { id: 'workforce', label: 'Workforce Alerts (Staff Only)', staffOnly: true },
]

export function isIosDevice() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function isStandaloneMode() {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
}

export function isWebPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function getOrCreateVisitorToken() {
  try {
    const key = 'af_pulse_visitor_token'
    let token = localStorage.getItem(key)
    if (!token) {
      token = (crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 64)
      localStorage.setItem(key, token)
    }
    return token
  } catch {
    return null
  }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export async function getVapidPublicKey() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/push/public-key`, { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      if (data?.publicKey) return data.publicKey
    }
  } catch {
    // Fallback to build-time env var
  }
  return import.meta.env.VITE_VAPID_PUBLIC_KEY || FALLBACK_VAPID_PUBLIC_KEY
}

export async function registerRootServiceWorker() {
  if (!('serviceWorker' in navigator)) return null
  const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  await navigator.serviceWorker.ready
  return registration
}

export async function getCurrentPushSubscription() {
  if (!isWebPushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration('/')
  if (!reg) return null
  return reg.pushManager.getSubscription()
}

export async function enableWebPushNotifications({
  accessToken = null,
  topics = ['ai_news', 'tech_announcements', 'daily_briefings', 'product_updates'],
  frequencyLimit = 'standard',
} = {}) {
  if (!isWebPushSupported()) {
    throw new Error('Browser notifications are not supported in this browser.')
  }

  let permission = Notification.permission
  if (permission === 'default') {
    permission = await Notification.requestPermission()
  }

  if (permission === 'denied') {
    throw new Error('Notification permission is blocked in your browser site settings.')
  }
  if (permission !== 'granted') {
    throw new Error('Notification permission was dismissed.')
  }

  const publicKey = await getVapidPublicKey()
  if (!publicKey) {
    throw new Error('Web push VAPID public key is not configured yet.')
  }

  const reg = await registerRootServiceWorker()
  let subscription = await reg.pushManager.getSubscription()
  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    })
  }

  const visitorToken = getOrCreateVisitorToken()
  const headers = { 'Content-Type': 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  try {
    const res = await fetch(`${API_BASE_URL}/api/push/subscribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        topics,
        frequencyLimit,
        visitorToken,
      }),
    })
    if (res.ok) {
      const data = await res.json()
      return { subscription, serverData: data }
    }
  } catch {
    // Fallback to Supabase Edge Function when Render backend is sleeping
  }

  const edgeRes = await fetch(EDGE_PUSH_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'subscribe',
      subscription: subscription.toJSON(),
      topics,
      frequencyLimit,
      visitorToken,
    }),
  })
  const edgeData = await edgeRes.json()
  if (!edgeRes.ok) {
    throw new Error(edgeData.error || 'Could not save push subscription.')
  }

  return { subscription, serverData: edgeData }
}

export async function updatePushPreferences({ accessToken = null, topics, frequencyLimit }) {
  const sub = await getCurrentPushSubscription()
  if (!sub) throw new Error('No active push subscription found.')
  const visitorToken = getOrCreateVisitorToken()
  const headers = { 'Content-Type': 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  try {
    const res = await fetch(`${API_BASE_URL}/api/push/preferences`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        endpoint: sub.endpoint,
        visitorToken,
        topics,
        frequencyLimit,
      }),
    })
    if (res.ok) return await res.json()
  } catch {
    // Fallback to Edge Function
  }

  const edgeRes = await fetch(EDGE_PUSH_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'preferences',
      endpoint: sub.endpoint,
      topics,
      frequencyLimit,
    }),
  })
  const data = await edgeRes.json()
  if (!edgeRes.ok) throw new Error(data.error || 'Failed to update preferences.')
  return data
}

export async function unsubscribeWebPush({ accessToken = null } = {}) {
  const sub = await getCurrentPushSubscription()
  const visitorToken = getOrCreateVisitorToken()
  if (sub) {
    const headers = { 'Content-Type': 'application/json' }
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`
    await fetch(`${API_BASE_URL}/api/push/unsubscribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ endpoint: sub.endpoint, visitorToken }),
    }).catch(() => {})
    await fetch(EDGE_PUSH_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'unsubscribe', endpoint: sub.endpoint }),
    }).catch(() => {})
    await sub.unsubscribe().catch(() => {})
  }
  return true
}

const EDGE_SEND_PUSH_URL = `${import.meta.env.VITE_SUPABASE_URL || 'https://uszfrhgcpmupazqhihak.supabase.co'}/functions/v1/send-push`

export async function sendSelfTestPush({ accessToken = null, title, body, url } = {}) {
  const sub = await getCurrentPushSubscription()
  if (!sub) throw new Error('Enable notifications first before sending a test.')
  const visitorToken = getOrCreateVisitorToken()
  const headers = { 'Content-Type': 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  try {
    const res = await fetch(`${API_BASE_URL}/api/push/test-self`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        endpoint: sub.endpoint,
        visitorToken,
        title,
        body,
        url,
      }),
    })
    if (res.ok) return await res.json()
  } catch {
    // Fallback to Supabase Edge Function
  }

  const edgeRes = await fetch(EDGE_SEND_PUSH_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'test_self',
      endpoint: sub.endpoint,
      visitorToken,
      title,
      body,
      url,
    }),
  })
  const data = await edgeRes.json()
  if (!edgeRes.ok) throw new Error(data.error || 'Test push failed.')
  return data
}
