import { Link } from 'react-router-dom'

/**
 * Reusable accessible form consent component.
 * Never pre-ticks marketing consent and keeps privacy acknowledgement separate.
 */
export default function FormConsentField({
  privacyAccepted,
  onPrivacyChange,
  marketingAccepted,
  onMarketingChange,
  honeypotValue = '',
  onHoneypotChange,
  showMarketing = true,
  idPrefix = 'consent',
}) {
  return (
    <div className="space-y-2.5 pt-1">
      {/* Anti-spam honeypot field hidden from screen readers and sighted users */}
      {onHoneypotChange && (
        <div className="hidden" aria-hidden="true">
          <label htmlFor={`${idPrefix}-website`}>Website</label>
          <input
            id={`${idPrefix}-website`}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypotValue}
            onChange={(e) => onHoneypotChange(e.target.value)}
          />
        </div>
      )}

      <label
        htmlFor={`${idPrefix}-privacy`}
        className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer"
      >
        <input
          id={`${idPrefix}-privacy`}
          type="checkbox"
          required
          checked={privacyAccepted}
          onChange={(e) => onPrivacyChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0A2A43] focus:ring-[#2563EB] flex-shrink-0"
        />
        <span>
          I acknowledge that AlgoForce will process my submitted information to respond to this request in accordance with the{' '}
          <Link to="/privacy-policy" className="text-[#2563EB] underline font-medium">
            Privacy Policy
          </Link>{' '}
          and{' '}
          <Link to="/data-protection" className="text-[#2563EB] underline font-medium">
            Data Protection Rights
          </Link>
          . <span className="text-rose-600">*</span>
        </span>
      </label>

      {showMarketing && onMarketingChange && (
        <label
          htmlFor={`${idPrefix}-marketing`}
          className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer"
        >
          <input
            id={`${idPrefix}-marketing`}
            type="checkbox"
            checked={marketingAccepted}
            onChange={(e) => onMarketingChange(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0A2A43] focus:ring-[#2563EB] flex-shrink-0"
          />
          <span>
            Optional: Keep me informed about AlgoForce product updates, engineering notes, and workshops (you may withdraw consent anytime).
          </span>
        </label>
      )}
    </div>
  )
}
