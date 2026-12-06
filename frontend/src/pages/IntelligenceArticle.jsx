import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE_URL = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com')

export default function IntelligenceArticle() {
  const { slug } = useParams()
  const { isAuthenticated, session } = useAuth()
  const [article, setArticle] = useState(null)
  const [references, setReferences] = useState([])
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Grounded Q&A state
  const [question, setQuestion] = useState('')
  const [qaReply, setQaReply] = useState('')
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setQaReply('')

    const loadArticle = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/intelligence/articles/${encodeURIComponent(slug)}`)
        if (res.ok) {
          const data = await res.json()
          if (active && data.article) {
            setArticle(data.article)
            setReferences(data.references || [])
            setRelated(data.related || [])
            setLoading(false)
            return
          }
        }
      } catch {
        // Fallback to direct Supabase query
      }

      try {
        const { data: art, error: artErr } = await supabase
          .from('news_articles')
          .select('*')
          .eq('slug', slug)
          .eq('status', 'published')
          .maybeSingle()

        if (!active) return
        if (artErr || !art) {
          setError('Article not found.')
          setLoading(false)
          return
        }

        const [{ data: refs }, { data: rel }] = await Promise.all([
          supabase.from('article_source_references').select('source_name, source_url, published_at').eq('article_id', art.id),
          supabase
            .from('news_articles')
            .select('id, slug, title, category_slug, primary_source_name, published_at, read_time_minutes, ai_summary')
            .eq('status', 'published')
            .eq('category_slug', art.category_slug)
            .neq('id', art.id)
            .order('published_at', { ascending: false })
            .limit(4),
        ])

        if (!active) return
        setArticle(art)
        setReferences(refs || [])
        setRelated(rel || [])
      } catch {
        if (active) setError('Failed to load intelligence brief.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadArticle()

    return () => {
      active = false
    }
  }, [slug])

  // Record reading history for authenticated users
  useEffect(() => {
    if (!article?.id || !isAuthenticated || !session?.access_token) return
    fetch(`${API_BASE_URL}/api/intelligence/me/history/${article.id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
    }).catch(() => {})
  }, [article?.id, isAuthenticated, session?.access_token])

  const handleAsk = async (e) => {
    e.preventDefault()
    if (!question.trim() || asking) return
    setAsking(true)
    setQaReply('')
    try {
      const res = await fetch(`${API_BASE_URL}/api/intelligence/articles/${encodeURIComponent(slug)}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim() }),
      })
      const data = await res.json()
      setQaReply(data.answer || data.error || 'No response available.')
    } catch {
      setQaReply('Unable to reach the grounded reading assistant right now.')
    } finally {
      setAsking(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] pt-28 pb-20 px-4">
        <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-3xl p-8 h-96 animate-pulse" />
      </div>
    )
  }

  if (error || !article) {
    return (
      <div className="min-h-screen bg-[#f8fafc] pt-28 pb-20 px-4">
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#0A2A43]">Brief Unavailable</h1>
          <p className="text-sm text-slate-600">{error || 'This article could not be found.'}</p>
          <Link
            to="/intelligence"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A2A43] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Intelligence
          </Link>
        </div>
      </div>
    )
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    datePublished: article.published_at,
    dateModified: article.updated_at || article.published_at,
    author: { '@type': 'Organization', name: article.primary_source_name },
    publisher: { '@type': 'Organization', name: 'AlgoForce Intelligence' },
    description: article.ai_summary,
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>{article.title} — AlgoForce Intelligence</title>
        <meta name="description" content={article.ai_summary} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <Link
          to="/intelligence"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#0A2A43]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to AlgoForce Intelligence
        </Link>

        <article className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] font-bold uppercase tracking-wide">
              {article.category_slug.replace(/-/g, ' ')}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
              Source: {article.primary_source_name}
            </span>
            <span className="text-slate-500 flex items-center gap-1 ml-auto">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(article.published_at).toLocaleDateString()}
            </span>
            <span className="text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {article.read_time_minutes} min brief
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold text-[#0A2A43] leading-tight">
            {article.title}
          </h1>

          {article.image_url && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-[16/9] bg-slate-100">
              <img
                src={article.image_url}
                alt={article.title}
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Grounded AI Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2563EB] uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              Grounded Intelligence Brief
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{article.ai_summary}</p>
          </div>

          {article.why_it_matters && (
            <div className="border-l-4 border-[#9A4DFF] pl-4 py-1 space-y-1">
              <h2 className="text-xs font-bold text-[#0A2A43] uppercase tracking-wider">Why It Matters</h2>
              <p className="text-sm text-slate-700">{article.why_it_matters}</p>
            </div>
          )}

          {Array.isArray(article.key_takeaways) && article.key_takeaways.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#0A2A43] uppercase tracking-wider">Key Takeaways</h2>
              <ul className="space-y-2">
                {article.key_takeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <ShieldCheck className="w-4 h-4 text-[#2563EB] mt-0.5 flex-shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Source Attribution */}
          <div className="pt-5 border-t border-slate-100 space-y-3">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Verified Source Attribution ({references.length || 1})
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={article.canonical_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#071f32]"
              >
                Read Original at {article.primary_source_name}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {references
                .filter((r) => r.source_url !== article.canonical_url)
                .map((ref, idx) => (
                  <a
                    key={idx}
                    href={ref.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                  >
                    {ref.source_name}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
            </div>
          </div>
        </article>

        {/* Grounded AI Reading Assistant */}
        <section className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-lg font-bold text-[#0A2A43]">Ask Intelligence Assistant</h2>
          </div>
          <p className="text-xs text-slate-500">
            Answers are strictly grounded in this article&apos;s verified source brief.
          </p>

          <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about impact, technical focus, or what this release changes..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={asking}
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {asking ? 'Analyzing...' : 'Ask'}
            </button>
          </form>

          {qaReply && (
            <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4 text-sm text-[#0A2A43] leading-relaxed">
              {qaReply}
            </div>
          )}
        </section>

        {/* Related Stories */}
        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-[#0A2A43]">Related Intelligence</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/intelligence/${item.category_slug}/${item.slug}`}
                  className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-[#2563EB] transition space-y-1.5"
                >
                  <p className="text-[11px] font-bold text-[#2563EB] uppercase">{item.primary_source_name}</p>
                  <h3 className="text-sm font-bold text-[#0A2A43] line-clamp-2">{item.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{item.ai_summary}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
