import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { ShieldCheck, Search, CheckCircle2, AlertCircle } from 'lucide-react'
import SeoHead from '../components/common/SeoHead'
import { supabase } from '../services/supabase'

const API_BASE = import.meta.env.DEV
  ? '/api'
  : `${import.meta.env.VITE_API_URL || 'https://algoforce-backend.onrender.com'}/api`

export default function CertificateVerify() {
  const location = useLocation()
  const { certificateId } = useParams()
  const initialCode = certificateId || new URLSearchParams(location.search).get('code') || ''

  const [code, setCode] = useState(initialCode)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const runVerify = async (targetCode) => {
    const clean = String(targetCode || '').trim()
    if (!clean) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch(`${API_BASE}/operations/verify-certificate/${encodeURIComponent(clean)}`)
      if (res.ok) {
        const data = await res.json()
        if (data?.certificate) {
          setResult(data.certificate)
          setLoading(false)
          return
        }
      }

      const { data: rpcData, error: rpcErr } = await supabase.rpc('verify_certificate_by_code', {
        code_input: clean,
      })
      if (!rpcErr && Array.isArray(rpcData) && rpcData[0]) {
        setResult(rpcData[0])
      } else {
        setError('No issued or revoked certificate matched this verification ID.')
      }
    } catch {
      setError('Unable to reach the verification service. Please try again shortly.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (initialCode) runVerify(initialCode)
  }, [initialCode])

  const handleSubmit = (e) => {
    e.preventDefault()
    runVerify(code)
  }

  return (
    <div className="bg-transparent text-slate-900 pt-28 sm:pt-36 pb-24">
      <SeoHead
        title="Verify Official Certificate & Document | AlgoForce"
        description="Verify official AlgoForce internship letters, completion certificates, experience letters, and credentials using their unique verification ID."
        path="/verify-certificate"
      />

      <div className="max-w-2xl mx-auto px-6">
        <div className="rounded-3xl bg-white border border-[#e3e8f0] shadow-[0_18px_45px_-14px_rgba(10,42,67,0.1)] p-7 sm:p-10">
          <div className="text-center mb-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-[11px] font-mono font-semibold uppercase tracking-wider mb-3">
              <ShieldCheck size={14} />
              <span>Credential Verification</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A2A43] tracking-tight mb-2">
              Verify an AlgoForce Document
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Enter the unique Verification ID printed on an official AlgoForce letter or certificate (e.g., <span className="font-mono">AF-2026-...</span>).
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 mb-6">
            <label htmlFor="verify-code-input" className="sr-only">
              Verification ID
            </label>
            <input
              id="verify-code-input"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter Verification ID (e.g., AF-2026-8F4B2C1A)"
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Search size={15} />
              <span>{loading ? 'Checking...' : 'Verify'}</span>
            </button>
          </form>

          {error && (
            <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 flex items-center gap-2.5">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="p-5 rounded-2xl bg-[#f8f9fb] border border-[#dce3ec] space-y-3">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0A2A43]">
                  <CheckCircle2 size={18} className={result.status === 'issued' ? 'text-emerald-600' : 'text-rose-600'} />
                  <span>{result.status === 'issued' ? 'Verified Official Record' : 'Record Revoked'}</span>
                </div>
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded bg-white border border-slate-200 text-[#0A2A43]">
                  {result.verification_code}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500 font-mono uppercase text-[10px]">Recipient</dt>
                  <dd className="font-semibold text-[#0A2A43] text-sm">{result.recipient_name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-mono uppercase text-[10px]">Document Type</dt>
                  <dd className="font-semibold text-[#0A2A43] text-sm">{result.document_type}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-mono uppercase text-[10px]">Title / Program</dt>
                  <dd className="font-medium text-slate-700">{result.document_title}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-mono uppercase text-[10px]">Issue Date</dt>
                  <dd className="font-mono text-slate-700">{result.issue_date}</dd>
                </div>
                {result.file_integrity_hash && (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500 font-mono uppercase text-[10px]">SHA-256 Integrity Digest</dt>
                    <dd className="font-mono text-[11px] text-slate-600 break-all">{result.file_integrity_hash}</dd>
                  </div>
                )}
                {result.status === 'revoked' && result.revoked_reason && (
                  <div className="sm:col-span-2">
                    <dt className="text-rose-600 font-mono uppercase text-[10px]">Revocation Notice</dt>
                    <dd className="text-xs text-rose-700 font-medium">{result.revoked_reason}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
