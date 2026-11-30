import { useTranslation } from 'react-i18next'
import { getCategoryLabel } from '../utils/categoryI18n'
import TourCategoryPackageRow from './TourCategoryPackageRow'
import './TourPackagesSection.css'

const CATEGORY_ROWS = [
  { slug: 'summer-holidays', category: 'Summer Holidays' },
  { slug: 'good-monday', category: 'Good Monday' },
  { slug: 'spring', category: 'Spring' },
  { slug: 'christmas', category: 'Christmas' },
  { slug: 'christmas-markets', category: 'Christmas Markets' },
  { slug: 'city-escapes', category: 'City Escapes' },
  { slug: 'music-and-sports', category: 'Music & Sports' },
  { slug: 'exotic-packages', category: 'Exotic Packages' },
  { slug: 'autumn-packages', category: 'Autumn Packages' },
]

function TourPackagesSection() {
  const { t } = useTranslation()

  return (
    <section className="tour-packages-section" aria-labelledby="tour-packages-heading">
      <div className="tour-packages-container">
        <header className="section-header">
          <h2 id="tour-packages-heading" className="section-title">
            {t('home.tourPackagesTitle')}
          </h2>
          <p className="section-subtitle">
            {t('home.tourPackagesSubtitle')}
          </p>
        </header>

        <div className="tour-category-rows">
          {CATEGORY_ROWS.map((row) => (
            <TourCategoryPackageRow
              key={row.slug}
              slug={row.slug}
              category={row.category}
              title={getCategoryLabel(row.category, t)}
              description={t(`home.categoryDescriptions.${row.slug}`, { defaultValue: '' })}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default TourPackagesSection
