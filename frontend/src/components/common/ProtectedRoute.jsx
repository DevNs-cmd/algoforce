import { Navigate, useLocation, Link } from 'react-router-dom'
import { ShieldAlert, ArrowLeft } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

/**
 * Protects private portal routes (/workspace, /client, /labs-portal, /admin).
 * Checks real Supabase session + server-approved roles from public.user_roles.
 */
export default function ProtectedRoute({ children, allowedRoles = null, loginPortal = 'client' }) {
  const { isAuthenticated, loading, rolesReady, approvedRoles, logout } = useAuth()
  const location = useLocation()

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

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const hasAccess = allowedRoles.some((r) => approvedRoles.includes(r))
    if (!hasAccess) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-6">
          <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200 shadow-xl p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert size={24} />
            </div>
            <h1 className="text-xl font-bold text-[#0A2A43] mb-2">
              Access Pending Role Approval
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
              Your account is signed in, but this portal requires server-approved{' '}
              <span className="font-mono font-semibold text-[#0A2A43]">{allowedRoles.join(' / ')}</span>{' '}
              permissions. An AlgoForce administrator must approve your role before access is granted.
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
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0A2A43] mt-2 w-full justify-center"
              >
                <ArrowLeft size={12} />
                <span>Return to AlgoForce Home</span>
              </Link>
            </div>
          </div>
        </div>
      )
    }
  }

  return children
}
