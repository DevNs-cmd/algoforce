import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ExternalLink,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Smartphone,
  UtensilsCrossed,
} from 'lucide-react'

const MENU_FEATURES = [
  'QR-Based Digital Menu',
  'Customer Ordering & Cart',
  'Restaurant Owner Dashboard',
  'Menu and Price Management',
  'UPI and Cash Payment Options',
  'Payment Submission and Verification Workflow',
  'Customer and Order Records',
  'Centralised Platform Administration',
]

export default function AlgoForceMenuFeature() {
  return (
    <section
      aria-label="Featured Live Product: AlgoForce Menu"
      className="rounded-[26px] sm:rounded-[30px] bg-white border border-slate-200 shadow-[0_14px_40px_-14px_rgba(10,42,67,0.09)] p-6 sm:p-9 lg:p-11 mb-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Product Positioning, Copy, Features & CTAs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-[#5B21B6] text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              LIVE PRODUCT | DIGITAL BUSINESS PLATFORM
            </span>
            <span className="text-xs font-semibold text-slate-500">
              A product by AlgoForce.
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="font-['Outfit',sans-serif] text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0A2A43] tracking-tight">
              AlgoForce Menu
            </h3>
            <p className="text-base sm:text-lg font-semibold text-[#4C1D95] leading-snug">
              A smarter digital menu. A more connected business.
            </p>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            A QR-based digital menu and ordering platform designed for restaurants, cafés and food businesses. Give customers a convenient way to explore your menu and place orders while managing your digital storefront through one connected dashboard.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {MENU_FEATURES.map((feature) => (
              <div
                key={feature}
                className="flex items-start gap-2.5 text-xs text-[#0A2A43] font-medium bg-slate-50/80 border border-slate-200/70 rounded-xl px-3 py-2"
              >
                <span className="w-4 h-4 rounded-md bg-purple-50 border border-purple-200 text-[#5B21B6] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check size={10} strokeWidth={2.5} />
                </span>
                <span className="leading-snug">{feature}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
            <a
              href="https://algoforce-menu.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0A2A43] hover:bg-[#071f32] text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
            >
              <span>Explore AlgoForce Menu</span>
              <ExternalLink size={14} />
            </a>

            <Link
              to="/contact?interest=algoforce-menu&type=integration"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-[#0A2A43] border border-slate-300 text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Discuss Business Integration</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <p className="text-xs font-semibold text-slate-500 pt-1">
            One QR. Your menu. Your customers. Your business.
          </p>
        </div>

        {/* Right: Clean Illustrative Product Architecture Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-[#f8fafc] border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-2.5">
              <span>Illustrative Interface Preview</span>
              <span className="text-[#0A2A43] font-semibold">QR + Storefront + Owner Ops</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
              {/* Smartphone Digital Menu Preview */}
              <div className="sm:col-span-7 rounded-2xl bg-white border border-slate-200 p-3.5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Smartphone size={14} className="text-[#5B21B6]" />
                    <span className="text-[11px] font-bold text-[#0A2A43]">Digital Menu</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-[#5B21B6] font-semibold">
                    Table QR
                  </span>
                </div>

                <div className="space-y-2">
                  {[
                    { name: 'Signature Espresso', tag: 'Beverages' },
                    { name: 'Wood-Fired Margherita', tag: 'Mains' },
                    { name: 'Classic Veg Platter', tag: 'Starters' },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#0A2A43] truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-slate-400">{item.tag}</div>
                      </div>
                      <span className="text-[10px] font-semibold text-[#5B21B6] bg-white border border-purple-100 px-2 py-0.5 rounded-md flex-shrink-0">
                        + Add
                      </span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-[#0A2A43] text-white px-3 py-2 flex items-center justify-between text-[11px]">
                  <span className="font-medium flex items-center gap-1.5">
                    <UtensilsCrossed size={12} />
                    Customer Cart
                  </span>
                  <span className="font-mono text-blue-200">UPI / Cash</span>
                </div>
              </div>

              {/* Table QR Stand + Owner Dashboard Mini Preview */}
              <div className="sm:col-span-5 flex flex-col gap-3.5">
                {/* Table QR Code Stand */}
                <div className="rounded-2xl bg-white border border-slate-200 p-3.5 text-center space-y-2 shadow-2xs">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-[#0A2A43] text-white flex items-center justify-center">
                    <QrCode size={24} />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#0A2A43]">Table QR Display</div>
                    <div className="text-[10px] text-slate-500">Scan to view &amp; order</div>
                  </div>
                </div>

                {/* Owner Dashboard Preview */}
                <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 flex-1 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0A2A43] border-b border-slate-100 pb-1.5">
                    <LayoutDashboard size={13} className="text-[#2563EB]" />
                    <span>Owner Dashboard</span>
                  </div>
                  <div className="space-y-1.5 text-[10px] text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>Menu &amp; Prices</span>
                      <span className="font-mono text-[#0A2A43] font-semibold">Managed</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>UPI Verification</span>
                      <span className="font-mono text-emerald-700 font-semibold">Workflow</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Order Records</span>
                      <span className="font-mono text-[#5B21B6] font-semibold">Centralised</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
              <ShieldCheck size={14} className="text-[#2563EB] flex-shrink-0" />
              <span>Built and operated within the AlgoForce Products &amp; R&amp;D portfolio.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
