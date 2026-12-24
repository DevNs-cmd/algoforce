import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect, useLayoutEffect, lazy, Suspense, useState } from 'react'
import { HelmetProvider } from 'react-helmet-async'
import { AuthProvider } from './contexts/AuthContext'
import { ConsentProvider } from './contexts/ConsentContext'
import SeoHead from './components/common/SeoHead'

import Navigation from './components/common/Navigation'
import Footer from './components/common/Footer'
import ScrollWaveField from './components/common/ScrollWaveField'
import PageVideoBackdrop from './components/common/PageVideoBackdrop'
import SplashScreen from './components/common/SplashScreen'
import Breadcrumbs from './components/common/Breadcrumbs'
import GlassShatterProvider from './components/common/GlassShatterTransition'
import CookieConsentBanner from './components/common/CookieConsentBanner'
import AlgoForcePulse from './components/common/AlgoForcePulse'
import ChristmasPopup from './features/christmas/ChristmasPopup'
import ProtectedRoute from './components/common/ProtectedRoute'
import { ROUTE_IMPORTS } from './utils/routePreload'

// ── Eagerly-loaded (above-the-fold, small pages) ──────────────────────────────
import Home from './pages/Home'

// ── Lazily-loaded (large bundles or infrequent pages) ──────────────────────────
const Pricing = lazy(ROUTE_IMPORTS['/pricing'])
const Contact = lazy(ROUTE_IMPORTS['/contact'])
const About = lazy(ROUTE_IMPORTS['/about'])
const Products = lazy(ROUTE_IMPORTS['/products'])
const MarketingWidgets = lazy(() => import('./components/common/MarketingWidgets'))
const Labs = lazy(ROUTE_IMPORTS['/labs'])
const PrivacyPolicy = lazy(ROUTE_IMPORTS['/privacy-policy'])
const TermsAndConditions = lazy(ROUTE_IMPORTS['/terms-and-conditions'])
const RefundPolicy = lazy(ROUTE_IMPORTS['/refund-policy'])
const CancellationPolicy = lazy(ROUTE_IMPORTS['/cancellation-policy'])
const CookiePolicy = lazy(ROUTE_IMPORTS['/cookie-policy'])
const AiPolicy = lazy(ROUTE_IMPORTS['/ai-policy'])
const DataProtectionRights = lazy(() => import('./pages/DataProtectionRights'))
const CertificateVerify = lazy(() => import('./pages/CertificateVerify'))
const OperationsDashboard = lazy(() => import('./pages/OperationsDashboard'))
const Intelligence = lazy(() => import('./pages/Intelligence'))
const IntelligenceArticle = lazy(() => import('./pages/IntelligenceArticle'))
const UserIntelligenceDashboard = lazy(() => import('./pages/UserIntelligenceDashboard'))
const Opportunities = lazy(() => import('./pages/Opportunities'))
const BuildStudio = lazy(() => import('./pages/BuildStudio'))
const PartnerNetwork = lazy(() => import('./pages/PartnerNetwork'))
const KnowledgeHub = lazy(() => import('./pages/KnowledgeHub'))
const Community = lazy(() => import('./pages/Community'))
const Launchpad = lazy(() => import('./pages/Launchpad'))
const AIWorkspace = lazy(() => import('./pages/AIWorkspace'))
const ChristmasCanvas = lazy(() => import('./pages/ChristmasCanvas'))
const AIBuilder = lazy(() => import('./pages/AIBuilder'))
const Academy = lazy(ROUTE_IMPORTS['/academy'])
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Blog = lazy(ROUTE_IMPORTS['/blog'])
const LanguagePlaceholder = lazy(() => import('./pages/LanguagePlaceholder'))
const Nexus = lazy(() => import('./pages/Nexus'))
const AICourse = lazy(() => import('./pages/AICourse'))
const AICourseForStudents = lazy(() => import('./pages/AICourseForStudents'))
const BuildAIApp = lazy(() => import('./pages/BuildAIApp'))
const AICertificationIndia = lazy(() => import('./pages/AICertificationIndia'))
const BlogPost = lazy(() => import('./pages/BlogPost'))
const Founder = lazy(ROUTE_IMPORTS['/founder'])
const Team = lazy(ROUTE_IMPORTS['/team'])
const WhatIsAlgoForcePage = lazy(ROUTE_IMPORTS['/what-is-algoforce'])
const Crucible = lazy(ROUTE_IMPORTS['/crucible'])
const Velqora = lazy(ROUTE_IMPORTS['/velqora'])
const Login = lazy(ROUTE_IMPORTS['/login'])
const Workspace = lazy(() => import('./pages/Workspace'))
const LabsPortal = lazy(() => import('./pages/LabsPortal'))
const AdminPortal = lazy(() => import('./pages/AdminPortal'))
const ClientPortal = lazy(() => import('./pages/ClientPortal'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Services = lazy(ROUTE_IMPORTS['/services'])
const IndustryManufacturing = lazy(ROUTE_IMPORTS['/industries/manufacturing'])
const IndustryEducation = lazy(ROUTE_IMPORTS['/industries/education'])
const Industries = lazy(ROUTE_IMPORTS['/industries'])
const Partnerships = lazy(ROUTE_IMPORTS['/partnerships'])

// ORION: routes preserved in codebase but removed from primary commercial navigation.
// These pages remain accessible via direct URL for internal use and future re-enabling.
const Orion = lazy(() => import('./pages/Orion'))
const OrionJoin = lazy(() => import('./pages/OrionJoin'))

// Minimal full-screen spinner for lazy page transitions (matches light marketing surface)
const PageLoader = ({ dark = false }) => (
  <div
    className={`fixed inset-0 flex items-center justify-center z-50 ${
      dark ? 'bg-[#03070d]' : 'bg-[#f8f9fb]'
    }`}
  >
    <div
      className={`w-6 h-6 border-2 rounded-full animate-spin ${
        dark ? 'border-white/20 border-t-white' : 'border-[#0A2A43]/20 border-t-[#0A2A43]'
      }`}
    />
  </div>
)

const DeferredMarketingWidgets = () => {
  const [shouldRender, setShouldRender] = useState(false)

  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 767px)').matches
    const timer = window.setTimeout(() => setShouldRender(true), isMobile ? 2400 : 900)

    return () => window.clearTimeout(timer)
  }, [])

  if (!shouldRender) return null

  return (
    <Suspense fallback={null}>
      <MarketingWidgets />
    </Suspense>
  )
}

