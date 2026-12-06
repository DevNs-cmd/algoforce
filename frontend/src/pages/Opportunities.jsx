import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Bookmark, BookmarkCheck, Calendar, ExternalLink, MapPin, Search, Share2, ShieldCheck } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const CATEGORIES = [
  'All',
  'Internships',
  'Hackathons',
  'Startup Competitions',
  'Fellowships',
  'Grants',
  'Events',
  'Workshops',
  'Developer Programs',
  'Training Opportunities',
]

export default function Opportunities() {
  const { isAuthenticated, user } = useAuth()
  const [items, setItems] = useState([])
  const [savedIds, setSavedIds] = useState(new Set())
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [copiedId, setCopiedId] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    let query = supabase
      .from('opportunities')
      .select('*')
      .eq('status', 'active')
      .order('verified_at', { ascending: false })

    if (category !== 'All') query = query.eq('category', category)
    if (search.trim()) {
      const term = search.trim().replace(/[%_]/g, '')
      query = query.or(`title.ilike.%${term}%,organisation.ilike.%${term}%,description.ilike.%${term}%`)
    }

    query.then(({ data }) => {
      if (active) {
        setItems(data || [])
        setLoading(false)
      }
    })

    return () => {
      active = false
    }
  }, [category, search])

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setSavedIds(new Set())
      return
    }
    supabase
      .from('saved_opportunities')
      .select('opportunity_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        setSavedIds(new Set((data || []).map((r) => r.opportunity_id)))
      })
  }, [isAuthenticated, user?.id])

  const toggleSave = async (oppId) => {
    if (!isAuthenticated || !user?.id) return
    if (savedIds.has(oppId)) {
      await supabase.from('saved_opportunities').delete().eq('user_id', user.id).eq('opportunity_id', oppId)
      setSavedIds((prev) => {
        const next = new Set(prev)
        next.delete(oppId)
        return next
      })
    } else {
      await supabase
        .from('saved_opportunities')
        .upsert({ user_id: user.id, opportunity_id: oppId, reminder_enabled: true }, { onConflict: 'user_id,opportunity_id' })
      setSavedIds((prev) => new Set(prev).add(oppId))
    }
  }

  const handleShare = (item) => {
    const shareUrl = `${window.location.origin}/opportunities?q=${encodeURIComponent(item.title)}`
    navigator.clipboard?.writeText(shareUrl).catch(() => {})
    setCopiedId(item.id)
    setTimeout(() => setCopiedId(null), 1800)
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Opportunities — Internships, Grants, Hackathons &amp; Programs</title>
        <meta name="description" content="Verified technology internships, startup programs, grants, fellowships, and developer opportunities curated with source attribution." />
      </Helmet>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                AlgoForce Opportunities Directory
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#0A2A43] tracking-tight">
                Programs, Grants &amp; Developer Opportunities
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Verified official listings with original application links, eligibility, and last-verified timestamps.
              </p>
            </div>
            <div className="w-full lg:w-80 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search programs, organisations..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-100 pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  category === c ? 'bg-[#0A2A43] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white border border-slate-200 rounded-2xl h-52 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-sm text-slate-500">
            No active opportunities match this filter right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {items.map((item) => (
              <article key={item.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] font-bold">
                      {item.category}
                    </span>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Verified {item.verified_at}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#0A2A43]">{item.title}</h2>
                  <p className="text-xs font-semibold text-slate-700">{item.organisation} · {item.source_name}</p>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.description}</p>

                  {item.eligibility && (
                    <p className="text-xs text-slate-500">
                      <strong>Eligibility:</strong> {item.eligibility}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location_mode}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {item.deadline ? `Deadline: ${item.deadline}` : 'Rolling / Ongoing'}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={item.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#071f32]"
                  >
                    Official Application
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleShare(item)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      {copiedId === item.id ? 'Copied' : 'Share'}
                    </button>

                    {isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => toggleSave(item.id)}
                        className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        {savedIds.has(item.id) ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5" />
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
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
