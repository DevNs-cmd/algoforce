import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Check,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  Factory,
  GitMerge,
  GraduationCap,
  Handshake,
  HeartPulse,
  Layers,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Briefcase,
} from 'lucide-react'

const WHAT_WE_BUILD = [
  {
    title: 'Business Software & Applications',
    desc: 'Web platforms, customer portals, and internal operational tools engineered for daily business use.',
    to: '/services',
    icon: Code2,
  },
  {
    title: 'AI & Workflow Automation',
    desc: 'Practical automation pipelines and AI assistants connected to real business data.',
    to: '/services',
    icon: Cpu,
  },
  {
    title: 'Enterprise Integrations',
    desc: 'Reliable middleware connecting accounting, ERP, CRM, and payment workflows.',
    to: '/services',
    icon: GitMerge,
  },
  {
    title: 'Custom Technology Development',
    desc: 'End-to-end product architecture and software delivery tailored to your requirements.',
    to: '/services',
    icon: Layers,
  },
]

const SERVICES_SIX = [
  { name: 'Technology Consulting', desc: 'System architecture, feasibility, and practical technical roadmaps.' },
  { name: 'Software Engineering', desc: 'Production web apps, APIs, mobile backends, and cloud platforms.' },
  { name: 'AI & Automation', desc: 'Document processing, intelligent workflows, and applied AI tools.' },
  { name: 'Enterprise Solutions', desc: 'Custom portals, role-based dashboards, and legacy system bridges.' },
  { name: 'Managed Services', desc: 'Ongoing maintenance, reliability monitoring, and feature updates.' },
  { name: 'Products & R&D', desc: 'Focused software products built and operated by AlgoForce.' },
]

const INDUSTRIES = [
  { name: 'Manufacturing', icon: Factory, to: '/industries/manufacturing' },
  { name: 'Retail & E-commerce', icon: ShoppingBag, to: '/industries' },
  { name: 'Education', icon: GraduationCap, to: '/industries/education' },
  { name: 'Logistics', icon: Truck, to: '/industries' },
  { name: 'Healthcare', icon: HeartPulse, to: '/industries' },
  { name: 'Professional Services', icon: Briefcase, to: '/industries' },
]

const IN_DEVELOPMENT_PORTFOLIO = [
  { name: 'TallyGPT Finance AI', note: 'Accounting and ledger query workflows.' },
  { name: 'FactoryGPT', note: 'Shop-floor shift and quality logging.' },
  { name: 'CiteRank GEO', note: 'AI search citation auditing.' },
  { name: 'Crucible R&D', note: 'Internal engineering accelerators and modules.' },
]

const WHY_POINTS = [
  'Practical Engineering',
  'Business-Focused Solutions',
  'Custom Development',
  'Existing System Integration',
  'Ongoing Technical Support',
]

const PARTNERSHIP_TYPES = [
  'White-label Development',
  'Technology Co-Delivery',
  'Institutional Projects',
  'Referral Partnerships',
]

