import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  Users,
  Clock,
  FileText,
  Award,
  MessageSquare,
  BarChart3,
  Megaphone,
  LogOut,
  CheckCircle2,
  XCircle,
  Newspaper,
  UserPlus,
  RefreshCw,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE = import.meta.env.DEV
  ? '/api'
  : `${import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com'}/api`

const ADMIN_TABS = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'users', label: 'Users & Roles', icon: Users },
  { id: 'workforce', label: 'Attendance & Leave', icon: Clock },
  { id: 'updates', label: 'Work Updates', icon: FileText },
  { id: 'documents', label: 'Issue Documents', icon: Award },
  { id: 'support', label: 'Tickets & Enquiries', icon: MessageSquare },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'invitations', label: 'Invitations & Tasks', icon: UserPlus },
  { id: 'intelligence', label: 'Intelligence CMS', icon: Newspaper },
  { id: 'ecosystem', label: 'CRM, Partners & CMS', icon: CheckCircle2 },
]

export default function AdminPortal() {
  const { session, userDisplayName, logout } = useAuth()
  const [tab, setTab] = useState('analytics')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState({ type: '', text: '' })

  const [profiles, setProfiles] = useState([])
  const [roles, setRoles] = useState([])
  const [attendance, setAttendance] = useState([])
  const [leaveRequests, setLeaveRequests] = useState([])
  const [workUpdates, setWorkUpdates] = useState([])
  const [documents, setDocuments] = useState([])
  const [tickets, setTickets] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [invitations, setInvitations] = useState([])
  const [accessRequests, setAccessRequests] = useState([])
  const [newsStats, setNewsStats] = useState([])
  const [pushForm, setPushForm] = useState({ title: '', body: '', url: '/intelligence', category: 'ai_news', audience: 'all' })
  const [pushLogs, setPushLogs] = useState([])
  const [pushSubscribersCount, setPushSubscribersCount] = useState(0)
  const [projectBriefs, setProjectBriefs] = useState([])
  const [partnerApps, setPartnerApps] = useState([])
  const [communityReports, setCommunityReports] = useState([])
  const [oppForm, setOppForm] = useState({ title: '', organisation: '', category: 'Internships', apply_url: '', source_name: '', description: '' })
  const [inviteForm, setInviteForm] = useState({ email: '', fullName: '', role: 'employee', departmentSlug: 'engineering-ai' })
  const [newsSources, setNewsSources] = useState([])
  const [newsRuns, setNewsRuns] = useState([])
  const [pendingArticles, setPendingArticles] = useState([])
  const [ingesting, setIngesting] = useState(false)

  // Forms
  const [roleAssign, setRoleAssign] = useState({ targetUserId: '', role: 'employee', approvalStatus: 'approved' })
  const [docForm, setDocForm] = useState({ targetUserId: '', recipientName: '', documentType: 'Completion Certificate', documentTitle: '' })
  const [annForm, setAnnForm] = useState({ title: '', body: '', audience: 'all' })

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [pRes, rRes, aRes, lRes, wRes, dRes, tRes, eRes, annRes, invRes, accRes, newsCatRes, pbRes, paRes, crRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('user_roles').select('*').order('assigned_at', { ascending: false }).limit(200),
        supabase.from('attendance').select('*').order('work_date', { ascending: false }).limit(100),
        supabase.from('leave_requests').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('work_updates').select('*').order('submitted_at', { ascending: false }).limit(100),
        supabase.from('document_verifications').select('*').order('issue_date', { ascending: false }).limit(100),
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('service_enquiries').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('employee_invitations').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('access_requests').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('news_articles').select('category_slug').eq('status', 'published').limit(200),
        supabase.from('project_briefs').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('partner_applications').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('community_reports').select('*').order('created_at', { ascending: false }).limit(50),
      ])
      setProfiles(pRes.data || [])
      setRoles(rRes.data || [])
      setAttendance(aRes.data || [])
      setLeaveRequests(lRes.data || [])
      setWorkUpdates(wRes.data || [])
      setDocuments(dRes.data || [])
      setTickets(tRes.data || [])
      setEnquiries(eRes.data || [])
      setAnnouncements(annRes.data || [])
      setInvitations(invRes.data || [])
      setAccessRequests(accRes.data || [])
      setNewsStats(newsCatRes.data || [])
      setProjectBriefs(pbRes.data || [])
      setPartnerApps(paRes.data || [])
      setCommunityReports(crRes.data || [])

      if (session?.access_token) {
        fetch(`${API_BASE}/intelligence/admin/overview`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
          .then((r) => r.json())
          .then((intel) => {
            setNewsSources(intel.sources || [])
            setNewsRuns(intel.runs || [])
            setPendingArticles(intel.pendingReview || [])
          })
          .catch(() => {})

        fetch(`${API_BASE}/push/admin/stats`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((ps) => {
            setPushSubscribersCount(ps.activeSubscribers || 0)
            setPushLogs(ps.logs || [])
          })
          .catch(async () => {
            const { data: logsData } = await supabase
              .from('push_delivery_logs')
              .select('*')
              .order('created_at', { ascending: false })
              .limit(20)
            setPushLogs(logsData || [])
          })
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleAssignRole = async (e) => {
    e.preventDefault()
    setNotice({ type: '', text: '' })
    try {
      const res = await fetch(`${API_BASE}/operations/admin/assign-role`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify(roleAssign),
      })
      if (res.ok) {
        setNotice({ type: 'success', text: `Role ${roleAssign.role} (${roleAssign.approvalStatus}) assigned.` })
        await loadAll()
        return
      }
    } catch {
      // Fallback directly to Supabase RLS (owner admin)
    }

    const { error: sbErr } = await supabase.from('user_roles').upsert(
      {
        user_id: roleAssign.targetUserId,
        role: roleAssign.role,
        approval_status: roleAssign.approvalStatus,
        assigned_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,role' }
    )
    if (sbErr) {
      setNotice({ type: 'error', text: sbErr.message })
    } else {
      setNotice({ type: 'success', text: `Role ${roleAssign.role} (${roleAssign.approvalStatus}) saved.` })
      await loadAll()
    }
  }

  const handleReviewAccessRequest = async (reqRow, nextStatus) => {
    setNotice({ type: '', text: '' })
    const { error: reqErr } = await supabase
      .from('access_requests')
      .update({
        status: nextStatus,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', reqRow.id)

    if (reqErr) {
      setNotice({ type: 'error', text: reqErr.message })
      return
    }

    if (nextStatus === 'approved') {
      await supabase.from('user_roles').upsert(
        {
          user_id: reqRow.user_id,
          role: reqRow.requested_role,
          approval_status: 'approved',
          assigned_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,role' }
      )
    }
    setNotice({ type: 'success', text: `Access request for ${reqRow.email} marked ${nextStatus}.` })
    await loadAll()
  }

  const handleIssueDocument = async (e) => {
    e.preventDefault()
    setNotice({ type: '', text: '' })
    try {
      const res = await fetch(`${API_BASE}/operations/admin/issue-document`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify(docForm),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Document issuance failed.')
      setNotice({ type: 'success', text: `Issued with Verification ID: ${data.document?.verification_code}` })
      setDocForm({ targetUserId: '', recipientName: '', documentType: 'Completion Certificate', documentTitle: '' })
      await loadAll()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  const handleLeaveDecision = async (id, status) => {
    await supabase.from('leave_requests').update({ status }).eq('id', id)
    await loadAll()
  }

  const handleWorkUpdateDecision = async (id, status) => {
    const feedback = status === 'Revision Required' ? 'Please update details and resubmit.' : 'Reviewed and approved.'
    await supabase.from('work_updates').update({ status, reviewer_feedback: feedback }).eq('id', id)
    await loadAll()
  }

  const handlePublishAnnouncement = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('announcements').insert({
      title: annForm.title,
      body: annForm.body,
      audience: annForm.audience,
      published: true,
    })
    if (!error) {
      setAnnForm({ title: '', body: '', audience: 'all' })
      setNotice({ type: 'success', text: 'Announcement published.' })
      await loadAll()
    }
  }

  const approvedCountByRole = (r) => roles.filter((row) => row.role === r && row.approval_status === 'approved').length

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0A2A43]">
      <Helmet>
        <title>Administrator Control Panel | AlgoForce</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/">
            <img src="/algoforce-official-logo.png" alt="AlgoForce" className="h-7 w-auto" />
          </Link>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0A2A43] text-white font-semibold">
            Admin Console
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs font-medium text-slate-600">{userDisplayName}</span>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut size={13} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-wrap gap-2 mb-6">
          {ADMIN_TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  tab === t.id
                    ? 'bg-[#0A2A43] text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0A2A43]'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        {notice.text && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`mb-5 p-3.5 rounded-xl text-xs font-medium border ${
              notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {notice.text}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-xs font-mono text-slate-500">Loading real-time organizational metrics...</div>
        ) : (
          <>
            {tab === 'analytics' && (() => {
              const roleDist = ['customer', 'partner', 'intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin'].map((r) => ({
                role: r,
                count: approvedCountByRole(r),
              }))
              const maxRoleCount = Math.max(1, ...roleDist.map((x) => x.count))

              const last7Days = Array.from({ length: 7 }, (_, i) => {
                const d = new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10)
                return {
                  date: d.slice(5),
                  att: attendance.filter((a) => a.work_date === d).length,
                  upd: workUpdates.filter((u) => (u.work_date || u.submitted_at?.slice(0, 10)) === d).length,
                }
              })
              const maxDayOps = Math.max(1, ...last7Days.map((x) => x.att + x.upd))

              const newsCatMap = {}
              for (const n of newsStats) {
                newsCatMap[n.category_slug] = (newsCatMap[n.category_slug] || 0) + 1
              }
              const topNewsCats = Object.entries(newsCatMap)
                .map(([slug, count]) => ({ slug, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 6)
              const maxNewsCat = Math.max(1, ...topNewsCats.map((x) => x.count))

              return (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Registered Profiles', val: profiles.length },
                      { label: 'Pending Access Requests', val: accessRequests.filter((r) => r.status === 'pending').length },
                      { label: 'Active Employees', val: approvedCountByRole('employee') },
                      { label: 'Active Interns', val: approvedCountByRole('intern') },
                      { label: 'Attendance Records', val: attendance.length },
                      { label: 'Pending Leave Requests', val: leaveRequests.filter((l) => l.status === 'pending').length },
                      { label: 'Published News Briefs', val: newsStats.length },
                      { label: 'Service Enquiries', val: enquiries.length },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-2xl bg-white border border-slate-200 p-5">
                        <span className="text-[11px] font-mono uppercase text-slate-500 block">{stat.label}</span>
                        <span className="text-2xl font-extrabold text-[#0A2A43] mt-1 block">{stat.val}</span>
                      </div>
                    ))}
                  </div>

                  {/* Visual Graphs Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Graph 1: 7-Day Operations Activity */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                      <div>
                        <h3 className="text-sm font-bold text-[#0A2A43]">7-Day Workforce Activity</h3>
                        <p className="text-[11px] text-slate-500">Daily check-ins &amp; work updates</p>
                      </div>
                      <div className="h-40 flex items-end justify-between gap-2 pt-4 border-b border-slate-100">
                        {last7Days.map((day) => {
                          const total = day.att + day.upd
                          const pct = Math.round((total / maxDayOps) * 100)
                          return (
                            <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                              <span className="text-[10px] font-mono text-slate-500">{total}</span>
                              <div
                                className="w-full max-w-[28px] rounded-t-lg bg-[#2563EB] transition-all"
                                style={{ height: `${Math.max(6, pct)}%` }}
                                title={`${day.date}: ${day.att} attendance, ${day.upd} updates`}
                              />
                              <span className="text-[10px] font-mono text-slate-400">{day.date}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Graph 2: Approved Role Distribution */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#0A2A43]">Approved Role Breakdown</h3>
                        <p className="text-[11px] text-slate-500">Live access distribution across portals</p>
                      </div>
                      <div className="space-y-2.5">
                        {roleDist.map((item) => (
                          <div key={item.role} className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="font-semibold text-slate-700 capitalize">{item.role.replace('_', ' ')}</span>
                              <span className="font-mono text-[#0A2A43] font-bold">{item.count}</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#0A2A43]"
                                style={{ width: `${Math.round((item.count / maxRoleCount) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Graph 3: Intelligence Category Coverage */}
                    <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#0A2A43]">Intelligence News Coverage</h3>
                        <p className="text-[11px] text-slate-500">Top published categories</p>
                      </div>
                      {topNewsCats.length === 0 ? (
                        <p className="text-xs text-slate-500">No published articles yet.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {topNewsCats.map((cat) => (
                            <div key={cat.slug} className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="font-semibold text-slate-700 capitalize truncate max-w-[170px]">
                                  {cat.slug.replace(/-/g, ' ')}
                                </span>
                                <span className="font-mono text-[#2563EB] font-bold">{cat.count}</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-purple-600"
                                  style={{ width: `${Math.round((cat.count / maxNewsCat) * 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })()}

            {tab === 'users' && (
              <div className="space-y-6">
                {/* Pending Access Requests Queue */}
                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#0A2A43]">
                      Portal Access Requests ({accessRequests.filter((r) => r.status === 'pending').length} pending)
                    </h2>
                  </div>
                  {accessRequests.length === 0 ? (
                    <p className="text-xs text-slate-500">No portal access requests submitted yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {accessRequests.map((reqRow) => (
                        <div key={reqRow.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5">
                            <div className="font-bold text-[#0A2A43]">
                              {reqRow.full_name || reqRow.email} <span className="font-mono text-slate-500">({reqRow.email})</span>
                            </div>
                            <div className="text-slate-600">
                              Requested: <span className="font-semibold text-[#2563EB] capitalize">{reqRow.requested_role}</span> · {reqRow.reason}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {reqRow.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleReviewAccessRequest(reqRow, 'approved')}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                                >
                                  Approve &amp; Grant
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReviewAccessRequest(reqRow, 'rejected')}
                                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700"
                                >
                                  Reject
                                </button>
                              </>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-mono text-[10px] uppercase">
                                {reqRow.status}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form onSubmit={handleAssignRole} className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-6 space-y-3.5 h-fit">
                    <h2 className="text-base font-bold text-[#0A2A43]">Assign / Approve User Role</h2>
                    <select
                      required
                      value={roleAssign.targetUserId}
                      onChange={(e) => setRoleAssign({ ...roleAssign, targetUserId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    >
                      <option value="">Select user...</option>
                      {profiles.map((p) => (
                        <option key={p.id} value={p.id}>{p.full_name || p.email} ({p.email})</option>
                      ))}
                    </select>
                    <select
                      value={roleAssign.role}
                      onChange={(e) => setRoleAssign({ ...roleAssign, role: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    >
                      {['customer', 'partner', 'intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin'].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  <select
                    value={roleAssign.approvalStatus}
                    onChange={(e) => setRoleAssign({ ...roleAssign, approvalStatus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="approved">approved</option>
                    <option value="pending">pending</option>
                    <option value="suspended">suspended</option>
                  </select>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
                    Save Role Assignment
                  </button>
                </form>

                <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-6 overflow-x-auto">
                  <h2 className="text-base font-bold text-[#0A2A43] mb-4">Registered Users &amp; Approved Roles</h2>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Email</th>
                        <th className="py-2 pr-4">Roles</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profiles.map((p) => {
                        const userRoles = roles.filter((r) => r.user_id === p.id)
                        return (
                          <tr key={p.id}>
                            <td className="py-2.5 pr-4 font-semibold">{p.full_name || '—'}</td>
                            <td className="py-2.5 pr-4 font-mono">{p.email}</td>
                            <td className="py-2.5 pr-4">
                              {userRoles.map((ur) => `${ur.role}:${ur.approval_status}`).join(', ') || 'customer'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              </div>
            )}

            {tab === 'workforce' && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-white border border-slate-200 p-6">
                  <h2 className="text-base font-bold text-[#0A2A43] mb-4">Leave Requests</h2>
                  <div className="space-y-2.5">
                    {leaveRequests.map((l) => (
                      <div key={l.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-bold capitalize">{l.leave_type}</span> ({l.start_date} → {l.end_date}) · {l.reason}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono px-2 py-0.5 rounded bg-white border border-slate-200">{l.status}</span>
                          {l.status === 'pending' && (
                            <>
                              <button type="button" onClick={() => handleLeaveDecision(l.id, 'approved')} className="text-emerald-700 font-semibold">Approve</button>
                              <button type="button" onClick={() => handleLeaveDecision(l.id, 'rejected')} className="text-rose-700 font-semibold">Reject</button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                    {leaveRequests.length === 0 && <p className="text-xs text-slate-500">No leave requests.</p>}
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-6 overflow-x-auto">
                  <h2 className="text-base font-bold text-[#0A2A43] mb-4">Recent Attendance</h2>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-4">Date</th>
                        <th className="py-2 pr-4">User ID</th>
                        <th className="py-2 pr-4">Check In</th>
                        <th className="py-2 pr-4">Check Out</th>
                        <th className="py-2 pr-4">Method</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attendance.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2 pr-4 font-mono">{a.work_date}</td>
                          <td className="py-2 pr-4 font-mono text-[11px]">{a.user_id.slice(0, 8)}...</td>
                          <td className="py-2 pr-4">{new Date(a.check_in_at).toLocaleTimeString()}</td>
                          <td className="py-2 pr-4">{a.check_out_at ? new Date(a.check_out_at).toLocaleTimeString() : '—'}</td>
                          <td className="py-2 pr-4">{a.verification_method}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'updates' && (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0A2A43]">Work Update Reviews</h2>
                {workUpdates.map((w) => (
                  <div key={w.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-[#0A2A43]">{w.task_title} ({w.work_date})</div>
                      <div className="text-slate-600">{w.work_description}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono px-2 py-0.5 rounded bg-white border border-slate-200">{w.status}</span>
                      <button type="button" onClick={() => handleWorkUpdateDecision(w.id, 'Approved')} className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button type="button" onClick={() => handleWorkUpdateDecision(w.id, 'Revision Required')} className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <XCircle size={14} /> Revise
                      </button>
                    </div>
                  </div>
                ))}
                {workUpdates.length === 0 && <p className="text-xs text-slate-500">No work updates submitted yet.</p>}
              </div>
            )}

            {tab === 'documents' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={handleIssueDocument} className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-3.5 h-fit">
                  <h2 className="text-base font-bold text-[#0A2A43]">Issue Official Document / Certificate</h2>
                  <select
                    required
                    value={docForm.targetUserId}
                    onChange={(e) => {
                      const prof = profiles.find((p) => p.id === e.target.value)
                      setDocForm({ ...docForm, targetUserId: e.target.value, recipientName: prof?.full_name || prof?.email || '' })
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="">Select recipient...</option>
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>{p.full_name || p.email}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Recipient full name"
                    value={docForm.recipientName}
                    onChange={(e) => setDocForm({ ...docForm, recipientName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <select
                    value={docForm.documentType}
                    onChange={(e) => setDocForm({ ...docForm, documentType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    {['Offer Letter', 'Internship Letter', 'Experience Certificate', 'Completion Certificate', 'Appreciation Certificate', 'Letter of Recommendation'].map((dt) => (
                      <option key={dt} value={dt}>{dt}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Program / Document title"
                    value={docForm.documentTitle}
                    onChange={(e) => setDocForm({ ...docForm, documentTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
                    Approve &amp; Issue Document
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5">
                  <h2 className="text-base font-bold text-[#0A2A43]">Issued Credentials</h2>
                  {documents.map((d) => (
                    <div key={d.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-[#0A2A43]">{d.recipient_name}</span> — {d.document_type} ({d.document_title})
                      </div>
                      <span className="font-mono text-[#2563EB]">{d.verification_code}</span>
                      {d.status === 'issued' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`${API_BASE}/operations/admin/revoke-document/${d.id}`, {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${session?.access_token || ''}`,
                              },
                              body: JSON.stringify({ reason: 'Revoked via Admin Console' }),
                            })
                            loadAll()
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                  {documents.length === 0 && <p className="text-xs text-slate-500">No documents issued yet.</p>}
                </div>
              </div>
            )}

            {tab === 'support' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">Support Tickets</h2>
                  {tickets.map((t) => (
                    <div key={t.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>{t.ticket_number}: {t.subject}</span>
                        <span className="font-mono">{t.status}</span>
                      </div>
                      <p className="text-slate-600 mt-1">{t.description}</p>
                    </div>
                  ))}
                  {tickets.length === 0 && <p className="text-xs text-slate-500">No support tickets.</p>}
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">Service Enquiries</h2>
                  {enquiries.map((eq) => (
                    <div key={eq.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div className="font-bold">{eq.name} ({eq.email}) — {eq.service_name}</div>
                      <p className="text-slate-600 mt-1">{eq.description}</p>
                    </div>
                  ))}
                  {enquiries.length === 0 && <p className="text-xs text-slate-500">No service enquiries yet.</p>}
                </div>
              </div>
            )}

            {tab === 'invitations' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    setNotice({ type: '', text: '' })
                    const res = await fetch(`${API_BASE}/operations/admin/invitations`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${session?.access_token || ''}`,
                      },
                      body: JSON.stringify(inviteForm),
                    })
                    const data = await res.json()
                    if (res.ok) {
                      setNotice({ type: 'success', text: `Invitation created: ${data.invitation?.invite_code}` })
                      setInviteForm({ email: '', fullName: '', role: 'employee', departmentSlug: 'engineering-ai' })
                      loadAll()
                    } else {
                      setNotice({ type: 'error', text: data.message || 'Failed to create invitation.' })
                    }
                  }}
                  className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-3"
                >
                  <h2 className="text-base font-bold text-[#0A2A43]">Invite Employee / Intern</h2>
                  <input
                    type="email"
                    required
                    placeholder="Work or personal email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Full name (optional)"
                    value={inviteForm.fullName}
                    onChange={(e) => setInviteForm({ ...inviteForm, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <select
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    {['intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin'].map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
                    Generate Workforce Invitation
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5">
                  <h2 className="text-base font-bold text-[#0A2A43]">Recent Invitations</h2>
                  {invitations.length === 0 ? (
                    <p className="text-xs text-slate-500">No invitations issued yet.</p>
                  ) : (
                    invitations.map((inv) => (
                      <div key={inv.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold text-[#0A2A43]">{inv.email}</span> · <span className="capitalize">{inv.role}</span>
                        </div>
                        <span className="font-mono text-[#2563EB]">{inv.invite_code} ({inv.status})</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'intelligence' && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-[#0A2A43]">AlgoForce Intelligence — Automated News CMS</h2>
                    <p className="text-xs text-slate-500">
                      Manage official RSS/Atom/arXiv sources, review flagged drafts, and run on-demand feed ingestion.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={ingesting}
                    onClick={async () => {
                      setIngesting(true)
                      setNotice({ type: '', text: '' })
                      try {
                        const res = await fetch(`${API_BASE}/intelligence/cron/ingest`, {
                          method: 'POST',
                          headers: { Authorization: `Bearer ${session?.access_token || ''}` },
                        })
                        const data = await res.json()
                        if (res.ok) {
                          setNotice({
                            type: 'success',
                            text: `Ingestion complete: ${data.result?.articlesCreated || 0} created, ${data.result?.articlesDeduplicated || 0} deduplicated.`,
                          })
                          loadAll()
                        } else {
                          setNotice({ type: 'error', text: data.error || 'Ingestion failed.' })
                        }
                      } finally {
                        setIngesting(false)
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <RefreshCw size={14} className={ingesting ? 'animate-spin' : ''} />
                    {ingesting ? 'Syncing Feeds...' : 'Run Feed Sync Now'}
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                    <h3 className="text-sm font-bold text-[#0A2A43]">Configured Sources ({newsSources.length})</h3>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {newsSources.map((src) => (
                        <div key={src.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold text-[#0A2A43] truncate">{src.name}</div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {src.last_status || 'pending'} · {src.articles_ingested_count} articles
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`${API_BASE}/intelligence/admin/sources/${src.id}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${session?.access_token || ''}`,
                                },
                                body: JSON.stringify({ is_enabled: !src.is_enabled }),
                              })
                              loadAll()
                            }}
                            className={`px-3 py-1 rounded-lg font-semibold ${
                              src.is_enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {src.is_enabled ? 'Enabled' : 'Paused'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                    <h3 className="text-sm font-bold text-[#0A2A43]">Pending Review Queue ({pendingArticles.length})</h3>
                    {pendingArticles.length === 0 ? (
                      <p className="text-xs text-slate-500">No flagged articles awaiting review.</p>
                    ) : (
                      <div className="space-y-2">
                        {pendingArticles.map((art) => (
                          <div key={art.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-2">
                            <div className="font-bold text-[#0A2A43]">{art.title}</div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">{art.primary_source_name} · Score {art.quality_score}</span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`${API_BASE}/intelligence/admin/articles/${art.id}`, {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        Authorization: `Bearer ${session?.access_token || ''}`,
                                      },
                                      body: JSON.stringify({ status: 'published' }),
                                    })
                                    loadAll()
                                  }}
                                  className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`${API_BASE}/intelligence/admin/articles/${art.id}`, {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        Authorization: `Bearer ${session?.access_token || ''}`,
                                      },
                                      body: JSON.stringify({ status: 'rejected' }),
                                    })
                                    loadAll()
                                  }}
                                  className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {newsRuns.length > 0 && (
                      <div className="pt-3 border-t border-slate-100 space-y-1.5">
                        <h4 className="text-xs font-bold text-[#0A2A43] uppercase">Recent Ingestion Runs</h4>
                        {newsRuns.slice(0, 4).map((run) => (
                          <div key={run.id} className="text-[11px] text-slate-600 flex justify-between">
                            <span>{new Date(run.started_at).toLocaleString()} ({run.trigger_type})</span>
                            <span className="font-mono">{run.articles_created} new / {run.articles_deduplicated} dedup</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'announcements' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={handlePublishAnnouncement} className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">Publish Announcement</h2>
                  <input type="text" required placeholder="Title" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <select value={annForm.audience} onChange={(e) => setAnnForm({ ...annForm, audience: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="all">All Users</option>
                    <option value="staff">Employees &amp; Interns</option>
                    <option value="customers">Customers &amp; Partners</option>
                  </select>
                  <textarea rows={3} required placeholder="Message..." value={annForm.body} onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
                    Publish
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5">
                  <h2 className="text-base font-bold text-[#0A2A43]">Published Announcements</h2>
                  {announcements.map((a) => (
                    <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div className="font-bold text-[#0A2A43]">{a.title} <span className="font-mono text-[10px] text-slate-400">({a.audience})</span></div>
                      <p className="text-slate-600 mt-0.5">{a.body}</p>
                    </div>
                  ))}
                </div>

                {/* AlgoForce Pulse Web Push Broadcast */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    setNotice({ type: '', text: '' })
                    const edgeSendUrl = `${import.meta.env.VITE_SUPABASE_URL || 'https://uszfrhgcpmupazqhihak.supabase.co'}/functions/v1/send-push`
                    let sentOk = false
                    let data = null

                    try {
                      const res = await fetch(`${API_BASE}/push/admin/send`, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${session?.access_token || ''}`,
                        },
                        body: JSON.stringify(pushForm),
                      })
                      if (res.ok) {
                        data = await res.json()
                        sentOk = true
                      }
                    } catch {
                      // Fallback to Supabase Edge Function
                    }

                    if (!sentOk) {
                      const edgeRes = await fetch(edgeSendUrl, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${session?.access_token || ''}`,
                        },
                        body: JSON.stringify({ action: 'admin_send', ...pushForm }),
                      })
                      data = await edgeRes.json()
                      sentOk = edgeRes.ok
                    }

                    if (sentOk) {
                      setNotice({
                        type: 'success',
                        text: `Push campaign sent: ${data?.sentCount || 0} delivered, ${data?.expiredCleaned || 0} expired cleaned.`,
                      })
                      setPushForm({ title: '', body: '', url: '/intelligence', category: 'ai_news', audience: 'all' })
                      loadAll()
                    } else {
                      setNotice({ type: 'error', text: data?.error || 'Push broadcast failed.' })
                    }
                  }}
                  className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#0A2A43]">Send Browser Push (AlgoForce Pulse)</h2>
                    <span className="text-[11px] font-mono text-[#2563EB]">{pushSubscribersCount} active</span>
                  </div>
                  <input type="text" required placeholder="Notification title" value={pushForm.title} onChange={(e) => setPushForm({ ...pushForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <textarea rows={2} required placeholder="Short notification message..." value={pushForm.body} onChange={(e) => setPushForm({ ...pushForm, body: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={pushForm.category} onChange={(e) => setPushForm({ ...pushForm, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                      <option value="ai_news">AI News</option>
                      <option value="tech_announcements">Tech Announcements</option>
                      <option value="daily_briefings">Daily Briefings</option>
                      <option value="startup_opportunities">Startup Opportunities</option>
                      <option value="events">Events</option>
                      <option value="product_updates">Product Updates</option>
                      <option value="workforce">Workforce Staff</option>
                    </select>
                    <select value={pushForm.audience} onChange={(e) => setPushForm({ ...pushForm, audience: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                      <option value="all">Public Subscribers</option>
                      <option value="staff">Staff Only</option>
                    </select>
                  </div>
                  <input type="text" placeholder="Target URL (e.g. /intelligence)" value={pushForm.url} onChange={(e) => setPushForm({ ...pushForm, url: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold">
                    Send Web Push Now
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5">
                  <h2 className="text-base font-bold text-[#0A2A43]">Recent Web Push Deliveries</h2>
                  {pushLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">No browser push campaigns sent yet.</p>
                  ) : (
                    pushLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#0A2A43]">{log.title}</div>
                          <div className="text-slate-600">{log.body}</div>
                        </div>
                        <span className="font-mono text-[11px] text-[#2563EB] flex-shrink-0">
                          {log.sent_count} sent
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'ecosystem' && (
              <div className="space-y-6">
                {/* Build Studio CRM Leads */}
                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">Build Studio Leads &amp; Briefs ({projectBriefs.length})</h2>
                  {projectBriefs.length === 0 ? (
                    <p className="text-xs text-slate-500">No Build Studio briefs submitted yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {projectBriefs.map((pb) => (
                        <div key={pb.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-bold text-[#0A2A43]">{pb.title} · {pb.project_type}</div>
                            <div className="text-slate-600">{pb.contact_email} · Budget: {pb.budget_range || 'TBD'} · Timeline: {pb.expected_timeline || 'TBD'}</div>
                          </div>
                          <select
                            value={pb.status}
                            onChange={async (e) => {
                              await supabase.from('project_briefs').update({ status: e.target.value }).eq('id', pb.id)
                              loadAll()
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                          >
                            {['draft', 'submitted', 'in_review', 'proposal_sent', 'converted', 'archived'].map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Partner Applications */}
                  <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                    <h2 className="text-base font-bold text-[#0A2A43]">Partner Applications ({partnerApps.length})</h2>
                    {partnerApps.length === 0 ? (
                      <p className="text-xs text-slate-500">No partner applications yet.</p>
                    ) : (
                      partnerApps.map((pa) => (
                        <div key={pa.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                          <div className="flex justify-between font-bold text-[#0A2A43]">
                            <span>{pa.organisation_name} ({pa.partner_type})</span>
                            <span className="font-mono uppercase">{pa.status}</span>
                          </div>
                          <p className="text-slate-600">{pa.pitch}</p>
                          {pa.status === 'pending' && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch(`${API_BASE}/ecosystem/admin/partner-decision/${pa.id}`, {
                                    method: 'POST',
                                    headers: {
                                      'Content-Type': 'application/json',
                                      Authorization: `Bearer ${session?.access_token || ''}`,
                                    },
                                    body: JSON.stringify({ status: 'approved' }),
                                  })
                                  loadAll()
                                }}
                                className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold"
                              >
                                Approve Partner
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await supabase.from('partner_applications').update({ status: 'rejected' }).eq('id', pa.id)
                                  loadAll()
                                }}
                                className="px-3 py-1 rounded bg-rose-600 text-white font-semibold"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Opportunities CMS + Community Moderation */}
                  <div className="space-y-6">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault()
                        const slug = `${oppForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}-${Date.now().toString(36)}`
                        const { error } = await supabase.from('opportunities').insert({ ...oppForm, slug, status: 'active' })
                        if (!error) {
                          setNotice({ type: 'success', text: 'Opportunity published.' })
                          setOppForm({ title: '', organisation: '', category: 'Internships', apply_url: '', source_name: '', description: '' })
                        }
                      }}
                      className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5"
                    >
                      <h2 className="text-base font-bold text-[#0A2A43]">Add Opportunity Listing</h2>
                      <input type="text" required placeholder="Opportunity title" value={oppForm.title} onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                      <div className="grid grid-cols-2 gap-2">
                        <input type="text" required placeholder="Organisation" value={oppForm.organisation} onChange={(e) => setOppForm({ ...oppForm, organisation: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                        <select value={oppForm.category} onChange={(e) => setOppForm({ ...oppForm, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                          {['Internships', 'Hackathons', 'Startup Competitions', 'Fellowships', 'Grants', 'Events', 'Workshops', 'Developer Programs', 'Training Opportunities'].map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input type="url" required placeholder="Official Application URL" value={oppForm.apply_url} onChange={(e) => setOppForm({ ...oppForm, apply_url: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                        <input type="text" required placeholder="Source attribution" value={oppForm.source_name} onChange={(e) => setOppForm({ ...oppForm, source_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                      </div>
                      <textarea rows={2} required placeholder="Description..." value={oppForm.description} onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                      <button type="submit" className="w-full py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">Publish Opportunity</button>
                    </form>

                    <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5">
                      <h2 className="text-base font-bold text-[#0A2A43]">Community Moderation Reports ({communityReports.length})</h2>
                      {communityReports.length === 0 ? (
                        <p className="text-xs text-slate-500">No open community abuse reports.</p>
                      ) : (
                        communityReports.map((cr) => (
                          <div key={cr.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs flex justify-between items-center gap-2">
                            <span>{cr.reason} ({cr.status})</span>
                            {cr.status === 'open' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (cr.post_id) await supabase.from('community_posts').update({ status: 'hidden' }).eq('id', cr.post_id)
                                  await supabase.from('community_reports').update({ status: 'resolved' }).eq('id', cr.id)
                                  loadAll()
                                }}
                                className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold"
                              >
                                Hide Post
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
