import { useEffect, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Bookmark, BookmarkCheck, BookOpen, CheckCircle2, Clock, PlayCircle, Search } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const CATEGORIES = [
  'All',
  'Artificial Intelligence',
  'AI Agents',
  'Python',
  'Programming',
  'Automation',
  'Business Analytics',
  'Startup Building',
  'Software Development',
  'Digital Transformation',
  'Business Technology',
]

export default function KnowledgeHub() {
  const { user, isAuthenticated } = useAuth()
  const [resources, setResources] = useState([])
  const [progressMap, setProgressMap] = useState({})
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [selectedResource, setSelectedResource] = useState(null)

  useEffect(() => {
    let query = supabase
      .from('knowledge_resources')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })

    if (category !== 'All') query = query.eq('category', category)
    if (search.trim()) {
      const term = search.trim().replace(/[%_]/g, '')
      query = query.or(`title.ilike.%${term}%,summary.ilike.%${term}%`)
    }

    query.then(({ data }) => setResources(data || []))
  }, [category, search])

  useEffect(() => {
    if (!user?.id) return
    supabase
      .from('knowledge_progress')
      .select('*')
      .eq('user_id', user.id)
      .then(({ data }) => {
        const map = {}
        for (const row of data || []) map[row.resource_id] = row
        setProgressMap(map)
      })
  }, [user?.id])

  const updateProgress = async (resourceId, patch) => {
    if (!isAuthenticated || !user?.id) return
    const current = progressMap[resourceId] || { bookmarked: false, completed: false }
    const next = { ...current, ...patch }
    const { data } = await supabase
      .from('knowledge_progress')
      .upsert(
        { user_id: user.id, resource_id: resourceId, ...next, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,resource_id' }
      )
      .select('*')
      .single()

    if (data) setProgressMap((prev) => ({ ...prev, [resourceId]: data }))
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Knowledge Hub — AI, Engineering &amp; Startup Guides</title>
        <meta name="description" content="Structured guides, walkthroughs, and research explainers across AI agents, Python, automation, and software architecture." />
      </Helmet>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                AlgoForce Knowledge Hub
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#0A2A43] mt-1">
                Technical Guides &amp; Practical Walkthroughs
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Bookmark resources and track your reading progress across 10 core disciplines.
              </p>
            </div>
            <div className="w-full lg:w-80 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guides, tutorials..."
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

        {selectedResource && (
          <div className="bg-white border border-blue-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold">
                {selectedResource.category} · {selectedResource.format}
              </span>
              <button
                type="button"
                onClick={() => setSelectedResource(null)}
                className="text-xs font-semibold text-slate-500 hover:text-[#0A2A43]"
              >
                Close Reader ✕
              </button>
            </div>
            <h2 className="text-2xl font-bold text-[#0A2A43]">{selectedResource.title}</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{selectedResource.content}</p>
            {selectedResource.video_url && (
              <a
                href={selectedResource.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                <PlayCircle className="w-4 h-4" />
                Watch Companion Video
              </a>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resources.map((res) => {
            const prog = progressMap[res.id] || {}
            return (
              <article key={res.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] font-bold">{res.category}</span>
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {res.estimated_minutes}m · {res.format}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0A2A43]">{res.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{res.summary}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedResource(res)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Read
                  </button>
                  {isAuthenticated && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateProgress(res.id, { bookmarked: !prog.bookmarked })}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                        title="Bookmark"
                      >
                        {prog.bookmarked ? <BookmarkCheck className="w-3.5 h-3.5 text-[#2563EB]" /> : <Bookmark className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateProgress(res.id, { completed: !prog.completed })}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                          prog.completed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {prog.completed ? 'Completed' : 'Mark Done'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
