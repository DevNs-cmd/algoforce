import express from 'express'
import rateLimit from 'express-rate-limit'
import { body, validationResult } from 'express-validator'
import { v4 as uuidv4 } from 'uuid'
import { getSupabase } from '../config/database.js'
import { requireAuth, requireRole, optionalAuth } from '../middleware/authMiddleware.js'

const router = express.Router()

const opsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { success: false, message: 'Too many requests. Please try again later.' },
})

const ALLOWED_ROLES = ['customer', 'partner', 'intern', 'employee', 'manager', 'admin']

/**
 * GET /api/operations/me
 * Returns the authenticated user's profile and approved server-side roles.
 */
router.get('/me', requireAuth, async (req, res) => {
  const supabase = getSupabase()
  if (!supabase) {
    return res.json({ success: true, user: req.user })
  }

  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', req.userId).maybeSingle(),
    supabase.from('user_roles').select('role, approval_status, assigned_at').eq('user_id', req.userId),
  ])

  return res.json({
    success: true,
    user: {
      ...req.user,
      profile: profile || null,
      allRoles: roles || [],
    },
  })
})

/**
 * POST /api/operations/consent
 * Records cookie/form/marketing consent timestamps & versions in Supabase.
 */
router.post(
  '/consent',
  opsLimiter,
  optionalAuth,
  [
    body('consentType').isIn(['cookie_preferences', 'contact_form', 'newsletter', 'registration', 'partner_registration']),
    body('consentVersion').optional().isString().isLength({ max: 20 }),
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() })
    }

    const supabase = getSupabase()
    if (!supabase) {
      return res.status(200).json({ success: true, recorded: false })
    }

    const {
      consentType,
      consentVersion = 'v1.0',
      sessionId = null,
      essentialAccepted = true,
      functionalAccepted = false,
      analyticsAccepted = false,
      marketingAccepted = false,
      privacyAcknowledged = false,
    } = req.body

    const { error } = await supabase.from('consent_records').insert({
      user_id: req.userId || null,
      session_id: sessionId,
      consent_type: consentType,
      consent_version: consentVersion,
      essential_accepted: Boolean(essentialAccepted),
      functional_accepted: Boolean(functionalAccepted),
      analytics_accepted: Boolean(analyticsAccepted),
      marketing_accepted: Boolean(marketingAccepted),
      privacy_acknowledged: Boolean(privacyAcknowledged),
      user_agent: (req.headers['user-agent'] || '').slice(0, 240),
    })

    if (error) {
      return res.status(500).json({ success: false, message: 'Failed to store consent record.' })
    }

    return res.status(201).json({ success: true, recorded: true })
  }
)

/**
 * POST /api/operations/attendance/check-in
 * Server-timestamped daily check-in (prevents client clock tampering & duplicates).
 */
router.post('/attendance/check-in', opsLimiter, requireAuth, requireRole('employee', 'intern', 'manager', 'admin'), async (req, res) => {
  const supabase = getSupabase()
  if (!supabase) {
    return res.status(503).json({ success: false, message: 'Database unavailable.' })
  }

  const today = new Date().toISOString().slice(0, 10)
  const { data: existing } = await supabase
    .from('attendance')
    .select('id, check_in_at, check_out_at')
    .eq('user_id', req.userId)
    .eq('work_date', today)
    .maybeSingle()

  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'Daily check-in already recorded for today.',
      record: existing,
    })
  }

  const nowIso = new Date().toISOString()
  const { data, error } = await supabase
    .from('attendance')
    .insert({
      user_id: req.userId,
      work_date: today,
      check_in_at: nowIso,
      status: req.body?.remote ? 'remote' : 'present',
      verification_method: 'portal_self_checkin',
    })
    .select('*')
    .single()

  if (error) {
    return res.status(500).json({ success: false, message: 'Failed to record check-in.' })
  }

  return res.status(201).json({ success: true, record: data })
})

/**
 * POST /api/operations/attendance/check-out
 * Server-timestamped daily check-out.
 */
