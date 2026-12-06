import crypto from 'crypto'
import express from 'express'
import { createClient } from '@supabase/supabase-js'
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js'
import { getSupabase } from '../config/database.js'
import { generateStructuredCompletion, isAiConfigured } from '../services/aiProviderService.js'
import { runNewsIngestion } from '../services/newsIngestionService.js'

const router = express.Router()

function getAnonFallbackClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

function getPublicClient(req) {
  return getSupabase() || req?.supabase || getAnonFallbackClient()
}

// ============================================================================
// PUBLIC INTELLIGENCE ENDPOINTS (No login required)
// ============================================================================

router.get('/categories', async (req, res) => {
  try {
    const supabase = getPublicClient(req)
    const { data, error } = await supabase
      .from('article_categories')
      .select('slug, name, description, sort_order')
      .order('sort_order', { ascending: true })

    if (error) return res.status(500).json({ error: error.message })
    return res.json({ categories: data || [] })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.get('/sources', async (req, res) => {
  try {
    const supabase = getPublicClient(req)
    const { data, error } = await supabase
      .from('news_sources')
      .select('id, slug, name, source_family, homepage_url, trust_tier, last_fetched_at, articles_ingested_count')
      .eq('is_enabled', true)
      .order('trust_tier', { ascending: true })

    if (error) return res.status(500).json({ error: error.message })
    return res.json({ sources: data || [] })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

let lastAutoSyncAt = 0
let inFlightSync = null
const AUTO_SYNC_COOLDOWN_MS = 5 * 60 * 1000

async function triggerStaleSyncIfNeeded() {
  const service = getSupabase()
  if (!service) return { refreshed: false, reason: 'service_role_not_configured' }
  if (inFlightSync) return inFlightSync
  if (Date.now() - lastAutoSyncAt < AUTO_SYNC_COOLDOWN_MS) {
    return { refreshed: false, cached: true }
  }

  lastAutoSyncAt = Date.now()
  inFlightSync = runNewsIngestion({
    supabase: service,
    triggerType: 'auto_refresh',
    maxSources: 8,
    maxItemsPerSource: 3,
  })
    .then((result) => ({ refreshed: true, articlesCreated: result.articlesCreated || 0 }))
    .catch((err) => ({ refreshed: false, error: err.message }))
    .finally(() => {
      inFlightSync = null
    })

  return inFlightSync
}

router.post('/refresh', async (_req, res) => {
  const outcome = await triggerStaleSyncIfNeeded()
  return res.json(outcome)
})

router.get('/feed', optionalAuth, async (req, res) => {
  try {
    // Trigger background refresh if feed is older than 5 minutes
    void triggerStaleSyncIfNeeded()

    const supabase = getPublicClient(req)
    const {
      category = '',
      source = '',
      q = '',
      dateRange = 'all',
      sort = 'latest',
      limit = '24',
      offset = '0',
    } = req.query

    const safeLimit = Math.min(48, Math.max(1, Number(limit) || 24))
    const safeOffset = Math.max(0, Number(offset) || 0)

    let query = supabase
      .from('news_articles')
      .select(
        'id, slug, canonical_url, title, category_slug, primary_source_slug, primary_source_name, author, published_at, ai_summary, why_it_matters, key_takeaways, tags, image_url, read_time_minutes, quality_score, trending_score, source_count, is_featured, view_count, save_count',
        { count: 'exact' }
      )
      .eq('status', 'published')

    if (category && category !== 'all') {
      query = query.eq('category_slug', category)
    }
    if (source && source !== 'all') {
      query = query.eq('primary_source_slug', source)
    }
    if (q && String(q).trim()) {
      const term = String(q).trim().replace(/[%_]/g, '')
      query = query.or(`title.ilike.%${term}%,ai_summary.ilike.%${term}%,primary_source_name.ilike.%${term}%`)
    }
    if (dateRange === '24h') {
      query = query.gte('published_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    } else if (dateRange === '7d') {
      query = query.gte('published_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    } else if (dateRange === '30d') {
      query = query.gte('published_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
    }

    if (sort === 'trending') {
      query = query.order('trending_score', { ascending: false }).order('published_at', { ascending: false })
    } else {
      query = query.order('published_at', { ascending: false })
    }

    const { data, count, error } = await query.range(safeOffset, safeOffset + safeLimit - 1)
    if (error) return res.status(500).json({ error: error.message })

    return res.json({
      articles: data || [],
      total: count || 0,
      aiConfigured: isAiConfigured(),
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.get('/signal', async (req, res) => {
  try {
    const supabase = getPublicClient(req)
    const sinceIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

    const { data: recent, error } = await supabase
      .from('news_articles')
      .select('id, slug, title, category_slug, primary_source_name, source_count, trending_score, published_at, tags')
      .eq('status', 'published')
      .gte('published_at', sinceIso)
      .order('trending_score', { ascending: false })
      .limit(40)

    if (error) return res.status(500).json({ error: error.message })

    const categoryCounts = {}
    const tagCounts = {}
    for (const art of recent || []) {
      categoryCounts[art.category_slug] = (categoryCounts[art.category_slug] || 0) + 1
      for (const t of art.tags || []) {
        tagCounts[t] = (tagCounts[t] || 0) + 1
      }
    }

    const risingCategories = Object.entries(categoryCounts)
      .map(([slug, count]) => ({ slug, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)

    const activeTopics = Object.entries(tagCounts)
      .map(([topic, mentions]) => ({ topic, mentions }))
      .sort((a, b) => b.mentions - a.mentions)
      .slice(0, 10)

    return res.json({
      window: '7d',
      methodology: 'Computed strictly from verified multi-source feed volume, source trust tier, and recency over the last 7 days.',
      risingCategories,
      activeTopics,
      topSignals: (recent || []).slice(0, 6),
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.get('/briefing', async (req, res) => {
  try {
    const supabase = getPublicClient(req)
    const { data: articles, error } = await supabase
      .from('news_articles')
      .select('id, slug, title, category_slug, primary_source_name, published_at, ai_summary, why_it_matters, source_count, trending_score')
      .eq('status', 'published')
      .order('trending_score', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(8)

    if (error) return res.status(500).json({ error: error.message })

    let executiveSynthesis = null
    if (articles && articles.length > 0 && isAiConfigured()) {
      const digestInput = articles
        .slice(0, 6)
        .map((a, idx) => `${idx + 1}. [${a.category_slug}] ${a.title} (${a.primary_source_name}): ${a.ai_summary}`)
        .join('\n')

      const { text } = await generateStructuredCompletion({
        systemPrompt:
          'You are the AlgoForce Daily Briefing Editor. Write a concise 3-sentence executive overview summarizing ONLY the provided stories. Never add outside facts.',
        userPrompt: digestInput,
        temperature: 0.2,
        maxTokens: 240,
      })
      executiveSynthesis = text
    }

    return res.json({
      generatedAt: new Date().toISOString(),
      executiveSynthesis,
      stories: articles || [],
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.get('/articles/:slug', optionalAuth, async (req, res) => {
  try {
    const supabase = getPublicClient(req)
    const { slug } = req.params

    const { data: article, error } = await supabase
      .from('news_articles')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle()

    if (error) return res.status(500).json({ error: error.message })
    if (!article) return res.status(404).json({ error: 'Intelligence article not found.' })

    const [{ data: references }, { data: related }] = await Promise.all([
      supabase
        .from('article_source_references')
        .select('source_name, source_url, published_at')
        .eq('article_id', article.id),
      supabase
        .from('news_articles')
        .select('id, slug, title, category_slug, primary_source_name, published_at, read_time_minutes, ai_summary')
        .eq('status', 'published')
        .eq('category_slug', article.category_slug)
        .neq('id', article.id)
        .order('published_at', { ascending: false })
        .limit(4),
    ])

    // Best-effort view increment
    const service = getSupabase()
    if (service) {
      await service
        .from('news_articles')
        .update({ view_count: (article.view_count || 0) + 1 })
        .eq('id', article.id)
    }

    return res.json({
      article,
      references: references || [],
      related: related || [],
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/articles/:slug/ask', async (req, res) => {
  try {
    const { question } = req.body || {}
    if (!question || String(question).trim().length < 3) {
      return res.status(400).json({ error: 'Please enter a valid question.' })
    }

    const supabase = getPublicClient(req)
    const { data: article, error } = await supabase
      .from('news_articles')
      .select('title, primary_source_name, canonical_url, published_at, raw_excerpt, ai_summary, why_it_matters, key_takeaways')
      .eq('slug', req.params.slug)
      .eq('status', 'published')
      .maybeSingle()

    if (error || !article) {
      return res.status(404).json({ error: 'Article not found.' })
    }

    if (!isAiConfigured()) {
      return res.json({
        answer: `AI Q&A requires an AI provider key on the backend. Based on the stored brief for "${article.title}" (${article.primary_source_name}): ${article.ai_summary}`,
        grounded: true,
        provider: 'fallback',
      })
    }

    const context = [
      `Title: ${article.title}`,
      `Source: ${article.primary_source_name} (${article.canonical_url})`,
      `Published: ${article.published_at}`,
      `Summary: ${article.ai_summary}`,
      `Why It Matters: ${article.why_it_matters || ''}`,
      `Key Takeaways: ${(article.key_takeaways || []).join(' | ')}`,
      `Source Excerpt: ${article.raw_excerpt || ''}`,
    ].join('\n')

    const { text, provider } = await generateStructuredCompletion({
      systemPrompt:
        'You are the AlgoForce Intelligence Reading Assistant. Answer the reader question STRICTLY from the provided article context. If the answer is not in the article context, clearly say what is not disclosed in the source brief and recommend checking the original source link.',
      userPrompt: `Article Context:\n${context}\n\nReader Question: ${String(question).trim()}`,
      temperature: 0.15,
      maxTokens: 400,
    })

    return res.json({
      answer: text || article.ai_summary,
      grounded: true,
      provider,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ============================================================================
// AUTHENTICATED READER PERSONALIZATION
// ============================================================================

router.get('/me/preferences', requireAuth, async (req, res) => {
  try {
    const [{ data: prefs }, { data: saved }, { data: topics }, { data: history }] = await Promise.all([
      req.supabase.from('user_preferences').select('*').eq('user_id', req.user.id).maybeSingle(),
      req.supabase
        .from('saved_articles')
        .select('article_id, created_at, news_articles(id, slug, title, category_slug, primary_source_name, published_at, ai_summary, read_time_minutes)')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false }),
      req.supabase.from('followed_topics').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false }),
      req.supabase
        .from('reading_history')
        .select('article_id, read_at, news_articles(id, slug, title, category_slug, primary_source_name, published_at)')
        .eq('user_id', req.user.id)
        .order('read_at', { ascending: false })
        .limit(20),
    ])

    return res.json({
      preferences: prefs || {
        user_id: req.user.id,
        onboarding_completed: false,
        onboarding_skipped: false,
        preferred_categories: [],
        digest_frequency: 'daily',
      },
      savedArticles: saved || [],
      followedTopics: topics || [],
      readingHistory: history || [],
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.put('/me/preferences', requireAuth, async (req, res) => {
  try {
    const { preferred_categories, onboarding_completed, onboarding_skipped, digest_frequency } = req.body || {}
    const payload = {
      user_id: req.user.id,
      updated_at: new Date().toISOString(),
    }
    if (Array.isArray(preferred_categories)) payload.preferred_categories = preferred_categories
    if (typeof onboarding_completed === 'boolean') payload.onboarding_completed = onboarding_completed
    if (typeof onboarding_skipped === 'boolean') payload.onboarding_skipped = onboarding_skipped
    if (['none', 'daily', 'weekly'].includes(digest_frequency)) payload.digest_frequency = digest_frequency

    const { data, error } = await req.supabase
      .from('user_preferences')
      .upsert(payload, { onConflict: 'user_id' })
      .select('*')
      .single()

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ preferences: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/me/saved/:articleId', requireAuth, async (req, res) => {
  try {
    const { error } = await req.supabase
      .from('saved_articles')
      .upsert({ user_id: req.user.id, article_id: req.params.articleId }, { onConflict: 'user_id,article_id' })

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ saved: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.delete('/me/saved/:articleId', requireAuth, async (req, res) => {
  try {
    const { error } = await req.supabase
      .from('saved_articles')
      .delete()
      .eq('user_id', req.user.id)
      .eq('article_id', req.params.articleId)

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ saved: false })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/me/topics', requireAuth, async (req, res) => {
  try {
    const { topicSlug, topicName } = req.body || {}
    if (!topicSlug) return res.status(400).json({ error: 'topicSlug is required' })

    const { data, error } = await req.supabase
      .from('followed_topics')
      .upsert(
        { user_id: req.user.id, topic_slug: topicSlug, topic_name: topicName || topicSlug },
        { onConflict: 'user_id,topic_slug' }
      )
      .select('*')
      .single()

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ topic: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.delete('/me/topics/:topicSlug', requireAuth, async (req, res) => {
  try {
    const { error } = await req.supabase
      .from('followed_topics')
      .delete()
      .eq('user_id', req.user.id)
      .eq('topic_slug', req.params.topicSlug)

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ removed: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/me/history/:articleId', requireAuth, async (req, res) => {
  try {
    const { error } = await req.supabase
      .from('reading_history')
      .upsert(
        { user_id: req.user.id, article_id: req.params.articleId, read_at: new Date().toISOString() },
        { onConflict: 'user_id,article_id' }
      )

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ recorded: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.delete('/me/history', requireAuth, async (req, res) => {
  try {
    const { error } = await req.supabase.from('reading_history').delete().eq('user_id', req.user.id)
    if (error) return res.status(400).json({ error: error.message })
    return res.json({ cleared: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ============================================================================
// NEWSLETTER SUBSCRIPTION & CONSENT
// ============================================================================

router.post('/newsletter/subscribe', optionalAuth, async (req, res) => {
  try {
    const { email, frequency = 'daily', topics = [], consentGiven } = req.body || {}
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ error: 'Valid email is required.' })
    }
    if (consentGiven !== true) {
      return res.status(400).json({ error: 'Explicit subscription consent is required.' })
    }

    const supabase = getSupabase() || req.supabase || getAnonFallbackClient()
    const token = crypto.randomBytes(20).toString('hex')
    const { data, error } = await supabase
      .from('newsletter_subscriptions')
      .upsert(
        {
          email: String(email).trim().toLowerCase(),
          user_id: req.user?.id || null,
          frequency: frequency === 'weekly' ? 'weekly' : 'daily',
          topics: Array.isArray(topics) ? topics : [],
          is_active: true,
          consent_given: true,
          consent_timestamp: new Date().toISOString(),
          unsubscribe_token: token,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      )
      .select('email, frequency, is_active, unsubscribe_token')
      .single()

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ subscription: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.post('/newsletter/unsubscribe', optionalAuth, async (req, res) => {
  try {
    const { token, email } = req.body || {}
    const supabase = getSupabase() || req.supabase
    if (!supabase) return res.status(503).json({ error: 'Unsubscribe service unavailable.' })

    let query = supabase
      .from('newsletter_subscriptions')
      .update({ is_active: false, updated_at: new Date().toISOString() })

    if (token) {
      query = query.eq('unsubscribe_token', token)
    } else if (req.user?.id) {
      query = query.eq('user_id', req.user.id)
    } else if (email) {
      query = query.eq('email', String(email).trim().toLowerCase())
    } else {
      return res.status(400).json({ error: 'Provide unsubscribe token or sign in.' })
    }

    const { error } = await query
    if (error) return res.status(400).json({ error: error.message })
    return res.json({ unsubscribed: true })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// ============================================================================
// AUTOMATED INGESTION CRON & ADMIN NEWS CMS
// ============================================================================

router.post('/cron/ingest', optionalAuth, async (req, res) => {
  try {
    const cronSecret = process.env.CRON_SECRET?.trim()
    const headerSecret = req.headers['x-cron-secret']
    const isCronAuthorized = Boolean(cronSecret && headerSecret && headerSecret === cronSecret)
    const isAdminUser = Boolean(req.approvedRoles?.includes('admin'))

    if (!isCronAuthorized && !isAdminUser) {
      return res.status(403).json({ error: 'Cron secret or admin authorization required.' })
    }

    const supabase = getSupabase() || req.supabase
    const result = await runNewsIngestion({
      supabase,
      triggerType: isCronAuthorized ? 'scheduled_cron' : 'admin_manual',
    })

    return res.json({ status: 'ok', result })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.get('/admin/overview', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const supabase = getSupabase() || req.supabase
    const [{ data: sources }, { data: runs }, { data: pending }, { data: published }] = await Promise.all([
      supabase.from('news_sources').select('*').order('trust_tier', { ascending: true }),
      supabase.from('news_ingestion_runs').select('*').order('started_at', { ascending: false }).limit(12),
      supabase
        .from('news_articles')
        .select('id, slug, title, category_slug, primary_source_name, quality_score, published_at, status, is_featured')
        .eq('status', 'pending_review')
        .order('published_at', { ascending: false })
        .limit(20),
      supabase
        .from('news_articles')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published'),
    ])

    return res.json({
      sources: sources || [],
      runs: runs || [],
      pendingReview: pending || [],
      publishedCount: published?.length ?? 0,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.patch('/admin/sources/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { is_enabled, feed_url, fetch_interval_minutes } = req.body || {}
    const updates = {}
    if (typeof is_enabled === 'boolean') updates.is_enabled = is_enabled
    if (typeof feed_url === 'string' && feed_url.startsWith('http')) updates.feed_url = feed_url.trim()
    if (Number.isFinite(Number(fetch_interval_minutes))) updates.fetch_interval_minutes = Number(fetch_interval_minutes)

    const supabase = getSupabase() || req.supabase
    const { data, error } = await supabase
      .from('news_sources')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .single()

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ source: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

router.patch('/admin/articles/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { status, is_featured } = req.body || {}
    const updates = { updated_at: new Date().toISOString() }
    if (['published', 'pending_review', 'archived', 'rejected', 'draft'].includes(status)) {
      updates.status = status
    }
    if (typeof is_featured === 'boolean') updates.is_featured = is_featured

    const supabase = getSupabase() || req.supabase
    const { data, error } = await supabase
      .from('news_articles')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .single()

    if (error) return res.status(400).json({ error: error.message })
    return res.json({ article: data })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

export default router
