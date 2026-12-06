import { Link } from 'react-router-dom'
import { useConsent } from '../../contexts/ConsentContext'
import {
  FaLinkedin,
  FaInstagram,
  FaFacebook,
  FaXTwitter,
  FaWhatsapp,
} from 'react-icons/fa6'
import { FaMapMarkerAlt, FaPhoneAlt, FaEnvelope } from 'react-icons/fa'

const FOOTER_COLUMNS = [
  {
    title: 'Services',
    links: [
      { name: 'Technology Consulting', path: '/services#consulting' },
      { name: 'Software Engineering', path: '/services#engineering' },
      { name: 'AI & Automation', path: '/services#ai-automation' },
      { name: 'Enterprise Solutions', path: '/services#enterprise' },
      { name: 'Managed Services', path: '/services#managed-services' },
    ],
  },
  {
    title: 'Industries & Products',
    links: [
      { name: 'Products & Platforms', path: '/products' },
      { name: 'Manufacturing', path: '/industries/manufacturing' },
      { name: 'Education & Institutions', path: '/industries/education' },
      { name: 'All Industries', path: '/industries' },
    ],
  },
  {
    title: 'Company',
    links: [
      { name: 'Partnerships', path: '/partnerships' },
      { name: 'White-Label Delivery', path: '/partnerships#white-label' },
      { name: 'About AlgoForce', path: '/about' },
      { name: 'Contact', path: '/contact' },
    ],
  },
]

const SOCIAL_LINKS = [
  { icon: FaLinkedin, href: 'https://www.linkedin.com/company/algoforceofficial/', label: 'LinkedIn' },
  { icon: FaInstagram, href: 'https://www.instagram.com/algo.force?igsh=MzRndng5bXJ6eHU4', label: 'Instagram' },
  { icon: FaFacebook, href: 'https://www.facebook.com/share/1BDAyoFCG1/', label: 'Facebook' },
  { icon: FaXTwitter, href: 'https://x.com/algoforceAF', label: 'X' },
  { icon: FaWhatsapp, href: 'https://wa.me/918448947436', label: 'WhatsApp' },
]

const LEGAL_LINKS = [
  { name: 'Privacy Policy', path: '/privacy-policy' },
  { name: 'Terms & Conditions', path: '/terms-and-conditions' },
  { name: 'Cookie Policy', path: '/cookie-policy' },
  { name: 'Refund Policy', path: '/refund-policy' },
  { name: 'Cancellation Policy', path: '/cancellation-policy' },
  { name: 'Data Protection & Rights', path: '/data-protection' },
  { name: 'AI Policy', path: '/ai-policy' },
]

const Footer = () => {
  const currentYear = new Date().getFullYear()
  const { openPreferences } = useConsent()

  return (
    <footer className="bg-[#f8f9fb] text-[#0A2A43] border-t border-[#e3e8f0] overflow-x-clip">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
          {/* Brand & Direct Contact */}
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex items-center">
              <img
                src="/algoforce-official-logo.png"
                alt="AlgoForce - Technology Partner"
                className="h-7 w-auto object-contain"
              />
            </Link>

            <p className="mt-2.5 text-xs sm:text-[13px] text-[#4A5769] max-w-sm leading-relaxed">
              Your Technology Partner. From Problem to Progress.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4A5769]">
              <span className="inline-flex items-center gap-1.5">
                <FaMapMarkerAlt size={11} className="text-[#0A2A43] flex-shrink-0" />
                <span>Kalkaji, New Delhi – 110019</span>
              </span>
              <a href="tel:+918448947436" className="inline-flex items-center gap-1.5 hover:text-[#0A2A43] transition-colors">
                <FaPhoneAlt size={10} className="text-[#0A2A43] flex-shrink-0" />
                <span>+91 84489 47436</span>
              </a>
              <a href="mailto:connect@algoforce.in" className="inline-flex items-center gap-1.5 hover:text-[#0A2A43] transition-colors">
                <FaEnvelope size={10} className="text-[#0A2A43] flex-shrink-0" />
                <span>connect@algoforce.in</span>
              </a>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {SOCIAL_LINKS.map((social) => {
                const Icon = social.icon
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="w-8 h-8 rounded-lg bg-white border border-[#e3e8f0] flex items-center justify-center text-[#4A5769] hover:text-white hover:bg-[#0A2A43] hover:border-[#0A2A43] transition-colors"
                  >
                    <Icon size={14} />
                  </a>
                )
              })}
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <h4 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0A2A43]">
                  {column.title}
                </h4>
                <ul className="space-y-1.5">
                  {column.links.map((link) => (
                    <li key={link.name}>
                      <Link
                        to={link.path}
                        className="text-xs text-[#4A5769] hover:text-[#0A2A43] transition-colors"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-7 pt-4 border-t border-[#e3e8f0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-[11.5px] text-[#5A6678]">
          <p>© {currentYear} AlgoForce · MSME UDYAM-DL-08-0122150</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.path} to={link.path} className="hover:text-[#0A2A43] transition-colors">
                {link.name}
              </Link>
            ))}
            <button
              type="button"
              onClick={openPreferences}
              className="hover:text-[#0A2A43] underline transition-colors cursor-pointer"
            >
              Cookie Settings
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
