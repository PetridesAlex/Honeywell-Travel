import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher'
import FavoritesTrigger from './FavoritesTrigger'
import { isSportsTicketsPublicEnabled } from '../utils/sportsTicketsAccess'
import './Header.css'

const ESIM_AFFILIATE_URL =
  'https://globaladvancedcomm.myshopify.com?sca_ref=11515440.g6jdihq0ttYGdlkB'

function HeaderUtilityControls() {
  const { t } = useTranslation()

  return (
    <>
      <FavoritesTrigger />
      <a
        href={ESIM_AFFILIATE_URL}
        className="tagline-esim-link"
        target="_blank"
        rel="noopener noreferrer sponsored"
        aria-label={t('header.esimAria')}
      >
        <span className="tagline-esim-link__icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <rect x="5" y="2" width="14" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M9 7h6M9 11h6M9 15h4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="16.5" cy="16.5" r="2.5" fill="currentColor" opacity="0.9" />
          </svg>
        </span>
        <span className="tagline-esim-link__copy">
          <span className="tagline-esim-link__label">{t('header.esimLabel')}</span>
          <span className="tagline-esim-link__hint">{t('header.esimHint')}</span>
        </span>
      </a>
      <LanguageSwitcher />
    </>
  )
}

import FavoritesPanel from './FavoritesPanel'
import { getHoneymoonLabel } from '../utils/categoryI18n'

const TRAVEL_QUOTE_INTERVAL_MS = 5500
const TRAVEL_QUOTE_FADE_MS = 450

function HeaderTravelQuote() {
  const { t, i18n } = useTranslation()
  const quotes = t('header.travelQuotes', { returnObjects: true })
  const quoteList = Array.isArray(quotes) ? quotes.filter(Boolean) : []
  const [quoteIndex, setQuoteIndex] = useState(0)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (quoteList.length <= 1) return undefined

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return undefined

    const intervalId = window.setInterval(() => {
      setIsVisible(false)
      window.setTimeout(() => {
        setQuoteIndex((prev) => (prev + 1) % quoteList.length)
        setIsVisible(true)
      }, TRAVEL_QUOTE_FADE_MS)
    }, TRAVEL_QUOTE_INTERVAL_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [quoteList.length, i18n.language])

  useEffect(() => {
    setQuoteIndex(0)
    setIsVisible(true)
  }, [i18n.language])

  if (quoteList.length === 0) return null

  return (
    <div className="header-travel-quote" aria-live="polite" aria-atomic="true">
      <div className="header-travel-quote__inner">
        <span className="header-travel-quote__icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5Z"
              fill="currentColor"
            />
          </svg>
        </span>
        <div className="header-travel-quote__copy">
          <span className="header-travel-quote__eyebrow">{t('header.travelQuoteEyebrow')}</span>
          <p className={`header-travel-quote__text${isVisible ? ' is-visible' : ''}`}>
            {quoteList[quoteIndex]}
          </p>
        </div>
      </div>
    </div>
  )
}

