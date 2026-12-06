import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function decodeEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
}

function stripHtml(str = '') {
  return decodeEntities(str)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractTag(block: string, tag: string) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  return m ? decodeEntities(m[1]).trim() : ''
}

function extractLink(block: string, isAtom: boolean) {
  if (isAtom) {
    const alt = block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["'][^>]*\/?>/i)
    if (alt) return alt[1].trim()
    const href = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i)
    if (href) return href[1].trim()
  }
  const linkTag = extractTag(block, 'link')
  if (linkTag.startsWith('http')) return linkTag
  const guid = extractTag(block, 'guid')
  return guid.startsWith('http') ? guid : ''
}

function extractImageUrl(block: string) {
  const media = block.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+(?:url|href)=["'](https?:\/\/[^"']+)["']/i)
  if (media && !/\.(mp3|mp4|wav|ogg|m4a)(\?|$)/i.test(media[1])) return decodeEntities(media[1])
  const img = block.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i)
  return img ? decodeEntities(img[1]) : null
}

function classifyCategory(title: string, excerpt: string, sourceSlug: string) {
  if (sourceSlug === 'arxiv-cs-ai') return 'ai-research'
  const text = `${title} ${excerpt}`.toLowerCase()
  const rules: Array<[string, string[]]> = [
    ['ai-agents', ['agent', 'agentic', 'autonomous', 'multi-agent', 'mcp']],
    ['large-language-models', ['llm', 'language model', 'gpt', 'claude', 'gemini', 'llama', 'mistral']],
    ['ai-research', ['arxiv', 'paper', 'benchmark', 'preprint', 'researcher']],
    ['machine-learning', ['machine learning', 'reinforcement learning', 'fine-tuning', 'neural']],
    ['robotics-automation', ['robot', 'robotics', 'humanoid', 'embodied']],
    ['semiconductors-hardware', ['gpu', 'chip', 'semiconductor', 'nvidia', 'amd', 'tsmc', 'silicon']],
    ['cybersecurity', ['security', 'cyber', 'vulnerability', 'exploit', 'breach']],
    ['cloud-infrastructure', ['cloud', 'kubernetes', 'data center', 'aws', 'azure', 'compute']],
    ['software-dev', ['developer', 'sdk', 'api', 'coding', 'ide', 'typescript', 'python']],
    ['open-source', ['open source', 'open-source', 'open weight', 'hugging face', 'github']],
    ['startups-funding', ['funding', 'series ', 'seed round', 'valuation', 'raised', 'startup', 'acquisition']],
    ['science-innovation', ['protein', 'biology', 'climate', 'physics', 'quantum', 'medicine']],
    ['enterprise-technology', ['enterprise', 'erp', 'crm', 'compliance', 'governance']],
    ['tech-companies', ['openai', 'anthropic', 'google', 'meta', 'microsoft', 'apple']],
  ]
  for (const [slug, kws] of rules) {
    if (kws.some((k) => text.includes(k))) return slug
  }
  return 'artificial-intelligence'
}

function makeFingerprint(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 10)
    .join('-')
}

function makeSlug(title: string) {
  const base = title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 68)
  const rand = crypto.randomUUID().slice(0, 6)
  return `${base || 'intelligence'}-${rand}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

    // 5-minute cooldown check via news_ingestion_runs
    const { data: lastRun } = await supabase
      .from('news_ingestion_runs')
      .select('started_at')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (lastRun?.started_at && Date.now() - new Date(lastRun.started_at).getTime() < 5 * 60 * 1000) {
      return new Response(JSON.stringify({ refreshed: false, cached: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { data: runRow } = await supabase
      .from('news_ingestion_runs')
      .insert({ trigger_type: 'edge_refresh', status: 'running' })
      .select('id')
      .single()

    const { data: sources } = await supabase
      .from('news_sources')
      .select('*')
      .eq('is_enabled', true)
      .order('trust_tier', { ascending: true })
      .limit(8)

    let created = 0
    let dedup = 0

    for (const src of sources || []) {
      try {
        const res = await fetch(src.feed_url, {
          headers: { 'User-Agent': 'AlgoForceIntelligenceBot/1.0' },
          signal: AbortSignal.timeout(6000),
        })
        if (!res.ok) continue
        const xml = await res.text()
        const isAtom = src.feed_type === 'atom' || src.feed_type === 'arxiv_api' || /<feed[\s>]/i.test(xml)
        const blocks = xml.match(isAtom ? /<entry\b[\s\S]*?<\/entry>/gi : /<item\b[\s\S]*?<\/item>/gi) || []

        for (const block of blocks.slice(0, 4)) {
          const title = stripHtml(extractTag(block, 'title'))
          const link = extractLink(block, isAtom).split('#')[0].replace(/\/$/, '')
          if (title.length < 12 || !link.startsWith('http')) continue

          const fp = makeFingerprint(title)
          const { data: existing } = await supabase
            .from('news_articles')
            .select('id')
            .or(`canonical_url.eq.${link},title_fingerprint.eq.${fp}`)
            .limit(1)
            .maybeSingle()

          if (existing) {
            dedup++
            continue
          }

          const rawDesc = extractTag(block, 'summary') || extractTag(block, 'description') || extractTag(block, 'content')
          const excerpt = stripHtml(rawDesc).slice(0, 600)
          const category = classifyCategory(title, excerpt, src.slug)
          const pubRaw = extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated')
          const pubDate = pubRaw && !Number.isNaN(new Date(pubRaw).getTime()) ? new Date(pubRaw).toISOString() : new Date().toISOString()
          const img = extractImageUrl(block)

          const { error: insErr } = await supabase.from('news_articles').insert({
            slug: makeSlug(title),
            canonical_url: link,
            title,
            title_fingerprint: fp,
            category_slug: category,
            primary_source_slug: src.slug,
            primary_source_name: src.name,
            published_at: pubDate,
            raw_excerpt: excerpt,
            ai_summary: excerpt.slice(0, 300) || `${src.name} published: ${title}.`,
            why_it_matters: `Tracked from ${src.name} in ${category.replace(/-/g, ' ')}.`,
            key_takeaways: [`Source: ${src.name}`, title],
            tags: [category],
            image_url: img,
            quality_score: 80,
            trending_score: 90,
            status: 'published',
          })

          if (!insErr) created++
        }
      } catch (_) {
        // Continue next source
      }
    }

    if (runRow?.id) {
      await supabase
        .from('news_ingestion_runs')
        .update({
          finished_at: new Date().toISOString(),
          articles_created: created,
          articles_deduplicated: dedup,
          status: 'completed',
        })
        .eq('id', runRow.id)
    }

    return new Response(JSON.stringify({ refreshed: true, articlesCreated: created, articlesDeduplicated: dedup }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ refreshed: false, error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
