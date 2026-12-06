import { useEffect, useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '../contexts/AuthContext'
import FormConsentField from '../components/common/FormConsentField'
import { recordConsentEvent } from '../contexts/ConsentContext'

const PORTAL_META = {
  client: {
    label: 'Partner & Client Login',
    subtitle: 'Access your projects, milestones, support tickets, and deliverables.',
    defaultNext: '/client',
  },
  staff: {
    label: 'Employee & Intern Login',
    subtitle: 'Access daily attendance, work updates, tasks, and official documents.',
    defaultNext: '/workspace',
  },
  admin: {
    label: 'Administrator Login',
    subtitle: 'Protected AlgoForce operations, workforce, and role approval console.',
    defaultNext: '/admin',
  },
}

export default function Login() {
  const { login, signup, sendMagicLink, loginWithGoogle, resetPassword, isAuthenticated, approvedRoles, rolesReady } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const params = new URLSearchParams(location.search)
  const urlPortal = params.get('portal')
  const hasExplicitUrlPortal = Boolean(PORTAL_META[urlPortal])
  const initialPortal = hasExplicitUrlPortal ? urlPortal : 'client'
  const nextParam = params.get('next')

  const [portal, setPortal] = useState(initialPortal)
  const [portalExplicit, setPortalExplicit] = useState(hasExplicitUrlPortal)
  const [tab, setTab] = useState('login') // 'login' | 'signup' | 'forgot'
  const [mode, setMode] = useState('password') // 'password' | 'magic'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [resetEmail, setResetEmail] = useState('')

  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [signupConfirm, setSignupConfirm] = useState('')
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [marketingAccepted, setMarketingAccepted] = useState(false)

  useEffect(() => {
    const p = new URLSearchParams(location.search).get('portal')
    if (p && PORTAL_META[p]) {
      setPortal(p)
      setPortalExplicit(true)
    }
  }, [location.search])

  // Redirect once authenticated AND server-approved roles have loaded
  useEffect(() => {
    if (!isAuthenticated || !rolesReady) return

    const isStaffRole = approvedRoles.some((r) =>
      ['intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin'].includes(r)
    )
    const isAdminRole = approvedRoles.includes('admin')

    if (nextParam && nextParam.startsWith('/')) {
      navigate(nextParam, { replace: true })
      return
    }

    if (portalExplicit) {
      if (portal === 'admin') {
        if (isAdminRole) {
          navigate('/admin', { replace: true })
        } else {
          setError('Your account does not have approved Administrator access. Contact AlgoForce Admin or switch portal.')
        }
        return
      }
      if (portal === 'staff') {
        if (isStaffRole) {
          navigate('/workspace', { replace: true })
        } else {
          setError('Your account does not have approved Employee/Intern access yet. Ask an Admin to approve your role or invite you.')
        }
        return
      }
      navigate('/client', { replace: true })
      return
    }

    // Default /login with no explicit portal selected: route automatically by highest approved role
    if (isAdminRole) {
      navigate('/admin', { replace: true })
    } else if (isStaffRole) {
      navigate('/workspace', { replace: true })
    } else {
      navigate('/client', { replace: true })
    }
  }, [isAuthenticated, rolesReady, approvedRoles, portal, portalExplicit, nextParam, navigate])

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      if (mode === 'magic') {
        await sendMagicLink(loginEmail)
        setSuccess(`Magic sign-in link sent to ${loginEmail}. Check your inbox.`)
      } else {
        await login(loginEmail, loginPassword)
      }
    } catch (err) {
      const msg = err?.message || 'Authentication failed.'
      if (/invalid login credentials/i.test(msg)) {
        setError("Invalid email or password. If this is your first time on the AlgoForce portal, please click 'Create Account' above to register first.")
      } else if (/email not confirmed/i.test(msg)) {
        setError('Please confirm your email address using the verification link sent to your inbox before signing in.')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setError('')
    setLoading(true)
    try {
      const redirectPath = nextParam
        ? `/login?portal=${portal}&next=${encodeURIComponent(nextParam)}`
        : `/login?portal=${portal}`
      await loginWithGoogle(redirectPath)
    } catch (err) {
      const msg = err?.message || 'Google sign-in could not be initiated.'
      if (/provider is not enabled/i.test(msg)) {
        setError('Google sign-in is not yet enabled in Supabase Authentication → Providers → Google.')
      } else {
        setError(msg)
      }
      setLoading(false)
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!privacyAccepted) {
      setError('Please acknowledge the Privacy Policy before creating an account.')
      return
    }
    if (signupPassword !== signupConfirm) {
      setError('Passwords do not match.')
      return
    }
    if (signupPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      const result = await signup(signupEmail, signupPassword, companyName, fullName)
      await recordConsentEvent({
        consentType: 'registration',
        privacyAcknowledged: true,
        marketingAccepted,
      })
      if (!result.session) {
        setSuccess('Account created! Please verify your email address, then sign in. Staff/admin roles require administrator approval.')
        setTab('login')
      }
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      await resetPassword(resetEmail)
      setSuccess(`Password recovery instructions sent to ${resetEmail}.`)
    } catch (err) {
      setError(err.message || 'Could not send reset email.')
    } finally {
      setLoading(false)
    }
  }

  const activeMeta = PORTAL_META[portal]

  return (
    <div className="min-h-screen bg-[#f7f9fc] flex items-center justify-center p-5">
      <Helmet>
        <title>{activeMeta.label} | AlgoForce</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="w-full max-w-[460px]">
        <div className="mb-5 text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-2">
            <img src="/algoforce-official-logo.png" alt="AlgoForce" className="h-8 w-auto object-contain" />
          </Link>
          <p className="text-xs text-slate-600">{activeMeta.subtitle}</p>
        </div>

        {/* Portal Entry Switcher */}
        <div className="grid grid-cols-3 gap-1.5 bg-white border border-slate-200 p-1 rounded-2xl mb-4 shadow-2xs">
          {[
            { id: 'client', label: 'Client / Partner' },
            { id: 'staff', label: 'Employee / Intern' },
            { id: 'admin', label: 'Administrator' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => { setPortal(item.id); setPortalExplicit(true); setError(''); setSuccess('') }}
              className={`py-2 px-2 rounded-xl text-[11px] font-semibold transition-all ${
                portal === item.id
                  ? 'bg-[#0A2A43] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0A2A43] hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-[24px] border border-[#06101d]/10 shadow-[0_20px_60px_rgba(6,47,79,0.08)] p-7 sm:p-8">
          <div className="flex gap-1 bg-[#f7f9fc] p-1 rounded-xl mb-6">
            {[
              { id: 'login', label: 'Sign In' },
              { id: 'signup', label: 'Create Account' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTab(t.id); setError(''); setSuccess('') }}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  tab === t.id ? 'bg-white text-[#0A2A43] shadow-2xs' : 'text-slate-500 hover:text-[#0A2A43]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              {success}
            </div>
          )}

          {tab === 'login' && (
            <div className="space-y-4">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-[#0A2A43] flex items-center justify-center gap-2.5 transition-all shadow-2xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="px-3 text-[10px] font-mono uppercase text-slate-400">or email</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                {mode === 'password' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => { setTab('forgot'); setResetEmail(loginEmail) }}
                        className="text-[11px] font-medium text-[#2563EB] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-xs sm:text-sm font-semibold transition-all disabled:opacity-50"
                >
                  {loading ? 'Signing in...' : mode === 'magic' ? 'Send Magic Link' : 'Sign In'}
                </button>

                <button
                  type="button"
                  onClick={() => setMode(mode === 'password' ? 'magic' : 'password')}
                  className="w-full text-center text-xs text-slate-500 hover:text-[#0A2A43] font-medium pt-1"
                >
                  {mode === 'password' ? 'Use email magic link instead' : 'Sign in with password instead'}
                </button>
              </form>
            </div>
          )}

          {tab === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label htmlFor="signup-company" className="block text-xs font-semibold text-slate-700 mb-1">
                  Organization / Company (Optional)
                </label>
                <input
                  id="signup-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Your company or institution"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-semibold text-slate-700 mb-1">
                    Password (min 8 chars)
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    required
                    minLength={8}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label htmlFor="signup-confirm" className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    id="signup-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={signupConfirm}
                    onChange={(e) => setSignupConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <FormConsentField
                idPrefix="signup"
                privacyAccepted={privacyAccepted}
                onPrivacyChange={setPrivacyAccepted}
                marketingAccepted={marketingAccepted}
                onMarketingChange={setMarketingAccepted}
              />

              <p className="text-[11px] text-slate-500">
                New accounts default to Customer access. Employee, intern, and administrator roles are assigned only after server-side approval.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-xs sm:text-sm font-semibold transition-all disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleReset} className="space-y-4">
              <p className="text-xs text-slate-600">
                Enter your registered email address and we will send a password recovery link.
              </p>
              <div>
                <label htmlFor="reset-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-xs sm:text-sm font-semibold transition-all disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send Recovery Link'}
              </button>
              <button
                type="button"
                onClick={() => setTab('login')}
                className="w-full text-center text-xs text-slate-500 hover:text-[#0A2A43] font-medium"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
