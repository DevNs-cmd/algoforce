import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  Code2,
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
  Truck,
  Briefcase,
} from 'lucide-react'
import './SectionSurfaces.css'

const MotionLink = motion.create(Link)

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
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto space-y-6">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
        >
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
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WHAT_WE_BUILD.map((item, idx) => {
            const Icon = item.icon
            return (
              <MotionLink
                key={item.title}
                to={item.to}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                className="group rounded-2xl bg-white border border-[#e3e8f0] p-5 hover:border-[#2563EB]/50 hover:shadow-[0_14px_30px_-14px_rgba(10,42,67,0.12)] transition-all shadow-2xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Icon size={17} />
                  </div>
                  <h3 className="text-sm font-bold text-[#0A2A43]">{item.title}</h3>
                  <p className="text-xs text-[#4A5769] leading-relaxed">{item.desc}</p>
                </div>
                <span className="text-[11px] font-semibold text-[#0A2A43] inline-flex items-center gap-1 group-hover:text-[#2563EB] transition-colors">
                  Learn more <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                </span>
              </MotionLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function CompactServicesSection() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="saas-canvas relative max-w-[1220px] mx-auto rounded-[28px] border border-[#e3e8f0] p-6 sm:p-10 space-y-6 overflow-hidden shadow-[0_1px_3px_rgba(10,42,67,0.03),0_18px_45px_-26px_rgba(10,42,67,0.08)]"
      >
        <div className="saas-dot-matrix absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200/70 pb-5">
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#dce3ec] text-xs font-semibold text-[#0A2A43] hover:bg-slate-50 self-start transition-colors"
          >
            View All Services <ArrowRight size={13} />
          </Link>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES_SIX.map((svc, idx) => (
            <MotionLink
              key={svc.name}
              to="/services"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              className="rounded-2xl bg-white/95 border border-[#e5eaf2] p-4 hover:border-[#0A2A43]/30 hover:shadow-[0_12px_26px_-14px_rgba(10,42,67,0.12)] transition-all space-y-1.5"
            >
              <h3 className="text-sm font-bold text-[#0A2A43]">{svc.name}</h3>
              <p className="text-xs text-[#4A5769] leading-relaxed">{svc.desc}</p>
            </MotionLink>
          ))}
        </div>
      </motion.div>
    </section>
  )
}

export function CompactIndustriesSection() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto space-y-5">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
        >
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
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {INDUSTRIES.map((ind, idx) => {
            const Icon = ind.icon
            return (
              <MotionLink
                key={ind.name}
                to={ind.to}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                className="group rounded-2xl bg-white border border-[#e3e8f0] p-4 text-center hover:border-[#2563EB]/50 hover:shadow-[0_12px_26px_-14px_rgba(10,42,67,0.12)] transition-all space-y-2"
              >
                <div className="w-9 h-9 mx-auto rounded-xl bg-slate-50 border border-slate-200 text-[#0A2A43] flex items-center justify-center group-hover:scale-105 group-hover:text-[#2563EB] transition-all">
                  <Icon size={16} />
                </div>
                <div className="text-xs font-semibold text-[#0A2A43]">{ind.name}</div>
              </MotionLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function TechnologyPortfolioSection() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="saas-canvas relative max-w-[1220px] mx-auto rounded-[28px] border border-[#e3e8f0] p-6 sm:p-10 space-y-6 overflow-hidden shadow-[0_1px_3px_rgba(10,42,67,0.03),0_18px_45px_-26px_rgba(10,42,67,0.08)]"
      >
        <div className="saas-dot-matrix absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200/70 pb-5">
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

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LIVE */}
          <motion.div
            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
            transition={{ duration: 0.2 }}
            className="lg:col-span-5 rounded-2xl bg-white border border-emerald-200 p-6 flex flex-col justify-between space-y-4 shadow-2xs"
          >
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
          </motion.div>

          {/* IN DEVELOPMENT / R&D */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {IN_DEVELOPMENT_PORTFOLIO.map((item, idx) => (
              <MotionLink
                key={item.name}
                to="/products"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                className="rounded-2xl bg-white/95 border border-[#e3e8f0] p-4 hover:border-slate-300 hover:shadow-[0_12px_26px_-14px_rgba(10,42,67,0.1)] transition-all flex flex-col justify-between space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0A2A43]">{item.name}</h3>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-mono font-semibold whitespace-nowrap">
                    In Development
                  </span>
                </div>
                <p className="text-xs text-[#4A5769]">{item.note}</p>
              </MotionLink>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  )
}

export function CompactWhyAndPartnershipsSection() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="w-full py-8 sm:py-10 px-4 sm:px-8 lg:px-14">
      <div className="max-w-[1220px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section 7 — Why AlgoForce */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 rounded-[28px] bg-white border border-[#e3e8f0] p-6 sm:p-8 space-y-5 shadow-[0_1px_3px_rgba(10,42,67,0.03),0_18px_45px_-26px_rgba(10,42,67,0.08)]"
        >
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
        </motion.div>

        {/* Section 8 — Partnerships */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 rounded-[28px] bg-white border border-[#e3e8f0] p-6 sm:p-8 flex flex-col justify-between space-y-5 shadow-[0_1px_3px_rgba(10,42,67,0.03),0_18px_45px_-26px_rgba(10,42,67,0.08)]"
        >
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
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0A2A43] hover:bg-[#113D61] text-white text-xs font-semibold self-start transition-all hover:-translate-y-0.5"
          >
            <span>Explore Partnerships</span>
            <ArrowRight size={14} />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
