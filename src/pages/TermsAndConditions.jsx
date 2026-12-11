import { Mail, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import SEO from '../components/SEO'
import RevealOnScroll from '../components/RevealOnScroll'
import { siteTermsAndConditions } from '../data/siteTermsAndConditions'
import { getLocalizedTerms } from '../utils/localizedContent'
import './TermsAndConditions.css'

const CONTACT_RE = /([\w.+-]+@[\w.-]+\.[a-z]{2,})|(\+\d[\d\s()-]{6,}\d)/gi

function contactItems(text) {
  const items = []
  let label = ''
  let last = 0

  for (const match of text.matchAll(CONTACT_RE)) {
    label += text.slice(last, match.index)
    const value = (match[1] || match[2] || '').trim()
    items.push({
      label: label.replace(/[·:|]/g, ' ').replace(/\s+/g, ' ').trim(),
      type: match[1] ? 'email' : 'phone',
      value,
    })
    label = ''
    last = match.index + match[0].length
  }

  return items
}

function TermsParagraph({ text, lead }) {
  const items = contactItems(text)

  if (items.length > 0) {
    return (
      <div className="terms-contact-row">
        {items.map((item) => {
          const href = item.type === 'email'
            ? `mailto:${item.value}`
            : `tel:${item.value.replace(/[^\d+]/g, '')}`
          const Icon = item.type === 'email' ? Mail : Phone
          return (
            <a key={item.value} className="terms-contact-card" href={href}>
              <span className="terms-contact-icon" aria-hidden="true">
                <Icon size={16} strokeWidth={1.75} />
              </span>
              <span className="terms-contact-copy">
                {item.label ? <span className="terms-contact-label">{item.label}</span> : null}
                <span className="terms-contact-value">{item.value}</span>
              </span>
            </a>
          )
        })}
      </div>
    )
  }

  return (
    <p className={lead ? 'terms-paragraph terms-paragraph--lead' : 'terms-paragraph'}>
      {text}
    </p>
  )
}

function TermsAndConditions() {
  const { t, i18n } = useTranslation()
  const { heroTitle, heroSubtitle, lastUpdated, sections } =
    getLocalizedTerms(siteTermsAndConditions, i18n.language) || siteTermsAndConditions.en

  return (
    <>
      <SEO
        title="Terms and Conditions - Honeywell Travel"
        description="Read the terms and conditions for bookings and travel services with Honeywell Travel, Cyprus."
        keywords="Honeywell Travel terms, travel agency terms Cyprus, booking conditions"
      />
      <div className="terms-page">
        <section className="terms-hero">
          <div className="terms-hero-content">
            <p className="terms-hero-kicker">Honeywell Travel</p>
            <h1>{heroTitle}</h1>
            {heroSubtitle ? <p className="terms-hero-subtitle">{heroSubtitle}</p> : null}
            {lastUpdated ? (
              <p className="terms-hero-updated">{t('terms.lastUpdated')}: {lastUpdated}</p>
            ) : null}
          </div>
        </section>

        <div className="terms-container">
          <article className="terms-document">
            {sections.map((section, sectionIndex) => (
              <RevealOnScroll key={section.id} delay={sectionIndex * 90}>
                <section className="terms-section">
                  <header className="terms-section-head">
                    <span className="terms-section-index">
                      {String(sectionIndex + 1).padStart(2, '0')}
                    </span>
                    <h2 className="terms-section-title">{section.title}</h2>
                  </header>
                  <div className="terms-section-body">
                    {section.paragraphs?.map((paragraph, index) => (
                      <TermsParagraph
                        key={index}
                        text={paragraph}
                        lead={index === 0 && contactItems(paragraph).length === 0}
                      />
                    ))}
                    {section.list?.length > 0 ? (
                      <ul className="terms-list">
                        {section.list.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </section>
              </RevealOnScroll>
            ))}
          </article>
        </div>
      </div>
    </>
  )
}

export default TermsAndConditions
