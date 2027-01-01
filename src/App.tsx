import { useState, useSyncExternalStore, useEffect, useEffectEvent, useRef, useCallback, Suspense, lazy } from 'react'
import Home from './pages/home/Home'
import Navbar from './components/navbar/navbar'
import Footer from './components/footer/footer'
import About from './pages/about/About'
import { clubRegistrationUrl } from './forms'
import Events from './pages/events/Events'
import Gallery from './pages/gallery/Gallery'
import Publications from './pages/publications/Publications'
import Team from './pages/team/Team'
import FAQ from './pages/faq/FAQ'
import Privacy from './pages/privacy/Privacy'
import Terms from './pages/terms/Terms'
import CookieConsent from './components/cookie-consent/CookieConsent'
import NotFound from './pages/not-found/NotFound'
import ErrorBoundary from './components/error-boundary/ErrorBoundary'
import { usePerformanceTier } from './hooks/usePerformanceTier'
import { MediaViewerProvider, useMediaViewer } from './components/media-viewer'
import { LoadingProvider, AuroraSuspenseFallback } from './components/aurora-loader'
import PageQuote from './components/page-quote/PageQuote'
import './App.css'

const Galaxy = lazy(() => import('./components/background/Galaxy'))
const MediaViewerModal = lazy(() => import('./components/media-viewer/MediaViewerModal'))
const UserProfile = lazy(() => import('./pages/profile/UserProfile'))
const ClubProfile = lazy(() => import('./pages/club-profile/ClubProfile'))
const Clubs = lazy(() => import('./pages/clubs/Clubs'))
const Login = lazy(() => import('./pages/login/Login'))
const UserOnboarding = lazy(() => import('./pages/onboarding/UserOnboarding'))
const UserDashboard = lazy(() => import('./pages/dashboard/user/UserDashboard'))
const ClubDashboard = lazy(() => import('./pages/dashboard/club/ClubDashboard'))

const INITIAL_LOAD_KEY = 'isaac_initial_load_done'

function stripIntroSearch(search: string): string {
  const params = new URLSearchParams(search)
  params.delete('intro')
  const next = params.toString()
  return next ? `?${next}` : ''
}

function shouldShowInitialLoader(): boolean {
  if (new URLSearchParams(window.location.search).has('intro')) {
    return true
  }
  try {
    return sessionStorage.getItem(INITIAL_LOAD_KEY) !== '1'
  } catch {
    return true
  }
}

function transitionRoute(update: () => void) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
    return
  }

  // A rapid second navigation can supersede the first snapshot. The browser
  // will still run the update callback, so never replay it or push history twice.
  const transition = document.startViewTransition(update)
  transition.ready.catch(error => {
    if (error.name !== 'AbortError') console.warn('Page transition skipped', error)
  })
}

// History writes do not emit popstate. Publish them to React as one URL
// snapshot so a redirect can never render a new path with stale parameters.
function subscribeRoute(notify: () => void) {
  window.addEventListener('isaac:route', notify)
  return () => window.removeEventListener('isaac:route', notify)
}

function publishRoute() {
  window.dispatchEvent(new Event('isaac:route'))
}

function redirectResources() {
  const url = new URL(window.location.href)
  if (url.pathname !== '/resources' && url.pathname !== '/resources/') return false
  url.pathname = '/publications'
  url.searchParams.delete('type')
  window.history.replaceState(window.history.state, '', url)
  return true
}

function routeSnapshot() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  return window.location.origin + path + window.location.search
}

function subscribeSession(notify: () => void) {
  const stop = subscribeRoute(notify)
  window.addEventListener('storage', notify)
  return () => {
    stop()
    window.removeEventListener('storage', notify)
  }
}

function loggedInSnapshot() {
  return localStorage.getItem('isaac_logged_in') === 'true'
}

function ActiveViewer() {
  const { isOpen } = useMediaViewer()
  return isOpen ? <Suspense fallback={null}><MediaViewerModal /></Suspense> : null
}

