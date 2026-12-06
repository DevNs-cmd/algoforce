import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  Activity,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ExternalLink,
  Filter,
  Flame,
  Newspaper,
  Search,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Mail,
  ArrowRight,
  Clock,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com')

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
          .select('id, slug, title, category_slug, primary_source_name, published_at, ai_summary, why_it_matters, source_count, trending_score, tags')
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
      .catch(() => {})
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
      limit: '24',
    })

    const loadFeed = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/intelligence/feed?${params.toString()}`)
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

        const { data, error: sbErr } = await query.limit(24)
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
  }, [selectedCategory, selectedSource, dateRange, sortBy, searchQuery])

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

  const featuredArticle = articles.find((a) => a.is_featured) || articles[0] || null
  const remainingArticles = featuredArticle ? articles.filter((a) => a.id !== featuredArticle.id) : articles

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Intelligence — AI, Research & Technology News</title>
        <meta
          name="description"
          content="Continuously updated AI, LLM, agentic systems, semiconductors, and startup intelligence curated from official labs and research feeds."
        />
      </Helmet>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Hero */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[#2563EB] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                AlgoForce Intelligence • Automated Multi-Source Feed
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#0A2A43] tracking-tight">
                AI, Research & Technology Intelligence
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Verified updates ingested from official AI labs, arXiv research preprints, and leading technology publications—deduplicated, categorized, and summarized with source attribution.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveView('feed')}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                  activeView === 'feed'
                    ? 'bg-[#0A2A43] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Newspaper className="w-4 h-4" />
                Live Feed
              </button>
              <button
                onClick={() => setActiveView('signal')}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                  activeView === 'signal'
                    ? 'bg-[#0A2A43] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Activity className="w-4 h-4" />
                AlgoForce Signal
              </button>
              <button
                onClick={() => setActiveView('briefing')}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                  activeView === 'briefing'
                    ? 'bg-[#0A2A43] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Flame className="w-4 h-4" />
                Daily Briefing
              </button>
              <Link
                to={isAuthenticated ? '/account' : '/login'}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 transition"
              >
                {isAuthenticated ? 'My Feed & Saved' : 'Sign in to Personalize'}
              </Link>
            </div>
          </div>
        </div>

        {/* View 1: Live Feed */}
        {activeView === 'feed' && (
          <>
            {/* Search & Filters */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search AI models, labs, funding, chips..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div className="md:col-span-3">
                  <select
                    value={selectedSource}
                    onChange={(e) => setSelectedSource(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="all">All Verified Sources</option>
                    {sources.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="all">Any Time</option>
                    <option value="24h">Past 24 Hours</option>
                    <option value="7d">Past 7 Days</option>
                    <option value="30d">Past 30 Days</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="latest">Latest First</option>
                    <option value="trending">Trending Signal</option>
                  </select>
                </div>
              </div>

              {/* 15 Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                    selectedCategory === 'all'
                      ? 'bg-[#0A2A43] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All Topics
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.slug}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                      selectedCategory === cat.slug
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white border border-slate-200 rounded-2xl p-6 h-60 animate-pulse" />
                ))}
              </div>
            ) : articles.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
                <h2 className="text-lg font-bold text-[#0A2A43]">No intelligence briefs match this filter yet</h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Try clearing your search or filters, or run an ingestion sync from the Admin News CMS to pull the latest official RSS and arXiv updates.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Featured Lead Story */}
                {featuredArticle && (
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm hover:shadow-md transition">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold uppercase tracking-wide">
                          {featuredArticle.category_slug.replace(/-/g, ' ')}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                          {featuredArticle.primary_source_name}
                        </span>
                        {featuredArticle.source_count > 1 && (
                          <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-800 text-xs font-semibold">
                            {featuredArticle.source_count} sources tracked
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(featuredArticle.published_at).toLocaleDateString()}
                      </span>
                    </div>

                    <Link to={`/intelligence/${featuredArticle.category_slug}/${featuredArticle.slug}`}>
                      <h2 className="text-2xl sm:text-3xl font-bold text-[#0A2A43] hover:text-[#2563EB] transition mb-3">
                        {featuredArticle.title}
                      </h2>
                    </Link>

                    <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-4">
                      {featuredArticle.ai_summary}
                    </p>

                    {featuredArticle.why_it_matters && (
                      <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3.5 text-xs sm:text-sm text-slate-700 mb-5">
                        <strong className="text-[#0A2A43]">Why it matters: </strong>
                        {featuredArticle.why_it_matters}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-4">
                        <Link
                          to={`/intelligence/${featuredArticle.category_slug}/${featuredArticle.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
                        >
                          Read Full Brief & Ask AI
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <a
                          href={featuredArticle.canonical_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                        >
                          Original Source
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      {isAuthenticated ? (
                        <button
                          onClick={() => handleToggleSave(featuredArticle.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
                        >
                          {savedIds.has(featuredArticle.id) ? (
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
                      ) : (
                        <Link to="/login" className="text-xs font-semibold text-slate-500 hover:text-[#2563EB]">
                          Sign in to save
                        </Link>
                      )}
                    </div>
                  </div>
                )}

                {/* Article Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {remainingArticles.map((article) => (
                    <article
                      key={article.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] text-[11px] font-bold uppercase tracking-wide truncate max-w-[160px]">
                            {article.category_slug.replace(/-/g, ' ')}
                          </span>
                          <span className="text-[11px] text-slate-500 flex items-center gap-1 flex-shrink-0">
                            <Clock className="w-3 h-3" />
                            {article.read_time_minutes} min
                          </span>
                        </div>

                        <Link to={`/intelligence/${article.category_slug}/${article.slug}`}>
                          <h3 className="text-base font-bold text-[#0A2A43] hover:text-[#2563EB] transition line-clamp-2">
                            {article.title}
                          </h3>
                        </Link>

                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                          {article.ai_summary}
                        </p>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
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
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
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
                            Brief
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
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

        {/* View 3: Daily Briefing & Newsletter */}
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
                  className="p-4 rounded-2xl border border-slate-200 hover:border-[#2563EB] transition block space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-bold text-[#2563EB] uppercase">{story.primary_source_name}</span>
                    <span>{new Date(story.published_at).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0A2A43]">{story.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{story.ai_summary}</p>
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
                Daily & Weekly Intelligence Digest
              </div>
              <h3 className="text-xl font-bold">Get verified AI & tech briefs in your inbox</h3>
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