router.post('/attendance/check-out', opsLimiter, requireAuth, requireRole('employee', 'intern', 'manager', 'admin'), async (req, res) => {
  const supabase = getSupabase()
  if (!supabase) {
    return res.status(503).json({ success: false, message: 'Database unavailable.' })
  }

  const today = new Date().toISOString().slice(0, 10)
  const { data: existing } = await supabase
    .from('attendance')
    .select('id, check_in_at, check_out_at')
    .eq('user_id', req.userId)
    .eq('work_date', today)
    .maybeSingle()

  if (!existing) {
    return res.status(404).json({ success: false, message: 'No check-in found for today.' })
  }
  if (existing.check_out_at) {
    return res.status(409).json({ success: false, message: 'Check-out already recorded for today.' })
  }

  const nowIso = new Date().toISOString()
  const { data, error } = await supabase
    .from('attendance')
    .update({ check_out_at: nowIso, updated_at: nowIso })
    .eq('id', existing.id)
    .eq('user_id', req.userId)
    .select('*')
    .single()

  if (error) {
    return res.status(500).json({ success: false, message: 'Failed to record check-out.' })
  }

  return res.json({ success: true, record: data })
})

/**
 * POST /api/operations/admin/assign-role
 * Admin-only server-side role assignment with audit logging.
 */
router.post(
  '/admin/assign-role',
  opsLimiter,
  requireAuth,
  requireRole('admin'),
  [
    body('targetUserId').isUUID(),
    body('role').isIn(ALLOWED_ROLES),
    body('approvalStatus').optional().isIn(['pending', 'approved', 'rejected', 'suspended']),
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() })
    }

    const supabase = getSupabase()
    if (!supabase) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' })
    }

    const { targetUserId, role, approvalStatus = 'approved' } = req.body

    const { data, error } = await supabase
      .from('user_roles')
      .upsert(
        {
          user_id: targetUserId,
          role,
          approval_status: approvalStatus,
          assigned_by: req.userId,
          assigned_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,role' }
      )
      .select('*')
      .single()

    if (error) {
      return res.status(500).json({ success: false, message: 'Failed to assign role.' })
    }

    await supabase.from('audit_logs').insert({
      actor_id: req.userId,
      action: 'ASSIGN_ROLE',
      resource_type: 'user_roles',
      resource_id: targetUserId,
      metadata: { role, approvalStatus },
    })

    return res.json({ success: true, roleRecord: data })
  }
)

/**
 * POST /api/operations/admin/issue-document
 * Admin-only official document/certificate issuance with unique verification ID.
 */
router.post(
  '/admin/issue-document',
  opsLimiter,
  requireAuth,
  requireRole('admin'),
  [
    body('targetUserId').isUUID(),
    body('recipientName').trim().notEmpty(),
    body('documentType').isIn([
      'Offer Letter',
      'Internship Letter',
      'Experience Certificate',
      'Completion Certificate',
      'Appreciation Certificate',
      'Letter of Recommendation',
      'Client Deliverable',
      'Other',
    ]),
    body('documentTitle').trim().notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() })
    }

    const supabase = getSupabase()
    if (!supabase) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' })
    }

    const { targetUserId, recipientName, documentType, documentTitle, storagePath = null } = req.body
    const verificationCode = `AF-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`

    const { data, error } = await supabase
      .from('document_verifications')
      .insert({
        verification_code: verificationCode,
        user_id: targetUserId,
        recipient_name: recipientName,
        document_type: documentType,
        document_title: documentTitle,
        storage_path: storagePath,
        issued_by: req.userId,
        approved_by: req.userId,
        issue_date: new Date().toISOString().slice(0, 10),
        status: 'issued',
      })
      .select('*')
      .single()

    if (error) {
      return res.status(500).json({ success: false, message: 'Failed to issue document.' })
    }

    await supabase.from('audit_logs').insert({
      actor_id: req.userId,
      action: 'ISSUE_DOCUMENT',
      resource_type: 'document_verifications',
      resource_id: data.id,
      metadata: { verificationCode, documentType, targetUserId },
    })

    return res.status(201).json({ success: true, document: data })
  }
)

/**
 * GET /api/operations/verify-certificate/:code
 * Public certificate verification returning ONLY non-sensitive metadata.
 */
router.get('/verify-certificate/:code', opsLimiter, async (req, res) => {
  const code = String(req.params.code || '').trim()
  if (!code || code.length > 40) {
    return res.status(400).json({ success: false, message: 'Invalid verification code.' })
  }

  const supabase = getSupabase()
  if (!supabase) {
    return res.status(503).json({ success: false, message: 'Verification service unavailable.' })
  }

  const { data, error } = await supabase
    .from('document_verifications')
    .select('verification_code, recipient_name, document_type, document_title, issue_date, status')
    .ilike('verification_code', code)
    .in('status', ['issued', 'revoked'])
    .maybeSingle()

  if (error || !data) {
    return res.status(404).json({ success: false, message: 'No matching certificate found.' })
  }

  return res.json({ success: true, certificate: data })
})

export default router
