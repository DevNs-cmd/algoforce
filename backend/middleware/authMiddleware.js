import jwt from 'jsonwebtoken'
import { getSupabase } from '../config/database.js'

/**
 * Verifies either a Supabase access token (via Supabase Auth API) or a signed
 * backend JWT (only if JWT_SECRET is explicitly configured in environment).
 */
export async function resolveUserFromToken(token) {
  if (!token) return null

  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.getUser(token)
      if (!error && data?.user) {
        const { data: roleRows } = await supabase
          .from('user_roles')
          .select('role, approval_status')
          .eq('user_id', data.user.id)
          .eq('approval_status', 'approved')

        const roles = (roleRows || []).map((r) => r.role)
        return {
          id: data.user.id,
          email: data.user.email,
          roles: roles.length ? roles : ['customer'],
        }
      }
    } catch {
      // Fall through to backend JWT check
    }
  }

  const secret = process.env.JWT_SECRET
  if (secret) {
    try {
      const decoded = jwt.verify(token, secret)
      if (decoded?.id) {
        return {
          id: decoded.id,
          email: decoded.email || null,
          roles: Array.isArray(decoded.roles)
            ? decoded.roles
            : decoded.role
            ? [decoded.role]
            : ['customer'],
        }
      }
    } catch {
      return null
    }
  }

  return null
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required.' })
  }

  const user = await resolveUserFromToken(token)
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' })
  }

  req.user = user
  req.userId = user.id
  return next()
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (token) {
    const user = await resolveUserFromToken(token)
    if (user) {
      req.user = user
      req.userId = user.id
    }
  }
  return next()
}

const OWNER_ADMIN_EMAIL = 'dnsuman.12@gmail.com'

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const email = String(req.user?.email || '').toLowerCase()
    const rawRoles = req.user?.roles || []
    const roles = rawRoles.filter((r) => r !== 'admin' || email === OWNER_ADMIN_EMAIL)
    const ok = allowedRoles.some((r) => roles.includes(r))
    if (!ok) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions for this operation.',
      })
    }
    return next()
  }
}
