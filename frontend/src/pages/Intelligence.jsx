import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  Activity,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ExternalLink,
  Flame,
  Newspaper,
  Search,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Mail,
  ArrowRight,
  Clock,
  RefreshCw,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com')

function ArticleCover({ article, className = 'aspect-[16/9]', badge = null }) {
  const [imgFailed, setImgFailed] = useState(false)
  const hasImage = Boolean(article?.image_url && !imgFailed)

  return (
    <div className={`relative overflow-hidden bg-[#0A2A43] ${className}`}>
      {hasImage ? (
        <img
          src={article.image_url}
          alt={article.title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#0A2A43] via-[#133b5c] to-[#1d4ed8] p-5 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-blue-200">
            <span>{article?.primary_source_name || 'AlgoForce Wire'}</span>
            <span>{article?.category_slug?.replace(/-/g, ' ')}</span>
          </div>
          <p className="text-sm sm:text-base font-bold leading-snug line-clamp-2 text-white/95">
            {article?.title}
          </p>
        </div>
      )}
      {badge && (
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs text-[#0A2A43] text-[10px] font-bold uppercase tracking-wider shadow-xs">
          {badge}
        </span>
      )}
    </div>
  )
}

export default function Intelligence() {
  const { isAuthenticated, session } = useAuth()
  const [categories, setCategories] = useState([])
  const [sources, setSources] = useState([])
  const [articles, setArticles] = useState([])
  const [signal, setSignal] = useState(null)
  const [briefing, setBriefing] = useState(null)
  const [savedIds, setSavedIds] = useState(new Set())

  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedSource, setSelectedSource] = useState('all')
  const [dateRange, setDateRange] = useState('all')
  const [sortBy, setSortBy] = useState('latest')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeView, setActiveView] = useState('feed') // 'feed' | 'signal' | 'briefing'
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [leadRotationSeed, setLeadRotationSeed] = useState(() => Math.floor(Math.random() * 6))
  const [error, setError] = useState('')

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterFreq, setNewsletterFreq] = useState('daily')
  const [newsletterConsent, setNewsletterConsent] = useState(false)
  const [newsletterMsg, setNewsletterMsg] = useState('')

  const headers = useMemo(() => {
    const h = { 'Content-Type': 'application/json' }
    if (session?.access_token) h.Authorization = `Bearer ${session.access_token}`
    return h
  }, [session?.access_token])

  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [catRes, srcRes, sigRes, briefRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/intelligence/categories`),
          fetch(`${API_BASE_URL}/api/intelligence/sources`),
          fetch(`${API_BASE_URL}/api/intelligence/signal`),
          fetch(`${API_BASE_URL}/api/intelligence/briefing`),
        ])
        if (catRes.ok && srcRes.ok) {
          const [catData, srcData, sigData, briefData] = await Promise.all([
            catRes.json(),
            srcRes.json(),
            sigRes.ok ? sigRes.json() : Promise.resolve(null),
            briefRes.ok ? briefRes.json() : Promise.resolve(null),
          ])
          setCategories(catData.categories || [])
          setSources(srcData.sources || [])
          if (sigData) setSignal(sigData)
          if (briefData) setBriefing(briefData)
          return
        }
      } catch {
        // Fallback directly to Supabase public read policies
      }

      const [{ data: cats }, { data: srcs }, { data: topStories }] = await Promise.all([
        supabase.from('article_categories').select('slug, name, description, sort_order').order('sort_order', { ascending: true }),
        supabase.from('news_sources').select('id, slug, name, source_family, homepage_url, trust_tier').eq('is_enabled', true),
        supabase
          .from('news_articles')
          .select('id, slug, title, category_slug, primary_source_name, published_at, ai_summary, why_it_matters, image_url, source_count, trending_score, tags')
          .eq('status', 'published')
          .order('trending_score', { ascending: false })
          .limit(12),
      ])

      setCategories(cats || [])
      setSources(srcs || [])
      if (topStories?.length) {
        const catCounts = {}
        const tagCounts = {}
        for (const a of topStories) {
          catCounts[a.category_slug] = (catCounts[a.category_slug] || 0) + 1
          for (const t of a.tags || []) tagCounts[t] = (tagCounts[t] || 0) + 1
        }
        setSignal({
          methodology: 'Computed from verified multi-source feed volume, source trust tier, and recency.',
          risingCategories: Object.entries(catCounts).map(([slug, count]) => ({ slug, count })).sort((a, b) => b.count - a.count),
          activeTopics: Object.entries(tagCounts).map(([topic, mentions]) => ({ topic, mentions })).sort((a, b) => b.mentions - a.mentions).slice(0, 10),
        })
        setBriefing({ stories: topStories.slice(0, 8), executiveSynthesis: null })
      }
    }
    loadMetadata()
  }, [])

  useEffect(() => {
    if (!isAuthenticated || !session?.access_token) {
      setSavedIds(new Set())
      return
    }
    fetch(`${API_BASE_URL}/api/intelligence/me/preferences`, { headers })
      .then((r) => r.json())
      .then((data) => {
        const ids = new Set((data.savedArticles || []).map((s) => s.article_id))
        setSavedIds(ids)
      })
      .catch(() => { })
  }, [isAuthenticated, session?.access_token, headers])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    const params = new URLSearchParams({
      category: selectedCategory,
      source: selectedSource,
      dateRange,
      sort: sortBy,
      q: searchQuery.trim(),
      limit: '45',
    })

    const loadFeed = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/intelligence/feed?${params.toString()}`, {
          cache: 'no-store',
        })
        if (res.ok) {
          const data = await res.json()
          if (active && !data.error) {
            setArticles(data.articles || [])
            setLoading(false)
            return
          }
        }
      } catch {
        // Fallback to direct Supabase query below
      }

      try {
        let query = supabase
          .from('news_articles')
          .select('id, slug, canonical_url, title, category_slug, primary_source_slug, primary_source_name, author, published_at, ai_summary, why_it_matters, key_takeaways, tags, image_url, read_time_minutes, quality_score, trending_score, source_count, is_featured')
          .eq('status', 'published')

        if (selectedCategory !== 'all') query = query.eq('category_slug', selectedCategory)
        if (selectedSource !== 'all') query = query.eq('primary_source_slug', selectedSource)
        if (searchQuery.trim()) {
          const term = searchQuery.trim().replace(/[%_]/g, '')
          query = query.or(`title.ilike.%${term}%,ai_summary.ilike.%${term}%,primary_source_name.ilike.%${term}%`)
        }
        if (dateRange === '24h') query = query.gte('published_at', new Date(Date.now() - 86400000).toISOString())
        else if (dateRange === '7d') query = query.gte('published_at', new Date(Date.now() - 7 * 86400000).toISOString())
        else if (dateRange === '30d') query = query.gte('published_at', new Date(Date.now() - 30 * 86400000).toISOString())

        query = sortBy === 'trending'
          ? query.order('trending_score', { ascending: false }).order('published_at', { ascending: false })
          : query.order('published_at', { ascending: false })

        const { data, error: sbErr } = await query.limit(45)
        if (!active) return
        if (sbErr) setError(sbErr.message)
        else setArticles(data || [])
      } catch {
        if (active) setError('Unable to reach AlgoForce Intelligence feed right now.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadFeed()

    return () => {
      active = false
    }
  }, [selectedCategory, selectedSource, dateRange, sortBy, searchQuery, refreshKey])

  // Auto-sync live RSS/Atom feeds via Supabase Edge Function on page load/refresh
  useEffect(() => {
    let active = true
    const edgeUrl = `${import.meta.env.VITE_SUPABASE_URL || 'https://uszfrhgcpmupazqhihak.supabase.co'}/functions/v1/ingest-news`
    fetch(edgeUrl, { method: 'POST' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.refreshed && data?.articlesCreated > 0) {
          setRefreshKey((k) => k + 1)
        }
      })
      .catch(() => { })
    return () => {
      active = false
    }
  }, [])

  const handleManualRefresh = async () => {
    setRefreshing(true)
    setLeadRotationSeed((s) => s + 1)
    const edgeUrl = `${import.meta.env.VITE_SUPABASE_URL || 'https://uszfrhgcpmupazqhihak.supabase.co'}/functions/v1/ingest-news`
    try {
      await fetch(edgeUrl, { method: 'POST' }).catch(() => { })
    } finally {
      setRefreshKey((k) => k + 1)
      setRefreshing(false)
    }
  }

  const handleToggleSave = async (articleId) => {
    if (!isAuthenticated || !session?.access_token) return
    const isSaved = savedIds.has(articleId)
    const method = isSaved ? 'DELETE' : 'POST'
    const res = await fetch(`${API_BASE_URL}/api/intelligence/me/saved/${articleId}`, {
      method,
      headers,
    })
    if (res.ok) {
      setSavedIds((prev) => {
        const next = new Set(prev)
        if (isSaved) next.delete(articleId)
        else next.add(articleId)
        return next
      })
    }
  }

  const handleSubscribe = async (e) => {
    e.preventDefault()
    setNewsletterMsg('')
    if (!newsletterConsent) {
      setNewsletterMsg('Please check the consent box to receive the briefing.')
      return
    }
    const res = await fetch(`${API_BASE_URL}/api/intelligence/newsletter/subscribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: newsletterEmail,
        frequency: newsletterFreq,
        topics: selectedCategory !== 'all' ? [selectedCategory] : [],
        consentGiven: newsletterConsent,
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      setNewsletterMsg(data.error || 'Could not subscribe right now.')
    } else {
      setNewsletterMsg('Subscribed! Your consent has been recorded.')
      setNewsletterEmail('')
    }
  }

  // Rotate lead spotlight among top fresh stories with images on each page refresh
  const topWithImages = articles.filter((a) => a.image_url).slice(0, 6)
  const leadStory =
    topWithImages.length > 0
      ? topWithImages[leadRotationSeed % topWithImages.length]
      : articles[0] || null
  const nonLead = leadStory ? articles.filter((a) => a.id !== leadStory.id) : articles
  const topWire = nonLead.slice(0, 4)
  const gridArticles = nonLead.slice(4)

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Intelligence — AI, Research & Technology News</title>
        <meta
          name="description"
          content="Continuously updated AI, LLM, agentic systems, semiconductors, and startup news curated from official labs and research publications."
        />
      </Helmet>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Editorial Publication Masthead */}
        <header className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 text-xs">
            <div className="flex items-center gap-2.5 text-slate-500 font-medium">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Wire
              </span>
              <span>{todayFormatted}</span>
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition disabled:opacity-50"
                title="Check for latest news"
              >
                <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Updating...' : 'Refresh'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveView('feed')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${activeView === 'feed'
                    ? 'bg-[#0A2A43] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                <Newspaper className="w-3.5 h-3.5" />
                Front Page
              </button>
              <button
                onClick={() => setActiveView('signal')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${activeView === 'signal'
                    ? 'bg-[#0A2A43] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                <Activity className="w-3.5 h-3.5" />
                Signal
              </button>
              <button
                onClick={() => setActiveView('briefing')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${activeView === 'briefing'
                    ? 'bg-[#0A2A43] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Daily Briefing
              </button>
              <Link
                to={isAuthenticated ? '/account' : '/login'}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 transition"
              >
                {isAuthenticated ? 'My Saved Feed' : 'Sign in'}
              </Link>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                <Sparkles className="w-3.5 h-3.5" />
                AlgoForce Intelligence Edition
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold text-[#0A2A43] tracking-tight leading-none">
                AI &amp; Technology Dispatch
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Automated reporting from official AI labs, arXiv preprints, and global technology publications—summarized with original source attribution.
              </p>
            </div>

            {/* Compact Search Bar */}
            <div className="w-full lg:w-80 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headlines, labs, models..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          {/* Newspaper Section Navigation Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-100 pb-1">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${selectedCategory === 'all'
                  ? 'bg-[#0A2A43] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              Top Stories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${selectedCategory === cat.slug
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                  }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </header>

        {/* Secondary Filter Strip */}
        {activeView === 'feed' && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="all">All Publications</option>
                {sources.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="all">Any Time</option>
                <option value="24h">Past 24 Hours</option>
                <option value="7d">Past 7 Days</option>
                <option value="30d">Past 30 Days</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="latest">Latest Dispatch</option>
                <option value="trending">Most Trending</option>
              </select>
            </div>

            <span className="text-xs text-slate-500 font-medium">
              {articles.length} verified dispatches
            </span>
          </div>
        )}

        {/* View 1: Editorial Front Page */}
        {activeView === 'feed' && (
          <>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white border border-slate-200 rounded-2xl h-72 animate-pulse" />
                ))}
              </div>
            ) : articles.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-3">
                <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
                <h2 className="text-lg font-bold text-[#0A2A43]">No stories match this filter</h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Try clearing your search or switching back to Top Stories.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Front Page Lead + Top Headlines Wire */}
                {leadStory && (
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {/* Lead Story (8 cols) */}
                    <article className="lg:col-span-8 group bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
                      <Link to={`/intelligence/${leadStory.category_slug}/${leadStory.slug}`}>
                        <ArticleCover
                          article={leadStory}
                          className="aspect-[16/9] sm:aspect-[21/10]"
                          badge="Lead Story"
                        />
                      </Link>

                      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#2563EB] uppercase tracking-wide">
                                {leadStory.category_slug.replace(/-/g, ' ')}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="font-semibold text-slate-700">{leadStory.primary_source_name}</span>
                            </div>
                            <span className="text-slate-500 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {new Date(leadStory.published_at).toLocaleDateString()}
                            </span>
                          </div>

                          <Link to={`/intelligence/${leadStory.category_slug}/${leadStory.slug}`}>
                            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A2A43] group-hover:text-[#2563EB] transition leading-tight">
                              {leadStory.title}
                            </h2>
                          </Link>

                          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                            {leadStory.ai_summary}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-4">
                            <Link
                              to={`/intelligence/${leadStory.category_slug}/${leadStory.slug}`}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
                            >
                              Read Full Dispatch
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                            <a
                              href={leadStory.canonical_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                            >
                              Source
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>

                          {isAuthenticated && (
                            <button
                              onClick={() => handleToggleSave(leadStory.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
                            >
                              {savedIds.has(leadStory.id) ? (
                                <>
                                  <BookmarkCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                                  Saved
                                </>
                              ) : (
                                <>
                                  <Bookmark className="w-3.5 h-3.5" />
                                  Save
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>

                    {/* Top Headlines Wire (4 cols) */}
                    <aside className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                          <h2 className="text-sm font-bold text-[#0A2A43] uppercase tracking-wider flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-[#2563EB]" />
                            Top Headlines
                          </h2>
                          <span className="text-[11px] text-slate-400 font-semibold">Latest</span>
                        </div>

                        <div className="divide-y divide-slate-100">
                          {topWire.map((item) => (
                            <Link
                              key={item.id}
                              to={`/intelligence/${item.category_slug}/${item.slug}`}
                              className="group py-3.5 first:pt-1 last:pb-1 flex gap-3 items-start"
                            >
                              <div className="w-20 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                                <ArticleCover article={item} className="w-full h-full" />
                              </div>
                              <div className="min-w-0 space-y-1">
                                <span className="block text-[10px] font-bold text-[#2563EB] uppercase truncate">
                                  {item.primary_source_name}
                                </span>
                                <h3 className="text-xs sm:text-sm font-bold text-[#0A2A43] group-hover:text-[#2563EB] transition line-clamp-2 leading-snug">
                                  {item.title}
                                </h3>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={() => setActiveView('signal')}
                        className="mt-4 w-full py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0A2A43] transition"
                      >
                        Explore AlgoForce Signal →
                      </button>
                    </aside>
                  </section>
                )}

                {/* Visual News Grid */}
                {gridArticles.length > 0 && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <h2 className="text-lg font-bold text-[#0A2A43]">Latest Intelligence Coverage</h2>
                      <span className="text-xs text-slate-500">Updated from official feeds</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {gridArticles.map((article) => (
                        <article
                          key={article.id}
                          className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition"
                        >
                          <div>
                            <Link to={`/intelligence/${article.category_slug}/${article.slug}`}>
                              <ArticleCover article={article} className="aspect-[16/9]" />
                            </Link>

                            <div className="p-5 space-y-2.5">
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-bold text-[#2563EB] uppercase tracking-wide truncate">
                                  {article.category_slug.replace(/-/g, ' ')}
                                </span>
                                <span className="text-slate-500 flex items-center gap-1 flex-shrink-0">
                                  <Clock className="w-3 h-3" />
                                  {article.read_time_minutes}m
                                </span>
                              </div>

                              <Link to={`/intelligence/${article.category_slug}/${article.slug}`}>
                                <h3 className="text-base font-bold text-[#0A2A43] group-hover:text-[#2563EB] transition line-clamp-2 leading-snug">
                                  {article.title}
                                </h3>
                              </Link>

                              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                                {article.ai_summary}
                              </p>
                            </div>
                          </div>

                          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-700 truncate">{article.primary_source_name}</p>
                              <p className="text-[11px] text-slate-400">
                                {new Date(article.published_at).toLocaleDateString()}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0">
                              {isAuthenticated && (
                                <button
                                  onClick={() => handleToggleSave(article.id)}
                                  aria-label="Save article"
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700"
                                >
                                  {savedIds.has(article.id) ? (
                                    <BookmarkCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                                  ) : (
                                    <Bookmark className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                              <Link
                                to={`/intelligence/${article.category_slug}/${article.slug}`}
                                className="px-3 py-1.5 rounded-lg bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#071f32]"
                              >
                                Read
                              </Link>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </>
        )}

        {/* View 2: AlgoForce Signal */}
        {activeView === 'signal' && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-[#0A2A43] flex items-center gap-2">
                  <TrendingUp className="w-6 h-6 text-[#2563EB]" />
                  AlgoForce Signal Tracker
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {signal?.methodology || 'Transparent velocity metrics from verified source feeds.'}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold self-start">
                7-Day Window
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#0A2A43] uppercase tracking-wider">Most Active Categories</h3>
                {(signal?.risingCategories || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No recent activity recorded yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {signal.risingCategories.map((c) => (
                      <div key={c.slug} className="flex items-center justify-between text-sm">
                        <button
                          onClick={() => {
                            setSelectedCategory(c.slug)
                            setActiveView('feed')
                          }}
                          className="font-semibold text-[#0A2A43] hover:text-[#2563EB] capitalize"
                        >
                          {c.slug.replace(/-/g, ' ')}
                        </button>
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold">
                          {c.count} briefs
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#0A2A43] uppercase tracking-wider">Trending Topics</h3>
                <div className="flex flex-wrap gap-2">
                  {(signal?.activeTopics || []).map((t) => (
                    <button
                      key={t.topic}
                      onClick={() => {
                        setSearchQuery(t.topic)
                        setActiveView('feed')
                      }}
                      className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-xs font-semibold text-slate-700 hover:text-[#2563EB] transition"
                    >
                      #{t.topic} ({t.mentions})
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View 3: Daily Briefing */}
        {activeView === 'briefing' && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div>
              <h2 className="text-2xl font-bold text-[#0A2A43]">AlgoForce Daily Briefing</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Executive synthesis of top verified developments.
              </p>
            </div>

            {briefing?.executiveSynthesis && (
              <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 text-sm text-[#0A2A43] leading-relaxed">
                <strong className="block text-xs uppercase tracking-wider text-[#2563EB] mb-1">
                  Executive Synthesis
                </strong>
                {briefing.executiveSynthesis}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(briefing?.stories || []).map((story) => (
                <Link
                  key={story.id}
                  to={`/intelligence/${story.category_slug}/${story.slug}`}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-[#2563EB] transition flex gap-3.5 items-start"
                >
                  <div className="w-24 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                    <ArticleCover article={story} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-bold text-[#2563EB] uppercase truncate">{story.primary_source_name}</span>
                      <span>{new Date(story.published_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0A2A43] line-clamp-2">{story.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Newsletter Consent Bar */}
        <div className="bg-[#0A2A43] text-white rounded-3xl p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubscribe} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 space-y-1">
              <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold">
                <Mail className="w-4 h-4" />
                Daily &amp; Weekly Intelligence Digest
              </div>
              <h3 className="text-xl font-bold">Get verified AI &amp; tech briefs in your inbox</h3>
              <p className="text-xs text-slate-300">
                Explicit consent required. Unsubscribe in one click anytime.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                <select
                  value={newsletterFreq}
                  onChange={(e) => setNewsletterFreq(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm focus:outline-none"
                >
                  <option value="daily" className="text-slate-900">Daily</option>
                  <option value="weekly" className="text-slate-900">Weekly</option>
                </select>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-white text-[#0A2A43] font-bold text-sm hover:bg-blue-50 transition whitespace-nowrap"
                >
                  Subscribe
                </button>
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newsletterConsent}
                  onChange={(e) => setNewsletterConsent(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>
                  I consent to receive AlgoForce Intelligence email digests in accordance with the{' '}
                  <Link to="/privacy-policy" className="underline text-white">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {newsletterMsg && (
                <p className="text-xs text-blue-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {newsletterMsg}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
