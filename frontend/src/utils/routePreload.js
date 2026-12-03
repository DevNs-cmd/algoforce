import { isSlowDevice } from './captureViewportSurface'

/**
 * Shared dynamic import factories for marketing routes so clicks can resolve chunks
 * before shattering open the previous viewport, preventing dark Suspense flashes.
 */
export const ROUTE_IMPORTS = {
  '/services': () => import('../pages/Services'),
  '/solutions': () => import('../pages/Services'),
  '/products': () => import('../pages/Products'),
  '/industries': () => import('../pages/Industries'),
  '/industries/manufacturing': () => import('../pages/IndustryManufacturing'),
  '/industries/education': () => import('../pages/IndustryEducation'),
  '/partnerships': () => import('../pages/Partnerships'),
  '/about': () => import('../pages/About'),
  '/contact': () => import('../pages/Contact'),
  '/pricing': () => import('../pages/Pricing'),
  '/labs': () => import('../pages/Labs'),
  '/training': () => import('../pages/Labs'),
  '/crucible': () => import('../pages/Crucible'),
  '/velqora': () => import('../pages/Velqora'),
  '/founder': () => import('../pages/Founder'),
  '/team': () => import('../pages/Team'),
  '/blog': () => import('../pages/Blog'),
  '/what-is-algoforce': () => import('../pages/WhatIsAlgoForce'),
  '/academy': () => import('../pages/Academy'),
  '/privacy-policy': () => import('../pages/PrivacyPolicy'),
  '/terms-and-conditions': () => import('../pages/TermsAndConditions'),
  '/refund-policy': () => import('../pages/RefundPolicy'),
  '/cancellation-policy': () => import('../pages/CancellationPolicy'),
  '/cookie-policy': () => import('../pages/CookiePolicy'),
  '/ai-policy': () => import('../pages/AiPolicy'),
  '/login': () => import('../pages/Login'),
}

const preloadCache = new Map()

function resolveLoaderKey(pathname) {
  if (!pathname) return null
  if (ROUTE_IMPORTS[pathname]) return pathname
  if (pathname.startsWith('/products/')) return '/products'
  if (pathname.startsWith('/industries/')) return '/industries'
  if (pathname.startsWith('/solutions/')) return '/services'
  if (pathname.startsWith('/blog/')) return '/blog'
  return null
}

/**
 * Preload the chunk for a given pathname, returning its cached Promise.
 */
export function preloadRoute(pathname) {
  const key = resolveLoaderKey(pathname)
  if (!key) return Promise.resolve()
  if (!preloadCache.has(key)) {
    const promise = ROUTE_IMPORTS[key]().catch(() => {
      preloadCache.delete(key)
    })
    preloadCache.set(key, promise)
  }
  return preloadCache.get(key)
}

/**
 * Gently warm primary navigation chunks during browser idle time on capable devices.
 */
export function preloadCoreRoutes() {
  if (typeof window === 'undefined' || isSlowDevice()) return () => {}

  const corePaths = ['/services', '/products', '/industries', '/partnerships', '/about', '/contact']
  let cancelled = false

  const warm = () => {
    if (cancelled) return
    corePaths.forEach((p) => preloadRoute(p))
  }

  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(warm, { timeout: 2200 })
    return () => {
      cancelled = true
      window.cancelIdleCallback(id)
    }
  }

  const timer = window.setTimeout(warm, 1400)
  return () => {
    cancelled = true
    window.clearTimeout(timer)
  }
}
