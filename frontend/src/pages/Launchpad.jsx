import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { AlertTriangle, ArrowRight, CheckSquare, Rocket, Sparkles } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE = import.meta.env.DEV
  ? '/api'
  : `${import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com'}/api`

export default function Launchpad() {
  const { user, session, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', problem: '', targetCustomers: '', proposedSolution: '' })
  const [generated, setGenerated] = useState(null)
  const [ideas, setIdeas] = useState([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  const loadIdeas = async () => {
    if (!user?.id) return
    const { data } = await supabase
      .from('startup_ideas')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    setIdeas(data || [])
  }

  useEffect(() => {
    loadIdeas()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const handleGenerate = async (e) => {
    e.preventDefault()
    if (!isAuthenticated || !user?.id) return
    setLoading(true)
    setMsg('')

    let briefResult = {
      ai_brief: {
        executive_summary: `${form.title}: Solving "${form.problem}" for ${form.targetCustomers} through ${form.proposedSolution}.`,
        business_model: 'Validate willingness-to-pay with 5 pilot customers before building recurring subscription billing.',
        disclaimer: 'AI-generated business models and roadmaps are directional estimates, not verified financial or market facts.',
      },
      mvp_checklist: [
        'Authentication & core customer onboarding',
        'Primary problem-solving workflow',
        'Feedback & usage analytics',
      ],
      roadmap: ['Weeks 1-2: Validation interviews', 'Weeks 3-5: MVP build', 'Weeks 6+: Pilot launch'],
      market_questions: [
        `How do ${form.targetCustomers} solve this problem today?`,
        'What measurable ROI justifies switching?',
      ],
    }

    try {
      const res = await fetch(`${API_BASE}/ecosystem/launchpad/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        const data = await res.json()
        briefResult = data
      }
    } catch {
      // Keep structured fallback
    }

    const { data: saved } = await supabase
      .from('startup_ideas')
      .insert({
        user_id: user.id,
        title: form.title,
        problem: form.problem,
        target_customers: form.targetCustomers,
        proposed_solution: form.proposedSolution,
        ai_brief: briefResult.ai_brief,
        mvp_checklist: briefResult.mvp_checklist,
        roadmap: briefResult.roadmap,
        market_questions: briefResult.market_questions,
        stage: 'brief_ready',
      })
      .select('*')
      .single()

    setGenerated(saved || briefResult)
    setMsg('Startup brief generated and saved to your Launchpad.')
    setLoading(false)
    loadIdeas()
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Launchpad — Startup Idea to Execution</title>
        <meta name="description" content="Structure your startup idea, MVP checklist, and development roadmap, then consult with AlgoForce architects." />
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#2563EB] mb-2">
            <Rocket className="w-4 h-4" />
            AlgoForce Launchpad
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0A2A43]">Startup Idea to Execution</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-2xl">
            Turn an early concept into a structured MVP brief, validation checklist, and consultation-ready project scope.
          </p>
        </div>

        {!isAuthenticated ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4">
            <p className="text-sm text-slate-600">Sign in to save startup briefs and convert ideas into Build Studio projects.</p>
            <Link to="/login?next=/launchpad" className="inline-block px-5 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
              Sign in to Launchpad
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleGenerate} className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4 h-fit">
              <h2 className="text-base font-bold text-[#0A2A43]">Describe Your Startup Idea</h2>
              <input
                type="text"
                required
                placeholder="Startup / Product Name"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
              />
              <textarea
                rows={2}
                required
                placeholder="Core problem you are solving..."
                value={form.problem}
                onChange={(e) => setForm({ ...form, problem: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Target customers (e.g., D2C brands, clinics, engineering teams)"
                value={form.targetCustomers}
                onChange={(e) => setForm({ ...form, targetCustomers: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
              />
              <textarea
                rows={2}
                required
                placeholder="Proposed solution & key differentiator..."
                value={form.proposedSolution}
                onChange={(e) => setForm({ ...form, proposedSolution: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
              />
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>AI-generated business models, roadmaps, and market research questions are directional estimates—not verified financial facts.</span>
              </div>
              {msg && <p className="text-xs text-emerald-700 font-medium">{msg}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Structuring Idea...' : 'Generate & Save Startup Brief'}
              </button>
            </form>

            <div className="lg:col-span-6 space-y-6">
              {generated && (
                <div className="bg-white border border-blue-200 rounded-3xl p-6 shadow-sm space-y-4 text-xs">
                  <h2 className="text-base font-bold text-[#0A2A43]">Generated Execution Brief</h2>
                  <p className="text-slate-700 leading-relaxed">{generated.ai_brief?.executive_summary}</p>
                  <div>
                    <strong className="text-[#0A2A43] block mb-1">Business Model Hypothesis</strong>
                    <p className="text-slate-600">{generated.ai_brief?.business_model}</p>
                  </div>
                  <div>
                    <strong className="text-[#0A2A43] block mb-1">MVP Feature Checklist</strong>
                    <ul className="space-y-1">
                      {(generated.mvp_checklist || []).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-slate-700">
                          <CheckSquare className="w-3.5 h-3.5 text-[#2563EB] mt-0.5 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/build-studio?idea=${encodeURIComponent(form.title || generated.title)}&desc=${encodeURIComponent(generated.ai_brief?.executive_summary || '')}`)
                    }
                    className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    Turn Into Build Studio Project Enquiry
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-[#0A2A43]">Saved Ideas ({ideas.length})</h3>
                {ideas.length === 0 ? (
                  <p className="text-xs text-slate-500">No saved startup briefs yet.</p>
                ) : (
                  ideas.map((idea) => (
                    <button
                      key={idea.id}
                      type="button"
                      onClick={() => setGenerated(idea)}
                      className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200 text-xs flex justify-between items-center"
                    >
                      <span className="font-bold text-[#0A2A43]">{idea.title}</span>
                      <span className="font-mono text-[10px] uppercase text-[#2563EB]">{idea.stage}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
