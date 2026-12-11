import { useEffect, useState } from 'react'
import { Mail, MapPin, Phone, Printer } from 'lucide-react'
import SEO from '../components/SEO'
import RevealOnScroll from '../components/RevealOnScroll'
import { sitePrivacyPolicy } from '../data/sitePrivacyPolicy'
import './PrivacyPolicy.css'

function linkParts(text) {
  return text.split(/([\w.+-]+@[\w.-]+\.[a-z]{2,}|\+\d[\d\s()-]{6,}\d)/g)
}

const CHANNEL_ICONS = {
  email: Mail,
  phone: Phone,
  fax: Printer,
}

function RichText({ text }) {
  const parts = linkParts(text).filter((part) => part != null && part !== '')

  return parts.map((part, index) => {
    if (part.includes('@')) {
      return (
        <a key={index} href={`mailto:${part}`}>
          {part}
        </a>
      )
    }
    if (part.trim().startsWith('+')) {
      return (
        <a key={index} href={`tel:${part.replace(/[^\d+]/g, '')}`}>
          {part}
        </a>
      )
    }
    return <span key={index}>{part}</span>
  })
}

function channelHref(channel) {
  if (channel.type === 'email') return `mailto:${channel.value}`
  if (channel.type === 'phone') return `tel:${channel.value.replace(/[^\d+]/g, '')}`
  return undefined
}

function PrivacyPolicy() {
  const { heroTitle, heroSubtitle, facts, sections } = sitePrivacyPolicy
  const [activeId, setActiveId] = useState(sections[0].id)

  useEffect(() => {
    const nodes = sections
      .map((section) => document.getElementById(section.id))
      .filter(Boolean)
    if (!nodes.length) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActiveId(visible[0].target.id)
      },
      { rootMargin: '-28% 0px -58% 0px', threshold: 0 },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [sections])

  function jumpTo(id) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(id)?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    })
    setActiveId(id)
  }

  return (
    <>
      <SEO
        title="Privacy Policy - Honeywell Travel"
        description="How Honeywell Travel Ltd handles personal information, the legal bases we rely on, and how to exercise your privacy rights."
        keywords="Honeywell Travel privacy policy, GDPR Cyprus, personal data travel agency"
        url="https://www.honeywelltravel.com.cy/privacy"
      />
      <div className="privacy-page">
        <section className="privacy-hero">
          <div className="privacy-hero-content">
            <p className="privacy-kicker">Honeywell Travel Ltd</p>
            <h1>{heroTitle}</h1>
            <p className="privacy-hero-subtitle">{heroSubtitle}</p>
          </div>
        </section>

        <div className="privacy-shell">
          <ul className="privacy-facts">
            {facts.map((fact) => (
              <li key={fact.label}>
                <span>{fact.label}</span>
                <strong>{fact.value}</strong>
              </li>
            ))}
          </ul>

          <div className="privacy-layout">
          <nav className="privacy-toc" aria-label="Privacy policy sections">
            <p className="privacy-toc-label">On this page</p>
            <ol>
              {sections.map((section, index) => (
                <li key={section.id}>
                  <button
                    type="button"
                    className={section.id === activeId ? 'is-active' : undefined}
                    onClick={() => jumpTo(section.id)}
                  >
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    {section.nav}
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <div className="privacy-main">
            {sections.map((section, sectionIndex) => (
              <RevealOnScroll key={section.id} delay={Math.min(sectionIndex, 4) * 60}>
                <section id={section.id} className="privacy-section">
                  <header className="privacy-section-head">
                    <span className="privacy-index">
                      {String(sectionIndex + 1).padStart(2, '0')}
                    </span>
                    <h2>{section.title}</h2>
                  </header>

                  <div className={section.layout === 'grid' ? 'privacy-grid' : 'privacy-blocks'}>
                    {section.blocks.map((block) => (
                      <article key={block.title || block.paragraphs[0]} className="privacy-block">
                        {block.title ? <h3>{block.title}</h3> : null}
                        {block.paragraphs.map((paragraph) => (
                          <p key={paragraph}>
                            <RichText text={paragraph} />
                          </p>
                        ))}
                      </article>
                    ))}
                  </div>

                  {section.channels ? (
                    <div className="privacy-channels">
                      {section.channels.map((channel) => {
                        const Icon = CHANNEL_ICONS[channel.type] || Mail
                        const href = channelHref(channel)
                        const Tag = href ? 'a' : 'div'
                        return (
                          <Tag
                            key={channel.label}
                            className="privacy-channel"
                            href={href}
                          >
                            <span className="privacy-channel-icon" aria-hidden="true">
                              <Icon size={16} strokeWidth={1.75} />
                            </span>
                            <span>
                              <span className="privacy-channel-label">{channel.label}</span>
                              <span className="privacy-channel-value">{channel.value}</span>
                            </span>
                          </Tag>
                        )
                      })}
                    </div>
                  ) : null}

                  {section.address ? (
                    <div className="privacy-address">
                      <span className="privacy-address-icon" aria-hidden="true">
                        <MapPin size={18} strokeWidth={1.75} />
                      </span>
                      <div>
                        <h3>{section.addressTitle}</h3>
                        <address>
                          {section.address.map((line) => (
                            <span key={line}>{line}</span>
                          ))}
                        </address>
                      </div>
                    </div>
                  ) : null}

                  {section.updates ? (
                    <div className="privacy-updates">
                      <h3>{section.updatesTitle}</h3>
                      {section.updates.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                  ) : null}
                </section>
              </RevealOnScroll>
            ))}
          </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default PrivacyPolicy
