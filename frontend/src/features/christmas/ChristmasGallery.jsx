import { useEffect, useState } from 'react'
import { CheckCircle2, Eye, Flag, Send, Sparkles } from 'lucide-react'
import { supabase } from '../../services/supabase'
import MagicCardPreview from './MagicCardPreview'
import { trackChristmasEvent } from './christmasAnalytics'

export default function ChristmasGallery({ currentCardConfig }) {
  const [wishes, setWishes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [consent, setConsent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    setLoading(true)
    supabase
      .from('christmas_wishes_gallery')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(9)
      .then(({ data }) => {
        setWishes(data || [])
        setLoading(false)
      })
  }, [])

  const handleSubmitWish = async (e) => {
    e.preventDefault()
    if (!consent || submitting) return
    setSubmitting(true)
    setNotice('')

    const { error } = await supabase.from('christmas_wishes_gallery').insert({
      template_id: currentCardConfig.compositionId || 'santa-gift',
      format: currentCardConfig.format || 'story',
      sender_name: currentCardConfig.senderName?.trim() || 'A Friend',
      recipient_name: currentCardConfig.recipientName?.trim() || null,
      main_greeting: 'MERRY CHRISTMAS!',
      message: currentCardConfig.message?.trim() || 'Wishing you warmth and joy!',
      signature: 'With warm wishes,',
      card_config: {
        selectedCharacters: currentCardConfig.selectedCharacters,
        selectedDecorations: currentCardConfig.selectedDecorations,
      },
      consent_given: true,
      status: 'pending',
    })

    setSubmitting(false)
    if (error) {
      setNotice(error.message)
    } else {
      trackChristmasEvent('gallery_submit', {
        templateId: currentCardConfig.compositionId,
        format: currentCardConfig.format,
      })
      setNotice('Submitted! Your wish will appear in the gallery once approved by moderation.')
      setShowSubmitModal(false)
      setConsent(false)
    }
  }

  const handleReport = async (id) => {
    await supabase.rpc('report_christmas_wish', { wish_id: id })
    setNotice('Flagged for moderator review. Thank you.')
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
            Voluntarily shared Christmas greetings reviewed before public display.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSubmitModal(true)}
          className="px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143527] text-white text-xs font-semibold inline-flex items-center gap-2 self-start transition"
        >
          <Eye size={14} />
          Share to Gallery (Optional)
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
          <p className="text-sm font-semibold text-[#1B4332]">No public wishes featured yet</p>
          <p className="text-xs text-stone-600">
            Create your Christmas wish above and optionally submit it for moderation to feature it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishes.map((w) => (
            <div key={w.id} className="space-y-2">
              <MagicCardPreview
                selectedCharacters={w.card_config?.selectedCharacters || ['santa']}
                selectedDecorations={w.card_config?.selectedDecorations || ['tree', 'gift']}
                senderName={w.sender_name}
                recipientName={w.recipient_name || ''}
                message={w.message}
                format="square"
              />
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
          ))}
        </div>
      )}

      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-stone-200 max-w-md w-full p-6 sm:p-7 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Submit to Wishes Gallery</h3>
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="text-xs font-semibold text-stone-500 hover:text-stone-900"
              >
                Close ✕
              </button>
            </div>

            <div className="max-w-[250px] mx-auto">
              <MagicCardPreview {...currentCardConfig} format="square" />
            </div>

            <form onSubmit={handleSubmitWish} className="space-y-4">
              <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span>
                  I give permission to display this card in the moderated AlgoForce Christmas Wishes Gallery. No email or private data is published.
                </span>
              </label>

              <button
                type="submit"
                disabled={!consent || submitting}
                className="w-full py-2.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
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
