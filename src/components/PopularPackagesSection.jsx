import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getPackagesByCategory, getVisiblePackages } from '../data/packages'
import { loadMergedPackages } from '../lib/packagesCatalog'
import { categoryToSlug, getCategoryLabel, packageBelongsToCategory } from '../utils/categoryI18n'
import { getPackageLeadPrice } from '../utils/packageLeadPrice'
import { mapPackagesToModalCards } from '../utils/modalCardFromPackage'
import { packageCardImageUrl } from '../utils/packageCardImage'
import ModalCards from './ModalCards'
import './PopularPackagesSection.css'

/** Preferred homepage tabs — only categories with visible packages are shown. */
const PREFERRED_POPULAR_CATEGORIES = [
  'Christmas',
  'Christmas Markets',
  'Autumn Packages',
  'Music & Sports',
]

const PRIORITY_IMAGE_COUNT = 6
const preloadedImageUrls = new Set()

function getLeadPrice(pkg) {
  const price = getPackageLeadPrice(pkg)
  return price > 0 ? price : Number.MAX_SAFE_INTEGER
}

function getSortedCategoryPackages(category) {
  return getPackagesByCategory(category)
    .slice()
    .sort((a, b) => getLeadPrice(a) - getLeadPrice(b))
}

function getAvailablePopularCategories() {
  return PREFERRED_POPULAR_CATEGORIES.filter(
    (category) => getSortedCategoryPackages(category).length > 0
  )
}

function preloadPackageImages(packages, limit = PRIORITY_IMAGE_COUNT) {
  if (typeof window === 'undefined' || !Array.isArray(packages)) return

  packages.slice(0, limit).forEach((pkg) => {
    const url = packageCardImageUrl(pkg)
    if (!url || preloadedImageUrls.has(url)) return
    preloadedImageUrls.add(url)

    const img = new Image()
    img.decoding = 'async'
    img.src = url
  })
}

const availablePopularCategories = getAvailablePopularCategories()
const defaultPopularCategory = availablePopularCategories[0] || PREFERRED_POPULAR_CATEGORIES[0]

// Start downloading default category card images during module load (while preloader runs).
if (defaultPopularCategory) {
  preloadPackageImages(getSortedCategoryPackages(defaultPopularCategory))
}

function PopularPackagesSection() {
  const { t, i18n } = useTranslation()
  const trackRef = useRef(null)
  const [catalog, setCatalog] = useState(() => getVisiblePackages())
  const popularCategories = useMemo(
    () =>
      PREFERRED_POPULAR_CATEGORIES.filter((category) =>
        catalog.some((pkg) => packageBelongsToCategory(pkg, category))
      ),
    [catalog]
  )
  const [selectedCategory, setSelectedCategory] = useState(
    () => popularCategories[0] || defaultPopularCategory
  )

  useEffect(() => {
    let cancelled = false
    loadMergedPackages().then((list) => {
      if (!cancelled) setCatalog(list)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!popularCategories.includes(selectedCategory) && popularCategories[0]) {
      setSelectedCategory(popularCategories[0])
    }
  }, [popularCategories, selectedCategory])

  const packagesForCategory = useMemo(
    () =>
      catalog
        .filter((pkg) => packageBelongsToCategory(pkg, selectedCategory))
        .slice()
        .sort((a, b) => getLeadPrice(a) - getLeadPrice(b)),
    [catalog, selectedCategory]
  )

  const modalCards = useMemo(
    () => mapPackagesToModalCards(packagesForCategory, i18n),
    [packagesForCategory, i18n.language]
  )

  useEffect(() => {
    preloadPackageImages(packagesForCategory)
  }, [packagesForCategory])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    track.scrollTo({ left: 0, behavior: 'auto' })
  }, [selectedCategory])

  const selectCategory = (category) => {
    setSelectedCategory(category)
  }

  const scrollByCard = useCallback((direction = 1) => {
    const track = trackRef.current
    if (!track) return
    const card = track.querySelector('.modal-card')
    if (!card) return

    const styles = getComputedStyle(track)
    const gap =
      Number.parseFloat(styles.columnGap || styles.gap) ||
      Number.parseFloat(getComputedStyle(track.querySelector('.modal-cards-grid') || track).gap) ||
      24
    const step = card.offsetWidth + gap
    const maxScroll = track.scrollWidth - track.clientWidth

    if (direction > 0 && track.scrollLeft >= maxScroll - 4) {
      track.scrollTo({ left: 0, behavior: 'smooth' })
      return
    }

    if (direction < 0 && track.scrollLeft <= 4) {
      track.scrollTo({ left: maxScroll, behavior: 'smooth' })
      return
    }

    track.scrollBy({ left: direction * step, behavior: 'smooth' })
  }, [])

  if (popularCategories.length === 0) {
    return null
  }

  return (
    <section className="popular-packages-section" aria-label={t('home.popularPackages')}>
      <div className="popular-packages-container">
        <div className="popular-packages-toolbar">
          <div className="popular-category-chips" role="tablist" aria-label={t('home.popularCategoryTabs')}>
            {popularCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`popular-category-chip${selectedCategory === cat ? ' active' : ''}`}
                onClick={() => selectCategory(cat)}
                role="tab"
                aria-selected={selectedCategory === cat}
              >
                {getCategoryLabel(cat, t)}
              </button>
            ))}
          </div>

          {packagesForCategory.length > 1 ? (
            <div className="popular-packages-nav" aria-label={t('home.browsePopularPackages')}>
              <button
                type="button"
                className="popular-packages-nav__btn"
                onClick={() => scrollByCard(-1)}
                aria-label={t('home.prevPackages')}
              >
                ←
              </button>
              <button
                type="button"
                className="popular-packages-nav__btn"
                onClick={() => scrollByCard(1)}
                aria-label={t('home.nextPackages')}
              >
                →
              </button>
            </div>
          ) : null}
        </div>

        {packagesForCategory.length === 0 ? (
          <p className="popular-packages-empty">{t('search.noPackages')}</p>
        ) : (
          <div className="popular-packages-scroll-shell">
            <div className="popular-packages-fade popular-packages-fade--left" aria-hidden="true" />
            <div className="popular-packages-fade popular-packages-fade--right" aria-hidden="true" />
            <div ref={trackRef} className="popular-packages-track">
              <ModalCards
                cards={modalCards}
                className="popular-packages-modal-cards"
                animationSpeed="none"
                showCloseButton={false}
                priorityImageCount={PRIORITY_IMAGE_COUNT}
              />
            </div>
          </div>
        )}

        <div className="popular-packages-actions">
          <Link to={`/tour-category/${categoryToSlug(selectedCategory)}/`} className="popular-packages-link">
            {t('search.viewAllCategory', { category: getCategoryLabel(selectedCategory, t) })}
          </Link>
          <Link to="/packages" className="popular-packages-link secondary">
            {t('search.browseAll')}
          </Link>
        </div>
      </div>
    </section>
  )
}

export default PopularPackagesSection
