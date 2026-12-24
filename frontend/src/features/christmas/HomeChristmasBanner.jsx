import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'

export default function HomeChristmasBanner() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 my-5">
      <div className="rounded-3xl bg-[#FCF8F0] border border-[#E5DEC9] px-6 py-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-4">
          <img
            src="/christmas/santa-claus.jpg"
            alt="AlgoForce Christmas Magic 2026"
            className="w-14 h-14 rounded-2xl object-cover border border-[#E5DEC9] bg-white flex-shrink-0"
          />
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#9E2A2B] flex items-center gap-1.5">
              <Sparkles size={12} />
              ALGOFORCE CHRISTMAS MAGIC 2026
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#1B4332]">
              Make someone&apos;s Christmas a little more magical.
            </h2>
            <p className="text-xs text-stone-600">
              Create your own personalized Christmas greeting with AlgoForce.
            </p>
          </div>
        </div>

        <Link
          to="/christmas"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9E2A2B] hover:bg-[#7F2021] text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap transition shadow-xs"
        >
          <span>EXPLORE CHRISTMAS MAGIC</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  )
}
