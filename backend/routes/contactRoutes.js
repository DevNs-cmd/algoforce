import express from 'express'
import { body } from 'express-validator'
import rateLimit from 'express-rate-limit'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'
import {
  sendOTP,
  verifyAndSave,
  saveContact,
  getAllContacts,
  getContactById,
  updateContactStatus
} from '../controllers/contactController.js'

const router = express.Router()

/* ---------------- RATE LIMIT (ANTI-SPAM) ---------------- */
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // max 20 submissions per IP
  message: {
    success: false,
    message: 'Too many requests. Please try again later.'
  }
})

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // max 10 OTP verification attempts per IP
  message: {
    success: false,
    message: 'Too many verification attempts. Please try again later.'
  }
})

// ---------------- VALIDATION ----------------
const sendOTPValidation = [
  body('phone').trim().notEmpty().withMessage('Phone number is required').matches(/^\+[1-9]\d{10,14}$/).withMessage('Phone number must be in E.164 format (e.g., +1234567890)'),
  body('email').optional().isEmail().withMessage('Valid email is required if provided')
]

const verifyAndSaveValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('company').trim().notEmpty().withMessage('Company is required'),
  body('email').optional().isEmail().withMessage('Valid email is required if provided'),
  body('phone').trim().notEmpty().withMessage('Phone number is required').matches(/^\+[1-9]\d{10,14}$/).withMessage('Phone number must be in E.164 format (e.g., +1234567890)'),
  body('role').trim().notEmpty().withMessage('Role is required'),
  body('problem').trim().notEmpty().withMessage('Problem description is required'),
  body('inquiryType').optional().trim(),
  body('otp').trim().notEmpty().withMessage('OTP is required').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
]

const saveValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('company').trim().notEmpty().withMessage('Company is required'),
  body('email').optional().isEmail().withMessage('Valid email is required if provided'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('role').trim().notEmpty().withMessage('Role is required'),
  body('problem').trim().notEmpty().withMessage('Problem description is required'),
  body('inquiryType').optional().trim(),
  body('website').optional().isEmpty().withMessage('Invalid submission')
]

/* ---------------- SEND OTP ROUTE ---------------- */
router.post(
  '/send-otp',
  contactLimiter,
  sendOTPValidation,
  sendOTP
)


/* ---------------- VERIFY AND SAVE ROUTE ---------------- */
router.post(
  '/verify-and-save',
  otpVerifyLimiter,
  verifyAndSaveValidation,
  verifyAndSave
)

/* ---------------- DIRECT SUBMISSION ROUTE (NO OTP) ---------------- */
router.post(
  '/submit',
  contactLimiter,
  saveValidation,
  saveContact
)

/* ---------------- ADMIN ROUTES (PROTECTED) ---------------- */
router.get('/', requireAuth, requireRole('admin'), getAllContacts)
router.get('/:id', requireAuth, requireRole('admin'), getContactById)
router.put('/:id', requireAuth, requireRole('admin'), updateContactStatus)

export default router