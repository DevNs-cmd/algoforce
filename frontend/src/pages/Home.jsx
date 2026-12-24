import SeoHead from '../components/common/SeoHead'
import Hero from '../components/sections/Hero'
import FeaturedLiveProductSection from '../components/sections/FeaturedLiveProductSection'
import {
  WhatWeBuildSection,
  CompactServicesSection,
  CompactIndustriesSection,
  TechnologyPortfolioSection,
  CompactWhyAndPartnershipsSection,
} from '../components/sections/HomeCompactSections'
import FinalRequirementCTA from '../components/sections/FinalRequirementCTA'

const Home = () => {
  return (
    <div className="overflow-x-hidden bg-transparent text-slate-900">
      <SeoHead path="/" />

      {/* 1. HERO */}
      <Hero />

      {/* 2. FEATURED LIVE PRODUCT — AlgoForce Menu */}
      <FeaturedLiveProductSection />

      {/* 3. WHAT WE BUILD */}
      <WhatWeBuildSection />

      {/* 4. TECHNOLOGY SERVICES */}
      <CompactServicesSection />

      {/* 5. INDUSTRIES */}
      <CompactIndustriesSection />

      {/* 6. TECHNOLOGY PORTFOLIO */}
      <TechnologyPortfolioSection />

      {/* 7 & 8. WHY ALGOFORCE + PARTNERSHIPS */}
      <CompactWhyAndPartnershipsSection />

      {/* 9. FINAL CTA */}
      <FinalRequirementCTA />
    </div>
  )
}

export default Home
