import { createRequire } from 'module'
import { getSupabase } from '../config/database.js'

const require = createRequire(import.meta.url)
const webpush = require('web-push')

let vapidConfigured = false

export function ensureVapidConfigured() {
  const pub = process.env.VAPID_PUBLIC_KEY?.trim()
  const priv = process.env.VAPID_PRIVATE_KEY?.trim()
  const subject = process.env.VAPID_SUBJECT?.trim() || 'mailto:hello@algoforceaii.com'
  if (!pub || !priv) return { configured: false, publicKey: pub || null }
  if (!vapidConfigured) {
    webpush.setVapidDetails(subject, pub, priv)
    vapidConfigured = true
  }
  return { configured: true, publicKey: pub }
}

const FREQUENCY_COOLDOWN_MS = {
  realtime: 60 * 1000,          // 1 min
  standard: 60 * 60 * 1000,     // 1 hour
  daily_digest: 20 * 3600 * 1000, // ~20 hours
}

export async function sendWebPushCampaign({
  title,
  body,
  url = '/intelligence',
  category = 'ai_news',
  audience = 'all',
  dedupKey = null,
  sentBy = null,
  singleSubscription = null,
  skipFrequencyCheck = false,
}) {
  const { configured } = ensureVapidConfigured()
  if (!configured) {
    throw new Error('VAPID keys are not configured on the backend server.')
  }

  const supabase = getSupabase()
  if (dedupKey && supabase) {
    const { data: existingLog } = await supabase
      .from('push_delivery_logs')
      .select('id')
      .eq('dedup_key', dedupKey)
      .maybeSingle()
    if (existingLog) {
      return { deduplicated: true, sentCount: 0, failedCount: 0, expiredCleaned: 0 }
    }
  }

  let targets = []
  if (singleSubscription) {
    targets = [singleSubscription]
  } else if (supabase) {
    let query = supabase.from('push_subscriptions').select('*').eq('is_active', true)
    if (audience === 'staff') query = query.eq('is_workforce_enabled', true)
    const { data, error } = await query
    if (error) throw error
    targets = (data || []).filter((sub) => {
      if (audience === 'staff') return Boolean(sub.is_workforce_enabled)
      const topics = Array.isArray(sub.topics) ? sub.topics : []
      return topics.includes(category) || audience === 'all'
    })
  }

  const payload = JSON.stringify({
    title,
    body,
    url,
    category,
    tag: dedupKey || `algoforce-${category}-${Date.now()}`,
    timestamp: Date.now(),
  })

  let sentCount = 0
  let failedCount = 0
  let expiredCleaned = 0
  const now = Date.now()

  for (const sub of targets) {
    if (!skipFrequencyCheck && sub.last_notified_at) {
      const cooldown = FREQUENCY_COOLDOWN_MS[sub.frequency_limit] ?? FREQUENCY_COOLDOWN_MS.standard
      if (now - new Date(sub.last_notified_at).getTime() < cooldown) {
        continue
      }
    }

    const pushSubscription = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.p256dh,
        auth: sub.auth,
      },
    }

    try {
      await webpush.sendNotification(pushSubscription, payload, { TTL: 86400 })
      sentCount += 1
      if (supabase && sub.id) {
        await supabase
          .from('push_subscriptions')
          .update({ last_notified_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('id', sub.id)
      }
    } catch (err) {
      const status = err?.statusCode
      if ((status === 404 || status === 410) && supabase && sub.id) {
        await supabase.from('push_subscriptions').delete().eq('id', sub.id)
        expiredCleaned += 1
      } else {
        failedCount += 1
      }
    }
  }

  if (supabase && (sentCount > 0 || failedCount > 0 || expiredCleaned > 0 || dedupKey)) {
    await supabase.from('push_delivery_logs').insert({
      dedup_key: dedupKey,
      title,
      body,
      target_url: url,
      category,
      audience: singleSubscription ? 'self_test' : audience,
      sent_count: sentCount,
      failed_count: failedCount,
      expired_cleaned: expiredCleaned,
      sent_by: sentBy,
    })
  }

  return { deduplicated: false, sentCount, failedCount, expiredCleaned }
}
