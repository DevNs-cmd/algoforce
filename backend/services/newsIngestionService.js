import crypto from 'crypto'
import { generateStructuredCompletion } from './aiProviderService.js'

const CATEGORY_RULES = [
  { slug: 'ai-agents', keywords: ['agent', 'agentic', 'autonomous', 'tool use', 'multi-agent', 'mcp', 'workflow automation'] },
  { slug: 'large-language-models', keywords: ['llm', 'language model', 'gpt', 'claude', 'gemini', 'llama', 'mistral', 'qwen', 'reasoning model', 'context window', 'token'] },
  { slug: 'ai-research', keywords: ['arxiv', 'paper', 'benchmark', 'preprint', 'researcher', 'theorem', 'ablation', 'dataset'] },
  { slug: 'machine-learning', keywords: ['machine learning', 'reinforcement learning', 'fine-tuning', 'lora', 'gradient', 'neural network', 'transformer', 'diffusion'] },
  { slug: 'robotics-automation', keywords: ['robot', 'robotics', 'humanoid', 'embodied', 'actuator', 'autonomous vehicle', 'drone'] },
  { slug: 'semiconductors-hardware', keywords: ['gpu', 'chip', 'semiconductor', 'nvidia', 'amd', 'intel', 'tsmc', 'tpu', 'silicon', 'blackwell', 'wafer', 'npu'] },
  { slug: 'cybersecurity', keywords: ['security', 'cyber', 'vulnerability', 'exploit', 'zero-day', 'breach', 'malware', 'encryption', 'ransomware'] },
  { slug: 'cloud-infrastructure', keywords: ['cloud', 'kubernetes', 'data center', 'datacenter', 'aws', 'azure', 'gcp', 'serverless', 'cluster', 'compute'] },
  { slug: 'software-dev', keywords: ['developer', 'sdk', 'api', 'coding', 'ide', 'typescript', 'python', 'rust', 'framework', 'compiler', 'devops'] },
  { slug: 'open-source', keywords: ['open source', 'open-source', 'open weight', 'apache 2.0', 'mit license', 'hugging face', 'github', 'weights'] },
  { slug: 'startups-funding', keywords: ['funding', 'series a', 'series b', 'seed round', 'valuation', 'raised', 'venture', 'startup', 'acquisition', 'acquires'] },
  { slug: 'science-innovation', keywords: ['protein', 'biology', 'alphafold', 'climate', 'physics', 'quantum', 'material', 'fusion', 'medicine', 'genomic'] },
  { slug: 'enterprise-technology', keywords: ['enterprise', 'erp', 'crm', 'compliance', 'governance', 'b2b', 'saas', 'deployment'] },
  { slug: 'tech-companies', keywords: ['openai', 'anthropic', 'google', 'meta', 'microsoft', 'apple', 'amazon', 'oracle'] },
]

function decodeEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
}

function stripHtml(str = '') {
  return decodeEntities(str)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractTag(block, tagName) {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i')
  const match = block.match(regex)
  return match ? decodeEntities(match[1]).trim() : ''
}

function extractLink(block, isAtom = false) {
  if (isAtom) {
    const altMatch = block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["'][^>]*\/?>/i)
    if (altMatch) return altMatch[1].trim()
    const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i)
    if (hrefMatch) return hrefMatch[1].trim()
  }
  const linkTag = extractTag(block, 'link')
  if (linkTag && linkTag.startsWith('http')) return linkTag
  const guidTag = extractTag(block, 'guid')
  if (guidTag && guidTag.startsWith('http')) return guidTag
  return ''
}

function extractImageUrl(block) {
  const mediaMatch = block.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+(?:url|href)=["'](https?:\/\/[^"']+)["']/i)
  if (mediaMatch && !/\.(mp3|mp4|wav|ogg|m4a)(\?|$)/i.test(mediaMatch[1])) {
    return decodeEntities(mediaMatch[1])
  }
  const imgMatch = block.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i)
  if (imgMatch) return decodeEntities(imgMatch[1])
  return null
}

