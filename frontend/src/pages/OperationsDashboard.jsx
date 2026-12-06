import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import {
  Clock,
  FileText,
  CheckSquare,
  Calendar,
  Award,
  Bell,
  LogOut,
  CheckCircle2,
  User,
  ExternalLink,
  Sparkles,
  Send,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const API_BASE = import.meta.env.DEV
  ? '/api'
  : `${import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com'}/api`

const TABS = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'attendance', label: 'Daily Attendance', icon: Clock },
  { id: 'updates', label: 'Work Updates', icon: FileText },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'leave', label: 'Leave Requests', icon: Calendar },
  { id: 'holidays', label: 'Holidays & Inside', icon: Bell },
  { id: 'documents', label: 'Document Centre', icon: Award },
  { id: 'workmate', label: 'WorkMate AI', icon: Sparkles },
]

export default function OperationsDashboard() {
  const { user, session, userDisplayName, approvedRoles, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  const [staffProfile, setStaffProfile] = useState(null)
  const [attendanceRows, setAttendanceRows] = useState([])
  const [workUpdates, setWorkUpdates] = useState([])
  const [tasks, setTasks] = useState([])
  const [leaveRequests, setLeaveRequests] = useState([])
  const [documents, setDocuments] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [holidays, setHolidays] = useState([])
  const [workforceTasks, setWorkforceTasks] = useState([])
  const [workmatePrompt, setWorkmatePrompt] = useState('')
  const [workmateReply, setWorkmateReply] = useState('')
  const [workmateLoading, setWorkmateLoading] = useState(false)
  const [correctionReason, setCorrectionReason] = useState('')
  const [correctionDate, setCorrectionDate] = useState('')

  // Form states
  const [updateForm, setUpdateForm] = useState({
    task_title: '',
    project_name: '',
    hours_spent: '4',
    status: 'Submitted',
    work_description: '',
  })
  const [leaveForm, setLeaveForm] = useState({
    leave_type: 'casual',
    start_date: '',
    end_date: '',
    reason: '',
  })

  const loadData = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const [empRes, intRes, attRes, updRes, taskRes, leaveRes, docRes, annRes, holRes, wfTaskRes] = await Promise.all([
        supabase.from('employee_profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('intern_profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('attendance').select('*').eq('user_id', user.id).order('work_date', { ascending: false }).limit(30),
        supabase.from('work_updates').select('*').eq('user_id', user.id).order('work_date', { ascending: false }).limit(30),
        supabase.from('tasks').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('leave_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
        supabase.from('document_verifications').select('*').eq('user_id', user.id).order('issue_date', { ascending: false }),
        supabase.from('announcements').select('*').eq('published', true).order('created_at', { ascending: false }).limit(5),
        supabase.from('holidays').select('*').order('holiday_date', { ascending: true }).limit(20),
        supabase.from('workforce_tasks').select('*').order('created_at', { ascending: false }).limit(30),
      ])

      setStaffProfile(empRes.data || intRes.data || null)
      setAttendanceRows(attRes.data || [])
      setWorkUpdates(updRes.data || [])
      setTasks(taskRes.data || [])
      setLeaveRequests(leaveRes.data || [])
      setDocuments(docRes.data || [])
      setAnnouncements(annRes.data || [])
      setHolidays(holRes.data || [])
      setWorkforceTasks(wfTaskRes.data || [])
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  const today = new Date().toISOString().slice(0, 10)
  const todayAttendance = attendanceRows.find((r) => r.work_date === today)

  const handleAttendanceAction = async (action) => {
    setFeedback({ type: '', text: '' })
    try {
      const res = await fetch(`${API_BASE}/operations/attendance/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.message || 'Attendance action failed.' })
      } else {
        setFeedback({
          type: 'success',
          text: action === 'check-in' ? 'Checked in with server timestamp.' : 'Checked out with server timestamp.',
        })
        await loadData()
      }
    } catch {
      setFeedback({ type: 'error', text: 'Unable to reach attendance server.' })
    }
  }

  const handleWorkUpdateSubmit = async (e) => {
    e.preventDefault()
    setFeedback({ type: '', text: '' })
    const { error } = await supabase.from('work_updates').insert({
      user_id: user.id,
      work_date: today,
      task_title: updateForm.task_title,
      project_name: updateForm.project_name || 'General',
      hours_spent: Number(updateForm.hours_spent) || 0,
      status: updateForm.status,
      work_description: updateForm.work_description,
    })
    if (error) {
      setFeedback({ type: 'error', text: error.message })
    } else {
      setFeedback({ type: 'success', text: 'Work update submitted.' })
      setUpdateForm({ task_title: '', project_name: '', hours_spent: '4', status: 'Submitted', work_description: '' })
      await loadData()
    }
  }

  const handleLeaveSubmit = async (e) => {
    e.preventDefault()
    setFeedback({ type: '', text: '' })
    const { error } = await supabase.from('leave_requests').insert({
      user_id: user.id,
      leave_type: leaveForm.leave_type,
      start_date: leaveForm.start_date,
      end_date: leaveForm.end_date,
      reason: leaveForm.reason,
    })
    if (error) {
      setFeedback({ type: 'error', text: error.message })
    } else {
      setFeedback({ type: 'success', text: 'Leave request submitted for manager approval.' })
      setLeaveForm({ leave_type: 'casual', start_date: '', end_date: '', reason: '' })
      await loadData()
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0A2A43]">
      <Helmet>
        <title>Employee &amp; Intern Portal | AlgoForce</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2">
            <img src="/algoforce-official-logo.png" alt="AlgoForce" className="h-7 w-auto" />
          </Link>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-900 border border-purple-200 font-semibold">
            {approvedRoles.join(' · ')}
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

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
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

        {feedback.text && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mb-5 p-3.5 rounded-xl text-xs font-medium border ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-xs font-mono text-slate-500">Loading workspace records...</div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                  <h1 className="text-xl font-bold text-[#0A2A43]">Welcome, {userDisplayName}</h1>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-500 block">Designation / Track</span>
                      <span className="font-semibold text-[#0A2A43]">
                        {staffProfile?.designation || staffProfile?.track || 'Assigned upon onboarding'}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-500 block">Department</span>
                      <span className="font-semibold text-[#0A2A43]">{staffProfile?.department || 'AlgoForce Operations'}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-500 block">Status</span>
                      <span className="font-semibold text-emerald-700 capitalize">
                        {staffProfile?.employment_status || staffProfile?.internship_status || 'active'}
                      </span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-4 text-xs text-slate-600">
                    <span>Attendance days logged: <strong>{attendanceRows.length}</strong></span>
                    <span>Work updates submitted: <strong>{workUpdates.length}</strong></span>
                    <span>Issued documents: <strong>{documents.filter((d) => d.status === 'issued').length}</strong></span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-6">
                  <h2 className="text-sm font-bold text-[#0A2A43] flex items-center gap-2 mb-3">
                    <Bell size={15} className="text-[#2563EB]" />
                    <span>Announcements</span>
                  </h2>
                  {announcements.length === 0 ? (
                    <p className="text-xs text-slate-500">No announcements published yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {announcements.map((a) => (
                        <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                          <div className="font-semibold text-[#0A2A43]">{a.title}</div>
                          <p className="text-slate-600 mt-0.5">{a.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-bold text-[#0A2A43]">Daily Attendance ({today})</h2>
                    <p className="text-xs text-slate-500">
                      Timestamps are generated server-side and recorded as portal self check-in (distinct from verified physical presence).
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={Boolean(todayAttendance)}
                      onClick={() => handleAttendanceAction('check-in')}
                      className="px-4 py-2 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold disabled:opacity-40"
                    >
                      {todayAttendance ? 'Checked In Today' : 'Check In Now'}
                    </button>
                    <button
                      type="button"
                      disabled={!todayAttendance || Boolean(todayAttendance?.check_out_at)}
                      onClick={() => handleAttendanceAction('check-out')}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-[#0A2A43] text-xs font-semibold disabled:opacity-40"
                    >
                      {todayAttendance?.check_out_at ? 'Checked Out' : 'Check Out'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 pr-4">Date</th>
                        <th className="py-2 pr-4">Check In</th>
                        <th className="py-2 pr-4">Check Out</th>
                        <th className="py-2 pr-4">Hours</th>
                        <th className="py-2 pr-4">Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attendanceRows.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2.5 pr-4 font-mono">{row.work_date}</td>
                          <td className="py-2.5 pr-4">{new Date(row.check_in_at).toLocaleTimeString()}</td>
                          <td className="py-2.5 pr-4">{row.check_out_at ? new Date(row.check_out_at).toLocaleTimeString() : '—'}</td>
                          <td className="py-2.5 pr-4 font-mono">
                            {typeof row.working_minutes === 'number' ? `${(row.working_minutes / 60).toFixed(1)}h` : '—'}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-500">{row.verification_method}</td>
                        </tr>
                      ))}
                      {attendanceRows.length === 0 && (
                        <tr><td colSpan={5} className="py-6 text-center text-slate-500">No attendance records yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'updates' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={handleWorkUpdateSubmit} className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-3.5">
                  <h2 className="text-base font-bold text-[#0A2A43]">Submit Daily Work Update</h2>
                  <input
                    type="text"
                    required
                    placeholder="Task title"
                    value={updateForm.task_title}
                    onChange={(e) => setUpdateForm({ ...updateForm, task_title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Project name"
                      value={updateForm.project_name}
                      onChange={(e) => setUpdateForm({ ...updateForm, project_name: e.target.value })}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="24"
                      value={updateForm.hours_spent}
                      onChange={(e) => setUpdateForm({ ...updateForm, hours_spent: e.target.value })}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <select
                    value={updateForm.status}
                    onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    {['Not Started', 'In Progress', 'Submitted'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe work completed, blockers, and links..."
                    value={updateForm.work_description}
                    onChange={(e) => setUpdateForm({ ...updateForm, work_description: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
                    Submit Update
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">Recent Submissions</h2>
                  {workUpdates.length === 0 ? (
                    <p className="text-xs text-slate-500">No work updates submitted yet.</p>
                  ) : (
                    workUpdates.map((u) => (
                      <div key={u.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0A2A43]">{u.task_title}</span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]">{u.status}</span>
                        </div>
                        <div className="text-slate-500">{u.work_date} · {u.project_name} · {u.hours_spent ?? 0}h</div>
                        <p className="text-slate-700">{u.work_description}</p>
                        {u.reviewer_feedback && (
                          <div className="mt-1.5 p-2 rounded-lg bg-blue-50 border border-blue-100 text-[#0A2A43]">
                            <strong>Manager Feedback:</strong> {u.reviewer_feedback}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0A2A43]">Assigned Tasks</h2>
                {tasks.length === 0 ? (
                  <p className="text-xs text-slate-500">No tasks assigned yet.</p>
                ) : (
                  tasks.map((t) => (
                    <div key={t.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#0A2A43]">{t.title}</div>
                        <div className="text-slate-500">{t.description || t.priority || 'Task'}</div>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-white border border-slate-200 font-mono text-[10px]">
                        {t.status || 'pending'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'leave' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={handleLeaveSubmit} className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-3.5">
                  <h2 className="text-base font-bold text-[#0A2A43]">Request Leave / Absence</h2>
                  <select
                    value={leaveForm.leave_type}
                    onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="casual">Casual Leave</option>
                    <option value="sick">Sick Leave</option>
                    <option value="academic">Academic Exam / College</option>
                    <option value="earned">Earned Leave</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input type="date" required value={leaveForm.start_date} onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                    <input type="date" required value={leaveForm.end_date} onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <textarea rows={3} required placeholder="Reason for leave..." value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold">
                    Submit Leave Request
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">Leave History</h2>
                  {leaveRequests.length === 0 ? (
                    <p className="text-xs text-slate-500">No leave requests submitted.</p>
                  ) : (
                    leaveRequests.map((l) => (
                      <div key={l.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold text-[#0A2A43] capitalize">{l.leave_type} ({l.start_date} → {l.end_date})</div>
                          <div className="text-slate-600">{l.reason}</div>
                        </div>
                        <span className="px-2.5 py-1 rounded bg-white border border-slate-200 font-mono text-[10px] capitalize">{l.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'holidays' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">Holiday Calendar (Asia/Kolkata)</h2>
                  {holidays.length === 0 ? (
                    <p className="text-xs text-slate-500">No upcoming holidays listed.</p>
                  ) : (
                    holidays.map((h) => (
                      <div key={h.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-[#0A2A43]">{h.name}</div>
                          <div className="text-slate-500">{h.description}</div>
                        </div>
                        <span className="font-mono text-[#2563EB] font-semibold">{h.holiday_date}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                  <h2 className="text-base font-bold text-[#0A2A43]">AlgoForce Inside Announcements</h2>
                  {announcements.length === 0 ? (
                    <p className="text-xs text-slate-500">No active announcements.</p>
                  ) : (
                    announcements.map((a) => (
                      <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-2">
                        <div className="font-bold text-[#0A2A43]">{a.title}</div>
                        <p className="text-slate-600">{a.body}</p>
                        <button
                          type="button"
                          onClick={async () => {
                            await supabase.from('announcement_acknowledgements').upsert(
                              { announcement_id: a.id, user_id: user.id },
                              { onConflict: 'announcement_id,user_id' }
                            )
                            setFeedback({ type: 'success', text: `Acknowledged "${a.title}".` })
                          }}
                          className="px-3 py-1 rounded-lg bg-[#0A2A43] text-white text-[11px] font-semibold"
                        >
                          Acknowledge Read
                        </button>
                      </div>
                    ))
                  )}

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <h3 className="text-xs font-bold text-[#0A2A43] uppercase">Request Attendance Correction</h3>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="date"
                        value={correctionDate}
                        onChange={(e) => setCorrectionDate(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Reason for missed check-in/out..."
                        value={correctionReason}
                        onChange={(e) => setCorrectionReason(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!correctionDate || !correctionReason.trim()) return
                          const { error } = await supabase.from('attendance_corrections').insert({
                            user_id: user.id,
                            work_date: correctionDate,
                            reason: correctionReason.trim(),
                          })
                          if (!error) {
                            setCorrectionReason('')
                            setFeedback({ type: 'success', text: 'Attendance correction submitted for manager review.' })
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold"
                      >
                        Submit
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'workmate' && (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#0A2A43] flex items-center gap-2">
                    <Sparkles size={16} className="text-[#2563EB]" />
                    WorkMate — Workforce AI Assistant
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Role-scoped assistant for summarizing your tasks, attendance, and drafting standups. Sensitive actions always require your confirmation.
                  </p>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (!workmatePrompt.trim() || workmateLoading) return
                    setWorkmateLoading(true)
                    setWorkmateReply('')
                    try {
                      const res = await fetch(`${API_BASE}/operations/workmate`, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${session?.access_token || ''}`,
                        },
                        body: JSON.stringify({ message: workmatePrompt.trim() }),
                      })
                      const data = await res.json()
                      setWorkmateReply(data.reply || data.message || 'No response.')
                    } catch {
                      setWorkmateReply('Unable to reach WorkMate right now.')
                    } finally {
                      setWorkmateLoading(false)
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    value={workmatePrompt}
                    onChange={(e) => setWorkmatePrompt(e.target.value)}
                    placeholder="Ask WorkMate: summarize my tasks, draft today's standup, check upcoming holidays..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  <button
                    type="submit"
                    disabled={workmateLoading}
                    className="px-5 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Send size={13} />
                    {workmateLoading ? 'Thinking...' : 'Ask WorkMate'}
                  </button>
                </form>

                {workmateReply && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                    {workmateReply}
                  </div>
                )}

                {workforceTasks.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <h3 className="text-xs font-bold text-[#0A2A43] uppercase">My Workforce Task Lifecycle</h3>
                    {workforceTasks.map((wt) => (
                      <div key={wt.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#0A2A43]">{wt.title}</div>
                          <div className="text-[11px] text-slate-500">{wt.project_title} · Priority: {wt.priority}</div>
                        </div>
                        <select
                          value={wt.workflow_status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value
                            await supabase
                              .from('workforce_tasks')
                              .update({ workflow_status: nextStatus, updated_at: new Date().toISOString() })
                              .eq('id', wt.id)
                            loadData()
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                        >
                          {['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'APPROVED', 'COMPLETED'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0A2A43]">Official Document Centre</h2>
                <p className="text-xs text-slate-500">
                  Official offer letters, internship letters, and certificates are issued only after administrator approval.
                </p>
                {documents.length === 0 ? (
                  <p className="text-xs text-slate-500">No documents issued yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {documents.map((doc) => (
                      <div key={doc.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-[#0A2A43] flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-emerald-600" />
                            <span>{doc.document_title}</span>
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            {doc.document_type} · Issued {doc.issue_date} · ID: <span className="font-mono text-[#0A2A43]">{doc.verification_code}</span>
                          </div>
                        </div>
                        <Link
                          to={`/verify-certificate?code=${encodeURIComponent(doc.verification_code)}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[#0A2A43] font-semibold hover:bg-slate-50"
                        >
                          <span>Verify</span>
                          <ExternalLink size={12} />
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
