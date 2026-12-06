import { useEffect, useState } from 'react'
import { Navigate, useLocation, Link } from 'react-router-dom'
import { ShieldAlert, ArrowLeft, CheckCircle2, Send } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../services/supabase'

const OWNER_ADMIN_EMAIL = 'dnsuman.12@gmail.com'

/**
 * Protects private portal routes (/workspace, /client, /labs-portal, /admin).
 * Checks real Supabase session + server-approved roles from public.user_roles.
 * Owner admin (/admin) is strictly locked to dnsuman.12@gmail.com.
 */
export default function ProtectedRoute({ children, allowedRoles = null, loginPortal = 'client' }) {
  const { user, isAuthenticated, loading, rolesReady, approvedRoles, isAdmin, logout } = useAuth()
  const location = useLocation()

  const [existingReq, setExistingReq] = useState(null)
  const [reqRole, setReqRole] = useState('employee')
  const [reqReason, setReqReason] = useState('')
  const [reqSubmitting, setReqSubmitting] = useState(false)
  const [reqFeedback, setReqFeedback] = useState('')

  const isAdminRoute = loginPortal === 'admin' || (Array.isArray(allowedRoles) && allowedRoles.length === 1 && allowedRoles[0] === 'admin')
  const isOwner = String(user?.email || '').toLowerCase() === OWNER_ADMIN_EMAIL

  useEffect(() => {
    if (!isAuthenticated || !user?.id || isAdminRoute) return
    supabase
      .from('access_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setExistingReq(data)
      })
      .catch(() => {})
  }, [isAuthenticated, user?.id, isAdminRoute])

  if (loading || (isAuthenticated && !rolesReady)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] text-[#0A2A43]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#0A2A43]/20 border-t-[#0A2A43] rounded-full animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider text-slate-500">
            Verifying Session &amp; Permissions...
          </span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to={`/login?portal=${loginPortal}&next=${encodeURIComponent(location.pathname)}`} replace />
  }

  // Strict Owner Admin Lock: ONLY dnsuman.12@gmail.com may access /admin
  if (isAdminRoute && (!isOwner || !isAdmin)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-6">
        <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200 shadow-xl p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={24} />
          </div>
          <h1 className="text-xl font-bold text-[#0A2A43] mb-2">
            Administrator Access Restricted
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
            The AlgoForce Admin Command Centre is strictly locked to the primary owner account. Signed in as{' '}
            <span className="font-mono font-semibold text-[#0A2A43]">{user?.email}</span>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/client"
              className="px-4 py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#113D61] transition-colors"
            >
              Go to Client Portal
            </Link>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const hasAccess = isOwner || allowedRoles.some((r) => approvedRoles.includes(r))
    if (!hasAccess) {
      const handleRequestAccess = async (e) => {
        e.preventDefault()
        if (!reqReason.trim() || reqSubmitting) return
        setReqSubmitting(true)
        setReqFeedback('')
        const { data, error } = await supabase
          .from('access_requests')
          .insert({
            user_id: user.id,
            email: user.email,
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0],
            requested_role: reqRole,
            reason: reqReason.trim(),
          })
          .select('*')
          .single()

        setReqSubmitting(false)
        if (error) {
          setReqFeedback(error.message)
        } else {
          setExistingReq(data)
          setReqReason('')
          setReqFeedback('Access request sent to the AlgoForce Administrator.')
        }
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-6">
          <div className="max-w-lg w-full rounded-3xl bg-white border border-slate-200 shadow-xl p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert size={24} />
              </div>
              <h1 className="text-xl font-bold text-[#0A2A43] mb-2">
                Workforce Access Approval Required
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Signed in as <span className="font-mono font-semibold text-[#0A2A43]">{user?.email}</span>. Request access below so the AlgoForce Administrator can approve your role.
              </p>
            </div>

            {existingReq ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2 mb-6">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0A2A43]">Latest Request ({existingReq.requested_role})</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-mono uppercase text-[10px] font-bold ${
                    existingReq.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                    existingReq.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                    'bg-rose-100 text-rose-800'
                  }`}>
                    {existingReq.status}
                  </span>
                </div>
                <p className="text-slate-600">{existingReq.reason}</p>
              </div>
            ) : null}

            <form onSubmit={handleRequestAccess} className="space-y-3 mb-6">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Requested Role</label>
                <select
                  value={reqRole}
                  onChange={(e) => setReqRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="employee">Employee</option>
                  <option value="intern">Intern</option>
                  <option value="team_lead">Team Lead</option>
                  <option value="manager">Manager</option>
                  <option value="hr_ops">HR &amp; Operations</option>
                  <option value="partner">Partner</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Reason / Team / Project</label>
                <textarea
                  rows={2}
                  required
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Briefly state your team, role, or supervisor..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={reqSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#0A2A43] text-white text-xs font-semibold hover:bg-[#113D61] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send size={13} />
                {reqSubmitting ? 'Submitting Request...' : 'Request Portal Access'}
              </button>
              {reqFeedback && (
                <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                  <CheckCircle2 size={14} />
                  {reqFeedback}
                </p>
              )}
            </form>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-slate-100">
              <Link
                to="/client"
                className="px-4 py-2 rounded-xl bg-slate-100 text-[#0A2A43] text-xs font-semibold hover:bg-slate-200 transition-colors"
              >
                Go to Client Portal
              </Link>
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                Sign Out
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0A2A43]"
              >
                <ArrowLeft size={12} />
                <span>Home</span>
              </Link>
            </div>
          </div>
        </div>
      )
    }
  }

  return children
}
