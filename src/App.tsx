import { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react'
import Galaxy from './components/background/Galaxy'
import Home from './pages/home/Home'
import Navbar from './components/navbar/navbar'
import Footer from './components/footer/footer'
import About from './pages/about/About'
import { clubRegistrationUrl } from './forms'
import UserProfile from './pages/profile/UserProfile'
import ClubProfile from './pages/club-profile/ClubProfile'
import Events from './pages/events/Events'
import Resources from './pages/resources/Resources'
import Gallery from './pages/gallery/Gallery'
import Publications from './pages/publications/Publications'
import Constellations from './pages/constellations/Constellations'
import Team from './pages/team/Team'
import FAQ from './pages/faq/FAQ'
import Privacy from './pages/privacy/Privacy'
import Terms from './pages/terms/Terms'
import CookieConsent from './components/cookie-consent/CookieConsent'
import NotFound from './pages/not-found/NotFound'
import ErrorBoundary from './components/error-boundary/ErrorBoundary'
import { supabase } from './supabase'
import { usePerformanceTier } from './hooks/usePerformanceTier'
import { MediaViewerProvider, MediaViewerModal } from './components/media-viewer'
import { LoadingProvider, AuroraSuspenseFallback } from './components/aurora-loader'
import './App.css'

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

function App() {
  const [initialLoaderVisible, setInitialLoaderVisible] = useState<boolean>(shouldShowInitialLoader)
  const isIntroVisitRef = useRef<boolean>(new URLSearchParams(window.location.search).has('intro'))

  // Keep track of the current URL path for custom SPA routing
  const [currentPath, setCurrentPath] = useState(() => {
    if (window.location.pathname === '/' && !shouldShowInitialLoader()) {
      return '/home'
    }
    return window.location.pathname
  })
  const [currentSearch, setCurrentSearch] = useState(() => {
    if (window.location.pathname === '/' && !shouldShowInitialLoader()) {
      return stripIntroSearch(window.location.search)
    }
    return window.location.search
  })
  const perfTier = usePerformanceTier()

  // Check if currentPath is a dynamic user profile route
  const getProfileUsername = (path: string): string | null => {
    const segments = path.split('/').filter(Boolean)
    const systemPages = ['home', 'clubs', 'about', 'login', 'onboarding', 'dashboard', 'events', 'resources', 'gallery', 'publications', 'constellations', 'team', 'club', 'faq', 'privacy', 'terms']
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

    const minDelayMs = isIntroVisitRef.current
      ? (prefersReduced ? 200 : 2000)
      : (prefersReduced ? 150 : 1100)
    const failsafeMs = 3500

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
        setCurrentPath('/home')
        setCurrentSearch(cleanedSearch)
      } else if (hadIntro) {
        window.history.replaceState(null, '', currentPathname + cleanedSearch + window.location.hash)
        setCurrentSearch(cleanedSearch)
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

  // Redirect bare /resources or /constellations if entered directly
  useEffect(() => {
    if (window.location.pathname === '/constellations') {
      window.history.replaceState(null, '', '/resources?type=constellations')
      setCurrentPath('/resources')
      setCurrentSearch('?type=constellations')
    } else if (window.location.pathname === '/resources' && !window.location.search) {
      window.history.replaceState(null, '', '/resources?type=all-resources')
      setCurrentSearch('?type=all-resources')
    }
  }, [])

  // Synchronize history state and links click interception
  useEffect(() => {
    const handlePopState = () => {
      const applyPop = () => {
        let p = window.location.pathname
        let s = window.location.search
        if (p === '/constellations') {
          p = '/resources'
          s = '?type=constellations'
          window.history.replaceState(null, '', '/resources?type=constellations')
        } else if (p === '/resources' && !s) {
          s = '?type=all-resources'
          window.history.replaceState(null, '', '/resources?type=all-resources')
        }
        setCurrentPath(p)
        setCurrentSearch(s)
      }
      if (document.startViewTransition) {
        document.startViewTransition(applyPop)
      } else {
        applyPop()
      }
    }

    const handleLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const anchor = target.closest('a')
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
      if (anchor && anchor.href && !anchor.target && !anchor.hasAttribute('download')) {
        const url = new URL(anchor.href)
        if (url.origin === window.location.origin) {
          const path = url.pathname
          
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
                           path === '/constellations' || 
                           path === '/team' ||
                           path === '/faq' ||
                           path === '/privacy' ||
                           path === '/terms'

          // Intercept page route changes to prevent full refresh
          if (isSystem || isProfile || isClubProfile) {
            e.preventDefault()

            const applyRoute = () => {
              let targetPath = path
              let targetSearch = url.search
              if (path === '/constellations') {
                targetPath = '/resources'
                targetSearch = '?type=constellations'
              } else if (path === '/resources' && !targetSearch) {
                targetSearch = '?type=all-resources'
              }

              window.history.pushState(null, '', targetPath + targetSearch + url.hash)
              setCurrentPath(targetPath)
              setCurrentSearch(targetSearch)
              window.scrollTo(0, 0)

              // If there's a hash, scroll to it
              if (url.hash) {
                setTimeout(() => {
                  const el = document.getElementById(url.hash.slice(1))
                  if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
                }, 100)
              }
            }

            // Use View Transitions API for smooth cross-fade when supported
            if (document.startViewTransition) {
              document.startViewTransition(applyRoute)
            } else {
              applyRoute()
            }
          }
        }
      }
    }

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
        setCurrentPath('/home')
        window.history.pushState(null, '', '/home')
      }
    })

    window.addEventListener('popstate', handlePopState)
    document.addEventListener('click', handleLinkClick)

    return () => {
      authListener.subscription.unsubscribe()
      window.removeEventListener('popstate', handlePopState)
      document.removeEventListener('click', handleLinkClick)
    }
  }, [])

  // Route protections and redirection logic
  useEffect(() => {
    const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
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
      setCurrentPath(`/club/${clubUser}`)
      setCurrentSearch('?dashboard=true')
      return
    }

    // If club admin tries to access generic /dashboard, redirect to their club admin dashboard
    if (isLoggedIn && isClub && currentPath === '/dashboard') {
      const target = `/club/${clubUser}?dashboard=true`
      window.history.replaceState(null, '', target)
      setCurrentPath(`/club/${clubUser}`)
      setCurrentSearch('?dashboard=true')
      return
    }

    // If someone visits /club/:clubusername?dashboard=true, verify they are authorized as that club's admin
    if (isClubDashPath) {
      if (!isLoggedIn || !isClub || clubUser.toLowerCase() !== (currentClubHandle || '').toLowerCase()) {
        window.history.replaceState(null, '', '/login?role=club')
        setCurrentPath('/login')
        setCurrentSearch('?role=club')
        return
      }
    }

    const onboardingRole = new URLSearchParams(currentSearch || window.location.search).get('role')
    if (currentPath === '/onboarding' && onboardingRole === 'club') {
      window.location.replace(clubRegistrationUrl)
      return
    }

    if (currentPath === '/dashboard' || isProfilePath) {
      if (!isLoggedIn) {
        window.history.replaceState(null, '', '/login')
        setCurrentPath('/login')
        setCurrentSearch('')
      } else if (!isOnboarded && !isClub) {
        window.history.replaceState(null, '', '/onboarding?role=user')
        setCurrentPath('/onboarding')
        setCurrentSearch('?role=user')
      } else if (currentPath === '/dashboard' && !isClub) {
        const params = new URLSearchParams(window.location.search)
        if (!params.has('role')) {
          window.history.pushState(null, '', `/dashboard?role=user`)
          setCurrentSearch('?role=user')
        }
      }
    } else if (isLoggedIn && (currentPath === '/login' ||
      (currentPath === '/onboarding' && onboardingRole === 'user' && isOnboarded))) {
      const path = isOnboarded ? '/dashboard' : '/onboarding'
      window.history.pushState(null, '', path + '?role=user')
      setCurrentPath(path)
      setCurrentSearch('?role=user')
    }
  }, [currentPath, currentSearch])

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
      '/resources': {
        title: 'Open Science Archives & Tooling | ISAAC',
        description: 'Access curated astrophysical archives, photometric data reduction notebooks, telescope blueprints, and open-source reduction scripts.'
      },
      '/gallery': {
        title: 'Astrophotography Gallery | ISAAC',
        description: 'Explore photographs of the Moon, planets, nebulae and the Milky Way, and join the ISAAC Astrophotography Forum.'
      },
      '/constellations': {
        title: 'Interactive Constellations & Sky Map | ISAAC',
        description: 'Interactive celestial sphere and star charts mapping stellar coordinates, Indian sky lore, and deep-sky observation targets.'
      },
      '/team': {
        title: 'The team | ISAAC',
        description: 'Meet the student teams coordinating ISAAC across astronomy clubs in India.'
      },
      '/publications': {
        title: 'Research Publications & Bulletins | ISAAC',
        description: 'Student-led astronomy research papers, observational bulletins, and variable star photometry reports published by ISAAC members.'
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

    let metaTitle = currentMeta.title
    let metaDescription = currentMeta.description

    if (currentPath === '/resources') {
      const resType = new URLSearchParams(currentSearch || window.location.search).get('type')
      if (resType === 'constellations') {
        metaTitle = 'Interactive Constellations & Sky Map | ISAAC'
        metaDescription = 'Interactive celestial sphere and star charts mapping stellar coordinates, Indian sky lore, and deep-sky observation targets.'
      } else {
        metaTitle = 'Open Science Archives & Tooling | ISAAC'
        metaDescription = 'Access curated astrophysical archives, photometric data reduction notebooks, telescope blueprints, and open-source reduction scripts.'
      }
    }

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
    setCurrentPath(path)
    setCurrentSearch(search)
  }

  const handleSignOut = async () => {
    try {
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
    setCurrentPath('/home')
    setCurrentSearch('')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  const currentResourceType = new URLSearchParams(currentSearch || window.location.search).get('type')
  const isConstellations = (currentPath === '/resources' && currentResourceType === 'constellations') || currentPath === '/constellations'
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
        className={`app-container home-active ${isConstellations ? 'constellations-active' : ''} ${isDashboardActive ? 'dashboard-active' : ''} perf-${perfTier}`}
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
            {currentPath === '/resources' && (
              <div className={isConstellations ? "constellations-route-layout" : "resources-route-layout"}>
                {isConstellations ? <Constellations /> : <Resources />}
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
            {currentPath === '/constellations' && (
              <div className="constellations-route-layout">
                <Constellations />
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
                    <Footer />
                  </div>
                )
              }

              const role = new URLSearchParams(currentSearch || window.location.search).get('role')
              if (role === 'club') return null
              if (role !== 'user') {
                return (
                  <div className="not-found-route-layout">
                    <NotFound />
                    <Footer />
                  </div>
                )
              }

              return (
                <div className="onboarding-route-layout">
                  <UserOnboarding onComplete={handleOnboardingComplete} />
                  <Footer />
                </div>
              )
            })()}
            {currentPath === '/dashboard' && (() => {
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
                  <Footer />
                </div>
              )
            })()}
            {clubProfileUsername !== null && (() => {
              const isDashboard = new URLSearchParams(currentSearch || window.location.search).get('dashboard') === 'true'
              if (isDashboard) {
                return (
                  <div className="dashboard-route-layout">
                    <ErrorBoundary>
                      <ClubDashboard onSignOut={handleSignOut} />
                    </ErrorBoundary>
                    <Footer />
                  </div>
                )
              }
              return (
                <div className="club-profile-route-layout">
                  <ClubProfile username={clubProfileUsername} />
                  <Footer />
                </div>
              )
            })()}
            {profileUsername !== null && (
              <div className="profile-route-layout">
                <UserProfile username={profileUsername} onSignOut={handleSignOut} />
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
             currentPath !== '/constellations' &&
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
                 <Footer />
               </div>
             )}
          </Suspense>
        </div>

      {!isDashboardActive && !isHome && !['/about', '/events', '/login', '/clubs', '/team', '/faq', '/privacy', '/terms'].includes(currentPath) && (
        <div className="background-wrapper">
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
        </div>
      )}
      {!isHome && currentPath !== '/clubs' && <CookieConsent />}
      <MediaViewerModal />
    </div>
    </MediaViewerProvider>
    </LoadingProvider>
  )
}

export default App
