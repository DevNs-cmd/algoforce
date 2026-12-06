import SeoHead from '../components/common/SeoHead'
import { ShieldCheck, Mail, AlertTriangle } from 'lucide-react'

const DataProtectionRights = () => {
  return (
    <div className="bg-transparent text-slate-900 pt-28 sm:pt-36 pb-24">
      <SeoHead
        title="Data Protection & User Rights | AlgoForce"
        description="Learn about your personal data rights under India's Digital Personal Data Protection Act, 2023, Information Technology Act, 2000, and applicable privacy frameworks."
        path="/data-protection"
      />

      <div className="max-w-4xl mx-auto px-6">
        <div className="rounded-3xl bg-white border border-[#e3e8f0] shadow-[0_18px_45px_-14px_rgba(10,42,67,0.1)] p-7 sm:p-11 space-y-8">
          <div className="border-b border-slate-200 pb-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[11px] font-mono font-semibold uppercase tracking-wider mb-4">
              <ShieldCheck size={14} />
              <span>Data Protection &amp; User Rights</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0A2A43] tracking-tight mb-3">
              Data Protection &amp; Principal Rights Notice
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Verified Entity Reference: AlgoForce (Govt. of India MSME UDYAM-DL-08-0122150) • Kalkaji, New Delhi – 110019
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <strong>Legal Review Notice:</strong> This policy draft is structured for alignment with India&apos;s Digital Personal Data Protection Act, 2023 (DPDP Act), the Information Technology Act, 2000, and applicable IT Rules. Formal legal counsel review is recommended prior to final corporate publication, particularly for statutory Grievance Officer appointment details, GSTIN/CIN disclosures (if incorporated), and cross-border transfer notices.
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0A2A43]">1. Applicable Legal Frameworks</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              AlgoForce processes personal data in accordance with applicable Indian statutory requirements, including the <strong>Digital Personal Data Protection Act, 2023</strong> (subject to Government of India commencement notifications and rules), the <strong>Information Technology Act, 2000</strong> and SPDI Rules, and—where territorial scope applies—the EU/UK General Data Protection Regulation (GDPR).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0A2A43]">2. Categories of Data Processed</h2>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
              <li><strong>Enquiry &amp; Contact Submissions:</strong> Name, email address, phone number, company/organization name (when provided), inquiry details, and consent timestamps.</li>
              <li><strong>Account &amp; Portal Users:</strong> Authentication identifiers (Supabase Auth / Google OAuth email and user ID), approved workspace roles, and profile details.</li>
              <li><strong>Employees &amp; Interns:</strong> Attendance check-in/check-out timestamps, leave requests, daily work updates, assigned tasks, and issued verification documents.</li>
              <li><strong>Customers &amp; Partners:</strong> Project milestones, support tickets, conversation messages, and uploaded project attachments stored in private access-controlled buckets.</li>
              <li><strong>Consent &amp; Audit Records:</strong> Cookie preference choices, form privacy acknowledgements, marketing opt-in/opt-out records, and security audit logs.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0A2A43]">3. Your Rights as a Data Principal</h2>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
              <li><strong>Right to Access:</strong> Request a summary of personal data processed by AlgoForce and the purposes of processing.</li>
              <li><strong>Right to Correction &amp; Erasure:</strong> Request correction of inaccurate data or erasure of personal data no longer necessary for legal or contractual obligations.</li>
              <li><strong>Right to Withdraw Consent:</strong> Withdraw optional marketing or cookie consent at any time via the Footer &ldquo;Cookie Settings&rdquo; control or by emailing us.</li>
              <li><strong>Right of Grievance Redressal:</strong> Escalate any privacy concern directly to our Grievance Contact below.</li>
            </ul>
          </section>

          <section className="p-5 rounded-2xl bg-[#f8f9fb] border border-[#e3e8f0] space-y-2">
            <h2 className="text-base font-bold text-[#0A2A43] flex items-center gap-2">
              <Mail size={16} className="text-[#2563EB]" />
              <span>Grievance &amp; Data Protection Contact</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-700">
              For access, correction, erasure, or consent withdrawal requests, contact:{' '}
              <a href="mailto:contact@algoforceai.com" className="text-[#2563EB] font-semibold underline">
                contact@algoforceai.com
              </a>{' '}
              or write to AlgoForce, South East Delhi, Kalkaji, New Delhi – 110019.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}

export default DataProtectionRights