export async function fetchOgImage(articleUrl) {
  if (!articleUrl || !articleUrl.startsWith('http')) return null
  if (articleUrl.includes('arxiv.org/')) return null
  try {
    const res = await fetch(articleUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AlgoForceIntelligenceBot/1.0; +https://www.algoforceaii.com/intelligence)',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(4500),
    })
    if (!res.ok) return null
    const html = (await res.text()).slice(0, 65000)
    const patterns = [
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
      /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
    ]
    for (const rx of patterns) {
      const m = html.match(rx)
      if (m && m[1]) {
        const raw = decodeEntities(m[1].trim())
        if (raw.startsWith('//')) return `https:${raw}`
        if (raw.startsWith('/')) return new URL(raw, articleUrl).toString()
        if (raw.startsWith('http')) return raw
      }
    }
  } catch (_) {
    // Ignore timeout/blocked pages gracefully
  }
  return null
}

export function normalizeCanonicalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl.trim())
    const dropParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'fbclid', 'gclid']
    dropParams.forEach((p) => parsed.searchParams.delete(p))
    parsed.hash = ''
    return parsed.toString().replace(/\/$/, '')
  } catch (_) {
    return rawUrl.trim()
  }
}

export function makeTitleFingerprint(title = '') {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into'].includes(w))
    .slice(0, 10)
    .join('-')
}

export function makeSlug(title = '', uniqueSuffix = '') {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 72)
  const suffix = uniqueSuffix || crypto.randomBytes(3).toString('hex')
  return `${base || 'intelligence-brief'}-${suffix}`
}

export function classifyCategory(title = '', excerpt = '', sourceSlug = '') {
  if (sourceSlug === 'arxiv-cs-ai') return 'ai-research'
  const text = `${title} ${excerpt}`.toLowerCase()
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return rule.slug
    }
  }
  return 'artificial-intelligence'
}

export function parseFeedXml(xmlText, feedType = 'rss') {
  const isAtom = feedType === 'atom' || feedType === 'arxiv_api' || /<feed[\s>]/i.test(xmlText)
  const itemRegex = isAtom ? /<entry\b[\s\S]*?<\/entry>/gi : /<item\b[\s\S]*?<\/item>/gi
  const blocks = xmlText.match(itemRegex) || []

  return blocks.slice(0, 12).map((block) => {
    const rawTitle = extractTag(block, 'title')
    const title = stripHtml(rawTitle)
    const link = normalizeCanonicalUrl(extractLink(block, isAtom))
    const rawDesc =
      extractTag(block, 'summary') ||
      extractTag(block, 'description') ||
      extractTag(block, 'content:encoded') ||
      extractTag(block, 'content')
    const excerpt = stripHtml(rawDesc).slice(0, 900)
    const author =
      stripHtml(extractTag(block, 'dc:creator') || extractTag(block, 'name') || extractTag(block, 'author')) || null
    const rawDate = extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated')
    const parsedDate = rawDate ? new Date(rawDate) : new Date()
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString()
    const imageUrl = extractImageUrl(block)

    return { title, link, excerpt, author, publishedAt, imageUrl }
  }).filter((item) => item.title.length >= 12 && item.link.startsWith('http'))
}

async function generateGroundedBrief(item, sourceName, categorySlug) {
  const fallbackSummary =
    item.excerpt && item.excerpt.length > 40
      ? item.excerpt.slice(0, 320).trim() + (item.excerpt.length > 320 ? '...' : '')
      : `${sourceName} published "${item.title}". Review the original announcement for technical specifications and release details.`

  const fallbackResult = {
    ai_summary: fallbackSummary,
    why_it_matters: `Tracked from ${sourceName} in ${categorySlug.replace(/-/g, ' ')} for engineering, product, and strategy teams.`,
    key_takeaways: [
      `Primary source: ${sourceName}.`,
      item.excerpt ? item.excerpt.slice(0, 140).trim() : `Announcement: ${item.title}.`,
      `Verify full specifications and release scope via the original source link.`,
    ],
    tags: [categorySlug, sourceName.toLowerCase().replace(/[^a-z0-9]+/g, '-')],
  }

  const prompt = [
    `Title: ${item.title}`,
    `Source: ${sourceName}`,
    `Category: ${categorySlug}`,
    `Published: ${item.publishedAt}`,
    `Excerpt: ${item.excerpt || 'Not provided in feed.'}`,
  ].join('\n')

  const { text } = await generateStructuredCompletion({
    systemPrompt:
      'You are AlgoForce Intelligence Editor. Summarize the provided feed item STRICTLY using facts present in the title and excerpt. Do not invent benchmarks, numbers, or claims not in the input. Return valid JSON with keys: ai_summary (2-3 crisp factual sentences), why_it_matters (1 concise sentence for builders/executives), key_takeaways (array of 3 short strings), tags (array of 3-5 lowercase topic tags).',
    userPrompt: prompt,
    temperature: 0.15,
    maxTokens: 420,
    jsonMode: true,
  })

  if (!text) return fallbackResult

  try {
    const parsed = JSON.parse(text)
    if (typeof parsed.ai_summary === 'string' && parsed.ai_summary.trim().length >= 30) {
      return {
        ai_summary: parsed.ai_summary.trim(),
        why_it_matters: typeof parsed.why_it_matters === 'string' ? parsed.why_it_matters.trim() : fallbackResult.why_it_matters,
        key_takeaways: Array.isArray(parsed.key_takeaways) && parsed.key_takeaways.length > 0
          ? parsed.key_takeaways.slice(0, 4).map(String)
          : fallbackResult.key_takeaways,
        tags: Array.isArray(parsed.tags) && parsed.tags.length > 0
          ? parsed.tags.slice(0, 5).map((t) => String(t).toLowerCase().trim())
          : fallbackResult.tags,
      }
    }
  } catch (_) {
    // Use fallback if JSON parse fails
  }

  return fallbackResult
}