export function WhatWeBuildSection() {
  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
              What We Build
            </span>
            <h2 className="font-['Outfit',sans-serif] text-2xl sm:text-4xl font-semibold text-[#0A2A43] tracking-tight mt-1">
              Technology Solutions for Real Business Needs.
            </h2>
          </div>
          <Link to="/services" className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
            Explore Services <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WHAT_WE_BUILD.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.title}
                to={item.to}
                className="rounded-2xl bg-white border border-[#e3e8f0] p-5 hover:border-[#2563EB]/50 transition-colors shadow-2xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center">
                    <Icon size={17} />
                  </div>
                  <h3 className="text-sm font-bold text-[#0A2A43]">{item.title}</h3>
                  <p className="text-xs text-[#4A5769] leading-relaxed">{item.desc}</p>
                </div>
                <span className="text-[11px] font-semibold text-[#0A2A43] inline-flex items-center gap-1">
                  Learn more <ArrowRight size={12} />
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function CompactServicesSection() {
  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto rounded-[28px] bg-white border border-[#e3e8f0] p-6 sm:p-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-5">
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
              Technology Services
            </span>
            <h2 className="font-['Outfit',sans-serif] text-2xl sm:text-4xl font-semibold text-[#0A2A43] tracking-tight mt-1">
              From Idea to Implementation.
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f8fafc] border border-[#dce3ec] text-xs font-semibold text-[#0A2A43] hover:bg-slate-100 self-start"
          >
            View All Services <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES_SIX.map((svc) => (
            <Link
              key={svc.name}
              to="/services"
              className="rounded-2xl bg-[#f8fafc] border border-[#e5eaf2] p-4 hover:border-[#0A2A43]/30 transition-colors space-y-1.5"
            >
              <h3 className="text-sm font-bold text-[#0A2A43]">{svc.name}</h3>
              <p className="text-xs text-[#4A5769] leading-relaxed">{svc.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CompactIndustriesSection() {
  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
              Industries
            </span>
            <h2 className="font-['Outfit',sans-serif] text-2xl sm:text-3xl font-semibold text-[#0A2A43] tracking-tight mt-1">
              Built for Modern Operating Teams.
            </h2>
          </div>
          <Link to="/industries" className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
            Explore Industries <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {INDUSTRIES.map((ind) => {
            const Icon = ind.icon
            return (
              <Link
                key={ind.name}
                to={ind.to}
                className="rounded-2xl bg-white border border-[#e3e8f0] p-4 text-center hover:border-[#2563EB]/50 transition-colors space-y-2"
              >
                <div className="w-9 h-9 mx-auto rounded-xl bg-slate-50 border border-slate-200 text-[#0A2A43] flex items-center justify-center">
                  <Icon size={16} />
                </div>
                <div className="text-xs font-semibold text-[#0A2A43]">{ind.name}</div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function TechnologyPortfolioSection() {
  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto rounded-[28px] bg-white border border-[#e3e8f0] p-6 sm:p-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-5">
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
              Technology Portfolio
            </span>
            <h2 className="font-['Outfit',sans-serif] text-2xl sm:text-4xl font-semibold text-[#0A2A43] tracking-tight mt-1">
              What We&apos;re Building.
            </h2>
          </div>
          <Link to="/products" className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
            View Full Portfolio <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LIVE */}
          <div className="lg:col-span-5 rounded-2xl bg-[#f8fafc] border border-emerald-200 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-mono font-bold uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                LIVE
              </span>
              <h3 className="text-xl font-bold text-[#0A2A43]">AlgoForce Menu</h3>
              <p className="text-xs sm:text-sm text-[#4A5769] leading-relaxed">
                Operational QR digital menu, customer ordering, and connected restaurant owner dashboard.
              </p>
            </div>
            <a
              href="https://algoforce-menu.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A2A43] hover:text-[#2563EB]"
            >
              Open AlgoForce Menu <ExternalLink size={13} />
            </a>
          </div>

          {/* IN DEVELOPMENT / R&D */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {IN_DEVELOPMENT_PORTFOLIO.map((item) => (
              <Link
                key={item.name}
                to="/products"
                className="rounded-2xl bg-[#f8fafc] border border-[#e3e8f0] p-4 hover:border-slate-300 transition-colors flex flex-col justify-between space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0A2A43]">{item.name}</h3>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-mono font-semibold whitespace-nowrap">
                    In Development
                  </span>
                </div>
                <p className="text-xs text-[#4A5769]">{item.note}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function CompactWhyAndPartnershipsSection() {
  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section 7 — Why AlgoForce */}
        <div className="lg:col-span-6 rounded-[28px] bg-white border border-[#e3e8f0] p-6 sm:p-8 space-y-5">
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
              Why AlgoForce
            </span>
            <h2 className="font-['Outfit',sans-serif] text-2xl font-semibold text-[#0A2A43] mt-1">
              Focused on Execution.
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {WHY_POINTS.map((pt) => (
              <div
                key={pt}
                className="flex items-center gap-2.5 rounded-xl bg-[#f8fafc] border border-[#e5eaf2] px-3.5 py-2.5 text-xs font-semibold text-[#0A2A43]"
              >
                <ShieldCheck size={14} className="text-[#2563EB] flex-shrink-0" />
                <span>{pt}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 8 — Partnerships */}
        <div className="lg:col-span-6 rounded-[28px] bg-white border border-[#e3e8f0] p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-[#2563EB] inline-flex items-center gap-1.5">
                <Handshake size={13} />
                Partnerships
              </span>
              <h2 className="font-['Outfit',sans-serif] text-2xl font-semibold text-[#0A2A43] mt-1">
                Collaborate With AlgoForce.
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PARTNERSHIP_TYPES.map((pt) => (
                <div
                  key={pt}
                  className="flex items-center gap-2 rounded-xl bg-[#f8fafc] border border-[#e5eaf2] px-3.5 py-2.5 text-xs font-semibold text-[#0A2A43]"
                >
                  <Check size={13} className="text-[#2563EB] flex-shrink-0" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/partnerships"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-xs font-semibold self-start transition-colors"
          >
            <span>Explore Partnerships</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  )
}
