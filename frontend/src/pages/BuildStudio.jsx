import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { CheckCircle2, Layers, Save, Send, ShieldCheck } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE = import.meta.env.DEV
  ? '/api'
  : `${import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com'}/api`

const PROJECT_TYPES = [
  'Business Website',
  'Web Application',
  'SaaS Platform',
  'AI Chatbot',
  'Business Automation',
  'Analytics Dashboard',
  'Mobile Application',
  'Lead Generation System',
  'Custom Software',
]

export default function BuildStudio() {
  const { user, session, isAuthenticated } = useAuth()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const initialRef = params.get('ref') || ''

  const [form, setForm] = useState({
    projectType: 'SaaS Platform',
    title: params.get('idea') || '',
    description: params.get('desc') || '',
    intendedAudience: '',
    requirements: '',
    expectedTimeline: '4-8 weeks',
    budgetRange: 'To be scoped after discovery',
    contactName: user?.user_metadata?.full_name || '',
    contactEmail: user?.email || '',
    referralCode: initialRef,
  })
  const [drafts, setDrafts] = useState([])
  const [activeDraftId, setActiveDraftId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  useEffect(() => {
    if (user?.email) {
      setForm((prev) => ({
        ...prev,
        contactEmail: prev.contactEmail || user.email,
        contactName: prev.contactName || user.user_metadata?.full_name || '',
      }))
    }
  }, [user])

  const loadDrafts = async () => {
    if (!user?.id) return
    const { data } = await supabase
      .from('project_briefs')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(10)
    setDrafts(data || [])
  }

  useEffect(() => {
    loadDrafts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const handleSaveDraft = async () => {
    if (!isAuthenticated || !user?.id) {
      setFeedback({ type: 'error', text: 'Sign in to save drafts, or submit your enquiry directly below.' })
      return
    }
    setFeedback({ type: '', text: '' })
    const payload = {
      user_id: user.id,
      contact_email: form.contactEmail || user.email,
      contact_name: form.contactName,
      project_type: form.projectType,
      title: form.title || `${form.projectType} Draft`,
      description: form.description || 'Draft project requirements',
      intended_audience: form.intendedAudience,
      requirements: form.requirements,
      expected_timeline: form.expectedTimeline,
      budget_range: form.budgetRange,
      referral_code: form.referralCode || null,
      status: 'draft',
      updated_at: new Date().toISOString(),
    }

    const { data, error } = activeDraftId
      ? await supabase.from('project_briefs').update(payload).eq('id', activeDraftId).select('*').single()
      : await supabase.from('project_briefs').insert(payload).select('*').single()

    if (error) {
      setFeedback({ type: 'error', text: error.message })
    } else {
      setActiveDraftId(data.id)
      setFeedback({ type: 'success', text: 'Draft saved to your AlgoForce account.' })
      loadDrafts()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFeedback({ type: '', text: '' })

    try {
      const headers = { 'Content-Type': 'application/json' }
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`

      const res = await fetch(`${API_BASE}/ecosystem/build-studio/submit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...form, briefId: activeDraftId }),
      })

      if (res.ok) {
        const data = await res.json()
        setFeedback({ type: 'success', text: `Enquiry submitted! ${data.note || ''}` })
        setActiveDraftId(null)
        loadDrafts()
        setSubmitting(false)
        return
      }
    } catch {
      // Fallback directly to Supabase service_enquiries
    }

    const { error: enqErr } = await supabase.from('service_enquiries').insert({
      name: form.contactName || form.contactEmail,
      email: form.contactEmail,
      service_name: `Build Studio: ${form.projectType}`,
      description: `${form.title}\n\n${form.description}\n\nRequirements: ${form.requirements}`,
      budget_range: form.budgetRange,
      timeline: form.expectedTimeline,
      status: 'new',
    })

    setSubmitting(false)
    if (enqErr) {
      setFeedback({ type: 'error', text: enqErr.message })
    } else {
      setFeedback({
        type: 'success',
        text: 'Project enquiry submitted for AlgoForce engineering review. Official pricing and timeline are confirmed only after consultation.',
      })
      loadDrafts()
    }
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Build Studio — Scope Your Software or AI Project</title>
        <meta name="description" content="Submit project requirements for websites, SaaS platforms, AI chatbots, automation, and custom software with AlgoForce engineering review." />
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
            AlgoForce Build Studio
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0A2A43] mt-1">
            Scope &amp; Submit Your Technology Project
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-2xl">
            Select what you are building, save drafts, and submit your structured brief directly to AlgoForce engineering &amp; solutions architects.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSubmit} className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div>
              <label className="block text-xs font-bold text-[#0A2A43] mb-2">1. Select Solution Category</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PROJECT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm({ ...form, projectType: type })}
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold text-left border transition ${
                      form.projectType === type
                        ? 'bg-[#0A2A43] text-white border-[#0A2A43]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0A2A43] mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2A43] mb-1">Work / Contact Email</label>
                <input
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A2A43] mb-1">Project Title</label>
              <input
                type="text"
                required
                placeholder="e.g., B2B Customer Onboarding & Analytics Portal"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A2A43] mb-1">Project Overview &amp; Business Goal</label>
              <textarea
                rows={3}
                required
                placeholder="Describe the core workflow, problem solved, and desired outcomes..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0A2A43] mb-1">Intended Audience</label>
                <input
                  type="text"
                  placeholder="e.g., Internal ops team, B2B clients, students"
                  value={form.intendedAudience}
                  onChange={(e) => setForm({ ...form, intendedAudience: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2A43] mb-1">Partner Referral Code (Optional)</label>
                <input
                  type="text"
                  placeholder="AF-PART-..."
                  value={form.referralCode}
                  onChange={(e) => setForm({ ...form, referralCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A2A43] mb-1">Key Features &amp; Integrations</label>
              <textarea
                rows={2}
                placeholder="Auth, dashboards, ERP/CRM integrations, payment workflows..."
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0A2A43] mb-1">Target Timeline</label>
                <select
                  value={form.expectedTimeline}
                  onChange={(e) => setForm({ ...form, expectedTimeline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option>2-4 weeks</option>
                  <option>4-8 weeks</option>
                  <option>2-3 months</option>
                  <option>Flexible / Ongoing</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2A43] mb-1">Approximate Budget Range</label>
                <select
                  value={form.budgetRange}
                  onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option>To be scoped after discovery</option>
                  <option>Under ₹1,00,000 / $1,200</option>
                  <option>₹1,00,000 - ₹3,50,000 / $1,200 - $4,500</option>
                  <option>₹3,50,000+ / $4,500+ Enterprise</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563EB] flex-shrink-0 mt-0.5" />
              <span>
                Final architecture, timeline, and pricing are confirmed only in an official written AlgoForce proposal following engineering discovery.
              </span>
            </div>

            {feedback.text && (
              <div className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                feedback.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#071f32] inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Submitting...' : 'Submit Project Enquiry'}
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-5 py-2.5 rounded-xl bg-slate-100 text-[#0A2A43] text-xs font-semibold hover:bg-slate-200 inline-flex items-center gap-2"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft
              </button>
            </div>
          </form>

          {/* Saved Briefs & Drafts Sidebar */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4 h-fit">
            <h2 className="text-base font-bold text-[#0A2A43] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2563EB]" />
              My Project Briefs &amp; Drafts
            </h2>
            {!isAuthenticated ? (
              <p className="text-xs text-slate-500">Sign in to save drafts and track brief review status.</p>
            ) : drafts.length === 0 ? (
              <p className="text-xs text-slate-500">No saved drafts or briefs yet.</p>
            ) : (
              <div className="space-y-2.5">
                {drafts.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setActiveDraftId(d.id)
                      setForm({
                        projectType: d.project_type,
                        title: d.title,
                        description: d.description,
                        intendedAudience: d.intended_audience || '',
                        requirements: d.requirements || '',
                        expectedTimeline: d.expected_timeline || '4-8 weeks',
                        budgetRange: d.budget_range || 'To be scoped after discovery',
                        contactName: d.contact_name || '',
                        contactEmail: d.contact_email || '',
                        referralCode: d.referral_code || '',
                      })
                    }}
                    className="w-full text-left p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200 transition text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0A2A43] truncate">{d.title}</span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] uppercase">
                        {d.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{d.project_type}</p>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