// Conditionally show footer and chatbot (not on Workspace, Admin, or Labs Portal pages)
const AppShell = () => {
  const location = useLocation()
  const isBuilderPage = location.pathname === '/ai-builder'
  const isNexusPage = location.pathname === '/nexus'
  const isWorkspace = location.pathname.startsWith('/workspace')
  const isLabsPortal = location.pathname.startsWith('/labs-portal')
  const isAdminPortal = location.pathname.startsWith('/admin')
  const isLoginPage = location.pathname === '/login'
  const isClientPortal = location.pathname.startsWith('/client')
  const hideMarketingShells = isBuilderPage || isNexusPage || isWorkspace || isLabsPortal || isAdminPortal || isLoginPage || isClientPortal

  const routesWithOwnSurface = ['/orion', '/orion/join']
  const hasPageVideoBackdrop =
    !hideMarketingShells &&
    location.pathname !== '/' &&
    !routesWithOwnSurface.includes(location.pathname)

  useLayoutEffect(() => {
    if (location.hash) {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
      if (target) {
        requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }))
        return
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname, location.search, location.hash])

  useEffect(() => {
    // Technical SEO: Force Domain Canonicalization (www + https)
    const host = window.location.host
    const protocol = window.location.protocol

    if (process.env.NODE_ENV === 'production') {
      if (host === 'algoforceaii.com' || protocol === 'http:') {
        window.location.replace(`https://www.algoforceaii.com${location.pathname}${location.search}${location.hash}`)
      }
    }
  }, [location])

  useEffect(() => {
    // Apply lazy-loading to images by default to improve LCP/CLS
    const images = document.querySelectorAll('img:not([loading])')
    images.forEach((img) => img.setAttribute('loading', 'lazy'))
  }, [location])

  return (
    <GlassShatterProvider>
      <div className={(isBuilderPage || isWorkspace || isLabsPortal || isAdminPortal) ? 'h-screen overflow-hidden' : 'relative min-h-screen bg-[#f8fafc] text-slate-900 isolation-isolate'}>
        <div className="fixed inset-0 z-0 pointer-events-none" data-glass-shatter-ignore="true" aria-hidden="true">
          <ScrollWaveField
            background="transparent"
            colors={['#2563EB', '#7C3AED', '#0A2A43']}
            density={105}
            dotSize={2.8}
            scatter={108}
            cameraHeight={50}
            alphaScale={0.65}
          />
        </div>
        {hasPageVideoBackdrop && (
          <div className="fixed inset-0 z-0" data-glass-shatter-ignore="true">
            <PageVideoBackdrop src="/video1.mp4" videoClassName="opacity-[0.16]" />
          </div>
        )}
        <SeoHead path={location.pathname} />
        <SplashScreen />
        {!hideMarketingShells && (
          <div data-shatter-root="nav">
            <Navigation />
          </div>
        )}
        <main id="main-content" data-shatter-root="main" className="relative z-10">
          {!hideMarketingShells && location.pathname !== '/' && <Breadcrumbs />}

          <Suspense fallback={<PageLoader dark={hideMarketingShells} />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:productSlug" element={<ProductDetail />} />

            {/* Solution and Services routes */}
            <Route path="/services" element={<Services />} />
            <Route path="/solutions" element={<Services />} />
            <Route path="/solutions/finance" element={<ProductDetail />} />
            <Route path="/solutions/revenue" element={<Services />} />
            <Route path="/solutions/operations" element={<Services />} />
            <Route path="/solutions/manufacturing" element={<IndustryManufacturing />} />
            <Route path="/solutions/people" element={<Services />} />
            <Route path="/solutions/knowledge" element={<Services />} />

            {/* Industry routes */}
            <Route path="/industries" element={<Industries />} />
            <Route path="/industries/manufacturing" element={<IndustryManufacturing />} />
            <Route path="/industries/education" element={<IndustryEducation />} />
            <Route path="/industries/:industrySlug" element={<Industries />} />

            <Route path="/partnerships" element={<Partnerships />} />
            <Route path="/ai-consulting" element={<Services />} />
            <Route path="/crucible" element={<Crucible />} />

            {/* ORION: routes preserved but hidden from commercial nav — R&D only */}
            <Route path="/orion" element={<Orion />} />
            <Route path="/orion/join" element={<OrionJoin />} />
            <Route path="/velqora" element={<Velqora />} />
            <Route path="/about" element={<About />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/labs" element={<Labs />} />
            <Route path="/training" element={<Labs />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/cancellation-policy" element={<CancellationPolicy />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/ai-policy" element={<AiPolicy />} />
            <Route path="/data-protection" element={<DataProtectionRights />} />
            <Route path="/verify-certificate" element={<CertificateVerify />} />
            <Route path="/verify-certificate/:certificateId" element={<CertificateVerify />} />
            <Route path="/intelligence" element={<Intelligence />} />
            <Route path="/intelligence/:category/:slug" element={<IntelligenceArticle />} />
            <Route path="/opportunities" element={<Opportunities />} />
            <Route path="/knowledge" element={<KnowledgeHub />} />
            <Route path="/community" element={<Community />} />
            <Route path="/build-studio" element={<BuildStudio />} />
            <Route path="/launchpad" element={<Launchpad />} />
            <Route path="/partners" element={<PartnerNetwork />} />
            <Route path="/ai-workspace" element={<AIWorkspace />} />
            <Route path="/christmas" element={<ChristmasCanvas />} />
            <Route path="/account" element={<ProtectedRoute loginPortal="client"><UserIntelligenceDashboard /></ProtectedRoute>} />
            <Route path="/ai-builder" element={<AIBuilder />} />
            <Route path="/nexus" element={<Nexus />} />
            <Route path="/academy" element={<Academy />} />
            <Route path="/dashboard" element={<ProtectedRoute loginPortal="client"><Dashboard /></ProtectedRoute>} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:id" element={<BlogPost />} />
            <Route path="/founder" element={<Founder />} />
            <Route path="/team" element={<Team />} />
            <Route path="/what-is-algoforce" element={<WhatIsAlgoForcePage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/workspace" element={<ProtectedRoute allowedRoles={['employee', 'intern', 'team_lead', 'manager', 'hr_ops', 'admin']} loginPortal="staff"><OperationsDashboard /></ProtectedRoute>} />
            <Route path="/workspace/tools/*" element={<ProtectedRoute allowedRoles={['employee', 'intern', 'team_lead', 'manager', 'hr_ops', 'admin']} loginPortal="staff"><Workspace /></ProtectedRoute>} />
            <Route path="/workspace/*" element={<ProtectedRoute allowedRoles={['employee', 'intern', 'team_lead', 'manager', 'hr_ops', 'admin']} loginPortal="staff"><OperationsDashboard /></ProtectedRoute>} />
            <Route path="/client/*" element={<ProtectedRoute loginPortal="client"><ClientPortal /></ProtectedRoute>} />
            <Route path="/labs-portal/*" element={<ProtectedRoute allowedRoles={['intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin']} loginPortal="staff"><LabsPortal /></ProtectedRoute>} />
            <Route path="/admin/*" element={<ProtectedRoute allowedRoles={['admin']} loginPortal="admin"><AdminPortal /></ProtectedRoute>} />

            {/* SEO Landing Pages */}
            <Route path="/ai-course" element={<AICourse />} />
            <Route path="/ai-course-for-students" element={<AICourseForStudents />} />
            <Route path="/build-ai-app-without-coding" element={<BuildAIApp />} />
            <Route path="/ai-certification-india" element={<AICertificationIndia />} />

            <Route path="/es" element={<LanguagePlaceholder />} />
            <Route path="/fr" element={<LanguagePlaceholder />} />
            <Route path="/de" element={<LanguagePlaceholder />} />
            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>

        {!hideMarketingShells && <Footer />}
      </main>
      {!hideMarketingShells && (
        <div data-glass-shatter-ignore="true">
          <DeferredMarketingWidgets />
        </div>
      )}
      <CookieConsentBanner />
      <AlgoForcePulse />
      <ChristmasPopup />
    </div>
    </GlassShatterProvider>
  )
}

function App() {
  return (
    <HelmetProvider>
      <AuthProvider>
        <ConsentProvider>
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AppShell />
          </Router>
        </ConsentProvider>
      </AuthProvider>
    </HelmetProvider>
  )
}

export default App
