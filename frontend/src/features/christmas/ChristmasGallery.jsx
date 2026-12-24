import { useEffect, useState } from 'react'
import { CheckCircle2, Eye, Flag, Send, Sparkles } from 'lucide-react'
import { supabase } from '../../services/supabase'
import ChristmasCardPreview from './ChristmasCardPreview'
import { trackChristmasEvent } from './christmasAnalytics'

export default function ChristmasGallery({ currentCardState }) {
  const [wishes, setWishes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [consent, setConsent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState('')

  const loadWishes = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('christmas_wishes_gallery')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(12)
    setWishes(data || [])
    setLoading(false)
  }

  useEffect(() => {
    loadWishes()
  }, [])

  const handleSubmitWish = async (e) => {
    e.preventDefault()
    if (!consent || submitting) return
    setSubmitting(true)
    setNotice('')

    // Never upload personal photographs without explicit permission — gallery stores card typography & decorations only
    const safeConfig = {
      bgColor: currentCardState.bgColor,
      textColor: currentCardState.textColor,
      fontId: currentCardState.fontId,
      fontSize: currentCardState.fontSize,
      textAlign: currentCardState.textAlign,
      decorations: currentCardState.decorations,
    }

    const { error } = await supabase.from('christmas_wishes_gallery').insert({
      template_id: currentCardState.templateId,
      format: currentCardState.format,
      sender_name: currentCardState.senderName?.trim() || 'Anonymous Sender',
      recipient_name: currentCardState.recipientName?.trim() || null,
      main_greeting: currentCardState.mainGreeting?.trim() || 'Merry Christmas',
      message: currentCardState.message?.trim() || 'Wishing you warmth and joy!',
      signature: currentCardState.signature?.trim() || null,
      card_config: safeConfig,
      consent_given: true,
      status: 'pending',
    })

    setSubmitting(false)
    if (error) {
      setNotice(error.message)
    } else {
      trackChristmasEvent('gallery_submit', {
        templateId: currentCardState.templateId,
        format: currentCardState.format,
      })
      setNotice('Thank you! Your card has been submitted for moderation before appearing in the public exhibition.')
      setShowSubmitModal(false)
      setConsent(false)
    }
  }

  const handleReport = async (id) => {
    await supabase.rpc('report_christmas_wish', { wish_id: id })
    setNotice('Thank you. This wish has been flagged for moderator review.')
  }

  return (
    <section id="christmas-gallery" className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-10 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-100 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#9E2A2B]">
            <Sparkles size={13} />
            Curated Exhibition
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1B4332] mt-1 font-serif">
            Christmas Wishes Gallery
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            Voluntarily shared holiday cards reviewed for quality and safety before public display.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSubmitModal(true)}
          className="px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143527] text-white text-xs font-semibold inline-flex items-center gap-2 self-start transition"
        >
          <Eye size={14} />
          Preview &amp; Submit to Gallery
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 size={15} />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-stone-100 animate-pulse" />
          ))}
        </div>
      ) : wishes.length === 0 ? (
        <div className="rounded-2xl bg-[#FCF8F0] border border-stone-200 p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-[#1B4332]">Be the first to share a moderated wish in the 2026 Gallery</p>
          <p className="text-xs text-stone-600">
            Design your card above, click &ldquo;Preview &amp; Submit to Gallery&rdquo;, and once approved it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishes.map((w) => {
            const state = {
              templateId: w.template_id,
              format: 'portrait',
              senderName: w.sender_name,
              recipientName: w.recipient_name || '',
              mainGreeting: w.main_greeting,
              message: w.message,
              signature: w.signature || '',
              ...(w.card_config || {}),
              photoUrl: null,
            }
            return (
              <div key={w.id} className="space-y-2">
                <ChristmasCardPreview state={state} interactive={false} />
                <div className="flex items-center justify-between px-1 text-[11px] text-stone-500">
                  <span>Shared by {w.sender_name}</span>
                  <button
                    type="button"
                    onClick={() => handleReport(w.id)}
                    className="inline-flex items-center gap-1 hover:text-rose-700"
                  >
                    <Flag size={11} />
                    Report
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Preview & Consent Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-stone-200 max-w-lg w-full p-6 sm:p-8 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Preview Gallery Submission</h3>
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="text-xs font-semibold text-stone-500 hover:text-stone-900"
              >
                Close ✕
              </button>
            </div>

            <div className="max-w-[260px] mx-auto">
              <ChristmasCardPreview state={{ ...currentCardState, photoUrl: null }} interactive={false} />
            </div>

            <p className="text-[11px] text-stone-500">
              Privacy note: Uploaded personal photos and email addresses are never published to the public gallery. Cards appear only after moderator approval.
            </p>

            <form onSubmit={handleSubmitWish} className="space-y-4">
              <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>
                  I consent to publicly display this Christmas greeting card in the moderated AlgoForce Christmas Wishes Gallery.
                </span>
              </label>

              <button
                type="submit"
                disabled={!consent || submitting}
                className="w-full py-2.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7f2021] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send size={13} />
                {submitting ? 'Submitting...' : 'Submit for Moderation'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
