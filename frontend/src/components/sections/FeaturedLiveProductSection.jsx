import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ExternalLink,
  LayoutDashboard,
  QrCode,
  Smartphone,
  UtensilsCrossed,
} from 'lucide-react'

const HIGHLIGHTS = [
  'QR-Based Digital Menu',
  'Customer Ordering',
  'Restaurant Owner Dashboard',
  'Menu and Price Management',
  'UPI and Cash Payments',
  'Order and Customer Management',
]

export default function FeaturedLiveProductSection() {
  return (
    <section
      id="featured-product"
      aria-label="Featured Live Product: AlgoForce Menu"
      className="w-full bg-transparent py-8 sm:py-12 px-4 sm:px-8 lg:px-14"
    >
      <div className="max-w-[1220px] mx-auto rounded-[28px] sm:rounded-[34px] bg-white border border-[#e3e8f0] shadow-[0_1px_3px_rgba(10,42,67,0.03),0_22px_55px_-28px_rgba(10,42,67,0.1)] p-6 sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: Product Copy & Highlights */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-mono font-bold tracking-[0.18em] text-[#0A2A43] uppercase">
                ALGOFORCE MENU
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-mono font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                LIVE PRODUCT
              </span>
            </div>

            <h2 className="font-['Outfit',sans-serif] text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-[#0A2A43] tracking-[-0.03em] leading-[1.12]">
              One QR. Your Menu. Your Business.
            </h2>

            <p className="text-sm sm:text-base text-[#4A5769] leading-relaxed max-w-2xl">
              A digital menu and ordering platform that helps restaurants manage menus, prices, customer orders and payments through one connected dashboard.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {HIGHLIGHTS.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 text-xs sm:text-[13px] text-[#0A2A43] font-medium bg-[#f8fafc] border border-[#e5eaf2] rounded-xl px-3.5 py-2.5"
                >
                  <span className="w-4 h-4 rounded-md bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center flex-shrink-0">
                    <Check size={11} strokeWidth={2.5} />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <a
                href="https://algoforce-menu.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-sm font-medium transition-all shadow-[0_10px_24px_-6px_rgba(10,42,67,0.35)] hover:-translate-y-0.5"
              >
                <span>Explore AlgoForce Menu</span>
                <ExternalLink size={15} />
              </a>

              <Link
                to="/contact?interest=algoforce-menu&type=integration"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#f8fafc] text-[#0A2A43] border border-[#dce3ec] text-sm font-medium transition-colors"
              >
                <span>Discuss Business Integration</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Right: Clean Product Architecture Preview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#f8fafc] border border-[#e3e8f0] p-5 space-y-4">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-2.5">
                <span>Illustrative Interface Overview</span>
                <span className="text-[#0A2A43] font-semibold">QR + Storefront + Dashboard</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
                <div className="sm:col-span-7 rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A2A43]">
                      <Smartphone size={14} className="text-[#2563EB]" />
                      Digital Menu
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] font-semibold">
                      Table QR
                    </span>
                  </div>

                  <div className="space-y-2">
                    {['Starters & Small Plates', 'Main Course Selection', 'Beverages & Desserts'].map((cat) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-[11px]"
                      >
                        <span className="font-medium text-[#0A2A43]">{cat}</span>
                        <span className="text-[#2563EB] font-semibold">+ Cart</span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#0A2A43] text-white px-3 py-2 flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <UtensilsCrossed size={12} />
                      Customer Ordering
                    </span>
                    <span className="font-mono text-blue-200">UPI / Cash</span>
                  </div>
                </div>

                <div className="sm:col-span-5 flex flex-col gap-3.5">
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center space-y-2 shadow-2xs">
                    <div className="w-12 h-12 mx-auto rounded-xl bg-[#0A2A43] text-white flex items-center justify-center">
                      <QrCode size={22} />
                    </div>
                    <div className="text-[11px] font-bold text-[#0A2A43]">Scan &amp; Order</div>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 flex-1 shadow-2xs">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0A2A43] border-b border-slate-100 pb-1.5">
                      <LayoutDashboard size={13} className="text-[#2563EB]" />
                      <span>Owner Dashboard</span>
                    </div>
                    <ul className="space-y-1 text-[10.5px] text-slate-600">
                      <li>• Menu &amp; Price Control</li>
                      <li>• Order Management</li>
                      <li>• Payment Records</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
