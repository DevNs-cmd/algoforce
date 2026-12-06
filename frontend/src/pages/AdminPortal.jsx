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

  // Forms
  const [roleAssign, setRoleAssign] = useState({ targetUserId: '', role: 'employee', approvalStatus: 'approved' })
  const [docForm, setDocForm] = useState({ targetUserId: '', recipientName: '', documentType: 'Completion Certificate', documentTitle: '' })
  const [annForm, setAnnForm] = useState({ title: '', body: '', audience: 'all' })

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [pRes, rRes, aRes, lRes, wRes, dRes, tRes, eRes, annRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('user_roles').select('*').order('assigned_at', { ascending: false }).limit(200),
        supabase.from('attendance').select('*').order('work_date', { ascending: false }).limit(100),
        supabase.from('leave_requests').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('work_updates').select('*').order('submitted_at', { ascending: false }).limit(100),
        supabase.from('document_verifications').select('*').order('issue_date', { ascending: false }).limit(100),
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('service_enquiries').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(50),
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
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Role assignment failed.')
      setNotice({ type: 'success', text: `Role ${roleAssign.role} (${roleAssign.approvalStatus}) assigned.` })
      await loadAll()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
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
            {tab === 'analytics' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Registered Profiles', val: profiles.length },
                  { label: 'Active Employees', val: approvedCountByRole('employee') },
                  { label: 'Active Interns', val: approvedCountByRole('intern') },
                  { label: 'Attendance Records', val: attendance.length },
                  { label: 'Pending Leave Requests', val: leaveRequests.filter((l) => l.status === 'pending').length },
                  { label: 'Work Updates', val: workUpdates.length },
                  { label: 'Open Support Tickets', val: tickets.filter((t) => t.status !== 'Closed' && t.status !== 'Resolved').length },
                  { label: 'Service Enquiries', val: enquiries.length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl bg-white border border-slate-200 p-5">
                    <span className="text-[11px] font-mono uppercase text-slate-500 block">{stat.label}</span>
                    <span className="text-2xl font-extrabold text-[#0A2A43] mt-1 block">{stat.val}</span>
                  </div>
                ))}
              </div>
            )}

            {tab === 'users' && (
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
                    {['customer', 'partner', 'intern', 'employee', 'manager', 'admin'].map((r) => (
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
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
