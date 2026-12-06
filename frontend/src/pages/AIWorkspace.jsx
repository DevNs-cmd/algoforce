import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Bot, History, Send, Sparkles } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE = import.meta.env.DEV
  ? '/api'
  : `${import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com'}/api`

const TOOLS = [
  { id: 'summarize_article', label: 'AI Article Summariser', placeholder: 'Paste an article or announcement text to summarize...' },
  { id: 'research_assistant', label: 'Research Assistant', placeholder: 'Ask a technical architecture or AI engineering question...' },
  { id: 'idea_analyzer', label: 'Business Idea Analyser', placeholder: 'Describe a product or automation concept to evaluate...' },
  { id: 'prompt_helper', label: 'Prompt Library & Refiner', placeholder: 'Paste a rough prompt to refine into a structured production prompt...' },
  { id: 'doc_summarizer', label: 'Document Summariser', placeholder: 'Paste meeting notes or specification text...' },
  { id: 'tech_explainer', label: 'Technology Explainer', placeholder: 'Enter a technology (e.g., Web Push VAPID, RAG, RLS)...' },
]

export default function AIWorkspace() {
  const { user, session, isAuthenticated } = useAuth()
  const [selectedTool, setSelectedTool] = useState(TOOLS[0])
  const [promptInput, setPromptInput] = useState('')
  const [output, setOutput] = useState('')
  const [history, setHistory] = useState([])
  const [remaining, setRemaining] = useState(25)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')

  const loadHistory = async () => {
    if (!user?.id) return
    const { data } = await supabase
      .from('ai_workspace_outputs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(12)
    setHistory(data || [])
  }

  useEffect(() => {
    loadHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const handleRun = async (e) => {
    e.preventDefault()
    if (!isAuthenticated || running) return
    setRunning(true)
    setError('')
    setOutput('')

    try {
      const res = await fetch(`${API_BASE}/ecosystem/ai-tools/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({ toolName: selectedTool.id, promptInput }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'AI tool request failed.')
      } else {
        setOutput(data.output)
        if (typeof data.remainingToday === 'number') setRemaining(data.remainingToday)
        loadHistory()
      }
    } catch {
      setError('Unable to reach backend AI service right now. Ensure the Render/local backend is online with an AI provider key.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce AI Workspace — Productivity &amp; Research Tools</title>
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#2563EB] mb-1">
              <Bot className="w-4 h-4" />
              AlgoForce AI Workspace
            </div>
            <h1 className="text-3xl font-bold text-[#0A2A43]">Practical AI Productivity Tools</h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Usage-tracked, cost-aware tools backed by AlgoForce&apos;s server-side AI providers.
            </p>
          </div>
          {isAuthenticated && (
            <span className="px-3 py-1.5 rounded-full bg-blue-50 text-[#2563EB] text-xs font-semibold">
              {remaining} runs remaining today
            </span>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4">
            <p className="text-sm text-slate-600">Sign in to run AI Workspace tools and save your outputs.</p>
            <Link to="/login?next=/ai-workspace" className="inline-block px-5 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
              Sign in to AI Workspace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap gap-2">
                {TOOLS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTool(t)
                      setError('')
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                      selectedTool.id === t.id ? 'bg-[#0A2A43] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleRun} className="space-y-3">
                <textarea
                  rows={5}
                  required
                  minLength={10}
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder={selectedTool.placeholder}
                  className="w-full p-4 rounded-2xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                <button
                  type="submit"
                  disabled={running}
                  className="px-6 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {running ? 'Running...' : `Run ${selectedTool.label}`}
                </button>
              </form>

              {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>}
              {output && (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-[#0A2A43] whitespace-pre-line leading-relaxed">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2563EB] uppercase mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Saved Output
                  </div>
                  {output}
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-3 h-fit">
              <h2 className="text-sm font-bold text-[#0A2A43] flex items-center gap-2">
                <History className="w-4 h-4 text-[#2563EB]" />
                Saved Outputs ({history.length})
              </h2>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">Your saved AI Workspace outputs will appear here.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setOutput(h.output_text)}
                      className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-100 text-xs space-y-1"
                    >
                      <div className="font-bold text-[#0A2A43]">{h.tool_name.replace(/_/g, ' ')}</div>
                      <p className="text-slate-500 line-clamp-1">{h.prompt_input}</p>
                    </button>
                  ))}
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
