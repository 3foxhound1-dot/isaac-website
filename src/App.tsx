import { useRef, useState, useEffect } from 'react'
import gsap from 'gsap'
import Galaxy from './components/background/Galaxy'
import Home from './pages/home/Home'
import Navbar from './components/navbar/navbar'
import Footer from './components/footer/footer'
import Clubs from './pages/clubs/Clubs'
import About from './pages/about/About'
import Login from './pages/login/Login'
import UserOnboarding from './pages/onboarding/UserOnboarding'
import ClubOnboarding from './pages/onboarding/ClubOnboarding'
import UserProfile from './pages/profile/UserProfile'
import ClubProfile from './pages/club-profile/ClubProfile'
import UserDashboard from './pages/dashboard/user/UserDashboard'
import ClubDashboard from './pages/dashboard/club/ClubDashboard'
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
import Logo3D from './components/logo-3d/Logo3D'
import { supabase } from './supabase'
import { usePerformanceTier } from './hooks/usePerformanceTier'
import { MediaViewerProvider, MediaViewerModal } from './components/media-viewer'
import './App.css'

function App() {
  const logoWrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const welcomeRef = useRef<HTMLDivElement>(null)

  // Keep track of the current URL path for custom SPA routing
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname)
  const [currentSearch, setCurrentSearch] = useState(() => window.location.search)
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

  // Initialize stage from localStorage
  const [stage, setStage] = useState<'hero' | 'welcome' | 'home'>(() => {
    const path = window.location.pathname
    const isSpecial = path === '/clubs' || 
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
                      path === '/terms' || 
                      getProfileUsername(path) !== null ||
                      getClubProfileUsername(path) !== null
    if (isSpecial) return 'home'
    
    const savedStage = localStorage.getItem('isaac_stage')
    if (savedStage === 'home') return 'home'
    if (savedStage === 'welcome') return 'welcome'
    return 'hero'
  })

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
      if (anchor && anchor.href) {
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
              setStage('home')
              window.scrollTo(0, 0)

              // If there's a hash, scroll to it
              if (url.hash) {
                setTimeout(() => {
                  const el = document.querySelector(url.hash)
                  if (el) el.scrollIntoView({ behavior: 'smooth' })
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
    if (stage !== 'home') return

    const isLoggedIn = localStorage.getItem('isaac_logged_in') === 'true'
    const isOnboarded = localStorage.getItem('isaac_onboarded') === 'true'
    const role = localStorage.getItem('isaac_role') || ''
    const isClub = role === 'Club Admin'
    const clubUser = localStorage.getItem('isaac_username') || ''
    const isProfilePath = getProfileUsername(currentPath) !== null
    const currentClubHandle = getClubProfileUsername(currentPath)
    const isClubDashPath = currentClubHandle !== null && (new URLSearchParams(currentSearch || window.location.search).get('dashboard') === 'true')

    // Strict Rule: If club is logged in, they can NEVER access user login, user onboarding, or club onboarding!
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
    const isValidOnboardingRole = onboardingRole === 'user' || onboardingRole === 'club'

    if (currentPath === '/dashboard' || isProfilePath) {
      if (!isLoggedIn) {
        window.history.pushState(null, '', '/login')
        setCurrentPath('/login')
        setCurrentSearch('')
      } else if (!isOnboarded) {
        const targetOnboarding = isClub ? '/onboarding?role=club' : '/onboarding?role=user'
        window.history.pushState(null, '', targetOnboarding)
        setCurrentPath('/onboarding')
        setCurrentSearch(isClub ? '?role=club' : '?role=user')
      } else if (currentPath === '/dashboard' && !isClub) {
        const params = new URLSearchParams(window.location.search)
        if (!params.has('role')) {
          window.history.pushState(null, '', `/dashboard?role=user`)
          setCurrentSearch('?role=user')
        }
      }
    } else if (currentPath === '/onboarding') {
      if (isValidOnboardingRole && isLoggedIn && isOnboarded) {
        if (isClub) {
          window.history.pushState(null, '', `/club/${clubUser}?dashboard=true`)
          setCurrentPath(`/club/${clubUser}`)
          setCurrentSearch('?dashboard=true')
        } else {
          window.history.pushState(null, '', `/dashboard?role=user`)
          setCurrentPath('/dashboard')
          setCurrentSearch('?role=user')
        }
      }
    } else if (currentPath === '/login') {
      if (isLoggedIn) {
        if (isClub) {
          if (isOnboarded) {
            window.history.pushState(null, '', `/club/${clubUser}?dashboard=true`)
            setCurrentPath(`/club/${clubUser}`)
            setCurrentSearch('?dashboard=true')
          } else {
            window.history.pushState(null, '', `/onboarding?role=club`)
            setCurrentPath('/onboarding')
            setCurrentSearch('?role=club')
          }
        } else {
          if (isOnboarded) {
            window.history.pushState(null, '', `/dashboard?role=user`)
            setCurrentPath('/dashboard')
            setCurrentSearch('?role=user')
          } else {
            window.history.pushState(null, '', `/onboarding?role=user`)
            setCurrentPath('/onboarding')
            setCurrentSearch('?role=user')
          }
        }
      }
    }
  }, [currentPath, currentSearch, stage])

  // Keep URL synchronized to /home if in the home stage and not on special pages
  useEffect(() => {
    const path = window.location.pathname
    const isSpecial = path === '/clubs' || 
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
                      path === '/terms' || 
                      getProfileUsername(path) !== null ||
                      getClubProfileUsername(path) !== null
                      
    if (stage === 'home' && !isSpecial) {
      window.history.pushState(null, '', '/home')
      setCurrentPath('/home')
    }
  }, [stage])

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
        title: 'About ISAAC | Observational Synergy & Mission',
        description: 'Discover ISAAC’s mission to unite collegiate astronomy clubs, student researchers, and amateur observatories across India into a shared scientific ecosystem.'
      },
      '/clubs': {
        title: 'Clubs & Chapters Directory | ISAAC',
        description: 'Explore collegiate astronomy and astrophysics chapters across 28 states and Union Territories in India. Connect with campus observatories and student leaders.'
      },
      '/events': {
        title: 'Astronomical Expeditions & Star Parties | ISAAC',
        description: 'Participate in national star parties, Hanle dark-sky expeditions, eclipse chase missions, telescope workshops, and astrophysics symposia.'
      },
      '/resources': {
        title: 'Open Science Archives & Tooling | ISAAC',
        description: 'Access curated astrophysical archives, photometric data reduction notebooks, telescope blueprints, and open-source reduction scripts.'
      },
      '/gallery': {
        title: 'Astrophotography Gallery | ISAAC',
        description: 'High-resolution deep-sky exposures, planetary transits, and nightscape astrophotography captured by students across Indian observatories.'
      },
      '/constellations': {
        title: 'Interactive Constellations & Sky Map | ISAAC',
        description: 'Interactive celestial sphere and star charts mapping stellar coordinates, Indian sky lore, and deep-sky observation targets.'
      },
      '/team': {
        title: 'Coordination Council & Scientific Leads | ISAAC',
        description: 'Meet the student coordinators, research advisors, and technical architects powering the ISAAC national network.'
      },
      '/publications': {
        title: 'Research Publications & Bulletins | ISAAC',
        description: 'Student-led astronomy research papers, observational bulletins, and variable star photometry reports published by ISAAC members.'
      },
      '/faq': {
        title: 'Frequently Asked Questions (FAQ) | ISAAC',
        description: 'Everything you need to know about joining ISAAC, affiliating college clubs, dark-sky expeditions, open science resources, and membership.'
      },
      '/privacy': {
        title: 'Privacy Policy & Data Telemetry | ISAAC',
        description: 'Read ISAAC’s data protection practices, student privacy safeguards, minimal telemetry policies, and security commitments.'
      },
      '/terms': {
        title: 'Terms of Service & Community Code | ISAAC',
        description: 'Review the rules, academic conduct standards, open science licensing, and dark-sky safety protocols for ISAAC chapters and members.'
      },
      '/login': {
        title: 'Member & Chapter Portal | ISAAC',
        description: 'Access the ISAAC student dashboard or club management portal to coordinate expeditions, log observations, and manage chapter profiles.'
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
        ? `@${profileUsername} | ISAAC Astronomer` 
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
  }, [currentPath, profileUsername, clubProfileUsername])

  const handleDiveIn = () => {
    const tl = gsap.timeline()

    // 1. Fade out the button and the logo wrapper together
    tl.to(buttonRef.current, {
      opacity: 0,
      scale: 0.8,
      duration: 0.4,
      ease: 'power2.out',
      pointerEvents: 'none'
    })
    .to(logoWrapperRef.current, {
      opacity: 0,
      duration: 0.8,
      ease: 'power2.out',
      pointerEvents: 'none'
    }, 0)

    // 2. Fade in the welcome container smoothly after logo fades out
    tl.to(welcomeRef.current, {
      opacity: 1,
      duration: 1.2,
      ease: 'power2.out',
      pointerEvents: 'auto',
      onComplete: () => {
        setStage('welcome')
        localStorage.setItem('isaac_stage', 'welcome')
      }
    }, '+=0.1')
  }

  const handleKickoff = () => {
    // Fade out welcome section, then transition to main home page
    gsap.to(welcomeRef.current, {
      opacity: 0,
      duration: 0.8,
      ease: 'power2.out',
      pointerEvents: 'none',
      onComplete: () => {
        setStage('home')
        localStorage.setItem('isaac_stage', 'home')
      }
    })
  }



  const handleOnboardingComplete = (username: string) => {
    const role = localStorage.getItem('isaac_role') || ''
    if (role === 'Club Admin') {
      const path = `/club/${username}`
      const search = '?dashboard=true'
      window.history.pushState(null, '', path + search)
      setCurrentPath(path)
      setCurrentSearch(search)
      return
    }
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
  const isDashboardActive = currentPath === '/dashboard' || isClubDashboard

  return (
    <MediaViewerProvider>
      <div className={`app-container ${stage === 'home' ? 'home-active' : ''} ${isConstellations ? 'constellations-active' : ''} ${isDashboardActive ? 'dashboard-active' : ''} perf-${perfTier}`}>
      {/* 1. Hero Section Layer - Render only if stage is hero */}
      {stage === 'hero' && (
        <section className="hero-section">
          <div className="hero-logo-container">
            <div ref={logoWrapperRef} className="logo-wrapper">
              <img
                src="/images/ISAAC-Hero.webp"
                alt="ISAAC Logo"
                className="hero-logo"
                draggable={false}
              />
              <button
                ref={buttonRef}
                className="dive-in-btn"
                onClick={handleDiveIn}
              >
                Dive In
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 2. Welcome Section Layer - Render if stage is hero or welcome */}
      {(stage === 'hero' || stage === 'welcome') && (
        <section className={stage === 'welcome' ? 'welcome-section-flow' : 'welcome-section-container'}>
          <div 
            ref={welcomeRef} 
            className="welcome-container" 
            style={stage === 'welcome' ? { opacity: 1 } : { opacity: 0, pointerEvents: 'none' }}
          >
            <h2 className="welcome-title">
              Welcome to <Logo3D className="welcome-title-logo" alt="ISAAC Logo" />
            </h2>
            <p className="welcome-subtitle">Indian Synergy of Astronomy & Astrophysics Clubs</p>
            <p className="welcome-text">
              A unified platform connecting astronomy clubs, students, educators, and researchers across India. ISAAC empowers collaboration through shared knowledge, national events, open resources, and opportunities that inspire the next generation of space explorers.
            </p>
            <button className="kickoff-btn" onClick={handleKickoff}>
              Kickoff <span className="kickoff-arrow">↗</span>
            </button>
          </div>
        </section>
      )}

      {/* 3. Main Home/Clubs Page Section - Render when stage is home */}
      {stage === 'home' && (
        <>
          <Navbar currentPath={currentPath} currentSearch={currentSearch} />
          <div key={currentPath + currentSearch} className="route-transition-wrapper">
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
              const isValidRole = role === 'user' || role === 'club'

              if (!isValidRole) {
                return (
                  <div className="not-found-route-layout">
                    <NotFound />
                    <Footer />
                  </div>
                )
              }

              const currentRole = new URLSearchParams(currentSearch || window.location.search).get('role')
              return (
                <div className="onboarding-route-layout">
                  {currentRole === 'club' ? (
                    <ClubOnboarding onComplete={handleOnboardingComplete} />
                  ) : (
                    <UserOnboarding onComplete={handleOnboardingComplete} />
                  )}
                  <Footer />
                </div>
              )
            })()}
            {currentPath === '/dashboard' && (() => {
              const params = new URLSearchParams(window.location.search)
              const queryRole = params.get('role') || params.get('type') || params.get('roll')
              const role = localStorage.getItem('isaac_role') || ''
              const username = localStorage.getItem('isaac_username') || ''
              
              let isClub = false
              if (queryRole) {
                isClub = queryRole === 'club'
              } else {
                isClub = role === 'Club Admin' || username.startsWith('club_')
              }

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
          </div>
        </>
      )}

      {!isDashboardActive && (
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
      <CookieConsent />
      <MediaViewerModal />
    </div>
    </MediaViewerProvider>
  )
}

export default App
