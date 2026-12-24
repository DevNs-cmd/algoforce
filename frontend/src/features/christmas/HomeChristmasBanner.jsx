import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'

export default function HomeChristmasBanner() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 my-4">
      <div className="rounded-3xl bg-[#FCF8F0] border border-[#E5DEC9] px-6 py-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-[#1B4332] text-[#E9C46A] flex items-center justify-center flex-shrink-0">
            <Sparkles size={20} />
          </div>
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#9E2A2B]">
              ALGOFORCE CHRISTMAS CANVAS 2026
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#1B4332]">
              Create a little magic. Share a little happiness.
            </h2>
            <p className="text-xs text-stone-600">
              Design a personalized Christmas greeting card with custom artwork, decorations, and instant sharing.
            </p>
          </div>
        </div>

        <Link
          to="/christmas"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs font-semibold whitespace-nowrap transition shadow-xs"
        >
          <span>Create Your Christmas Card</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  )
}
