import express from 'express'
import rateLimit from 'express-rate-limit'
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js'
import { getSupabase } from '../config/database.js'
import { ensureVapidConfigured, sendWebPushCampaign } from '../services/pushService.js'

const router = express.Router()

const pushLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
})

const VALID_TOPICS = [
  'ai_news',
  'tech_announcements',
  'daily_briefings',
  'startup_opportunities',
  'events',
  'product_updates',
  'workforce',
]

router.get('/public-key', (_req, res) => {
  const { configured, publicKey } = ensureVapidConfigured()
  return res.json({ configured, publicKey })
})

router.post('/subscribe', pushLimiter, optionalAuth, async (req, res) => {
  try {
    const { subscription, topics, frequencyLimit = 'standard', visitorToken } = req.body || {}
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ error: 'Valid browser PushSubscription object is required.' })
    }

    const supabase = getSupabase()
    if (!supabase) {
      return res.status(503).json({ error: 'Push subscription storage requires backend service role.' })
    }

    const userRoles = req.user?.roles || []
    const isStaff = userRoles.some((r) =>
      ['intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin'].includes(r)
    )

    const cleanTopics = Array.isArray(topics)
      ? topics.filter((t) => VALID_TOPICS.includes(t) && (t !== 'workforce' || isStaff))
      : ['ai_news', 'tech_announcements', 'daily_briefings', 'product_updates']

    const payload = {
      endpoint: String(subscription.endpoint).trim(),
      p256dh: String(subscription.keys.p256dh),
      auth: String(subscription.keys.auth),
      user_id: req.userId || null,
      visitor_token: visitorToken ? String(visitorToken).slice(0, 80) : null,
      topics: cleanTopics,
      is_workforce_enabled: isStaff && cleanTopics.includes('workforce'),
      frequency_limit: ['realtime', 'standard', 'daily_digest'].includes(frequencyLimit)
        ? frequencyLimit
        : 'standard',
      user_agent: String(req.headers['user-agent'] || '').slice(0, 240),
      is_active: true,
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('push_subscriptions')
      .upsert(payload, { onConflict: 'endpoint' })
      .select('id, topics, frequency_limit, is_workforce_enabled, is_active')
      .single()

    if (error) return res.status(400).json({ error: error.message })
    return res.status(201).json({ subscribed: true, subscription: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.patch('/preferences', pushLimiter, optionalAuth, async (req, res) => {
  try {
    const { endpoint, visitorToken, topics, frequencyLimit } = req.body || {}
    if (!endpoint) return res.status(400).json({ error: 'endpoint is required.' })

    const supabase = getSupabase()
    if (!supabase) return res.status(503).json({ error: 'Database unavailable.' })

    const { data: existing } = await supabase
      .from('push_subscriptions')
      .select('id, user_id, visitor_token')
      .eq('endpoint', String(endpoint).trim())
      .maybeSingle()

    if (!existing) return res.status(404).json({ error: 'Subscription not found.' })

    const ownsByUser = Boolean(req.userId && existing.user_id === req.userId)
    const ownsByVisitor = Boolean(visitorToken && existing.visitor_token && existing.visitor_token === visitorToken)
    if (!ownsByUser && !ownsByVisitor) {
      return res.status(403).json({ error: 'Not authorized to update this subscription.' })
    }

    const isStaff = (req.user?.roles || []).some((r) =>
      ['intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin'].includes(r)
    )

    const updates = { updated_at: new Date().toISOString() }
    if (Array.isArray(topics)) {
      updates.topics = topics.filter((t) => VALID_TOPICS.includes(t) && (t !== 'workforce' || isStaff))
      updates.is_workforce_enabled = isStaff && updates.topics.includes('workforce')
    }
    if (['realtime', 'standard', 'daily_digest'].includes(frequencyLimit)) {
      updates.frequency_limit = frequencyLimit
    }

    const { data, error } = await supabase
      .from('push_subscriptions')
      .update(updates)
      .eq('id', existing.id)
      .select('id, topics, frequency_limit, is_workforce_enabled, is_active')
      .single()

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ updated: true, subscription: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/unsubscribe', pushLimiter, optionalAuth, async (req, res) => {
  try {
    const { endpoint, visitorToken } = req.body || {}
    if (!endpoint) return res.status(400).json({ error: 'endpoint is required.' })

    const supabase = getSupabase()
    if (!supabase) return res.status(503).json({ error: 'Database unavailable.' })

    const { data: existing } = await supabase
      .from('push_subscriptions')
      .select('id, user_id, visitor_token')
      .eq('endpoint', String(endpoint).trim())
      .maybeSingle()

    if (!existing) return res.json({ unsubscribed: true })

    const ownsByUser = Boolean(req.userId && existing.user_id === req.userId)
    const ownsByVisitor = Boolean(visitorToken && existing.visitor_token && existing.visitor_token === visitorToken)
    if (!ownsByUser && !ownsByVisitor && !req.user?.roles?.includes('admin')) {
      return res.status(403).json({ error: 'Not authorized to remove this subscription.' })
    }

    await supabase.from('push_subscriptions').delete().eq('id', existing.id)
    return res.json({ unsubscribed: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/test-self', pushLimiter, optionalAuth, async (req, res) => {
  try {
    const { endpoint, visitorToken, title, body, url } = req.body || {}
    if (!endpoint) return res.status(400).json({ error: 'Subscription endpoint is required.' })

    const supabase = getSupabase()
    if (!supabase) return res.status(503).json({ error: 'Database unavailable.' })

    const { data: existing } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('endpoint', String(endpoint).trim())
      .maybeSingle()

    if (!existing) return res.status(404).json({ error: 'Subscription not registered yet.' })

    const ownsByUser = Boolean(req.userId && existing.user_id === req.userId)
    const ownsByVisitor = Boolean(visitorToken && existing.visitor_token && existing.visitor_token === visitorToken)
    if (!ownsByUser && !ownsByVisitor) {
      return res.status(403).json({ error: 'Subscription ownership verification failed.' })
    }

    const result = await sendWebPushCampaign({
      title: title || 'AlgoForce Pulse Test',
      body: body || 'Real VAPID web push verified — clicking opens AlgoForce Intelligence.',
      url: url || '/intelligence',
      category: 'ai_news',
      singleSubscription: existing,
      skipFrequencyCheck: true,
    })

    return res.json({ success: true, ...result })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.get('/admin/stats', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const supabase = getSupabase() || req.supabase
    const [{ count: activeCount }, { data: logs }] = await Promise.all([
      supabase.from('push_subscriptions').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('push_delivery_logs').select('*').order('created_at', { ascending: false }).limit(20),
    ])
    return res.json({ activeSubscribers: activeCount || 0, logs: logs || [] })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/admin/send', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { title, body, url = '/intelligence', category = 'ai_news', audience = 'all', dedupKey = null } = req.body || {}
    if (!title || !body) return res.status(400).json({ error: 'Title and body are required.' })

    const result = await sendWebPushCampaign({
      title: String(title).trim(),
      body: String(body).trim(),
      url: String(url).trim() || '/intelligence',
      category,
      audience,
      dedupKey: dedupKey ? String(dedupKey).trim() : null,
      sentBy: req.userId,
    })

    return res.json({ success: true, ...result })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