function Header() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const sportsTicketsEnabled = isSportsTicketsPublicEnabled()
  const [activeDropdown, setActiveDropdown] = useState(null) // desktop dropdowns
  const [closeTimeout, setCloseTimeout] = useState(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [activeMobileDropdown, setActiveMobileDropdown] = useState(null)
  const [mobileMenuTop, setMobileMenuTop] = useState(103)
  const headerRef = useRef(null)
  const mobileMenuBodyRef = useRef(null)

  const honeymoonTypes = [
    'Honeymoon Trips',
    'Honeymoon Calendar',
    'Gift Voucher'
  ]

  const handleDropdownEnter = (type) => {
    if (closeTimeout) {
      clearTimeout(closeTimeout)
      setCloseTimeout(null)
    }
    setActiveDropdown(type)
  }

  const handleDropdownLeave = () => {
    const timeout = setTimeout(() => {
      setActiveDropdown(null)
    }, 200) // 200ms delay before closing
    setCloseTimeout(timeout)
  }

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
    setActiveMobileDropdown(null)
  }

  /**
   * Mobile menu is portaled and unmounted on close. Closing inside a Link's
   * onClick can cancel React Router navigation on touch devices. Navigate
   * explicitly first, then close the menu.
   */
  const handleMobileNavClick = (to) => (event) => {
    event.preventDefault()
    navigate(to)
    closeMobileMenu()
  }

  const toggleMobileDropdown = (type) => {
    setActiveMobileDropdown((prev) => (prev === type ? null : type))
  }

  useLayoutEffect(() => {
    if (!isMobileMenuOpen) return undefined

    window.scrollTo(0, 0)

    const updateMenuTop = () => {
      const header = headerRef.current
      if (!header) return
      const bottom = Math.round(header.getBoundingClientRect().bottom)
      setMobileMenuTop(Math.max(bottom, 0))
    }

    updateMenuTop()
    requestAnimationFrame(updateMenuTop)

    if (mobileMenuBodyRef.current) {
      mobileMenuBodyRef.current.scrollTop = 0
    }

    window.addEventListener('resize', updateMenuTop)
    window.visualViewport?.addEventListener('resize', updateMenuTop)

    return () => {
      window.removeEventListener('resize', updateMenuTop)
      window.visualViewport?.removeEventListener('resize', updateMenuTop)
    }
  }, [isMobileMenuOpen])

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined

    const { overflow: bodyOverflow, paddingRight: bodyPaddingRight } = document.body.style
    const htmlOverflow = document.documentElement.style.overflow
    const scrollbarGap = window.innerWidth - document.documentElement.clientWidth

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    if (scrollbarGap > 0) {
      document.body.style.paddingRight = `${scrollbarGap}px`
    }
    document.documentElement.classList.add('mobile-nav-open')

    return () => {
      document.body.style.overflow = bodyOverflow
      document.body.style.paddingRight = bodyPaddingRight
      document.documentElement.style.overflow = htmlOverflow
      document.documentElement.classList.remove('mobile-nav-open')
    }
  }, [isMobileMenuOpen])

  return (
    <header ref={headerRef} className={`header${isMobileMenuOpen ? ' header--menu-open' : ''}`}>
      <FavoritesPanel />
      <div className="tagline-bar">
        <div className="header-christmas-snow" aria-hidden="true">
          {Array.from({ length: 24 }, (_, index) => (
            <span
              key={`tagline-flake-${index}`}
              className={`header-christmas-flake header-christmas-flake--${(index % 4) + 1}${index % 4 === 0 ? ' header-christmas-flake--spark' : ''}`}
              style={{ '--flake-i': index }}
            />
          ))}
        </div>
        <span className="tagline-brand">
          <svg
            className="tagline-christmas-tree"
            width="22"
            height="26"
            viewBox="0 0 22 26"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="taglineTreeGreen" x1="11" y1="4" x2="11" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#4ADE80" />
                <stop offset="0.45" stopColor="#16A34A" />
                <stop offset="1" stopColor="#14532D" />
              </linearGradient>
              <linearGradient id="taglineTreeStar" x1="11" y1="0" x2="11" y2="5.5" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FEF3C7" />
                <stop offset="1" stopColor="#F59E0B" />
              </linearGradient>
              <filter id="taglineTreeGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="0.7" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d="M11 4.2 L15.8 10.2 H13.9 L17.2 14.4 H14.8 L18.4 19.2 H3.6 L7.2 14.4 H4.8 L8.1 10.2 H6.2 Z"
              fill="url(#taglineTreeGreen)"
              filter="url(#taglineTreeGlow)"
            />
            <path
              d="M11 4.2 L15.8 10.2 H13.9 L17.2 14.4 H14.8 L18.4 19.2 H3.6 L7.2 14.4 H4.8 L8.1 10.2 H6.2 Z"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.5"
            />
            <rect x="9.7" y="19.1" width="2.6" height="3.4" rx="0.4" fill="#92400E" />
            <rect x="9.9" y="19.1" width="0.7" height="3.4" fill="rgba(255,255,255,0.18)" />
            <path
              d="M11 0.4 L11.85 2.2 L13.85 2.45 L12.4 3.8 L12.8 5.75 L11 4.8 L9.2 5.75 L9.6 3.8 L8.15 2.45 L10.15 2.2 Z"
              fill="url(#taglineTreeStar)"
              filter="url(#taglineTreeGlow)"
            />
            <circle cx="8.2" cy="12.1" r="0.85" fill="#F87171" />
            <circle cx="13.6" cy="13.4" r="0.75" fill="#FBBF24" />
            <circle cx="10.1" cy="16.2" r="0.7" fill="#60A5FA" />
            <circle cx="14.4" cy="17.1" r="0.65" fill="#F87171" />
            <circle cx="7.4" cy="17.6" r="0.6" fill="#FBBF24" />
          </svg>
          Honeywell Travel
        </span>
        <span className="tagline-text">#LivetheExperience</span>
        <div className="tagline-right-controls">
          <div className="tagline-utility-controls">
            <HeaderUtilityControls />
          </div>
          <div className="social-icons tagline-social-icons">
            <a
              href="https://www.facebook.com/honeywelltravel"
              className="social-icon social-icon--facebook"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </a>
            <a
              href="https://www.instagram.com/honeywell_travel/"
              className="social-icon social-icon--instagram"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
              </svg>
            </a>
          </div>
        </div>
      </div>
      <div className="header-container">
        <div className="header-top-row">
          <Link to="/" className="logo">
            <img
              src="/images/icons/honeywell-travel-logo.webp"
              alt="Honeywell Travel Logo"
              className="logo-image"
            />
          </Link>

          <HeaderTravelQuote />

          <div className="header-cta-group">
            <Link
              to="/build-your-trip"
              className="header-build-trip"
              onClick={() => {
                window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
              }}
            >
              <span className="header-build-trip-text">{t('header.buildYourTrip')}</span>
              <span className="header-build-trip-icon">→</span>
            </Link>

            <Link
              to="/flight-tickets/"
              className="header-flight-tickets"
              onClick={() => {
                window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
              }}
            >
              <span className="header-flight-tickets-icon" aria-hidden>✈</span>
              <span className="header-flight-tickets-text">{t('header.flightTickets')}</span>
            </Link>

            {sportsTicketsEnabled ? (
              <Link
                to="/sports-tickets"
                className="header-flight-tickets"
                onClick={() => {
                  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
                }}
              >
                <span className="header-flight-tickets-icon" aria-hidden>🎟</span>
                <span className="header-flight-tickets-text">{t('header.sportsTickets')}</span>
              </Link>
            ) : (
              <span
                className="header-flight-tickets header-flight-tickets--soon"
                aria-disabled="true"
                title={t('header.sportsTicketsMaintenanceTitle')}
              >
                <span className="header-flight-tickets-icon" aria-hidden>🎟</span>
                <span className="header-flight-tickets-text">{t('header.sportsTickets')}</span>
                <span className="header-flight-tickets-soon">{t('header.sportsTicketsSoon')}</span>
              </span>
            )}

            <Link
              to="/cruises/"
              className="header-cruises-cta"
              onClick={() => {
                window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
              }}
            >
              <span className="header-cruises-cta-icon" aria-hidden>🚢</span>
              <span className="header-cruises-cta-text">{t('header.cruises')}</span>
            </Link>
          </div>

          <div className="header-mobile-actions">
            <div className="header-utility-controls">
              <HeaderUtilityControls />
            </div>

            <button
              className={`mobile-menu-btn ${isMobileMenuOpen ? 'is-open' : ''}`}
              onClick={() => {
                setIsMobileMenuOpen((prev) => !prev)
                setActiveMobileDropdown(null)
              }}
              aria-label={isMobileMenuOpen ? t('header.closeMenu') : t('header.openMenu')}
              aria-expanded={isMobileMenuOpen}
            >
              <span className="hamburger-icon" aria-hidden="true">
                <span className="hamburger-line hamburger-line--top" />
                <span className="hamburger-line hamburger-line--middle" />
                <span className="hamburger-line hamburger-line--bottom" />
              </span>
            </button>
          </div>
        </div>

        <nav className="nav" aria-label="Main navigation">
          <Link to="/ourworld/" className="nav-link">{t('header.ourWorld')}</Link>
          <Link to="/travel-packages" className="nav-link nav-link-packages">
            <span className="nav-link-packages-icon" aria-hidden="true">✦</span>
            <span className="nav-link-packages-text">{t('header.travelPackages')}</span>
          </Link>

          <div 
            className="nav-dropdown"
            onMouseEnter={() => handleDropdownEnter('honeymoon')}
            onMouseLeave={handleDropdownLeave}
          >
            <span className="nav-link dropdown-trigger">
              {t('header.honeymoon')}
              <span className="dropdown-arrow">▼</span>
            </span>
            {activeDropdown === 'honeymoon' && (
              <div className="dropdown-menu" onMouseEnter={() => handleDropdownEnter('honeymoon')} onMouseLeave={handleDropdownLeave}>
                <div className="dropdown-arrow-top"></div>
                {honeymoonTypes.map((item, index) => (
                  <Link 
                    key={index} 
                    to={
                      item === 'Gift Voucher'
                        ? '/gift-vouchers'
                        : item === 'Honeymoon Calendar'
                          ? '/honeymoon-calendar'
                          : `/${item.toLowerCase().replace(/\s+/g, '-')}`
                    } 
                    className="dropdown-item"
                  >
                    <span className="dropdown-item-icon">→</span>
                    {getHoneymoonLabel(item, t)}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/our-services/" className="nav-link nav-link-corporate">
            <span className="nav-link-corporate-icon" aria-hidden>▸</span>
            {t('header.corporate')}
            <span className="nav-link-corporate-badge" aria-hidden>B2B</span>
          </Link>
          <Link to="/dmc-cyprus" className="nav-link">{t('header.dmcServices')}</Link>
          
          <div 
            className="nav-dropdown"
            onMouseEnter={() => handleDropdownEnter('services')}
            onMouseLeave={handleDropdownLeave}
          >
            <span className="nav-link dropdown-trigger">
              {t('header.services')}
              <span className="dropdown-arrow">▼</span>
            </span>
            {activeDropdown === 'services' && (
              <div className="dropdown-menu" onMouseEnter={() => handleDropdownEnter('services')} onMouseLeave={handleDropdownLeave}>
                <div className="dropdown-arrow-top"></div>
                <a
                  href="https://summerautos.com/"
                  className="dropdown-item"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="dropdown-item-icon">→</span>
                  {t('header.carHire')}
                </a>
                <a 
                  href="https://www.icontract.gr/whitelabelcy/el/index.aspx" 
                  className="dropdown-item" 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  <span className="dropdown-item-icon">→</span>
                  {t('header.insurance')}
                </a>
                <Link
                  to="/terms-and-conditions/"
                  className="dropdown-item"
                  onClick={() => {
                    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
                    if (document.documentElement) document.documentElement.scrollTop = 0
                    if (document.body) document.body.scrollTop = 0
                    setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }), 0)
                  }}
                >
                  <span className="dropdown-item-icon">→</span>
                  {t('header.termsAndConditions')}
                </Link>
              </div>
            )}
          </div>

          <Link
            to="/black-friday-cruises"
            className="nav-link nav-link-black-friday"
            onClick={() => {
              window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
            }}
          >
            <span className="nav-link-black-friday-dot" aria-hidden="true" />
            <span className="nav-link-black-friday-text">{t('header.blackFriday')}</span>
          </Link>

          <div
            className="nav-dropdown nav-dropdown-right"
            onMouseEnter={() => handleDropdownEnter('inspiration')}
            onMouseLeave={handleDropdownLeave}
          >
            <span className="nav-link dropdown-trigger">
              {t('header.inspiration')}
              <span className="dropdown-arrow">▼</span>
            </span>
            {activeDropdown === 'inspiration' && (
              <div
                className="dropdown-menu"
                onMouseEnter={() => handleDropdownEnter('inspiration')}
                onMouseLeave={handleDropdownLeave}
              >
                <div className="dropdown-arrow-top"></div>
                <Link
                  to="/honeywell-travel-gallery/"
                  className="dropdown-item"
                  onClick={() => {
                    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
                    if (document.documentElement) document.documentElement.scrollTop = 0
                    if (document.body) document.body.scrollTop = 0
                    setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }), 0)
                  }}
                >
                  <span className="dropdown-item-icon">→</span>
                  {t('header.gallery')}
                </Link>
                <Link
                  to="/our-blog/"
                  className="dropdown-item"
                  onClick={() => {
                    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
                    if (document.documentElement) document.documentElement.scrollTop = 0
                    if (document.body) document.body.scrollTop = 0
                    setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }), 0)
                  }}
                >
                  <span className="dropdown-item-icon">→</span>
                  {t('header.blog')}
                </Link>
              </div>
            )}
          </div>

          <Link to="/contact/" className="nav-link">{t('header.contact')}</Link>
        </nav>
      </div>

      {isMobileMenuOpen &&
        createPortal(
          <div
            className="mobile-menu-layer"
            style={{ '--mobile-menu-top': `${mobileMenuTop}px` }}
            role="presentation"
          >
            <button
              type="button"
              className="mobile-menu-backdrop"
              aria-label={t('header.closeMenu')}
              onClick={closeMobileMenu}
            />
            <div
              className="mobile-menu-layer__panel"
              role="navigation"
              aria-label="Mobile menu"
            >
              <div className="mobile-menu__body" ref={mobileMenuBodyRef}>
                <Link to="/build-your-trip" className="mobile-link mobile-build-trip" onClick={handleMobileNavClick('/build-your-trip')}>
                  <span>{t('header.buildYourTrip')}</span>
                  <span className="mobile-build-trip-icon">→</span>
                </Link>
                <Link to="/flight-tickets/" className="mobile-link mobile-flight-tickets" onClick={handleMobileNavClick('/flight-tickets/')}>
                  <span className="mobile-flight-tickets-icon" aria-hidden>✈</span>
                  <span>{t('header.flightTickets')}</span>
                  <span className="mobile-flight-tickets-arrow">→</span>
                </Link>
                {sportsTicketsEnabled ? (
                  <Link to="/sports-tickets" className="mobile-link mobile-flight-tickets" onClick={handleMobileNavClick('/sports-tickets')}>
                    <span className="mobile-flight-tickets-icon" aria-hidden>🎟</span>
                    <span>{t('header.sportsTickets')}</span>
                    <span className="mobile-flight-tickets-arrow">→</span>
                  </Link>
                ) : (
                  <span
                    className="mobile-link mobile-flight-tickets mobile-flight-tickets--soon"
                    aria-disabled="true"
                    title={t('header.sportsTicketsMaintenanceTitle')}
                  >
                    <span className="mobile-flight-tickets-icon" aria-hidden>🎟</span>
                    <span>{t('header.sportsTickets')}</span>
                    <span className="mobile-flight-tickets-soon">{t('header.sportsTicketsSoon')}</span>
                  </span>
                )}
                <Link to="/cruises/" className="mobile-link mobile-cruises-cta" onClick={handleMobileNavClick('/cruises/')}>
                  <span className="mobile-cruises-cta-icon" aria-hidden>🚢</span>
                  <span>{t('header.cruises')}</span>
                  <span className="mobile-cruises-cta-arrow">→</span>
                </Link>
                <Link to="/ourworld/" className="mobile-link" onClick={handleMobileNavClick('/ourworld/')}>{t('header.ourWorld')}</Link>
                <Link
                  to="/travel-packages"
                  className="mobile-link mobile-link-packages"
                  onClick={handleMobileNavClick('/travel-packages')}
                >
                  <span className="mobile-link-packages-icon" aria-hidden="true">✦</span>
                  <span>{t('header.travelPackages')}</span>
                  <span className="mobile-link-packages-arrow" aria-hidden="true">→</span>
                </Link>

                <div className="mobile-dropdown">
                  <button
                    className="mobile-link mobile-dropdown-trigger"
                    onClick={() => toggleMobileDropdown('honeymoon')}
                  >
                    {t('header.honeymoon')}
                    <span className="mobile-dropdown-arrow">{activeMobileDropdown === 'honeymoon' ? '▲' : '▼'}</span>
                  </button>
                  {activeMobileDropdown === 'honeymoon' && (
                    <div className="mobile-dropdown-menu">
                      {honeymoonTypes.map((item, index) => {
                        const honeymoonTo =
                          item === 'Gift Voucher'
                            ? '/gift-vouchers'
                            : item === 'Honeymoon Calendar'
                              ? '/honeymoon-calendar'
                              : `/${item.toLowerCase().replace(/\s+/g, '-')}`
                        return (
                          <Link
                            key={index}
                            to={honeymoonTo}
                            className="mobile-dropdown-item"
                            onClick={handleMobileNavClick(honeymoonTo)}
                          >
                            <span className="dropdown-item-icon">→</span>
                            {getHoneymoonLabel(item, t)}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>

                <Link to="/our-services/" className="mobile-link" onClick={handleMobileNavClick('/our-services/')}>{t('header.corporate')}</Link>
                <Link to="/dmc-cyprus" className="mobile-link" onClick={handleMobileNavClick('/dmc-cyprus')}>{t('header.dmcServices')}</Link>
                <Link
                  to="/black-friday-cruises"
                  className="mobile-link mobile-link-black-friday"
                  onClick={handleMobileNavClick('/black-friday-cruises')}
                >
                  <span className="mobile-link-black-friday-dot" aria-hidden="true" />
                  <span>{t('header.blackFriday')}</span>
                  <span className="mobile-link-black-friday-arrow" aria-hidden="true">→</span>
                </Link>
                <a
                  href="https://summerautos.com/"
                  className="mobile-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMobileMenu}
                >
                  {t('header.carHire')}
                </a>
                <Link to="/honeywell-travel-gallery/" className="mobile-link" onClick={handleMobileNavClick('/honeywell-travel-gallery/')}>{t('header.gallery')}</Link>
                <Link to="/our-blog/" className="mobile-link" onClick={handleMobileNavClick('/our-blog/')}>{t('header.blog')}</Link>
                <a
                  href="https://www.icontract.gr/whitelabelcy/el/index.aspx"
                  className="mobile-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMobileMenu}
                >
                  {t('header.insurance')}
                </a>
                <Link to="/terms-and-conditions/" className="mobile-link" onClick={handleMobileNavClick('/terms-and-conditions/')}>
                  {t('header.termsAndConditions')}
                </Link>
                <Link to="/contact/" className="mobile-link" onClick={handleMobileNavClick('/contact/')}>{t('header.contact')}</Link>

                <div className="mobile-social-icons">
                  <a
                    href="https://www.facebook.com/honeywelltravel"
                    className="mobile-link mobile-social-link mobile-social-link--facebook"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('header.facebook')}
                    onClick={closeMobileMenu}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    <span>{t('header.facebook')}</span>
                  </a>
                  <a
                    href="https://www.instagram.com/honeywell_travel/"
                    className="mobile-link mobile-social-link mobile-social-link--instagram"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('header.instagram')}
                    onClick={closeMobileMenu}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                    <span>{t('header.instagram')}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  )
}

export default Header