function computeQualityScore(item, brief, source) {
  let score = 60
  if (source.trust_tier === 1) score += 20
  else if (source.trust_tier === 2) score += 12
  if (item.excerpt && item.excerpt.length >= 120) score += 10
  if (brief.ai_summary && brief.ai_summary.length >= 80) score += 10
  return Math.min(100, score)
}

function computeTrendingScore(publishedAtIso, trustTier = 1, sourceCount = 1) {
  const ageHours = Math.max(1, (Date.now() - new Date(publishedAtIso).getTime()) / (1000 * 60 * 60))
  const recencyBoost = Math.max(0, 72 - ageHours)
  const tierBoost = trustTier === 1 ? 15 : 8
  return Number((recencyBoost + tierBoost + sourceCount * 12).toFixed(2))
}

export async function runNewsIngestion({ supabase, triggerType = 'manual', maxSources = 12, maxItemsPerSource = 4 }) {
  if (!supabase) {
    throw new Error('Supabase client is required for news ingestion.')
  }

  const { data: runRow, error: runErr } = await supabase
    .from('news_ingestion_runs')
    .insert({ trigger_type: triggerType, status: 'running' })
    .select('id')
    .single()

  const runId = runRow?.id || null
  if (runErr) {
    console.warn('Could not create news_ingestion_runs row:', runErr.message)
  }

  const summaryLog = []
  let sourcesChecked = 0
  let itemsFetched = 0
  let articlesCreated = 0
  let articlesDeduplicated = 0
  let articlesFlagged = 0

  try {
    const { data: sources, error: srcErr } = await supabase
      .from('news_sources')
      .select('*')
      .eq('is_enabled', true)
      .order('trust_tier', { ascending: true })
      .limit(maxSources)

    if (srcErr) throw srcErr

    for (const source of sources || []) {
      sourcesChecked += 1
      try {
        const res = await fetch(source.feed_url, {
          headers: {
            'User-Agent': 'AlgoForceIntelligenceBot/1.0 (+https://www.algoforceaii.com/intelligence)',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
          },
          signal: AbortSignal.timeout(9000),
        })

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }

        const xml = await res.text()
        const parsedItems = parseFeedXml(xml, source.feed_type).slice(0, maxItemsPerSource)
        itemsFetched += parsedItems.length
        let sourceNewCount = 0

        for (const item of parsedItems) {
          const fingerprint = makeTitleFingerprint(item.title)

          // Check duplicate by canonical_url or title_fingerprint
          const { data: existing } = await supabase
            .from('news_articles')
            .select('id, source_count, published_at, primary_source_name')
            .or(`canonical_url.eq.${item.link},title_fingerprint.eq.${fingerprint}`)
            .limit(1)
            .maybeSingle()

          if (existing) {
            articlesDeduplicated += 1
            // Record additional source coverage if different URL
            const { error: refErr } = await supabase
              .from('article_source_references')
              .upsert(
                {
                  article_id: existing.id,
                  source_slug: source.slug,
                  source_name: source.name,
                  source_url: item.link,
                  published_at: item.publishedAt,
                },
                { onConflict: 'article_id,source_url', ignoreDuplicates: true }
              )
            if (!refErr && existing.primary_source_name !== source.name) {
              const nextCount = (existing.source_count || 1) + 1
              await supabase
                .from('news_articles')
                .update({
                  source_count: nextCount,
                  trending_score: computeTrendingScore(existing.published_at, source.trust_tier, nextCount),
                })
                .eq('id', existing.id)
            }
            continue
          }

          const categorySlug = classifyCategory(item.title, item.excerpt, source.slug)
          const brief = await generateGroundedBrief(item, source.name, categorySlug)
          const qualityScore = computeQualityScore(item, brief, source)
          const status = qualityScore >= 65 ? 'published' : 'pending_review'
          if (status === 'pending_review') articlesFlagged += 1

          const resolvedImageUrl = item.imageUrl || (await fetchOgImage(item.link))
          const slug = makeSlug(item.title, crypto.createHash('md5').update(item.link).digest('hex').slice(0, 6))
          const wordCount = `${item.excerpt} ${brief.ai_summary}`.split(/\s+/).length
          const readTime = Math.max(1, Math.min(8, Math.ceil(wordCount / 160)))

          const { data: inserted, error: insertErr } = await supabase
            .from('news_articles')
            .insert({
              slug,
              canonical_url: item.link,
              title: item.title,
              title_fingerprint: fingerprint,
              category_slug: categorySlug,
              primary_source_slug: source.slug,
              primary_source_name: source.name,
              author: item.author,
              published_at: item.publishedAt,
              raw_excerpt: item.excerpt,
              ai_summary: brief.ai_summary,
              why_it_matters: brief.why_it_matters,
              key_takeaways: brief.key_takeaways,
              tags: brief.tags,
              image_url: resolvedImageUrl,
              read_time_minutes: readTime,
              quality_score: qualityScore,
              trending_score: computeTrendingScore(item.publishedAt, source.trust_tier, 1),
              source_count: 1,
              status,
              is_featured: qualityScore >= 88 && source.trust_tier === 1,
            })
            .select('id')
            .single()

          if (insertErr) {
            // Skip duplicate races cleanly
            continue
          }

          if (inserted?.id) {
            await supabase.from('article_source_references').upsert(
              {
                article_id: inserted.id,
                source_slug: source.slug,
                source_name: source.name,
                source_url: item.link,
                published_at: item.publishedAt,
              },
              { onConflict: 'article_id,source_url', ignoreDuplicates: true }
            )
            articlesCreated += 1
            sourceNewCount += 1
          }
        }

        await supabase
          .from('news_sources')
          .update({
            last_fetched_at: new Date().toISOString(),
            last_status: 'ok',
            last_error: null,
            articles_ingested_count: (source.articles_ingested_count || 0) + sourceNewCount,
          })
          .eq('id', source.id)

        summaryLog.push({ source: source.slug, status: 'ok', fetched: parsedItems.length, created: sourceNewCount })
      } catch (sourceErr) {
        await supabase
          .from('news_sources')
          .update({
            last_fetched_at: new Date().toISOString(),
            last_status: 'error',
            last_error: sourceErr.message,
          })
          .eq('id', source.id)

        summaryLog.push({ source: source.slug, status: 'error', error: sourceErr.message })
      }
    }

    if (runId) {
      await supabase
        .from('news_ingestion_runs')
        .update({
          finished_at: new Date().toISOString(),
          sources_checked: sourcesChecked,
          items_fetched: itemsFetched,
          articles_created: articlesCreated,
          articles_deduplicated: articlesDeduplicated,
          articles_flagged: articlesFlagged,
          status: 'completed',
          summary_log: summaryLog,
        })
        .eq('id', runId)
    }

    return {
      runId,
      sourcesChecked,
      itemsFetched,
      articlesCreated,
      articlesDeduplicated,
      articlesFlagged,
      summaryLog,
    }
  } catch (err) {
    if (runId) {
      await supabase
        .from('news_ingestion_runs')
        .update({
          finished_at: new Date().toISOString(),
          sources_checked: sourcesChecked,
          items_fetched: itemsFetched,
          articles_created: articlesCreated,
          articles_deduplicated: articlesDeduplicated,
          articles_flagged: articlesFlagged,
          status: 'failed',
          summary_log: [...summaryLog, { error: err.message }],
        })
        .eq('id', runId)
    }
    throw err
  }
}