function App() {
  const [initialLoaderVisible, setInitialLoaderVisible] = useState<boolean>(shouldShowInitialLoader)
  const isIntroVisitRef = useRef<boolean>(new URLSearchParams(window.location.search).has('intro'))

  const route = new URL(useSyncExternalStore(subscribeRoute, routeSnapshot))
  const signedIn = useSyncExternalStore(subscribeSession, loggedInSnapshot)
  const skipIntro = route.pathname === '/' && !initialLoaderVisible
  const currentPath = skipIntro ? '/home' : route.pathname
  const currentSearch = skipIntro ? stripIntroSearch(route.search) : route.search
  const perfTier = usePerformanceTier()

  // Check if currentPath is a dynamic user profile route
  const getProfileUsername = (path: string): string | null => {
    const segments = path.split('/').filter(Boolean)
    const systemPages = ['home', 'clubs', 'about', 'login', 'onboarding', 'dashboard', 'events', 'resources', 'gallery', 'publications', 'team', 'club', 'faq', 'privacy', 'terms']
    if (segments.length === 1 && !systemPages.includes(segments[0])) {
      const role = localStorage.getItem('isaac_role') || ''
      if (role === 'Club Admin') {
        return null // Club admins do not have an individual voyager UserProfile
      }
      const loggedInUser = (localStorage.getItem('isaac_username') || '').toLowerCase()
      const target = segments[0].toLowerCase()
      if (target.startsWith('@') || (loggedInUser && target === loggedInUser)) {
        return target.replace(/^@/, '')
      }
    }
    return null
  }

  // Check if currentPath is a dynamic club profile / dashboard route (/club/:clubusername)
  const getClubProfileUsername = (path: string): string | null => {
    const segments = path.split('/').filter(Boolean)
    if (segments.length === 2 && segments[0] === 'club') {
      return segments[1]
    }
    return null
  }

  const profileUsername = getProfileUsername(currentPath)
  const clubProfileUsername = getClubProfileUsername(currentPath)

  // Initial Aurora loading overlay lifecycle (cold tab visit on any route, or ?intro=1)
  useEffect(() => {
    if (!initialLoaderVisible) return

    let cancelled = false
    let minDone = false
    let readyDone = false
    let dismissed = false

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const minDelayMs = prefersReduced ? 200 : 2500
    // Allow genuinely slow initial loads (>3s) to finish naturally; only bail out if a resource hangs.
    const failsafeMs = 20000


    let minTimerId: number | null = null
    let failsafeTimerId: number | null = null
    let loadHandler: (() => void) | null = null

    const clearTimers = () => {
      if (minTimerId !== null) {
        window.clearTimeout(minTimerId)
        minTimerId = null
      }
      if (failsafeTimerId !== null) {
        window.clearTimeout(failsafeTimerId)
        failsafeTimerId = null
      }
      if (loadHandler) {
        window.removeEventListener('load', loadHandler)
        loadHandler = null
      }
    }

    const dismiss = () => {
      if (cancelled || dismissed) return
      dismissed = true
      clearTimers()

      try {
        sessionStorage.setItem(INITIAL_LOAD_KEY, '1')
      } catch {
        // Ignore storage restrictions
      }

      const params = new URLSearchParams(window.location.search)
      const hadIntro = params.has('intro')
      const cleanedSearch = stripIntroSearch(window.location.search)
      const currentPathname = window.location.pathname

      if (currentPathname === '/') {
        window.history.replaceState(null, '', '/home' + cleanedSearch + window.location.hash)
        publishRoute()
      } else if (hadIntro) {
        window.history.replaceState(null, '', currentPathname + cleanedSearch + window.location.hash)
        publishRoute()
      }

      setInitialLoaderVisible(false)
    }

    const tryDismiss = () => {
      if (minDone && readyDone) {
        dismiss()
      }
    }

    const markReady = () => {
      if (cancelled || readyDone) return
      const fontsReady = document.fonts?.ready
      if (fontsReady && typeof fontsReady.then === 'function') {
        fontsReady.then(
          () => {
            if (cancelled) return
            readyDone = true
            tryDismiss()
          },
          () => {
            if (cancelled) return
            readyDone = true
            tryDismiss()
          },
        )
      } else {
        readyDone = true
        tryDismiss()
      }
    }

    loadHandler = markReady

    minTimerId = window.setTimeout(() => {
      minTimerId = null
      minDone = true
      tryDismiss()
    }, minDelayMs)

    failsafeTimerId = window.setTimeout(() => {
      failsafeTimerId = null
      dismiss()
    }, failsafeMs)

    if (document.readyState === 'complete') {
      markReady()
    } else {
      window.addEventListener('load', loadHandler, { once: true })
    }

    return () => {
      cancelled = true
      clearTimers()
    }
  }, [initialLoaderVisible])

  const handleInitialLoaderExited = useCallback(() => {
    isIntroVisitRef.current = false
  }, [])

  useEffect(() => {
    if (redirectResources()) publishRoute()
  }, [])

  // The browser processes fragments before React has mounted these sections.
  useEffect(() => {
    if (currentPath !== '/about' && currentPath !== '/publications') return
    const hash = window.location.hash
    if (!hash || initialLoaderVisible) return
    let cancelled = false
    void document.fonts.ready.then(() => {
      if (!cancelled && window.location.hash === hash) {
        document.getElementById(hash.slice(1))?.scrollIntoView()
      }
    })
    return () => { cancelled = true }
  }, [currentPath, initialLoaderVisible])

  // In-page history is handled by the destination section. A page-wide
  // crossfade would obscure its scroll position and interrupt keyboard focus.
  const isSamePage = useEffectEvent(() =>
    window.location.pathname === currentPath && window.location.search === currentSearch
  )

  // Synchronize history state and links click interception
  useEffect(() => {
    const handlePopState = () => {
      if (isSamePage()) return
      const applyPop = () => {
        redirectResources()
        publishRoute()
      }
      transitionRoute(applyPop)
    }

    const handleLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const anchor = target.closest('a')
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
      if (anchor && anchor.href && !anchor.target && !anchor.hasAttribute('download')) {
        const url = new URL(anchor.href)
        if (url.origin === window.location.origin) {
          const path = url.pathname
          if (url.hash && path === location.pathname && url.search === location.search) return
          
          const isClubProfile = getClubProfileUsername(path) !== null
          const isProfile = getProfileUsername(path) !== null
          const isSystem = path === '/clubs' || 
                           path === '/home' || 
                           path === '/about' || 
                           path === '/login' || 
                           path === '/onboarding' || 
                           path === '/dashboard' || 
                           path === '/events' || 
                           path === '/resources' || 
                           path === '/gallery' || 
                           path === '/publications' || 
                           path === '/team' ||
                           path === '/faq' ||
                           path === '/privacy' ||
                           path === '/terms'

          // Intercept page route changes to prevent full refresh
          if (isSystem || isProfile || isClubProfile) {
            e.preventDefault()

            const applyRoute = () => {
              window.history.pushState(null, '', path + url.search + url.hash)
              redirectResources()
              publishRoute()
              window.scrollTo(0, 0)

              // Home, Events, About and Publications follow their own fragments on mount.
              if (url.hash && !['/home', '/events', '/about', '/publications'].includes(path)) {
                requestAnimationFrame(() => document.getElementById(url.hash.slice(1))?.scrollIntoView({
                  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                }))
              }
            }

            transitionRoute(applyRoute)
          }
        }
      }
    }

    window.addEventListener('popstate', handlePopState)
    document.addEventListener('click', handleLinkClick)

    return () => {
      window.removeEventListener('popstate', handlePopState)
      document.removeEventListener('click', handleLinkClick)
    }
  }, [])

  // Public visitors do not need the database client just to read a page.
  const watchSession = currentPath === '/login' || signedIn
    || route.searchParams.has('code') || window.location.hash.includes('access_token=')
  useEffect(() => {
    if (!watchSession) return
    let cancelled = false
    let unsubscribe: (() => void) | undefined
    async function subscribe() {
      const { supabase } = await import('./supabase')
      if (cancelled) return
      const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
        const role = localStorage.getItem('isaac_role')
        // If user account is logged out or session terminated:
        if (isLoggedIn && role === 'user' && (event === 'SIGNED_OUT' || (!session && event === 'INITIAL_SESSION'))) {
          localStorage.removeItem('isaac_logged_in')
          localStorage.removeItem('isaac_uid')
          localStorage.removeItem('isaac_email')
          localStorage.removeItem('isaac_fullname')
          localStorage.removeItem('isaac_avatar')
          localStorage.removeItem('isaac_onboarded')
          sessionStorage.setItem('isaac_toast_notice', 'Auth account session has been terminated.')
          window.history.pushState(null, '', '/home')
          publishRoute()
        }
      })
      unsubscribe = () => authListener.subscription.unsubscribe()
    }
    void subscribe().catch(error => console.error('Session listener unavailable', error))
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [watchSession])

  // Route protections and redirection logic
  useEffect(() => {
    const isLoggedIn = signedIn
    const isOnboarded = localStorage.getItem('isaac_onboarded') === 'true'
    const role = localStorage.getItem('isaac_role') || ''
    const isClub = role === 'Club Admin'
    const clubUser = localStorage.getItem('isaac_username') || ''
    const isProfilePath = getProfileUsername(currentPath) !== null
    const currentClubHandle = getClubProfileUsername(currentPath)
    const isClubDashPath = currentClubHandle !== null && (new URLSearchParams(currentSearch || window.location.search).get('dashboard') === 'true')

    // Signed-in club admins go straight to their dashboard.
    if (isLoggedIn && isClub && (currentPath === '/login' || currentPath === '/onboarding')) {
      const target = `/club/${clubUser}?dashboard=true`
      window.history.replaceState(null, '', target)
      publishRoute()
      return
    }

    // If club admin tries to access generic /dashboard, redirect to their club admin dashboard
    if (isLoggedIn && isClub && currentPath === '/dashboard') {
      const target = `/club/${clubUser}?dashboard=true`
      window.history.replaceState(null, '', target)
      publishRoute()
      return
    }

    // If someone visits /club/:clubusername?dashboard=true, verify they are authorized as that club's admin
    if (isClubDashPath) {
      if (!isLoggedIn || !isClub || clubUser.toLowerCase() !== (currentClubHandle || '').toLowerCase()) {
        window.history.replaceState(null, '', '/login?role=club')
        publishRoute()
        return
      }
    }

    const onboardingRole = new URLSearchParams(currentSearch || window.location.search).get('role')
    if (currentPath === '/onboarding' && !onboardingRole) {
      const target = new URL(window.location.href)
      if (!isLoggedIn) target.pathname = '/login'
      target.searchParams.set('role', 'user')
      window.history.replaceState(null, '', target)
      publishRoute()
      return
    }
    if (currentPath === '/onboarding' && onboardingRole === 'club') {
      window.location.replace(clubRegistrationUrl)
      return
    }

    if (currentPath === '/dashboard' || isProfilePath) {
      if (!isLoggedIn) {
        window.history.replaceState(null, '', '/login')
        publishRoute()
      } else if (!isOnboarded && !isClub) {
        window.history.replaceState(null, '', '/onboarding?role=user')
        publishRoute()
      } else if (currentPath === '/dashboard' && !isClub) {
        const params = new URLSearchParams(window.location.search)
        if (!params.has('role')) {
          params.set('role', 'user')
          window.history.replaceState(null, '', '/dashboard?' + params + window.location.hash)
          publishRoute()
        }
      }
    } else if (isLoggedIn && (currentPath === '/login' ||
      (currentPath === '/onboarding' && onboardingRole === 'user' && isOnboarded))) {
      const path = isOnboarded ? '/dashboard' : '/onboarding'
      window.history.pushState(null, '', path + '?role=user')
      publishRoute()
    }
  }, [currentPath, currentSearch, signedIn])

  useEffect(() => {
    if (!initialLoaderVisible && window.location.pathname === '/') {
      const cleanedSearch = stripIntroSearch(window.location.search)
      window.history.replaceState(null, '', '/home' + cleanedSearch + window.location.hash)
    }
  }, [initialLoaderVisible])

  // Dynamic SEO metadata per route: Title (Item 10), Meta Description (Item 11), Canonical URI (Item 14)
  useEffect(() => {
    interface RouteSEO {
      title: string
      description: string
    }

    const routeMeta: Record<string, RouteSEO> = {
      '/': {
        title: 'ISAAC — Indian Synergy of Astronomy & Astrophysics Clubs',
        description: 'Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) — a nationwide network connecting student observatories, astronomy societies, open research pipelines, and dark-sky expeditions across India.'
      },
      '/home': {
        title: 'ISAAC — Indian Synergy of Astronomy & Astrophysics Clubs',
        description: 'Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) — a nationwide network connecting student observatories, astronomy societies, open research pipelines, and dark-sky expeditions across India.'
      },
      '/about': {
        title: 'ISAAC Mission Log | About ISAAC',
        description: 'How students built a network of astronomy and astrophysics clubs across India, from the first invitation to observations of Venus from nine campuses.'
      },
      '/clubs': {
        title: 'Member clubs | ISAAC',
        description: 'Find student astronomy clubs across India by city, state or institution. Explore the map or register your club with ISAAC.'
      },
      '/events': {
        title: 'Events | ISAAC',
        description: 'Browse talks, workshops and observing sessions from ISAAC and astronomy clubs across India. Search by event, speaker or year.'
      },
      '/gallery': {
        title: 'Astrophotography Gallery | ISAAC',
        description: 'Explore photographs of the Moon, planets, nebulae and the Milky Way, and join the ISAAC Astrophotography Forum.'
      },
      '/team': {
        title: 'The team | ISAAC',
        description: 'Meet the student teams coordinating ISAAC across astronomy clubs in India.'
      },
      '/publications': {
        title: 'Publications | ISAAC',
        description: 'Read Echoes in the Void, the ISAAC newsletter written by students from astronomy clubs across India, or download an issue as a PDF.'
      },
      '/faq': {
        title: 'Frequently Asked Questions (FAQ) | ISAAC',
        description: 'Find a campus astronomy club, register your club, explore events or share your astrophotography with ISAAC.'
      },
      '/privacy': {
        title: 'Privacy policy | ISAAC',
        description: 'How the directory, newsletter and accounts use information, and how to contact ISAAC about your data.'
      },
      '/terms': {
        title: 'Terms of Service & Community Code | ISAAC',
        description: 'Review the rules, academic conduct standards, open science licensing, and dark-sky safety protocols for ISAAC chapters and members.'
      },
      '/login': {
        title: 'Sign in | ISAAC',
        description: 'Sign in to your ISAAC account or manage your astronomy club.'
      },
      '/onboarding': {
        title: 'Member Onboarding | ISAAC',
        description: 'Complete your profile setup to connect with local astronomy chapters, equipment exchanges, and research cohorts.'
      },
      '/dashboard': {
        title: 'Mission Control Dashboard | ISAAC',
        description: 'Monitor your observational logs, equipment inventory, affiliated chapter telemetry, and upcoming national campaigns.'
      }
    }

    const isCurrentClubDashboard = clubProfileUsername !== null && (new URLSearchParams(currentSearch || window.location.search).get('dashboard') === 'true')
    const currentMeta = routeMeta[currentPath] || {
      title: profileUsername 
          ? 'Profile | ISAAC'
        : clubProfileUsername 
          ? (isCurrentClubDashboard ? `${clubProfileUsername.toUpperCase()} Club Dashboard | ISAAC` : `${clubProfileUsername.toUpperCase()} Chapter | ISAAC`)
          : 'ISAAC — Indian Synergy of Astronomy & Astrophysics Clubs',
      description: 'Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) — nationwide network connecting student observatories and researchers across India.'
    }

    const metaTitle = currentMeta.title
    const metaDescription = currentMeta.description

    // 1. Dynamic Title (Item 10)
    document.title = metaTitle

    // 2. Dynamic Meta Description (Item 11)
    let descTag = document.querySelector('meta[name="description"]')
    if (!descTag) {
      descTag = document.createElement('meta')
      descTag.setAttribute('name', 'description')
      document.head.appendChild(descTag)
    }
    descTag.setAttribute('content', metaDescription)

    // OpenGraph & Twitter tags
    const ogTitle = document.querySelector('meta[property="og:title"]')
    if (ogTitle) ogTitle.setAttribute('content', metaTitle)
    const ogDesc = document.querySelector('meta[property="og:description"]')
    if (ogDesc) ogDesc.setAttribute('content', metaDescription)
    const twTitle = document.querySelector('meta[name="twitter:title"]')
    if (twTitle) twTitle.setAttribute('content', metaTitle)
    const twDesc = document.querySelector('meta[name="twitter:description"]')
    if (twDesc) twDesc.setAttribute('content', metaDescription)

    // 3. Dynamic Canonical URL (Item 14)
    const canonicalHref = `https://isaac.space${currentPath === '/' ? '' : currentPath}${currentSearch ? currentSearch : ''}`
    let canonicalTag = document.querySelector('link[rel="canonical"]')
    if (!canonicalTag) {
      canonicalTag = document.createElement('link')
      canonicalTag.setAttribute('rel', 'canonical')
      document.head.appendChild(canonicalTag)
    }
    canonicalTag.setAttribute('href', canonicalHref)

    const ogUrl = document.querySelector('meta[property="og:url"]')
    if (ogUrl) ogUrl.setAttribute('content', canonicalHref)
    const twUrl = document.querySelector('meta[name="twitter:url"]')
    if (twUrl) twUrl.setAttribute('content', canonicalHref)
  }, [currentPath, currentSearch, profileUsername, clubProfileUsername])

  const handleOnboardingComplete = () => {
    const path = '/dashboard'
    const search = '?role=user'
    window.history.pushState(null, '', path + search)
    publishRoute()
  }

  const handleSignOut = async () => {
    try {
      const { supabase } = await import('./supabase')
      await supabase.auth.signOut()
    } catch (e) {
      console.warn('Supabase sign out error:', e)
    }

    const cookieConsent = localStorage.getItem('isaac_cookie_consent')
    localStorage.clear()
    if (cookieConsent) {
      localStorage.setItem('isaac_cookie_consent', cookieConsent)
    }
    sessionStorage.clear()

    window.history.pushState(null, '', '/home')
    publishRoute()
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  const isClubDashboard = clubProfileUsername !== null && (new URLSearchParams(currentSearch || window.location.search).get('dashboard') === 'true')
  const isHome = currentPath === '/home' || currentPath === '/'
  const isDashboardActive = currentPath === '/dashboard' || isClubDashboard
  const routeKey = `${isHome ? '/home' : currentPath}${stripIntroSearch(currentSearch)}`

  return (
    <LoadingProvider
      forceVisible={initialLoaderVisible}
      forceLabel="Loading"
      onForceExited={handleInitialLoaderExited}
    >
    <MediaViewerProvider>
      <div
        data-page={currentPath}
        aria-busy={initialLoaderVisible || undefined}
        className={`app-container home-active ${isDashboardActive ? 'dashboard-active' : ''} perf-${perfTier}`}
      >
        <Navbar currentPath={currentPath} currentSearch={currentSearch} />
        <div key={routeKey} className="route-transition-wrapper">
          <Suspense fallback={<AuroraSuspenseFallback label="Loading page" />}>
            {currentPath === '/clubs' && (
              <div className="clubs-route-layout">
                <Clubs />
                <Footer />
              </div>
            )}
            {currentPath === '/about' && (
              <div className="about-route-layout">
                <About />
                <Footer />
              </div>
            )}
            {currentPath === '/events' && (
              <div className="events-route-layout">
                <Events />
                <Footer />
              </div>
            )}
            {currentPath === '/gallery' && (
              <div className="gallery-route-layout">
                <Gallery />
                <Footer />
              </div>
            )}
            {currentPath === '/publications' && (
              <div className="publications-route-layout">
                <Publications />
                <Footer />
              </div>
            )}
            {currentPath === '/team' && (
              <div className="team-route-layout">
                <Team />
                <Footer />
              </div>
            )}
            {currentPath === '/faq' && (
              <div className="faq-route-layout">
                <FAQ />
                <Footer />
              </div>
            )}
            {currentPath === '/privacy' && (
              <div className="privacy-route-layout">
                <Privacy />
                <Footer />
              </div>
            )}
            {currentPath === '/terms' && (
              <div className="terms-route-layout">
                <Terms />
                <Footer />
              </div>
            )}
            {currentPath === '/login' && (() => {
              const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
              const role = localStorage.getItem('isaac_role') || ''
              if (isLoggedIn && role === 'Club Admin') {
                return (
                  <div className="dashboard-route-layout">
                    <ErrorBoundary>
                      <ClubDashboard onSignOut={handleSignOut} />
                    </ErrorBoundary>
                    <PageQuote id="dashboard" band />
                    <Footer />
                  </div>
                )
              }
              return (
                <div className="login-route-layout">
                  <Login search={currentSearch} />
                  <Footer />
                </div>
              )
            })()}
            {currentPath === '/onboarding' && (() => {
              const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
              const userRole = localStorage.getItem('isaac_role') || ''
              if (isLoggedIn && userRole === 'Club Admin') {
                return (
                  <div className="dashboard-route-layout">
                    <ErrorBoundary>
                      <ClubDashboard onSignOut={handleSignOut} />
                    </ErrorBoundary>
                    <PageQuote id="dashboard" band />
                    <Footer />
                  </div>
                )
              }

              const role = new URLSearchParams(currentSearch || window.location.search).get('role')
              if (!role || role === 'club') return null
              if (role !== 'user') {
                return (
                  <div className="not-found-route-layout">
                    <NotFound />
                    <PageQuote id="notFound" band />
                    <Footer />
                  </div>
                )
              }

              return (
                <div className="onboarding-route-layout">
                  <UserOnboarding onComplete={handleOnboardingComplete} />
                  <PageQuote id="onboarding" band />
                  <Footer />
                </div>
              )
            })()}
            {currentPath === '/dashboard' && signedIn && (() => {
              const params = new URLSearchParams(window.location.search)
              const queryRole = params.get('role') || params.get('type') || params.get('roll')
              const role = localStorage.getItem('isaac_role') || ''
              const username = localStorage.getItem('isaac_username') || ''
              
              const isClub = queryRole ? queryRole === 'club' : role === 'Club Admin' || username.startsWith('club_')

              return (
                <div className="dashboard-route-layout">
                  <ErrorBoundary>
                    {isClub ? (
                      <ClubDashboard onSignOut={handleSignOut} />
                    ) : (
                      <UserDashboard onSignOut={handleSignOut} />
                    )}
                  </ErrorBoundary>
                  <PageQuote id="dashboard" band />
                  <Footer />
                </div>
              )
            })()}
            {clubProfileUsername !== null && (() => {
              const isDashboard = new URLSearchParams(currentSearch || window.location.search).get('dashboard') === 'true'
              if (isDashboard) {
                if (!signedIn ||
                    localStorage.getItem('isaac_role') !== 'Club Admin' ||
                    localStorage.getItem('isaac_username')?.toLowerCase() !== clubProfileUsername.toLowerCase()) return null
                return (
                  <div className="dashboard-route-layout">
                    <ErrorBoundary>
                      <ClubDashboard onSignOut={handleSignOut} />
                    </ErrorBoundary>
                    <PageQuote id="dashboard" band />
                    <Footer />
                  </div>
                )
              }
              return (
                <div className="club-profile-route-layout">
                  <ClubProfile username={clubProfileUsername} />
                  <PageQuote id="clubProfile" band />
                  <Footer />
                </div>
              )
            })()}
            {profileUsername !== null && signedIn && (
              <div className="profile-route-layout">
                <UserProfile username={profileUsername} onSignOut={handleSignOut} />
                <PageQuote id="userProfile" band />
                <Footer />
              </div>
            )}
            {(currentPath === '/home' || currentPath === '/') && (
              <Home />
            )}
            {currentPath !== '/home' && 
             currentPath !== '/' &&
             currentPath !== '/clubs' && 
             currentPath !== '/about' && 
             currentPath !== '/events' && 
             currentPath !== '/resources' && 
             currentPath !== '/gallery' && 
             currentPath !== '/publications' && 
             currentPath !== '/team' && 
             currentPath !== '/faq' && 
             currentPath !== '/privacy' && 
             currentPath !== '/terms' && 
             currentPath !== '/login' && 
             currentPath !== '/onboarding' && 
             currentPath !== '/dashboard' && 
             profileUsername === null && 
             clubProfileUsername === null && (
               <div className="not-found-route-layout">
                 <NotFound />
                 <PageQuote id="notFound" band />
                 <Footer />
               </div>
             )}
          </Suspense>
        </div>

      {!isDashboardActive && !isHome &&
        !['/about', '/events', '/login', '/clubs', '/team', '/faq', '/privacy', '/terms', '/gallery', '/resources', '/publications'].includes(currentPath) && (
        <div className="background-wrapper">
          <Suspense fallback={null}>
            <Galaxy
              mouseRepulsion={false}
              mouseInteraction={false}
              density={0.3}
              glowIntensity={0.1}
              saturation={0}
              hueShift={80}
              twinkleIntensity={0.1}
              rotationSpeed={0}
              repulsionStrength={1.5}
              autoCenterRepulsion={0}
              starSpeed={0.3}
              speed={0.3}
            />
          </Suspense>
        </div>
      )}
      {!isHome && currentPath !== '/clubs' && currentPath !== '/publications' && <CookieConsent />}
      <ActiveViewer />
    </div>
    </MediaViewerProvider>
    </LoadingProvider>
  )
}

export default App
