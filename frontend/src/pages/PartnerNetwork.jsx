import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { CheckCircle2, Copy, Handshake, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const PARTNER_TYPES = [
  'College / Educational Institution',
  'Digital Agency',
  'IT Service Provider',
  'Independent Consultant',
  'Business Association',
  'Technology Vendor',
  'Independent Associate',
]

export default function PartnerNetwork() {
  const { user, isAuthenticated } = useAuth()
  const [application, setApplication] = useState(null)
  const [referrals, setReferrals] = useState([])
  const [commissions, setCommissions] = useState([])
  const [form, setForm] = useState({
    organisation_name: '',
    partner_type: 'Digital Agency',
    website_url: '',
    pitch: '',
  })
  const [copied, setCopied] = useState(false)
  const [msg, setMsg] = useState('')

  const loadPartnerData = async () => {
    if (!user?.id) return
    const [{ data: app }, { data: refs }, { data: comms }] = await Promise.all([
      supabase.from('partner_applications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('partner_referrals').select('*').eq('partner_user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('partner_commissions').select('*').eq('partner_user_id', user.id).order('created_at', { ascending: false }),
    ])
    setApplication(app || null)
    setReferrals(refs || [])
    setCommissions(comms || [])
  }

  useEffect(() => {
    loadPartnerData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const handleApply = async (e) => {
    e.preventDefault()
    if (!user?.id) return
    setMsg('')
    const { error } = await supabase.from('partner_applications').insert({
      user_id: user.id,
      ...form,
    })
    if (error) setMsg(error.message)
    else {
      setMsg('Partner application submitted for administrator review.')
      loadPartnerData()
    }
  }

  const referralLink = application?.referral_code
    ? `${window.location.origin}/build-studio?ref=${application.referral_code}`
    : ''

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pt-24 pb-20">
      <Helmet>
        <title>AlgoForce Partner Network — Agencies, Institutions &amp; Consultants</title>
        <meta name="description" content="Apply to the AlgoForce Partner Network, share verified referral links, and track approved project conversions." />
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#2563EB] mb-2">
            <Handshake className="w-4 h-4" />
            AlgoForce Partner Network
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0A2A43]">Co-Delivery, Referrals &amp; Institutional Alliances</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-2xl">
            Partner with AlgoForce for white-label AI/software delivery, institutional training programs, or verified client referrals.
          </p>
        </div>

        {!isAuthenticated ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4">
            <p className="text-sm text-slate-600">Sign in to apply as an AlgoForce Partner or view your referral dashboard.</p>
            <Link to="/login?portal=client&next=/partners" className="inline-block px-5 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
              Sign In to Partner Portal
            </Link>
          </div>
        ) : !application ? (
          <form onSubmit={handleApply} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4 max-w-2xl">
            <h2 className="text-lg font-bold text-[#0A2A43]">Apply to Become an Approved Partner</h2>
            <input
              type="text"
              required
              placeholder="Organisation / Practice Name"
              value={form.organisation_name}
              onChange={(e) => setForm({ ...form, organisation_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
            <select
              value={form.partner_type}
              onChange={(e) => setForm({ ...form, partner_type: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white"
            >
              {PARTNER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input
              type="url"
              placeholder="Website URL (optional)"
              value={form.website_url}
              onChange={(e) => setForm({ ...form, website_url: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
            <textarea
              rows={3}
              required
              placeholder="Describe how you plan to collaborate or refer projects..."
              value={form.pitch}
              onChange={(e) => setForm({ ...form, pitch: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
            {msg && <p className="text-xs text-emerald-700 font-medium">{msg}</p>}
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
              Submit Partner Application
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">{application.partner_type}</p>
                <h2 className="text-xl font-bold text-[#0A2A43]">{application.organisation_name}</h2>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase font-mono ${
                application.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                application.status === 'pending' ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-700'
              }`}>
                {application.status}
              </span>
            </div>

            {application.status === 'approved' && application.referral_code && (
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-[#0A2A43] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Your Unique Referral Link
                </h3>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input readOnly value={referralLink} className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs" />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(referralLink)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1800)
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied ? 'Copied' : 'Copy Link'}
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-[#0A2A43] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#2563EB]" />
                  Attributed Referrals ({referrals.length})
                </h3>
                {referrals.length === 0 ? (
                  <p className="text-xs text-slate-500">No referred enquiries recorded yet.</p>
                ) : (
                  referrals.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex justify-between text-xs">
                      <span className="font-semibold text-[#0A2A43]">{r.lead_name}</span>
                      <span className="font-mono uppercase text-[10px] text-[#2563EB]">{r.status}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-[#0A2A43] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Approved Commission Records ({commissions.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Only administrator-approved commissions on converted projects are displayed here.
                </p>
                {commissions.length === 0 ? (
                  <p className="text-xs text-slate-500">No approved commission payouts recorded yet.</p>
                ) : (
                  commissions.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex justify-between text-xs">
                      <span className="font-bold text-[#0A2A43]">{c.currency} {c.approved_amount}</span>
                      <span className="font-mono uppercase text-[10px]">{c.payout_status}</span>
                    </div>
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
