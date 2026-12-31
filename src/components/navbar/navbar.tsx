import { useState, useEffect, useRef } from 'react'
import SpecularButton from '../specular-button/SpecularButton'
import './navbar.css'

interface NavbarProps {
  currentPath?: string
  currentSearch?: string
}

const links = [['/home', 'Home'], ['/about', 'About'], ['/clubs', 'Clubs'], ['/events', 'Events'], ['/gallery', 'Gallery'], ['/publications', 'Publications']]

function readSession() {
  return {
    isLoggedIn: localStorage.getItem('isaac_logged_in') === 'true',
    role: localStorage.getItem('isaac_role') || '',
  }
}

export default function Navbar({ currentPath: propPath, currentSearch: propSearch }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [expanded, setExpanded] = useState<'settings' | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const navbar = useRef<HTMLElement>(null)
  const mainLinks = useRef<HTMLDivElement>(null)
  const currentPath = propPath ?? window.location.pathname
  const currentSearch = propSearch ?? window.location.search
  const [session, setSession] = useState(readSession)

  function closeMenu() {
    setMenuOpen(false)
    setExpanded(null)
  }

  useEffect(() => {
    const header = navbar.current
    if (!header || menuOpen || expanded) return

    let anchor = window.scrollY
    const updateHeader = () => {
      const y = Math.max(0, window.scrollY)
      // Accumulate small scrolls so a slight trackpad reversal doesn't flash the header.
      if (y > header.offsetHeight && Math.abs(y - anchor) < 12) return
      header.toggleAttribute('data-hidden', y > header.offsetHeight && y > anchor)
      anchor = y
    }

    window.addEventListener('scroll', updateHeader, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateHeader)
      header.removeAttribute('data-hidden')
    }
  }, [currentPath, currentSearch, menuOpen, expanded])

  useEffect(() => {
    const sync = () => setSession(readSession())
    sync()
    const reset = () => {
      sync()
      closeMenu()
    }
    const outside = (event: Event) => {
      if (!navbar.current?.contains(event.target as Node)) closeMenu()
    }
    const breakpoint = window.matchMedia('(max-width: 1000px)')
    window.addEventListener('storage', sync)
    window.addEventListener('popstate', reset)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    breakpoint.addEventListener('change', closeMenu)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('popstate', reset)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      breakpoint.removeEventListener('change', closeMenu)
    }
  }, [currentPath, currentSearch])

  // React Bits Rubber Segment, adapted to a single underline. Measure the
  // real label widths again when the font loads or the desktop layout changes.
  useEffect(() => {
    const group = mainLinks.current
    if (!group) return
    const entries = Array.from(group.children) as HTMLElement[]
    let previous = 0
    function position(entry?: HTMLElement) {
      if (!group) return
      const selected = entry ?? entries.find(item => item.matches(':has([aria-expanded=true])'))
        ?? entries.find(item => item.matches('[aria-current], :has([aria-current])'))
      group.toggleAttribute('data-marker', Boolean(selected))
      if (!selected) return
      const left = selected.offsetLeft
      group.toggleAttribute('data-backward', left < previous)
      group.style.setProperty('--marker-left', left + 'px')
      group.style.setProperty('--marker-right', (group.offsetWidth - left - selected.offsetWidth) + 'px')
      previous = left
    }
    const track = (e: Event) => {
      const item = entries.find(link => link.contains(e.target as Node))
      if (item) position(item)
    }
    const restore = () => position(entries.find(item => item.matches(':focus-visible, :has(:focus-visible)')))
    const observer = new ResizeObserver(restore)
    observer.observe(group)
    entries.forEach(item => observer.observe(item))
    group.addEventListener('pointerover', track)
    group.addEventListener('pointerleave', restore)
    group.addEventListener('focusin', track)
    group.addEventListener('focusout', restore)
    restore()
    return () => {
      observer.disconnect()
      group.removeEventListener('pointerover', track)
      group.removeEventListener('pointerleave', restore)
      group.removeEventListener('focusin', track)
      group.removeEventListener('focusout', restore)
    }
  }, [currentPath, expanded])

  const handleSettingsAction = async (action: string) => {
    closeMenu()
    if (action === 'logout') {
      try {
        const { supabase } = await import('../../supabase')
        await supabase.auth.signOut()
      } catch (e) {
        console.warn('Sign out error:', e)
      }
      const cookieConsent = localStorage.getItem('isaac_cookie_consent')
      localStorage.clear()
      if (cookieConsent) {
        localStorage.setItem('isaac_cookie_consent', cookieConsent)
      }
      sessionStorage.clear()
      
      window.history.pushState(null, '', '/home')
      window.dispatchEvent(new PopStateEvent('popstate'))
    } else {
      const clubUser = localStorage.getItem('isaac_username') || ''
      window.history.pushState(null, '', `/club/${clubUser}?dashboard=true&tab=${action}`)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }

  const { isLoggedIn, role } = session
  return (
    <nav className="navbar" aria-label="Main" ref={navbar}
      onFocusCapture={e => e.currentTarget.removeAttribute('data-hidden')}
      onKeyDown={e => {
        if (e.key !== 'Escape') return
        if (expanded) {
          navbar.current?.querySelector<HTMLButtonElement>('.navbar-dropdown-trigger[aria-expanded="true"]')?.focus()
          setExpanded(null)
        } else if (menuOpen) {
          closeMenu()
          menuButton.current?.focus()
        }
      }}>
      {menuOpen && <div className="navbar-backdrop" onClick={closeMenu} />}
      <div className="navbar-container">
        <a href="/home" className="navbar-logo-wrapper" onClick={closeMenu} aria-label="ISAAC home">
          <img src="/landing/isaac.webp" alt="" />
          <span>Indian Synergy of<br />Astronomy &amp;<br />Astrophysics Clubs</span>
        </a>
        <button ref={menuButton} type="button" className="navbar-hamburger"
          onClick={() => { setMenuOpen(!menuOpen); setExpanded(null) }}
          aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-controls="main-links">
          <span /><span /><span />
        </button>
        <div id="main-links" className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <div className="navbar-links-main" ref={mainLinks}>
            {links.map(([path, label]) => (
              <a key={path} href={path} className="navbar-link" onClick={closeMenu}
                aria-current={path === currentPath ? 'page' : undefined}>{label}</a>
            ))}
          </div>
          {isLoggedIn ? (() => {
            const isClubAdmin = role === 'Club Admin'
            const clubUsername = localStorage.getItem('isaac_username') || ''
            const isClubDashboard = isClubAdmin && (currentPath === '/dashboard' || (currentPath.startsWith('/club/') && (currentSearch || window.location.search).includes('dashboard=true')))
            const isGenericDashboard = currentPath === '/dashboard'
            const isOnAnyDashboard = isClubDashboard || isGenericDashboard

            if (isClubDashboard) {
              return (
                <div className="navbar-item-with-dropdown" onBlur={e => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(null)
                }}>
                  <button type="button" className="navbar-link navbar-dropdown-trigger"
                    aria-expanded={expanded === 'settings'} aria-controls="settings-links"
                    onClick={() => setExpanded(expanded === 'settings' ? null : 'settings')}>
                    Settings
                  </button>
                  <div id="settings-links" className="navbar-dropdown-menu" hidden={expanded !== 'settings'}>
                    <a 
                      href="#edit-profile" 
                      className="dropdown-item" 
                      onClick={(e) => { e.preventDefault(); handleSettingsAction('edit-profile'); }}
                    >
                      Edit Profile
                    </a>
                    <a 
                      href="#view-settings" 
                      className="dropdown-item" 
                      onClick={(e) => { e.preventDefault(); handleSettingsAction('view-settings'); }}
                    >
                      View Settings
                    </a>
                    <a 
                      href="#logout" 
                      className="dropdown-item logout-btn" 
                      onClick={(e) => { e.preventDefault(); handleSettingsAction('logout'); }}
                    >
                      Logout
                    </a>
                  </div>
                </div>
              )
            }

            if (!isOnAnyDashboard) {
              return (
                <a 
                  href={isClubAdmin && clubUsername ? `/club/${clubUsername}?dashboard=true` : '/dashboard'} 
                  className="navbar-link navbar-login-link dashboard-link" 
                  onClick={closeMenu}
                >
                  Dashboard
                </a>
              )
            }

            return null
          })() : (
            <SpecularButton
              href="/login"
              className="navbar-link navbar-login-link navbar-login-specular"
              size="sm"
              radius={40}
              tint="#0b0c12"
              tintOpacity={0.38}
              blur={10}
              textColor="#fffaf0"
              lineColor="#ffdc99"
              baseColor="#6f6658"
              intensity={1.1}
              idleIntensity={0.4}
              shineSize={12}
              shineFade={34}
              thickness={1.2}
              glow={1}
              followMouse
              proximity={220}
              onClick={closeMenu}
            >
              Sign in
            </SpecularButton>
          )}
        </div>
      </div>
    </nav>
  )
}
