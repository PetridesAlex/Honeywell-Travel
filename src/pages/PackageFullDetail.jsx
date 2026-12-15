import { useParams, Link, useNavigate } from 'react-router-dom'
import { useState, useEffect, useLayoutEffect, useMemo, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Headphones, Mail, MapPin, Phone, Plane, PlaneLanding, PlaneTakeoff, X } from 'lucide-react'
import { getPackageById } from '../data/packages'
import { getMergedPackageById, loadMergedPackages, subscribePackagesCatalogRefresh, applyStaticScheduleOverlay } from '../lib/packagesCatalog'
import { localizePackage } from '../utils/packageTranslations'
import { translatePackageDuration } from '../utils/packageTitleI18n'
import { getPackageLeadPrice } from '../utils/packageLeadPrice'
import {
  getDepartureDates,
  getHotelStayDate,
  getPackageDepartureDates,
  isItineraryStyleHotels,
  parseDateTokenList,
  sortDepartureDateStrings,
} from '../utils/packageDepartureDates'
import HoneypotField from '../components/HoneypotField'
import TurnstileWidget from '../components/TurnstileWidget'
import { FORM_TYPES } from '../lib/formConstants'
import { FORM_ERROR_MESSAGE, formSubmitErrorMessage, submitWebsiteForm } from '../lib/submitWebsiteForm'
import SEO from '../components/SEO'
import FavoriteToggleButton from '../components/FavoriteToggleButton'
import PackageBrochureCard from '../components/PackageBrochureCard'
import '../components/FavoritesTrigger.css'
import './PackageFullDetail.css'

const parseAirportEndpoint = (segment) => {
  const trimmed = String(segment || '').trim()
  if (!trimmed) return {}

  const withTime = trimmed.match(/^(\d{1,2}:\d{2})\s+(.+)$/)
  const body = withTime ? withTime[2] : trimmed
  const time = withTime ? withTime[1] : null

  const codeComma = body.match(/^(.+?)\s*\(([^)]+)\)\s*,\s*(.+)$/)
  if (codeComma) {
    return {
      time,
      airport: codeComma[1].trim(),
      code: codeComma[2].trim(),
      location: codeComma[3].trim(),
    }
  }

  const codeOnly = body.match(/^(.+?)\s*\(([^)]+)\)\s*$/)
  if (codeOnly) {
    return {
      time,
      airport: codeOnly[1].trim(),
      code: codeOnly[2].trim(),
    }
  }

  return { time, airport: body }
}

const parseFlightRoute = (route) => {
  if (!route) return null
  const text = String(route).trim()

  if (text.includes('\n')) {
    const lines = text.split('\n').map((line) => line.trim()).filter(Boolean)
    const toIndex = lines.findIndex((line) => /^to$/i.test(line))
    if (toIndex > 0) {
      const origin = parseAirportEndpoint(lines[0])
      if (lines[1] && toIndex > 1) origin.location = lines[1]

      const destination = parseAirportEndpoint(lines[toIndex + 1] || '')
      if (lines[toIndex + 2]) destination.location = lines[toIndex + 2]

      return { origin, destination }
    }
  }

  if (text.includes('→')) {
    const [left, right] = text.split('→').map((part) => part.trim())
    return {
      origin: parseAirportEndpoint(left),
      destination: parseAirportEndpoint(right),
    }
  }

  return { raw: text }
}

const FlightRouteEndpoint = ({ endpoint, type }) => {
  if (!endpoint?.airport) return null
  const Icon = type === 'destination' ? PlaneLanding : PlaneTakeoff

  return (
    <div className={`flight-route-endpoint flight-route-endpoint--${type}`}>
      <span className="flight-route-endpoint__icon" aria-hidden="true">
        <Icon size={17} strokeWidth={2.1} />
      </span>
      <div className="flight-route-endpoint__body">
        {endpoint.time ? (
          <span className="flight-route-endpoint__time">{endpoint.time}</span>
        ) : null}
        <span className="flight-route-endpoint__airport">{endpoint.airport}</span>
        <div className="flight-route-endpoint__meta">
          {endpoint.code ? (
            <span className="flight-route-endpoint__code">{endpoint.code}</span>
          ) : null}
          {endpoint.location ? (
            <span className="flight-route-endpoint__location">{endpoint.location}</span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

const FlightRouteDisplay = ({ route, isReturn }) => {
  const parsed = parseFlightRoute(route)

  if (!parsed || parsed.raw || !parsed.origin?.airport || !parsed.destination?.airport) {
    return <p className="flight-route-fallback">{parsed?.raw || route}</p>
  }

  return (
    <div className={`flight-route-layout${isReturn ? ' flight-route-layout--return' : ''}`}>
      <FlightRouteEndpoint endpoint={parsed.origin} type="origin" />
      <div className="flight-route-connector" aria-hidden="true">
        <span className="flight-route-connector__line" />
        <span className="flight-route-connector__badge">
          <Plane size={14} strokeWidth={2.25} />
        </span>
        <ArrowRight size={15} strokeWidth={2.25} className="flight-route-connector__arrow" />
        <span className="flight-route-connector__line" />
      </div>
      <FlightRouteEndpoint endpoint={parsed.destination} type="destination" />
    </div>
  )
}

const PackageBackChevron = () => (
  <span className="package-back-nav__icon" aria-hidden="true">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M15 18L9 12l6-6"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
)

// Helper function to format program text with proper paragraphs
const formatProgramText = (text) => {
  if (!text) return []
  // Split by double newlines to create paragraphs
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim())
  return paragraphs.map(p => p.trim())
}

// Helper function to extract title from text
const extractTitle = (text) => {
  if (!text) return null
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim())
  const firstPara = paragraphs[0]?.trim()
  // Check if first paragraph looks like a title (short, contains dashes or colons)
  if (firstPara && firstPara.length < 120 && (firstPara.includes('–') || firstPara.includes('-') || firstPara.includes(':'))) {
    return firstPara
  }
  return null
}

/** Split day copy into prose + bullet segments (• from CMS). */
const ITINERARY_BULLET_SPLIT = /\s*•\s*/

const parseItineraryDescription = (raw) => {
  if (!raw || typeof raw !== 'string') return [{ type: 'prose', text: '' }]
  const trimmed = raw.trim()
  if (!trimmed.includes('•')) {
    return [{ type: 'prose', text: trimmed }]
  }

  const blocks = trimmed.split(/\n\n+/).map((b) => b.trim()).filter(Boolean)
  const segments = []

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter((l) => l.length > 0)
    const proseBuffer = []
    const listBuffer = []

    const flushProse = () => {
      if (proseBuffer.length) {
        segments.push({ type: 'prose', text: proseBuffer.join('\n') })
        proseBuffer.length = 0
      }
    }
    const flushList = () => {
      if (listBuffer.length) {
        segments.push({ type: 'list', items: [...listBuffer] })
        listBuffer.length = 0
      }
    }

    for (const line of lines) {
      const bulletOnly = /^•\s*(.+)$/.exec(line)
      if (bulletOnly) {
        flushProse()
        listBuffer.push(bulletOnly[1])
        continue
      }
      if (line.includes('•')) {
        const parts = line.split(ITINERARY_BULLET_SPLIT).map((p) => p.trim()).filter(Boolean)
        if (parts.length <= 1) {
          proseBuffer.push(line)
          continue
        }
        flushList()
        proseBuffer.push(parts[0])
        flushProse()
        listBuffer.push(...parts.slice(1))
        continue
      }
      flushList()
      proseBuffer.push(line)
    }
    flushProse()
    flushList()
  }

  return segments.length ? segments : [{ type: 'prose', text: trimmed }]
}

const ItineraryDescription = ({ text }) => {
  const segments = parseItineraryDescription(text)
  return (
    <div className="itinerary-description">
      {segments.map((seg, idx) =>
        seg.type === 'prose' ? (
          <p
            key={`p-${idx}`}
            className="itinerary-description__prose"
            style={seg.text.includes('\n') ? { whiteSpace: 'pre-line' } : undefined}
          >
            {seg.text}
          </p>
        ) : (
          <ul key={`ul-${idx}`} className="itinerary-bullet-list">
            {seg.items.map((item, j) => (
              <li key={j} className="itinerary-bullet-item">
                <span className="itinerary-bullet-marker" aria-hidden="true" />
                <span className="itinerary-bullet-text">{item}</span>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}

const ItineraryDayItem = ({ dayLabel, title, description, image }) => {
  const [open, setOpen] = useState(false)
  const reactId = useId()
  const panelId = `itinerary-panel-${reactId.replace(/:/g, '')}`

  return (
    <li className={`itinerary-item ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="itinerary-header"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="itinerary-day">{dayLabel}</span>
        <span className="itinerary-title">{title}</span>
        <span className={`itinerary-chevron ${open ? 'is-open' : ''}`} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 8L10 13L15 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      <div
        id={panelId}
        className={`itinerary-panel ${open ? 'is-open' : ''}`}
        role="region"
        aria-hidden={!open}
      >
        <div className="itinerary-panel__inner">
          <ItineraryDescription text={description} />
          {image ? (
            <div
              className="itinerary-image"
              style={{ backgroundImage: `url(${image})` }}
            >
              <div className="itinerary-image-overlay" />
            </div>
          ) : null}
        </div>
      </div>
    </li>
  )
}

/** Short lines in program copy that act like subheads (e.g. Rhodes “Αξίζει να δείτε…”) — not full body paragraphs */
const isProgramInlineHeading = (raw) => {
  const t = raw.trim()
  if (!t || t.startsWith('•') || t.startsWith('–') || t.startsWith('-')) return false
  if (t.length > 125) return false
  const words = t.split(/\s+/).filter(Boolean)
  if (words.length < 2 || words.length > 14) return false
  const colonIdx = t.indexOf(':')
  if (colonIdx !== -1 && t.slice(colonIdx + 1).trim().length > 28) return false
  if (/\.\s+[Α-ΩA-ZΆΈΉΊΌΎΏ]/.test(t)) return false
  const letters = t.replace(/[^a-zA-ZΑ-Ωα-ωάέήίόύώΆΈΉΊΌΎΏ]/g, '')
  if (letters.length >= 8) {
    const upper = t.replace(/[^A-ZΑ-ΩΆΈΉΊΌΎΏ]/g, '')
    if (upper.length / letters.length >= 0.72) return true
  }
  if (words.length <= 12 && !/\.\s/.test(t)) return true
  return false
}

const programParagraphClass = (text) =>
  isProgramInlineHeading(text) ? 'section-text program-text-subheading' : 'section-text'

const isProgramIntroTitle = (raw) => {
  const t = raw.trim()
  if (!t || t.length > 90 || t.includes('€') || t.includes('|')) return false
  if (/^(Ημερομηνίες|Διάρκεια|Ομάδα|Δίκλινο|Μονόκλινο|Τιμή)/i.test(t)) return false
  return /πρόγραμμα/i.test(t) || (t.length < 80 && (t.includes('–') || t.includes('-')))
}

const isProgramIntroMetaLine = (raw) =>
  /^(Ημερομηνίες|Διάρκεια|Ομάδα|Δίκλινο|Μονόκλινο)/i.test(raw.trim())

const programIntroParagraphClass = (text) => {
  const t = text.trim()
  if (t === 'Τιμές' || isProgramInlineHeading(t)) return 'program-text-subheading'
  if (isProgramIntroMetaLine(t)) return 'program-intro-meta'
  return 'section-text'
}

const formatProgramNoteAmount = (amount) =>
  `€${Number(amount).toLocaleString('de-DE')}`

const PROGRAM_NOTE_DISCLAIMER_SPLIT = /(?=\b(?:Οι τιμές|Prices?\s+listed|Prices?\s+are|The prices)\b)/i
const PROGRAM_NOTE_FACT_SPLIT = /\s*[·•]\s*/
const PROGRAM_NOTE_AVAILABILITY =
  /^(Διαθέσιμο σε ζήτηση|Available on request|On request)\.?$/i
const PROGRAM_NOTE_HOTEL_HEADER =
  /^(ΞΕΝΟΔΟΧΕΙΑ\s*ΔΙΑΜΟΝΗΣ|Hotels?(?:\s+of\s+stay)?|Accommodation)\s*:?\s*$/i
const PROGRAM_NOTE_HOTEL_LINE =
  /^([A-ZΑ-ΩΆ-Ώ][A-ZΑ-ΩΆ-Ώ\s.'-]{1,40}?)\s*[-–—]\s*(.+?)(?:\s+(\d+\s*\*))?\s*$/
const PROGRAM_NOTE_NIGHTS_ONLY =
  /^((?:[A-Za-zΑ-Ωα-ωΆ-ώ][A-Za-zΑ-Ωα-ωΆ-ώ\s.'-]{1,40}\s*\(\d+\)\s*,\s*)+[A-Za-zΑ-Ωα-ωΆ-ώ][A-Za-zΑ-Ωα-ωΆ-ώ\s.'-]{1,40}\s*\(\d+\))$/
const PROGRAM_IMPORTANT_TOKEN =
  /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d+\s*\*|\d+\s*(?:νύχτ(?:ες|α)|nights?)|€\s*[\d.,]+|\b(?:LOT|Aegean|Emirates|Lufthansa|Cyprus Airways|Sky Express|British Airways|Austrian Airlines)\b)/gi

const highlightImportantText = (text) => {
  const source = String(text || '')
  if (!source) return source
  const nodes = []
  let lastIndex = 0
  let match
  const re = new RegExp(PROGRAM_IMPORTANT_TOKEN.source, PROGRAM_IMPORTANT_TOKEN.flags)
  while ((match = re.exec(source)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(source.slice(lastIndex, match.index))
    }
    nodes.push(
      <mark key={`hi-${match.index}`} className="program-text-highlight">
        {match[0]}
      </mark>
    )
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < source.length) nodes.push(source.slice(lastIndex))
  return nodes.length ? nodes : source
}

const titleCaseCity = (value) => {
  const raw = String(value || '').trim()
  if (!raw) return raw
  if (/[a-zα-ωάέήίόύώ]/.test(raw)) return raw
  return raw
    .toLocaleLowerCase('el-GR')
    .replace(/(^|[\s.'-])([\p{L}])/gu, (_, sep, ch) => `${sep}${ch.toLocaleUpperCase('el-GR')}`)
}

const parseHotelLine = (line) => {
  const trimmed = String(line || '').trim()
  if (!trimmed || PROGRAM_NOTE_HOTEL_HEADER.test(trimmed)) return null
  const match = trimmed.match(PROGRAM_NOTE_HOTEL_LINE)
  if (!match) return null
  const city = titleCaseCity(match[1])
  let hotel = String(match[2] || '').trim()
  let stars = (match[3] || '').replace(/\s+/g, '')
  if (!stars) {
    const starMatch = hotel.match(/(\d+)\s*\*$/)
    if (starMatch) {
      stars = `${starMatch[1]}*`
      hotel = hotel.replace(/\s*\d+\s*\*$/, '').trim()
    }
  }
  hotel = titleCaseCity(hotel)
  return { city, hotel, stars }
}

/** Infer a short label for unlabeled note lines so cards stay scannable. */
const inferProgramNoteFactLabel = (value) => {
  const line = String(value || '').trim()
  if (!line) return ''
  if (/^(Ημερομην|Dates?\b|Period\b)/i.test(line)) return ''
  if (/\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s*[-–—]\s*\d{1,2}\/\d{1,2}/.test(line) && !/GQ|A3|W6|flight|πτήσ/i.test(line)) {
    return 'Ημερομηνίες'
  }
  if (/αεροπορικ|εισιτήρι|πτήσ|airline|flight ticket|direct flight|απευθείας πτήσ/i.test(line)) {
    return 'Πτήσεις'
  }
  if (/διαμον|ξενοδοχ|hotel|★|\d\s*\*/i.test(line)) {
    return 'Διαμονή'
  }
  if (/μεταφορ/i.test(line)) {
    return 'Μεταφορές'
  }
  if (/αναχώρηση|departure/i.test(line)) {
    return 'Αναχώρηση'
  }
  if (/επιστροφ|return/i.test(line)) {
    return 'Επιστροφή'
  }
  return ''
}

/** Normalize generator notes that stored literal "\\n" instead of real newlines. */
const normalizeProgramNoteText = (text) =>
  String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, ' ')
    .trim()

const parseProgramNoteStructure = (text) => {
  const raw = normalizeProgramNoteText(text)
  if (!raw) return null

  const [mainPart, ...disclaimerParts] = raw.split(PROGRAM_NOTE_DISCLAIMER_SPLIT)
  const main = (mainPart || raw).trim()
  const disclaimer = disclaimerParts.join(' ').trim()

  const lines = main
    .split(/\n+/)
    .flatMap((line) => line.split(PROGRAM_NOTE_FACT_SPLIT))
    .map((part) => part.trim())
    .filter(Boolean)

  const facts = []
  const hotels = []
  const statuses = []
  let hotelMode = false

  for (const line of lines) {
    const availabilityInline = line.match(
      /^(.*?)(?:\.\s*)?(Διαθέσιμο σε ζήτηση|Available on request|On request)\.?\s*(.*)$/i
    )

    if (PROGRAM_NOTE_AVAILABILITY.test(line)) {
      statuses.push(line.replace(/\.$/, ''))
      continue
    }

    if (PROGRAM_NOTE_HOTEL_HEADER.test(line)) {
      hotelMode = true
      continue
    }

    // "Διαθέσιμο σε ζήτηση. ΞΕΝΟΔΟΧΕΙΑ ΔΙΑΜΟΝΗΣ: ΠΡΕΒΕΖΑ - HOTEL 4*"
    if (availabilityInline && (availabilityInline[1] || availabilityInline[3])) {
      const before = (availabilityInline[1] || '').trim()
      const after = (availabilityInline[3] || '').trim()
      statuses.push(availabilityInline[2].replace(/\.$/, ''))

      const remainder = [before, after].filter(Boolean).join(' ').trim()
      if (!remainder) continue

      const headerAndHotel = remainder.match(
        /^(ΞΕΝΟΔΟΧΕΙΑ\s*ΔΙΑΜΟΝΗΣ|Hotels?(?:\s+of\s+stay)?|Accommodation)\s*:?\s*(.+)$/i
      )
      if (headerAndHotel) {
        hotelMode = true
        const hotel = parseHotelLine(headerAndHotel[2])
        if (hotel) hotels.push(hotel)
        else if (headerAndHotel[2].trim()) {
          // fall through as possible fact if not a hotel line
          const kv = headerAndHotel[2].match(/^([^:]{2,36}):\s*(.+)$/)
          if (kv) facts.push({ label: kv[1], value: kv[2] })
        }
        continue
      }

      const hotel = parseHotelLine(remainder)
      if (hotel) {
        hotelMode = true
        hotels.push(hotel)
        continue
      }
    }

    const hotel = parseHotelLine(line)
    if (hotel && (hotelMode || /hotel|ξενοδοχ/i.test(line) || /\d+\s*\*/.test(line))) {
      hotelMode = true
      hotels.push(hotel)
      continue
    }

    if (hotelMode && !line.includes(':') && /\d+\s*\*/.test(line)) {
      hotels.push({ city: '', hotel: line.replace(/\s*\d+\s*\*$/, '').trim(), stars: (line.match(/(\d+)\s*\*$/) || [])[1] ? `${(line.match(/(\d+)\s*\*$/) || [])[1]}*` : '' })
      continue
    }

    hotelMode = false

    const kv =
      line.match(/^([^:]{2,36}):\s*(.+)$/) ||
      line.match(/^(Αναχώρηση|Επιστροφή|Διαμονή|Διανυκτερεύσεις|Departure|Return|Stay|Nights)\s+(.+)$/i)

    if (kv) {
      facts.push({ label: kv[1].trim(), value: kv[2].trim() })
      continue
    }

    if (PROGRAM_NOTE_NIGHTS_ONLY.test(line)) {
      facts.push({ label: 'Διανυκτερεύσεις', value: line })
      continue
    }

    const inferred = inferProgramNoteFactLabel(line)
    let value = line
    if (inferred === 'Διαμονή') {
      value = line
        .replace(/^(Διαμονή|Stay|Accommodation)\s*(σε|in|:)?\s*/i, '')
        .replace(/^σε\s+/i, '')
        .trim() || line
    } else if (inferred === 'Πτήσεις') {
      value = line
        .replace(/^(Πτήσεις|Flights?)\s*:?\s*/i, '')
        .trim() || line
    } else if (inferred === 'Μεταφορές') {
      value = line.replace(/^(Μεταφορές|Transfers?)\s*:?\s*/i, '').trim() || line
    }
    facts.push({ label: inferred, value })
  }

  return { facts, hotels, statuses, disclaimer }
}

const renderProgramParagraph = (text, key, className) => {
  const trimmed = String(text || '').trim()
  const cls = className || programParagraphClass(trimmed)
  if (cls.includes('program-text-subheading')) {
    const kv = trimmed.match(/^([^:]{2,48}):\s*(.+)$/)
    if (kv) {
      return (
        <p key={key} className={`${cls} program-text-subheading--fact`}>
          <span className="program-text-subheading__label">{kv[1]}</span>
          <span className="program-text-subheading__value">{highlightImportantText(kv[2])}</span>
        </p>
      )
    }
  }
  return (
    <p key={key} className={cls}>
      {trimmed}
    </p>
  )
}

/** Parse compact flight summary lines: "24/03 GQ 650 12:10 LCA → SKG". */
const parseCompactFlightLine = (value) => {
  const m = String(value || '')
    .trim()
    .match(
      /^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s+([A-Z]{1,3}\s?\d{2,5}|[A-Z]\d{4,6})\s+(\d{1,2}:\d{2})\s+([A-Z]{3})\s*[→\-–—]+\s*([A-Z]{3})\s*$/i
    )
  if (!m) return null
  return {
    date: m[1],
    flight: m[2].replace(/\s+/g, ' ').trim(),
    time: m[3],
    from: m[4].toUpperCase(),
    to: m[5].toUpperCase(),
  }
}

const renderProgramNoteFactValue = (value, keyPrefix) => {
  const valueLines = String(value || '')
    .split(/\n+/)
    .map((part) => part.trim())
    .filter(Boolean)

  if (valueLines.length > 1) {
    return (
      <ul className="program-premium-note__fact-lines">
        {valueLines.map((line, lineIndex) => (
          <li key={`${keyPrefix}-line-${lineIndex}`} className="program-premium-note__fact-line">
            {highlightImportantText(line)}
          </li>
        ))}
      </ul>
    )
  }

  const flight = parseCompactFlightLine(value)
  if (flight) {
    return (
      <div className="program-premium-note__flight">
        <span className="program-premium-note__flight-date">{flight.date}</span>
        <span className="program-premium-note__flight-code">{flight.flight}</span>
        <span className="program-premium-note__flight-time">{flight.time}</span>
        <span className="program-premium-note__flight-route" aria-label={`${flight.from} to ${flight.to}`}>
          <strong>{flight.from}</strong>
          <span aria-hidden="true">→</span>
          <strong>{flight.to}</strong>
        </span>
      </div>
    )
  }

  return (
    <span className="program-premium-note__fact-value">
      {highlightImportantText(value)}
    </span>
  )
}

const ProgramNoteBody = ({ text }) => {
  const { t } = useTranslation()
  const parsed = parseProgramNoteStructure(text)
  if (!parsed) return null

  const { facts, hotels, statuses, disclaimer } = parsed
  const meaningfulFacts = facts.filter((fact) => fact.value)
  const hasStructuredContent = meaningfulFacts.length > 0 || hotels.length > 0 || statuses.length > 0

  if (!hasStructuredContent) {
    return (
      <div className="program-premium-note__body">
        <p className="program-premium-note__text">{highlightImportantText(normalizeProgramNoteText(text))}</p>
        {disclaimer ? (
          <p className="program-premium-note__disclaimer">{disclaimer}</p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="program-premium-note__body">
      {statuses.length > 0 ? (
        <div className="program-premium-note__statuses">
          {statuses.map((status, index) => (
            <span key={`status-${index}`} className="program-premium-note__status">
              {status}
            </span>
          ))}
        </div>
      ) : null}

      {meaningfulFacts.length > 0 ? (
        <ul className="program-premium-note__facts">
          {meaningfulFacts.map((fact, index) => (
            <li key={`fact-${index}`} className="program-premium-note__fact">
              {fact.label ? (
                <span className="program-premium-note__fact-label">{fact.label}</span>
              ) : null}
              {renderProgramNoteFactValue(fact.value, `fact-${index}`)}
            </li>
          ))}
        </ul>
      ) : null}

      {hotels.length > 0 ? (
        <div className="program-premium-note__hotels">
          <p className="program-premium-note__hotels-title">{t('package.hotels')}</p>
          <ul className="program-premium-note__hotel-list">
            {hotels.map((hotel, index) => (
              <li key={`hotel-${index}`} className="program-premium-note__hotel">
                {hotel.city ? (
                  <span className="program-premium-note__hotel-city">{hotel.city}</span>
                ) : null}
                <span className="program-premium-note__hotel-name">
                  {hotel.hotel}
                  {hotel.stars ? (
                    <span className="program-premium-note__hotel-stars">{hotel.stars}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {disclaimer ? (
        <p className="program-premium-note__disclaimer">{disclaimer}</p>
      ) : null}
    </div>
  )
}

/** Premium program notes: group size + twin/single rates when hotel prices are hidden. */
const getProgramNoteHighlights = (details, tr) => {
  if (!details?.hideHotelPrices) return null
  const prices = details.hotels?.[0]?.prices
  if (!prices) return null

  const highlights = []
  if (details.groupSize) {
    highlights.push({ label: tr('package.groupSize'), value: details.groupSize })
  }
  if (prices.double != null) {
    highlights.push({ label: tr('package.double'), value: `${formatProgramNoteAmount(prices.double)} / ${tr('package.perPerson')}` })
  }
  if (prices.single != null) {
    highlights.push({ label: tr('package.single'), value: `${formatProgramNoteAmount(prices.single)} / ${tr('package.perPerson')}` })
  }
  return highlights.length ? highlights : null
}

const isPremiumProgramNote = (details, highlights) =>
  Boolean(highlights?.length || /premium/i.test(details?.groupSize || ''))

// Map airline names (as in package details.airline) to logo paths
const AIRLINE_LOGO = {
  'Cyprus Airways': '/images/airlines-logo/cyprus-airways-logo.webp',
  'Sky Express': '/images/airlines-logo/sky-express-logo.webp',
  'Aegean Airlines': '/images/airlines-logo/aegean-airlines-logo.webp',
  'Anima Wings': '/images/airlines-logo/animal-wings-logo.webp',
  'Austrian Airlines': '/images/airlines-logo/austrian-airlines-logo.webp',
  'British Airways': '/images/airlines-logo/british-airways-logo.webp',
  'Egypt Air': '/images/airlines-logo/egypt-airlines-logo.webp',
  'Emirates': '/images/airlines-logo/emirates-airlines-logo.webp',
  'Emirates Airlines': '/images/airlines-logo/emirates-airlines-logo.webp',
  'Georgian Airways': '/images/airlines-logo/georgia-airlines-logo.webp',
  'LOT Polish Airlines': '/images/airlines-logo/lot-polish-airlines-logo.webp',
  'Lufthansa': '/images/airlines-logo/lufthansa-airlines-logo.webp',
  'Smartwings': '/images/airlines-logo/smartwings-airlines-logo.webp',
  'Wizz Air': '/images/airlines-logo/wizz-air-airlines.webp',
  'Ryanair': '/images/airlines-logo/ryannair-airlines-logo.webp'
}

const getAirlineLogo = (airlineName) => {
  if (!airlineName || airlineName === '—') return null
  const exact = AIRLINE_LOGO[airlineName]
  if (exact) return exact
  // For compound names (e.g. "Aegean Airlines / Turkish Airlines"), try first segment
  const first = airlineName.split(/[/&]/)[0].trim()
  return AIRLINE_LOGO[first] || null
}

/**
 * Price tab: one block per departure. Union of canonical dates + hotel rows; synthesize a row from the first
 * variant when the CMS lists a date on package/flights but omitted a duplicate hotel entry.
 */
const alignHotelVariantsToDepartures = (variants, details, baseHotel) => {
  if (isItineraryStyleHotels(details)) return variants

  // Package-level departures only — do not synthesize rows from stale flight/hotel union dates.
  const fromCanonical = getPackageDepartureDates(details)
  const unionKeys = new Map()
  fromCanonical.forEach((d) => unionKeys.set(d.toLowerCase(), d))
  if (fromCanonical.length === 0) {
    variants.forEach((v) => {
      parseDateTokenList(v.departureDate).forEach((d) => unionKeys.set(d.toLowerCase(), d))
    })
  }
  const ordered = sortDepartureDateStrings([...unionKeys.values()])
  if (ordered.length === 0) return variants

  const byKey = new Map()
  variants.forEach((v) => {
    parseDateTokenList(v.departureDate).forEach((d) => {
      const k = d.toLowerCase()
      if (!byKey.has(k)) byKey.set(k, { ...v, departureDate: d })
    })
  })

  const template = variants[0] || baseHotel
  return ordered.map((dateStr) => {
    const k = dateStr.toLowerCase()
    if (byKey.has(k)) return byKey.get(k)
    return {
      ...template,
      departureDate: dateStr,
    }
  })
}

const FlightLegSegment = ({ leg, tr }) => (
  <div className="flight-leg">
    <div className="flight-leg__endpoint">
      <span className="flight-leg__time">{leg.depart}</span>
      <strong className="flight-leg__airport">
        {leg.fromName} ({leg.fromCode})
      </strong>
      <span className="flight-leg__city">{leg.fromCity}</span>
    </div>
    <div className="flight-leg__connector" aria-hidden="true">
      <span className="flight-leg__connector-line" />
      <span className="flight-leg__connector-flight">{leg.flight}</span>
    </div>
    <div className="flight-leg__endpoint flight-leg__endpoint--arrive">
      <span className="flight-leg__time">{leg.arrive}</span>
      <strong className="flight-leg__airport">
        {leg.toName} ({leg.toCode})
      </strong>
      <span className="flight-leg__city">{leg.toCity}</span>
    </div>
    <div className="flight-leg__meta">
      <span className="flight-leg__meta-item">
        <span className="flight-label">{tr('package.flight')}</span>
        <span className="flight-value">{leg.flight}</span>
      </span>
      {leg.luggage ? (
        <span className="flight-leg__meta-item">
          <span className="flight-label">{tr('package.luggage')}</span>
          <span className="flight-value">{leg.luggage}</span>
        </span>
      ) : null}
    </div>
    {leg.note ? <p className="flight-leg__note">{leg.note}</p> : null}
  </div>
)

const PackageFlightsSection = ({ details }) => {
  const { t } = useTranslation()
  if (!details.flights?.length) return null
  const departureDates = getPackageDepartureDates(details)
  return (
    <div className="details-section">
      <h3 className="details-section-title details-section-title-flights">
        {getAirlineLogo(details.airline) ? (
          <img src={getAirlineLogo(details.airline)} alt="" className="airline-logo" />
        ) : (
          <span className="icon-badge flights">✈️</span>
        )}
        {t('package.flights')} — {details.airline || 'Sky Express'}
      </h3>
      {departureDates.length > 0 && (
        <div className="flights-departures" aria-label={t('package.flightsDeparturesAria')}>
          <p className="flights-departures__label">
            {departureDates.length > 1 ? t('package.departureDates') : t('package.departureDate')}
          </p>
          <div className="flights-departures__list">
            {departureDates.map((date) => (
              <span key={date} className="flights-departures__item">
                {date}
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flights-container">
        {details.flights.map((flight, index) => {
          const isReturn = flight.direction === 'Return'
          const isDomestic = flight.direction === 'Domestic'
          const hasLegs = Array.isArray(flight.legs) && flight.legs.length > 0
          const directionLabel = isReturn
            ? t('package.return')
            : isDomestic
              ? t('package.domestic')
              : t('common.departure')
          const DirectionIcon = isReturn ? PlaneLanding : PlaneTakeoff
          return (
            <div
              key={index}
              className={`flight-card ${isReturn ? 'flight-card--return' : 'flight-card--departure'}${isDomestic ? ' flight-card--domestic' : ''}`}
              style={{ animationDelay: `${0.06 + index * 0.08}s` }}
            >
              <div className="flight-card__accent" aria-hidden="true" />
              <div className="flight-header">
                <span className="flight-direction">
                  <DirectionIcon size={15} strokeWidth={2.25} aria-hidden="true" />
                  {directionLabel}
                </span>
                {flight.date ? <span className="flight-date">{flight.date}</span> : null}
              </div>
              <div className="flight-details">
                <div className="flight-route">
                  <FlightRouteDisplay route={flight.route || flight.direction} isReturn={isReturn} />
                </div>
                {hasLegs ? (
                  <>
                    {flight.stops != null && flight.stops !== '' ? (
                      <div className="flight-info flight-info--summary">
                        <div className="flight-info-row">
                          <span className="flight-label">{t('package.stops')}</span>
                          <span className="flight-value">{flight.stops}</span>
                        </div>
                        {flight.luggage ? (
                          <div className="flight-info-row">
                            <span className="flight-label">{t('package.luggage')}</span>
                            <span className="flight-value">{flight.luggage}</span>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="flight-legs">
                      {flight.legs.map((leg, legIndex) => {
                        if (leg.type === 'connection') {
                          return (
                            <p key={legIndex} className="flight-connection">
                              {leg.text}
                            </p>
                          )
                        }
                        if (leg.type === 'segment') {
                          return <FlightLegSegment key={legIndex} leg={leg} tr={t} />
                        }
                        return null
                      })}
                    </div>
                  </>
                ) : (
                  <div className="flight-info">
                    {flight.flight ? (
                      <div className="flight-info-row">
                        <span className="flight-label">{t('package.flight')}</span>
                        <span className="flight-value">{flight.flight}</span>
                      </div>
                    ) : null}
                    {flight.time ? (
                      <div className="flight-info-row">
                        <span className="flight-label">{t('package.time')}</span>
                        <span className="flight-value flight-value--time">{flight.time}</span>
                      </div>
                    ) : null}
                    {flight.stops != null && flight.stops !== '' ? (
                      <div className="flight-info-row">
                        <span className="flight-label">{t('package.stops')}</span>
                        <span className="flight-value">{flight.stops}</span>
                      </div>
                    ) : null}
                    {flight.luggage ? (
                      <div className="flight-info-row">
                        <span className="flight-label">{t('package.luggage')}</span>
                        <span className="flight-value">{flight.luggage}</span>
                      </div>
                    ) : null}
                  </div>
                )}
                {flight.note ? (
                  <p className="section-text flight-card-note" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                    {flight.note}
                  </p>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const highlightCancellationTerms = (text) => {
  if (!text || typeof text !== 'string') return text
  const pattern =
    /(\d+\s*%|\d+\s*(?:ημέρ(?:ες|α)|days?|day)|μη\s+εμφάνισης|no[\s-]?show)/gi
  const parts = []
  let lastIndex = 0
  let match
  let key = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    parts.push(
      <mark key={`term-${key++}`} className="cancellation-policy__term">
        {match[0]}
      </mark>
    )
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return parts.length > 0 ? parts : text
}

const CancellationPolicyBody = ({ policy }) => {
  if (!policy) return null
  const paragraphs =
    typeof policy === 'string'
      ? policy.split('\n').map((line) => line.trim()).filter(Boolean)
      : [String(policy)]

  if (paragraphs.length === 0) return null

  return (
    <ul className="cancellation-policy__list">
      {paragraphs.map((paragraph, i) => (
        <li key={i} className="cancellation-policy__item" style={{ '--item-index': i }}>
          <span className="cancellation-policy__index" aria-hidden="true">
            {String(i + 1).padStart(2, '0')}
          </span>
          <p className="cancellation-policy__text section-text">
            {highlightCancellationTerms(paragraph)}
          </p>
        </li>
      ))}
    </ul>
  )
}

const PACKAGE_CONTACT_PHONE = '+357 77771234'
const PACKAGE_CONTACT_EMAIL = 'info@honeywelltravel.com'

const PackageContactCard = ({ className = '' }) => {
  const { t } = useTranslation()
  return (
  <div className={`contact-card ${className}`.trim()}>
    <div className="contact-card-glow" aria-hidden="true" />
    <div className="contact-card-header">
      <span className="contact-card-emblem" aria-hidden="true">
        <Headphones size={18} strokeWidth={1.75} />
      </span>
      <div className="contact-card-heading">
        <h3>{t('package.concierge')}</h3>
        <p className="contact-card-lead">{t('package.speakSpecialist')}</p>
      </div>
    </div>
    <div className="contact-card-links">
      <a
        className="contact-link"
        href={`tel:${PACKAGE_CONTACT_PHONE.replace(/\s/g, '')}`}
        aria-label={`Call Honeywell Travel at ${PACKAGE_CONTACT_PHONE}`}
      >
        <span className="contact-link-icon contact-link-icon-phone" aria-hidden="true">
          <Phone size={16} strokeWidth={2} />
        </span>
        <span className="contact-link-copy">
          <span className="contact-link-label">{t('package.callUs')}</span>
          <span className="contact-link-value">{PACKAGE_CONTACT_PHONE}</span>
        </span>
        <ArrowRight className="contact-link-arrow" size={15} strokeWidth={2} aria-hidden="true" />
      </a>
      <a
        className="contact-link"
        href={`mailto:${PACKAGE_CONTACT_EMAIL}?subject=Honeywell%20Travel%20Package%20Inquiry`}
        aria-label={`Email Honeywell Travel at ${PACKAGE_CONTACT_EMAIL}`}
      >
        <span className="contact-link-icon contact-link-icon-email" aria-hidden="true">
          <Mail size={16} strokeWidth={2} />
        </span>
        <span className="contact-link-copy">
          <span className="contact-link-label">{t('package.emailUs')}</span>
          <span className="contact-link-value">
            info@<wbr />honeywelltravel.com
          </span>
        </span>
        <ArrowRight className="contact-link-arrow" size={15} strokeWidth={2} aria-hidden="true" />
      </a>
    </div>
  </div>
  )
}

function getCheapestPriceFromPkg(pkg) {
  return getPackageLeadPrice(pkg)
}

function mergedOrFallback(all, id, fallback) {
  const numericId = parseInt(id, 10)
  return all.find((p) => p.id === numericId) || fallback
}

function PackageFullDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const [pkg, setPkg] = useState(() => getPackageById(id))
  const [lookupSettled, setLookupSettled] = useState(() => Boolean(getPackageById(id)))
  const [activeTab, setActiveTab] = useState('price')
  const [tabIndicator, setTabIndicator] = useState({ left: 0, width: 0, ready: false })
  const [hotelSelections, setHotelSelections] = useState({})
  const [showReserveModal, setShowReserveModal] = useState(false)
  const [showBookSelection, setShowBookSelection] = useState(false)
  const [bookAdults, setBookAdults] = useState(2)
  const [bookRooms, setBookRooms] = useState(1)
  const [bookHotelKey, setBookHotelKey] = useState('')
  const [reserveFormData, setReserveFormData] = useState({
    email: '',
    phone: '',
    numberOfRooms: 1,
    hotelIndex: null
  })
  const [reserveSending, setReserveSending] = useState(false)
  const [reserveToast, setReserveToast] = useState(null) // { type: 'success' | 'error', message }
  const [reserveHoneypot, setReserveHoneypot] = useState('')
  const [reserveTurnstileToken, setReserveTurnstileToken] = useState('')
  const reserveTurnstileRef = useRef(null)
  const tabsRef = useRef(null)
  const [selectedDepartureFilter, setSelectedDepartureFilter] = useState('')
  const [selectedHotelFilter, setSelectedHotelFilter] = useState('')
  const [relatedTours, setRelatedTours] = useState([])
  const [galleryViewerIndex, setGalleryViewerIndex] = useState(null)

  useLayoutEffect(() => {
    const root = tabsRef.current
    if (!root) return undefined

    const updateIndicator = () => {
      const active = root.querySelector('.full-tab.active')
      if (!active) return
      setTabIndicator({
        left: active.offsetLeft,
        width: active.offsetWidth,
        ready: true,
      })
    }

    updateIndicator()
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateIndicator) : null
    resizeObserver?.observe(root)
    window.addEventListener('resize', updateIndicator)
    return () => {
      resizeObserver?.disconnect()
      window.removeEventListener('resize', updateIndicator)
    }
  }, [activeTab, i18n.language])

  const displayPkg = useMemo(() => (pkg ? localizePackage(pkg, i18n) : null), [pkg, i18n.language])
  const localizedRelatedTours = useMemo(
    () => relatedTours.map((tour) => localizePackage(tour, i18n)),
    [relatedTours, i18n.language],
  )
  const details = displayPkg?.details || {}
  const gallery = details.gallery || []
  const heroGalleryImages = useMemo(() => {
    const seen = new Set()
    const images = []
    const push = (src) => {
      if (!src || typeof src !== 'string') return
      if (seen.has(src)) return
      seen.add(src)
      images.push(src)
    }
    ;(Array.isArray(gallery) ? gallery : []).forEach(push)
    push(details.coverImage)
    push(details.thumbnailImage)
    if (Array.isArray(details.hotels)) {
      details.hotels.forEach((hotel) => push(hotel?.image))
    }
    if (images.length === 0) push('/images/destinations/riviera-hero.webp')
    return images
  }, [gallery, details.coverImage, details.thumbnailImage, details.hotels])
  const itineraryHotels = isItineraryStyleHotels(details)
  const hotelDateLabel = itineraryHotels ? t('package.checkIn') : t('package.departureDate')
  const displayTitle = displayPkg?.title || ''
  const filteredHotelsForDeparture = useMemo(() => {
    if (!Array.isArray(details.hotels) || details.hotels.length === 0) return []
    const source = selectedDepartureFilter
      ? details.hotels.filter((hotel) => hotel?.departureDate === selectedDepartureFilter)
      : details.hotels
    return [...new Set(source.map((hotel) => hotel?.name).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'el'))
  }, [details.hotels, selectedDepartureFilter])

  const filteredDeparturesForHotel = useMemo(() => {
    const packageDates = getPackageDepartureDates(details)
    if (packageDates.length > 0) return packageDates
    if (!Array.isArray(details.hotels) || details.hotels.length === 0) return []
    const source = selectedHotelFilter
      ? details.hotels.filter((hotel) => hotel?.name === selectedHotelFilter)
      : details.hotels
    return sortDepartureDateStrings(
      [...new Set(source.flatMap((hotel) => parseDateTokenList(hotel?.departureDate)))]
    )
  }, [details, selectedHotelFilter])

  useEffect(() => {
    let cancelled = false
    const fallback = getPackageById(id)
    setPkg(fallback)
    setLookupSettled(Boolean(fallback))

    const refresh = (force = true) => {
      getMergedPackageById(id, { force }).then((merged) => {
        if (!cancelled) {
          const live = merged || fallback
          const staticPkg = getPackageById(id)
          const supplierOwned = live?.details?.source === 'topkinisis' || live?._supplierId
          setPkg(supplierOwned ? live : applyStaticScheduleOverlay(live, staticPkg) || fallback)
          setLookupSettled(true)
        }
      }).catch(() => {
        if (!cancelled) setLookupSettled(true)
      })

      loadMergedPackages({ force }).then((all) => {
        if (cancelled) return
        const current = mergedOrFallback(all, id, fallback)
        const related = all
          .filter((p) => p.category === current?.category && p.id !== current?.id)
          .slice(0, 3)
          .map((tour) => ({
            ...tour,
            cheapestPrice: getCheapestPriceFromPkg(tour)
          }))
        setRelatedTours(related)
      })
    }

    refresh(true)
    const unsubscribe = subscribePackagesCatalogRefresh(() => refresh(true))

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBookHotelKey('')
  }, [id])

  useEffect(() => {
    setSelectedDepartureFilter('')
    setSelectedHotelFilter('')
  }, [id])

  useEffect(() => {
    if (!reserveToast) return
    const t = setTimeout(() => setReserveToast(null), 5000)
    return () => clearTimeout(t)
  }, [reserveToast])

  useEffect(() => {
    if (selectedHotelFilter && !filteredHotelsForDeparture.includes(selectedHotelFilter)) {
      setSelectedHotelFilter('')
    }
  }, [selectedHotelFilter, filteredHotelsForDeparture])

  useEffect(() => {
    if (selectedDepartureFilter && !filteredDeparturesForHotel.includes(selectedDepartureFilter)) {
      setSelectedDepartureFilter('')
    }
  }, [selectedDepartureFilter, filteredDeparturesForHotel])

  const heroImage = heroGalleryImages[0] || '/images/destinations/riviera-hero.webp'
  const mosaicImages = useMemo(() => {
    if (heroGalleryImages.length === 0) return [heroImage]
    return heroGalleryImages.slice(0, 5)
  }, [heroGalleryImages, heroImage])
  const galleryMoreCount = Math.max(0, heroGalleryImages.length - mosaicImages.length)
  const showGalleryViewer = galleryViewerIndex != null && heroGalleryImages.length > 0

  useEffect(() => {
    if (!showGalleryViewer) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setGalleryViewerIndex(null)
      if (event.key === 'ArrowLeft') {
        setGalleryViewerIndex((prev) =>
          prev == null ? 0 : (prev - 1 + heroGalleryImages.length) % heroGalleryImages.length
        )
      }
      if (event.key === 'ArrowRight') {
        setGalleryViewerIndex((prev) =>
          prev == null ? 0 : (prev + 1) % heroGalleryImages.length
        )
      }
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [showGalleryViewer, heroGalleryImages.length])

  if (!pkg && !lookupSettled) {
    return null
  }

  if (!pkg) {
    return (
      <div className="package-full-page">
        <div className="package-full-container">
          <h1>{t('package.notFoundTitle')}</h1>
          <Link to="/packages" className="package-back-nav">
            <PackageBackChevron />
            <span className="package-back-nav__label">{t('package.backToPackages')}</span>
          </Link>
        </div>
      </div>
    )
  }

  const priceOnRequest = pkg.priceOnRequest || pkg.details?.priceOnRequest
  const formatPackagePrice = () => {
    const cheapest = getCheapestPriceFromPkg(pkg)
    return priceOnRequest || !(cheapest > 0)
      ? t('package.priceOnRequest')
      : `${t('package.from')} €${cheapest.toLocaleString()}`
  }

  const packageHotelOptions = details.hotels && details.hotels.length > 0
    ? (() => {
        const grouped = {}
        details.hotels.forEach((h, idx) => {
          if (!grouped[h.name]) grouped[h.name] = []
          grouped[h.name].push({ ...h, originalIndex: idx })
        })
        return Object.entries(grouped).map(([hotelName, variants], i) => ({
          hotelKey: `hotel-${i}`,
          hotelName: hotelName || variants[0]?.location || t('package.packageLabel'),
          variants
        }))
      })()
    : []

  // Calculate price for a single room based on selection
  const calculateRoomPrice = (hotel, selection) => {
    const prices = hotel?.prices
    if (!prices) return 0

    let total = 0

    // Calculate adult pricing
    if (selection.roomType === 'single' && prices.single) {
      total = prices.single * selection.adults
    } else if (selection.roomType === 'double' && prices.double) {
      total = prices.double * selection.adults
    } else if (selection.roomType === 'triple' && prices.triple) {
      total = prices.triple * Math.min(selection.adults, 3)
      if (selection.adults > 3) {
        const extraAdults = selection.adults - 3
        total += (prices.double || 0) * extraAdults
      }
    } else if (selection.roomType === 'quadruple' && prices.quadruple) {
      total = prices.quadruple * Math.min(selection.adults, 4)
      if (selection.adults > 4) {
        const extraAdults = selection.adults - 4
        total += (prices.double || 0) * extraAdults
      }
    } else if (prices.double) {
      total = prices.double * selection.adults
    }

    // Add children pricing
    if (selection.children > 0 && prices.child1) {
      total += prices.child1 * Math.min(selection.children, 1)
    }
    if (selection.children2 > 0 && prices.child2) {
      total += prices.child2 * selection.children2
    }

    return total || 0
  }

  /** Line items for room + children; total matches calculateRoomPrice. */
  const buildPackagePriceBreakdown = (hotel, selection, tr) => {
    const lines = []
    if (selection.roomType === 'single' && hotel.prices?.single != null) {
      const amount = hotel.prices.single * selection.adults
      lines.push({
        key: 'single',
        label: `${tr('package.single')} × ${selection.adults}`,
        amount,
      })
    } else if (selection.roomType === 'double' && hotel.prices?.double != null) {
      const amount = hotel.prices.double * selection.adults
      lines.push({
        key: 'double',
        label: `${tr('package.double')} × ${selection.adults}`,
        amount,
      })
    } else if (selection.roomType === 'triple' && hotel.prices?.triple != null) {
      let amount = hotel.prices.triple * Math.min(selection.adults, 3)
      if (selection.adults > 3) {
        amount += (hotel.prices.double || 0) * (selection.adults - 3)
      }
      lines.push({
        key: 'triple',
        label: `${tr('package.triple')} (${selection.adults} ${selection.adults !== 1 ? tr('package.adults') : tr('package.adult')})`,
        amount,
      })
    } else if (selection.roomType === 'quadruple' && hotel.prices?.quadruple != null) {
      let amount = hotel.prices.quadruple * Math.min(selection.adults, 4)
      if (selection.adults > 4) {
        amount += (hotel.prices.double || 0) * (selection.adults - 4)
      }
      lines.push({
        key: 'quadruple',
        label: `${tr('package.quadruple')} (${selection.adults} ${selection.adults !== 1 ? tr('package.adults') : tr('package.adult')})`,
        amount,
      })
    } else if (hotel.prices?.double != null) {
      const amount = hotel.prices.double * selection.adults
      lines.push({
        key: 'room',
        label: `${tr('package.double')} × ${selection.adults}`,
        amount,
      })
    }
    if (selection.children > 0 && hotel.prices?.child1 != null) {
      const n = Math.min(selection.children, 1)
      lines.push({
        key: 'c1',
        label: tr('package.child1'),
        amount: hotel.prices.child1 * n,
      })
    }
    if (selection.children2 > 0 && hotel.prices?.child2 != null) {
      lines.push({
        key: 'c2',
        label: `${tr('package.child2')} × ${selection.children2}`,
        amount: hotel.prices.child2 * selection.children2,
      })
    }
    const total = lines.reduce((sum, row) => sum + row.amount, 0)
    return { lines, total }
  }

  const updateHotelSelection = (hotelIndex, field, value) => {
    setHotelSelections(prev => ({
      ...prev,
      [hotelIndex]: {
        ...prev[hotelIndex],
        roomType: prev[hotelIndex]?.roomType || 'double',
        adults: prev[hotelIndex]?.adults || 1,
        children: prev[hotelIndex]?.children || 0,
        children2: prev[hotelIndex]?.children2 || 0,
        [field]: value
      }
    }))
  }

  const heroDestination = details.destinationFull || displayPkg?.destination || pkg.destination || ''
  const openGalleryViewer = (index) => {
    if (!heroGalleryImages.length) return
    setGalleryViewerIndex(Math.max(0, Math.min(index, heroGalleryImages.length - 1)))
  }
  const closeGalleryViewer = () => setGalleryViewerIndex(null)

  // SEO data
  const packageUrl = `https://www.honeywelltravel.com.cy/packages/${pkg.id}/details`
  const packageImage = heroImage.startsWith('http') ? heroImage : `https://www.honeywelltravel.com.cy${heroImage}`
  const packageDescription = displayPkg?.longDescription || displayPkg?.description || `Book ${displayTitle} - ${pkg.duration} from €${getCheapestPriceFromPkg(pkg).toLocaleString()}. Complete travel package details including hotels, itinerary, and pricing.`

  return (
    <div className="package-full-page">
      <SEO 
        title={`${displayTitle} - Complete Package Details | Honeywell Travel`}
        description={packageDescription}
        keywords={`${pkg.destination}, ${pkg.category}, Travel Package, Holiday Package, ${pkg.duration}, Hotels, Itinerary, Honeywell Travel`}
        image={packageImage}
        url={packageUrl}
        type="product"
      />
      <div className={`package-full-hero package-full-hero--gallery${mosaicImages.length === 1 ? ' package-full-hero--single' : ''}`}>
        <div className="package-full-hero-inner">
          <div
            className={`package-hero-gallery package-hero-gallery--count-${mosaicImages.length}`}
            role="group"
            aria-label={t('package.photos')}
          >
            {mosaicImages.map((src, index) => {
              const isMoreTile =
                galleryMoreCount > 0 &&
                index === mosaicImages.length - 1 &&
                mosaicImages.length > 1
              const openIndex = Math.min(index, heroGalleryImages.length - 1)
              return (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  className={`package-hero-gallery__cell${index === 0 ? ' package-hero-gallery__cell--main' : ''}${isMoreTile ? ' package-hero-gallery__cell--more' : ''}`}
                  onClick={() => openGalleryViewer(openIndex)}
                  aria-label={
                    isMoreTile
                      ? t('package.viewMorePhotos', { count: galleryMoreCount })
                      : t('package.viewPhoto', { index: index + 1, total: heroGalleryImages.length })
                  }
                >
                  <img
                    src={src}
                    alt=""
                    decoding="async"
                    fetchPriority={index === 0 ? 'high' : 'low'}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    referrerPolicy="no-referrer"
                  />
                  {isMoreTile ? (
                    <span className="package-hero-gallery__more" aria-hidden="true">
                      +{galleryMoreCount}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="package-full-hero-favorite">
            <FavoriteToggleButton packageId={pkg.id} className="package-favorite-btn" size={17} />
          </div>

          <div className="package-full-hero-content">
            <div className="package-full-hero-copy">
              <h1>
                {displayTitle}
                {pkg.supplier ? (
                  <span className="hero-supplier-badge">
                    {pkg.supplier}
                  </span>
                ) : null}
              </h1>
              <div className="hero-facts">
                {heroDestination ? (
                  <p className="hero-location">
                    <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>{heroDestination}</span>
                  </p>
                ) : null}
                <div className="hero-meta" role="list">
                <span
                  className={`hero-package-type ${(pkg.packageType || 'individual').toLowerCase()}`}
                  role="listitem"
                >
                  {(pkg.packageType || 'individual').toLowerCase() === 'group' ? t('common.group') : t('common.individual')}
                </span>
                {pkg.supplier ? (
                  <span className="hero-meta-supplier" role="listitem">
                    {pkg.supplier}
                  </span>
                ) : null}
                <span className="hero-meta-duration" role="listitem">
                  <span className="hero-meta-duration__icon" aria-hidden="true">
                    <Clock size={14} strokeWidth={2.25} />
                  </span>
                  <span className="hero-meta-duration__text">
                    {translatePackageDuration(pkg.duration, i18n.language) || pkg.duration}
                  </span>
                </span>
                <span className="hero-meta-price" role="listitem">
                  {(() => {
                    const cheapest = getCheapestPriceFromPkg(pkg)
                    const onRequest = priceOnRequest || !(cheapest > 0)
                    return onRequest ? (
                      <span className="hero-meta-price__value hero-meta-price__value--request">
                        {t('package.priceOnRequest')}
                      </span>
                    ) : (
                      <>
                        <span className="hero-meta-price__label">{t('package.from')}</span>
                        <span className="hero-meta-price__value">€{cheapest.toLocaleString()}</span>
                      </>
                    )
                  })()}
                </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="package-hero-photos-btn"
              onClick={() => openGalleryViewer(0)}
            >
              {t('package.photos')}
              {heroGalleryImages.length > 1 ? (
                <span className="package-hero-photos-btn__count">{heroGalleryImages.length}</span>
              ) : null}
            </button>
          </div>
        </div>
      </div>

      <div className="package-full-container">
        <button
          type="button"
          className="package-back-nav"
          onClick={() => {
            if (window.history.length > 1) {
              navigate(-1)
            } else {
              navigate('/packages')
            }
          }}
        >
          <PackageBackChevron />
          <span className="package-back-nav__label">{t('package.backToOverview')}</span>
        </button>

        <div className={`layout-grid${activeTab === 'price' ? ' layout-grid--price-wide' : ''}`}>
          <main className="layout-main">
            {/* Tabs */}
            <div className="full-tabs" ref={tabsRef} role="tablist" aria-label={t('package.detailsTabs', { defaultValue: 'Package sections' })}>
              <span
                className={`full-tabs__indicator${tabIndicator.ready ? ' is-ready' : ''}`}
                style={{
                  transform: `translateX(${tabIndicator.left}px)`,
                  width: `${tabIndicator.width}px`,
                }}
                aria-hidden="true"
              />
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'price'}
                className={`full-tab ${activeTab === 'price' ? 'active' : ''}`}
                onClick={() => setActiveTab('price')}
              >
                {t('package.price')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'program'}
                className={`full-tab ${activeTab === 'program' ? 'active' : ''}`}
                onClick={() => setActiveTab('program')}
              >
                {t('package.program')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'details'}
                className={`full-tab ${activeTab === 'details' ? 'active' : ''}`}
                onClick={() => setActiveTab('details')}
              >
                {t('package.packageDetails')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'flights'}
                className={`full-tab ${activeTab === 'flights' ? 'active' : ''}`}
                onClick={() => setActiveTab('flights')}
              >
                {t('package.flights')}
              </button>
            </div>

            {/* PRICE TAB */}
            {activeTab === 'price' && (
              <section key="tab-price" className="full-section full-tab-panel" role="tabpanel">
                <h2>{t('package.pricesAndAccommodation')}</h2>

                {details.hotels && details.hotels.length > 0 ? (
                  <>
                    {!itineraryHotels ? (
                    <div className="hotel-filters">
                      <div className="hotel-filter-field">
                        <label htmlFor="departure-filter">{t('package.departureDate')}</label>
                        <select
                          id="departure-filter"
                          value={selectedDepartureFilter}
                          onChange={(e) => setSelectedDepartureFilter(e.target.value)}
                        >
                          <option value="">{t('package.allDepartureDates')}</option>
                          {filteredDeparturesForHotel.map((date) => (
                            <option key={date} value={date}>{date}</option>
                          ))}
                        </select>
                      </div>
                      <div className="hotel-filter-field">
                        <label htmlFor="hotel-filter">{t('package.hotel')}</label>
                        <select
                          id="hotel-filter"
                          value={selectedHotelFilter}
                          onChange={(e) => setSelectedHotelFilter(e.target.value)}
                        >
                          <option value="">{t('package.allHotels')}</option>
                          {filteredHotelsForDeparture.map((hotelName) => (
                            <option key={hotelName} value={hotelName}>{hotelName}</option>
                          ))}
                        </select>
                      </div>
                      {(selectedDepartureFilter || selectedHotelFilter) ? (
                        <button
                          type="button"
                          className="hotel-filter-reset"
                          onClick={() => {
                            setSelectedDepartureFilter('')
                            setSelectedHotelFilter('')
                          }}
                        >
                          {t('common.clearFilters')}
                        </button>
                      ) : null}
                    </div>
                    ) : null}
                    {(() => {
                      const uniqueNames = [...new Set(details.hotels.map(h => h.name))]
                      const isSingleHotel = uniqueNames.length === 1
                      return isSingleHotel ? (
                        <div className="hotels-intro">
                          <h3 className="hotels-intro-title">{t('package.hotel')}</h3>
                          <p className="hotels-intro-subtitle">
                            {t('package.sameHotelDescription')}
                          </p>
                        </div>
                      ) : null
                    })()}
                  <div className="hotels-grid hotels-grid--table">
                    {(() => {
                      const formatEuro = (value) =>
                        value != null && Number(value) > 0
                          ? `€${Number(value).toLocaleString('en-US')}`
                          : '–'

                      const groupedHotels = {}
                      details.hotels.forEach((hotel, idx) => {
                        if (!groupedHotels[hotel.name]) groupedHotels[hotel.name] = []
                        groupedHotels[hotel.name].push({ ...hotel, originalIndex: idx })
                      })

                      const groupEntries = Object.entries(groupedHotels).filter(([hotelName, variants]) => {
                        const hotelPass = !selectedHotelFilter || hotelName === selectedHotelFilter
                        const datePass =
                          !selectedDepartureFilter ||
                          variants.some((variant) => variant.departureDate === selectedDepartureFilter)
                        return hotelPass && datePass
                      })

                      if (groupEntries.length === 0) {
                        return (
                          <p className="section-text muted">
                            No hotels found for the selected filters.
                          </p>
                        )
                      }

                      const tableRows = []
                      groupEntries.forEach(([, hotelVariants], groupIndex) => {
                        const baseHotel = hotelVariants[0]
                        const seenDepartureDates = new Set()
                        const uniqueHotelVariants = hotelVariants.filter((variant) => {
                          const rawDate = typeof variant.departureDate === 'string' ? variant.departureDate.trim() : ''
                          if (!rawDate) return true
                          const normalizedDate = rawDate.toLowerCase()
                          if (seenDepartureDates.has(normalizedDate)) return false
                          seenDepartureDates.add(normalizedDate)
                          return true
                        })
                        const alignedHotelVariants = alignHotelVariantsToDepartures(
                          uniqueHotelVariants,
                          details,
                          baseHotel
                        )
                        const displayHotelVariants = selectedDepartureFilter
                          ? alignedHotelVariants.filter(
                              (variant) => variant?.departureDate === selectedDepartureFilter
                            )
                          : alignedHotelVariants
                        if (displayHotelVariants.length === 0) return

                        const hotelKey = `hotel-${groupIndex}`
                        const pricesHidden = details.hideHotelPrices || (pkg.id === 201 && groupIndex > 0)

                        displayHotelVariants.forEach((variant, variantIdx) => {
                          const stayDate = getHotelStayDate(variant) || variant.departureDate || ''
                          const depSlug =
                            typeof stayDate === 'string' && stayDate.trim()
                              ? stayDate.trim().toLowerCase().replace(/\s+/g, '').replace(/\//g, '-')
                              : `idx-${variantIdx}`
                          tableRows.push({
                            hotelKey,
                            groupIndex,
                            baseHotel,
                            variant,
                            variantIdx,
                            variantKey: `${hotelKey}-variant-${depSlug}`,
                            pricesHidden,
                            stayDate,
                          })
                        })
                      })

                      if (tableRows.length === 0) {
                        return (
                          <p className="section-text muted">
                            No hotels found for the selected filters.
                          </p>
                        )
                      }

                      const pricedRows = tableRows.filter((row) => !row.pricesHidden)
                      const showTriple = pricedRows.some((row) => row.variant.prices?.triple != null)
                      const showQuad = pricedRows.some((row) => row.variant.prices?.quadruple != null)
                      const showChild1 = pricedRows.some((row) => row.variant.prices?.child1 != null)
                      const showChild2 = pricedRows.some((row) => row.variant.prices?.child2 != null)
                      const anyPriced = pricedRows.length > 0

                      const selectRoomType = (row, roomType, adults) => {
                        if (row.pricesHidden) return
                        const price = row.variant.prices?.[roomType]
                        if (price == null) return
                        setHotelSelections((prev) => {
                          const hg = prev[row.hotelKey] || {}
                          return {
                            ...prev,
                            [row.variantKey]: { ...prev[row.variantKey], roomType },
                            [row.hotelKey]: {
                              ...hg,
                              adults,
                              children: hg.children ?? 0,
                              children2: hg.children2 ?? 0,
                            },
                          }
                        })
                      }

                      const openReserve = (row) => {
                        const hotelGuestState = hotelSelections[row.hotelKey] || {}
                        const variantRoomState = hotelSelections[row.variantKey] || {}
                        const selectionForPrice = {
                          roomType: variantRoomState.roomType ?? 'double',
                          adults: hotelGuestState.adults ?? variantRoomState.adults ?? 2,
                          children: hotelGuestState.children ?? variantRoomState.children ?? 0,
                          children2: hotelGuestState.children2 ?? variantRoomState.children2 ?? 0,
                        }
                        const variantTotal = calculateRoomPrice(row.variant, selectionForPrice)
                        updateHotelSelection(row.hotelKey, 'selectedDateIndex', row.variantIdx)
                        setReserveFormData({
                          name: '',
                          email: '',
                          phone: '',
                          hotelKey: row.hotelKey,
                          hotelName: row.baseHotel.name || row.baseHotel.location,
                          departureDate: row.variant.departureDate,
                          roomType: selectionForPrice.roomType,
                          adults: selectionForPrice.adults,
                          children: selectionForPrice.children,
                          children2: selectionForPrice.children2,
                          totalPrice: variantTotal,
                          selectedHotel: row.variant,
                        })
                        setReserveToast(null)
                        setShowReserveModal(true)
                      }

                      const uniqueHotelCount = new Set(
                        tableRows.map((row) => row.baseHotel?.name || row.hotelKey)
                      ).size
                      const uniqueDateCount = new Set(
                        tableRows
                          .map((row) => row.stayDate || row.variant?.departureDate)
                          .filter(Boolean)
                      ).size

                      return (
                        <div className="package-price-table-shell">
                          <div className="package-price-table-toolbar">
                            <div className="package-price-table-toolbar__lead">
                              <span className="package-price-table-toolbar__eyebrow">
                                {t('package.priceTableEyebrow', { defaultValue: 'Live rate guide' })}
                              </span>
                              <p className="package-price-table-toolbar__title">
                                {t('package.pricesAndAccommodation')}
                              </p>
                            </div>
                            <div className="package-price-table-toolbar__meta">
                              <div className="package-price-table-toolbar__stats" aria-hidden="true">
                                <span className="package-price-table-toolbar__stat">
                                  <strong>{uniqueHotelCount}</strong>
                                  {t('package.priceTableHotelsStat', { count: uniqueHotelCount })}
                                </span>
                                <span className="package-price-table-toolbar__stat-sep" />
                                <span className="package-price-table-toolbar__stat">
                                  <strong>{uniqueDateCount}</strong>
                                  {t('package.priceTableDatesStat', { count: uniqueDateCount })}
                                </span>
                                <span className="package-price-table-toolbar__stat-sep" />
                                <span className="package-price-table-toolbar__stat">
                                  <strong>{tableRows.length}</strong>
                                  {t('package.priceTableOptionsStat', { count: tableRows.length })}
                                </span>
                              </div>
                              <p
                                className="package-price-table-toolbar__hint"
                                aria-label={t('package.priceTableHint', {
                                  defaultValue: 'Compare hotels, departure dates and room rates in one view.',
                                })}
                              >
                                <span className="package-price-table-toolbar__hint-kicker">
                                  {t('package.priceTableHintKicker', { defaultValue: 'Compare' })}
                                </span>
                                <span className="package-price-table-toolbar__hint-points">
                                  <span>{t('package.priceTableHintHotels', { defaultValue: 'Hotels' })}</span>
                                  <span className="package-price-table-toolbar__hint-dot" aria-hidden="true" />
                                  <span>{t('package.priceTableHintDates', { defaultValue: 'Departure dates' })}</span>
                                  <span className="package-price-table-toolbar__hint-dot" aria-hidden="true" />
                                  <span>{t('package.priceTableHintRates', { defaultValue: 'Room rates' })}</span>
                                </span>
                                <span className="package-price-table-toolbar__hint-tail">
                                  {t('package.priceTableHintTail', { defaultValue: 'in one view' })}
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="package-price-table-scroll">
                            <table className="package-price-table">
                              <thead>
                                <tr>
                                  <th scope="col">{t('package.hotel')}</th>
                                  <th scope="col">{hotelDateLabel}</th>
                                  <th scope="col">{t('package.boardBasis', { defaultValue: 'Board' })}</th>
                                  {anyPriced ? (
                                    <>
                                      <th scope="col" className="package-price-table__num">
                                        {t('package.double')}
                                      </th>
                                      <th scope="col" className="package-price-table__num">
                                        {t('package.single')}
                                      </th>
                                      {showTriple ? (
                                        <th scope="col" className="package-price-table__num">
                                          {t('package.triple')}
                                        </th>
                                      ) : null}
                                      {showQuad ? (
                                        <th scope="col" className="package-price-table__num">
                                          {t('package.quadruple')}
                                        </th>
                                      ) : null}
                                      {showChild1 ? (
                                        <th scope="col" className="package-price-table__num">
                                          {t('package.child1')}
                                        </th>
                                      ) : null}
                                      {showChild2 ? (
                                        <th scope="col" className="package-price-table__num">
                                          {t('package.child2')}
                                        </th>
                                      ) : null}
                                      <th scope="col" className="package-price-table__action">
                                        <span className="sr-only">{t('common.reserve')}</span>
                                      </th>
                                    </>
                                  ) : (
                                    <th scope="col">{t('package.includedStay')}</th>
                                  )}
                                </tr>
                              </thead>
                              <tbody>
                                {tableRows.map((row) => {
                                  const starCount = Math.min(5, Math.max(0, row.baseHotel.stars ?? 3))
                                  const board =
                                    row.variant.boardBasis ||
                                    row.baseHotel.boardBasis ||
                                    details.boardBasis ||
                                    '–'
                                  const selectedRoom =
                                    hotelSelections[row.variantKey]?.roomType ?? null
                                  const prevHotelKey =
                                    tableRows[tableRows.indexOf(row) - 1]?.hotelKey
                                  const isNewHotelGroup = prevHotelKey !== row.hotelKey

                                  return (
                                    <tr
                                      key={row.variantKey}
                                      className={`package-price-table__row${isNewHotelGroup ? ' package-price-table__row--hotel-start' : ''}`}
                                    >
                                      <td
                                        className="package-price-table__hotel"
                                        data-label={t('package.hotel')}
                                      >
                                        <div className="package-price-table__hotel-cell">
                                          {row.baseHotel.image ? (
                                            <img
                                              src={row.baseHotel.image}
                                              alt=""
                                              className="package-price-table__thumb"
                                              loading="lazy"
                                              decoding="async"
                                              referrerPolicy="no-referrer"
                                            />
                                          ) : (
                                            <span className="package-price-table__thumb package-price-table__thumb--empty" />
                                          )}
                                          <div className="package-price-table__hotel-copy">
                                            <strong className="package-price-table__hotel-name">
                                              {row.baseHotel.name || row.baseHotel.location || t('package.hotel')}
                                            </strong>
                                            <span
                                              className="package-price-table__stars"
                                              aria-label={t('package.starRatingAria', { count: starCount })}
                                            >
                                              {'★'.repeat(starCount)}
                                              {'☆'.repeat(5 - starCount)}
                                            </span>
                                            {row.baseHotel.location ? (
                                              <span className="package-price-table__location">
                                                {row.baseHotel.location}
                                              </span>
                                            ) : null}
                                          </div>
                                        </div>
                                      </td>
                                      <td data-label={hotelDateLabel}>
                                        <span className="package-price-table__date">{row.stayDate || '–'}</span>
                                      </td>
                                      <td data-label={t('package.boardBasis', { defaultValue: 'Board' })}>
                                        <span className="package-price-table__board">{board}</span>
                                      </td>
                                      {row.pricesHidden ? (
                                        <td
                                          className="package-price-table__included-cell"
                                          colSpan={anyPriced ? (4 + (showTriple ? 1 : 0) + (showQuad ? 1 : 0) + (showChild1 ? 1 : 0) + (showChild2 ? 1 : 0)) : 1}
                                          data-label={t('package.includedStay')}
                                        >
                                          <span className="package-price-table__included">
                                            {t('package.includedInPrice')}
                                          </span>
                                        </td>
                                      ) : (
                                        <>
                                          <td
                                            className="package-price-table__num"
                                            data-label={t('package.double')}
                                          >
                                            <button
                                              type="button"
                                              className={`package-price-table__rate${selectedRoom === 'double' ? ' is-selected' : ''}`}
                                              disabled={row.variant.prices?.double == null}
                                              onClick={() => selectRoomType(row, 'double', Math.max(hotelSelections[row.hotelKey]?.adults ?? 2, 2))}
                                              title={t('package.selectDouble')}
                                            >
                                              {formatEuro(row.variant.prices?.double)}
                                            </button>
                                          </td>
                                          <td
                                            className="package-price-table__num"
                                            data-label={t('package.single')}
                                          >
                                            <button
                                              type="button"
                                              className={`package-price-table__rate${selectedRoom === 'single' ? ' is-selected' : ''}`}
                                              disabled={row.variant.prices?.single == null || !(Number(row.variant.prices?.single) > 0)}
                                              onClick={() => selectRoomType(row, 'single', 1)}
                                              title={t('package.selectSingle')}
                                            >
                                              {formatEuro(row.variant.prices?.single)}
                                            </button>
                                          </td>
                                          {showTriple ? (
                                            <td
                                              className="package-price-table__num"
                                              data-label={t('package.triple')}
                                            >
                                              <button
                                                type="button"
                                                className={`package-price-table__rate${selectedRoom === 'triple' ? ' is-selected' : ''}`}
                                                disabled={row.variant.prices?.triple == null}
                                                onClick={() => selectRoomType(row, 'triple', Math.max(hotelSelections[row.hotelKey]?.adults ?? 2, 3))}
                                                title={t('package.selectTriple')}
                                              >
                                                {formatEuro(row.variant.prices?.triple)}
                                              </button>
                                            </td>
                                          ) : null}
                                          {showQuad ? (
                                            <td
                                              className="package-price-table__num"
                                              data-label={t('package.quadruple')}
                                            >
                                              <button
                                                type="button"
                                                className={`package-price-table__rate${selectedRoom === 'quadruple' ? ' is-selected' : ''}`}
                                                disabled={row.variant.prices?.quadruple == null}
                                                onClick={() => selectRoomType(row, 'quadruple', Math.max(hotelSelections[row.hotelKey]?.adults ?? 2, 4))}
                                                title={t('package.selectQuadruple')}
                                              >
                                                {formatEuro(row.variant.prices?.quadruple)}
                                              </button>
                                            </td>
                                          ) : null}
                                          {showChild1 ? (
                                            <td
                                              className="package-price-table__num"
                                              data-label={t('package.child1')}
                                            >
                                              <span className="package-price-table__rate package-price-table__rate--static">
                                                {formatEuro(row.variant.prices?.child1)}
                                              </span>
                                            </td>
                                          ) : null}
                                          {showChild2 ? (
                                            <td
                                              className="package-price-table__num"
                                              data-label={t('package.child2')}
                                            >
                                              <span className="package-price-table__rate package-price-table__rate--static">
                                                {formatEuro(row.variant.prices?.child2)}
                                              </span>
                                            </td>
                                          ) : null}
                                          <td
                                            className="package-price-table__action"
                                            data-label={t('common.reserve')}
                                          >
                                            <button
                                              type="button"
                                              className="package-price-table__reserve"
                                              onClick={() => openReserve(row)}
                                            >
                                              {t('common.reserve')}
                                            </button>
                                          </td>
                                        </>
                                      )}
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                  </>
                ) : (
                  <p className="section-text muted">
                    {t('package.priceTabNoHotelsPlaceholder')}
                  </p>
                )}

                {details.cancellationPolicy ? (
                  <div className="details-section price-tab-cancellation-wrap">
                    <h3 className="details-section-title">
                      <span className="icon-badge cancellation">⚠️</span>
                      {t('package.cancellationPolicy')}
                    </h3>
                    <div className="cancellation-policy">
                      <CancellationPolicyBody policy={details.cancellationPolicy} />
                    </div>
                  </div>
                ) : null}
              </section>
            )}

            {/* PROGRAM TAB */}
            {activeTab === 'program' && (
              <section key="tab-program" className="full-section full-tab-panel" role="tabpanel">
                <h2>{t('package.program')}</h2>
                {details.note && (() => {
                  const noteHighlights = getProgramNoteHighlights(details, t)
                  const premiumNote = isPremiumProgramNote(details, noteHighlights)
                  return (
                    <aside
                      className={`program-premium-note${premiumNote ? '' : ' program-premium-note--simple'}`}
                      role="note"
                    >
                      <div className="program-premium-note__content">
                        <div className="program-premium-note__eyebrow">
                          {premiumNote ? (
                            <span className="program-premium-note__badge">{t('package.premium')}</span>
                          ) : null}
                          <span className="program-premium-note__title">{t('package.note')}</span>
                        </div>
                        {noteHighlights ? (
                          <div className="program-premium-note__stats">
                            {noteHighlights.map(({ label, value }) => (
                              <div key={label} className="program-premium-note__stat">
                                <span className="program-premium-note__stat-label">{label}</span>
                                <span className="program-premium-note__stat-value">{value}</span>
                              </div>
                            ))}
                          </div>
                        ) : null}
                        <ProgramNoteBody text={details.note} />
                      </div>
                    </aside>
                  )
                })()}
                
                {details.itinerary && details.itinerary.length > 0 ? (
                  <div className="program-content">
                    <ol className="itinerary-list">
                      {details.itinerary.map((day, index) => (
                        <ItineraryDayItem
                          key={index}
                          dayLabel={day.day}
                          title={day.title}
                          description={day.description}
                          image={day.image}
                        />
                      ))}
                    </ol>
                    {details.program && details.program.optional && (
                      <div className="program-section optional-section">
                        <h3>{t('package.optional')}</h3>
                        <p className="section-text">{details.program.optional}</p>
                      </div>
                    )}
                  </div>
                ) : details.program ? (
                  <div className="program-content">
                    {(details.program.programNarrative || details.program.introduction) && pkg.id !== 100 && (() => {
                      const introText = details.program.programNarrative || details.program.introduction
                      // Split by double newlines to create paragraphs
                      const paragraphs = introText.split(/\n\n+/).filter(p => p.trim())
                      const firstPara = paragraphs[0]?.trim()
                      const isTitle = isProgramIntroTitle(firstPara)
                      
                      return (
                        <div className="program-section program-section-styled">
                          {isTitle && (
                            <h3 className="program-heading">{firstPara}</h3>
                          )}
                          <div className="program-text">
                            {isTitle ? (
                              paragraphs.slice(1).map((para, idx) => {
                                const line = para.trim()
                                const isBoldHeading = line === 'Η ριβιέρα της Ηπείρου' || line === 'Σύβοτα. Τα φιόρδ του Ιονίου!'
                                if (isBoldHeading) {
                                  return (
                                    <p key={idx} className={programIntroParagraphClass(line)}>
                                      <strong>{line}</strong>
                                    </p>
                                  )
                                }
                                return renderProgramParagraph(line, idx, programIntroParagraphClass(line))
                              })
                            ) : (
                              paragraphs.map((para, idx) => {
                                const line = para.trim()
                                const isBoldHeading = line === 'Η ριβιέρα της Ηπείρου' || line === 'Σύβοτα. Τα φιόρδ του Ιονίου!'
                                if (isBoldHeading) {
                                  return (
                                    <p key={idx} className={programIntroParagraphClass(line)}>
                                      <strong>{line}</strong>
                                    </p>
                                  )
                                }
                                return renderProgramParagraph(line, idx, programIntroParagraphClass(line))
                              })
                            )}
                          </div>
                        </div>
                      )
                    })()}
                    {(() => {
                      const dayKeys = Object.keys(details.program)
                        .filter(k => /^day\d+$/.test(k))
                        .sort((a, b) => parseInt(a.replace('day', ''), 10) - parseInt(b.replace('day', ''), 10))
                      const programDays = dayKeys
                        .map((key, i) => ({ key, dayNum: i + 1, text: details.program[key] }))
                        .filter(({ text }) => text)
                      if (programDays.length === 0) return null
                      return (
                        <ol className="itinerary-list" style={{ marginTop: '2rem' }}>
                          {programDays.map(({ key, dayNum, text }) => {
                            const title = extractTitle(text)
                            const paragraphs = formatProgramText(text)
                            const contentParas = title ? paragraphs.slice(1) : paragraphs
                            const description = contentParas.join('\n\n')
                            const dayImage = details.program.dayImages?.[key]
                            return (
                              <ItineraryDayItem
                                key={key}
                                dayLabel={`${dayNum}η Μέρα`}
                                title={title || `${dayNum}η Μέρα`}
                                description={description}
                                image={dayImage}
                              />
                            )
                          })}
                        </ol>
                      )
                    })()}
                    {details.program.heraklionCity && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Ηράκλειο: πόλη θαλασσινή, γεμάτη ζωή και ιστορία</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.heraklionCity).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.venetians && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Οι Ενετοί στον μόλο</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.venetians).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.walls && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Τα τείχη της παλιάς πόλης: μεταίχμιο του σήμερα και του χθες</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.walls).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.knossos && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Η «μυθική» Κνωσός</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.knossos).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.museum && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Αρχαιολογικό Μουσείο Ηρακλείου: «πανόραμα» Μινωικής Κρήτης</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.museum).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.cretaquarium && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Cretaquarium: υδάτινη κιβωτός της Μεσογείου</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.cretaquarium).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.food && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Πανδαισία γεύσεων και απολαύσεων</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.food).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.accommodation && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Αναρίθμητες επιλογές διαμονής</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.accommodation).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.beaches && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Παραλίες με χαρακτήρα και ομορφιά</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.beaches).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.naturalHistory && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Το Μουσείο Φυσικής Ιστορίας: πλούσιο, δραστήριο, διασκεδαστικό</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.naturalHistory).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.historicalMuseum && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Ιστορικό Μουσείο Κρήτης: η Κρήτη της ιστορίας</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.historicalMuseum).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.cityCenter && (
                      <div className="program-section program-section-styled">
                        <h3 className="program-heading">Στην καρδιά της πόλης</h3>
                        <div className="program-text">
                          {formatProgramText(details.program.cityCenter).map((para, idx) => (
                            renderProgramParagraph(para, idx)
                          ))}
                        </div>
                      </div>
                    )}
                    {details.program.whatToSee && (() => {
                      const title = extractTitle(details.program.whatToSee)
                      const paragraphs = formatProgramText(details.program.whatToSee)
                      const contentParas = title ? paragraphs.slice(1) : paragraphs
                      return (
                        <div className="program-section program-section-styled">
                          {title && <h3 className="program-heading">{title}</h3>}
                          <div className="program-text">
                            {contentParas.map((para, idx) => (
                              renderProgramParagraph(para, idx)
                            ))}
                          </div>
                        </div>
                      )
                    })()}
                    {details.program.entertainment && (() => {
                      const title = extractTitle(details.program.entertainment)
                      const paragraphs = formatProgramText(details.program.entertainment)
                      const contentParas = title ? paragraphs.slice(1) : paragraphs
                      return (
                        <div className="program-section program-section-styled">
                          {title && <h3 className="program-heading">{title}</h3>}
                          <div className="program-text">
                            {contentParas.map((para, idx) => (
                              renderProgramParagraph(para, idx)
                            ))}
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                ) : (
                  <p className="section-text muted">
                    {t('package.programPlaceholder')}
                  </p>
                )}
              </section>
            )}

            {/* PACKAGE DETAILS TAB */}
            {activeTab === 'details' && (
              <section key="tab-details" className="full-section full-tab-panel" role="tabpanel">
                <h2>{t('package.packageDetails')}</h2>

                {/* What's Included */}
                <div className="details-section">
                  <h3 className="details-section-title">
                    <span className="icon-badge included">✓</span>
                    {t('package.whatsIncluded')}
                  </h3>
                  {details.included && details.included.length > 0 ? (
                    <ul className="icon-list included-list">
                      {details.included.map((item, index) => (
                        <li key={index}>
                          <span className="icon">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="section-text muted">
                      {t('package.includedPlaceholder')}
                    </p>
                  )}
                </div>

                {/* What's Not Included */}
                <div className="details-section">
                  <h3 className="details-section-title">
                    <span className="icon-badge not-included">✕</span>
                    {t('package.whatsNotIncluded')}
                  </h3>
                  {details.notIncluded && details.notIncluded.length > 0 ? (
                    <ul className="icon-list not-included-list">
                      {details.notIncluded.map((item, index) => (
                        <li key={index}>
                          <span className="icon">✕</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="section-text muted">
                      {t('package.notIncludedPlaceholder')}
                    </p>
                  )}
                </div>

                {/* Terms & Conditions */}
                {details.termsAndConditions && details.termsAndConditions.length > 0 && (
                  <div className="details-section">
                    <h3 className="details-section-title">
                      <span className="icon-badge terms">📌</span>
                      {t('package.termsAndConditions')}
                    </h3>
                    <ul className="terms-list">
                      {details.termsAndConditions.map((term, index) => (
                        <li key={index} className="section-text">{term}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {details.importantNotes && details.importantNotes.length > 0 && (
                  <div className="details-section">
                    <h3 className="details-section-title">
                      <span className="icon-badge terms">📌</span>
                      {t('package.importantNotes')}
                    </h3>
                    <ul className="terms-list">
                      {details.importantNotes.map((item, index) => (
                        <li key={index} className="section-text">{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {details.paymentPolicy ? (
                  <div className="details-section">
                    <h3 className="details-section-title">
                      <span className="icon-badge terms">💳</span>
                      {t('package.payments')}
                    </h3>
                    <div className="cancellation-policy">
                      <CancellationPolicyBody policy={details.paymentPolicy} />
                    </div>
                  </div>
                ) : null}

                {/* Hotel Stay Note */}
                {details.hotelStayNote && (
                  <div className="details-section">
                    <h3 className="details-section-title">
                      <span className="icon-badge hotel-stay">🏨</span>
                      {t('package.hotelStay')}
                    </h3>
                    <div className="hotel-stay-note-box">
                      {details.hotelStayNote}
                    </div>
                  </div>
                )}

                {/* Cancellation Policy */}
                <div className="details-section">
                  <h3 className="details-section-title">
                    <span className="icon-badge cancellation">⚠️</span>
                    {t('package.cancellationPolicy')}
                  </h3>
                  {details.cancellationPolicy ? (
                    <div className="cancellation-policy">
                      <CancellationPolicyBody policy={details.cancellationPolicy} />
                    </div>
                  ) : (
                    <p className="section-text muted">
                      {t('package.cancellationPlaceholder')}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* FLIGHTS TAB */}
            {activeTab === 'flights' && (
              <section key="tab-flights" className="full-section full-tab-panel" role="tabpanel">
                <h2>{t('package.flights')}</h2>
                {details.flights?.length ? (
                  <PackageFlightsSection details={details} />
                ) : (
                  <p className="section-text muted">
                    {t('package.flightsPlaceholder')}
                  </p>
                )}
              </section>
            )}

            {/* Related tours */}
            {localizedRelatedTours.length > 0 && (
              <section className="full-section related-section">
                <h2 className="related-section-title">{t('package.relatedTours')}</h2>
                <p className="related-section-subtitle">{t('package.moreInCategory')}</p>
                <div className="related-grid">
                  {localizedRelatedTours.map((tour, index) => {
                    const thumbSrc = tour.details?.thumbnailImage || tour.details?.coverImage || tour.details?.gallery?.[0] || '/images/destinations/riviera-hero.webp'
                    const tourOnRequest = tour.priceOnRequest || tour.details?.priceOnRequest || !(tour.cheapestPrice > 0)
                    return (
                      <Link
                        key={tour.id}
                        to={`/packages/${tour.id}`}
                        className="related-card"
                        style={{ '--related-index': index }}
                        onClick={() => {
                          window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
                          if (document.documentElement) document.documentElement.scrollTop = 0
                          if (document.body) document.body.scrollTop = 0
                          setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }), 0)
                        }}
                      >
                        <div className="related-card-media">
                          <div
                            className="related-card-image"
                            style={{ backgroundImage: `url(${thumbSrc})` }}
                          />
                          <div className="related-card-shade" aria-hidden="true" />
                          {tour.destination ? (
                            <span className="related-destination">
                              <MapPin size={12} strokeWidth={2} aria-hidden="true" />
                              {tour.destination}
                            </span>
                          ) : null}
                        </div>
                        <div className="related-card-body">
                          <h3 className="related-card-title">{tour.title}</h3>
                          <p className="related-card-duration">
                            <Clock size={13} strokeWidth={2} aria-hidden="true" />
                            {translatePackageDuration(tour.duration, i18n.language)}
                          </p>
                          <div className="related-card-footer">
                            <span className="related-card-price">
                              {tourOnRequest ? (
                                <span className="related-card-price__request">{t('package.priceOnRequest')}</span>
                              ) : (
                                <>
                                  <span className="related-card-price__label">{t('package.from')}</span>
                                  <span className="related-card-price__value">€{tour.cheapestPrice.toLocaleString()}</span>
                                </>
                              )}
                            </span>
                            <span className="related-card-arrow" aria-hidden="true">
                              <ArrowRight size={16} strokeWidth={2} />
                            </span>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Mobile-only sidebar cards at the end */}
            <div className="summary-card mobile-sidebar-card">
              <p className="summary-card-label">{t('package.summary')}</p>
              <p className="summary-price">{formatPackagePrice()}</p>
              <div className="summary-meta">
                <p className="summary-duration">
                  <Clock size={14} strokeWidth={2} aria-hidden />
                  {pkg.duration}
                </p>
                <p className="summary-destination">
                  <MapPin size={14} strokeWidth={2} aria-hidden />
                  {pkg.destination}
                </p>
              </div>
              {!showBookSelection ? (
                <button
                  type="button"
                  className="book-button full-book-button"
                  onClick={() => details.hotels?.length > 0 && setShowBookSelection(true)}
                >
                  {t('package.bookThisPackage')}
                </button>
              ) : (
                <div className="book-selection-form">
                  <label className="book-selection-label">{t('package.adults')}</label>
                  <div className="book-selection-controls">
                    <button type="button" className="book-selection-btn" onClick={() => setBookAdults(a => Math.max(1, a - 1))} aria-label={t('package.fewerAdults')}>−</button>
                    <span className="book-selection-value">{bookAdults}</span>
                    <button type="button" className="book-selection-btn" onClick={() => setBookAdults(a => Math.min(8, a + 1))} aria-label={t('package.moreAdults')}>+</button>
                  </div>
                  <label className="book-selection-label">{t('package.rooms')}</label>
                  <div className="book-selection-controls">
                    <button type="button" className="book-selection-btn" onClick={() => setBookRooms(r => Math.max(1, r - 1))} aria-label={t('package.fewerRooms')}>−</button>
                    <span className="book-selection-value">{bookRooms}</span>
                    <button type="button" className="book-selection-btn" onClick={() => setBookRooms(r => Math.min(5, r + 1))} aria-label={t('package.moreRooms')}>+</button>
                  </div>
                  {packageHotelOptions.length > 0 && (
                    <>
                      <label className="book-selection-label" htmlFor="book-hotel-select-mobile">{t('package.hotel')}</label>
                      <select
                        id="book-hotel-select-mobile"
                        className="book-selection-select"
                        value={bookHotelKey || packageHotelOptions[0]?.hotelKey || ''}
                        onChange={(e) => setBookHotelKey(e.target.value)}
                      >
                        {packageHotelOptions.map((opt) => (
                          <option key={opt.hotelKey} value={opt.hotelKey}>{opt.hotelName}</option>
                        ))}
                      </select>
                    </>
                  )}
                  <button
                    type="button"
                    className="reserve-now-from-summary-btn"
                    onClick={() => {
                      const key = bookHotelKey || packageHotelOptions[0]?.hotelKey
                      if (!key || !packageHotelOptions.length) return
                      const opt = packageHotelOptions.find(o => o.hotelKey === key) || packageHotelOptions[0]
                      const selectedHotel = opt.variants[0]
                      const selection = { roomType: 'double', adults: bookAdults, children: 0, children2: 0 }
                      const totalPrice = calculateRoomPrice(selectedHotel, selection)
                      setReserveFormData({
                        name: '',
                        email: '',
                        phone: '',
                        hotelKey: key,
                        hotelName: opt.hotelName,
                        departureDate: selectedHotel.departureDate || '',
                        roomType: 'double',
                        adults: bookAdults,
                        children: 0,
                        children2: 0,
                        totalPrice,
                        selectedHotel,
                        numberOfRooms: bookRooms
                      })
                      setReserveToast(null)
                      setShowReserveModal(true)
                      setShowBookSelection(false)
                    }}
                  >
                    {t('package.reserveNow')}
                  </button>
                  <button type="button" className="book-selection-cancel" onClick={() => setShowBookSelection(false)}>
                    {t('common.cancel')}
                  </button>
                </div>
              )}
            </div>

            <div className="why-card mobile-sidebar-card">
              <h3>{t('package.whyBook')}</h3>
              <ul>
                <li>{t('package.whyBookItem1')}</li>
                <li>{t('package.whyBookItem2')}</li>
                <li>{t('package.whyBookItem3')}</li>
              </ul>
            </div>

            <PackageContactCard className="mobile-sidebar-card" />
            <PackageBrochureCard
              className="mobile-sidebar-card"
              pkg={pkg}
              title={displayTitle}
              priceLabel={formatPackagePrice()}
            />
          </main>

          <aside className="layout-aside">
            <div className="summary-card">
              <p className="summary-card-label">{t('package.summary')}</p>
              <p className="summary-price">{formatPackagePrice()}</p>
              <div className="summary-meta">
                <p className="summary-duration">
                  <Clock size={14} strokeWidth={2} aria-hidden />
                  {pkg.duration}
                </p>
                <p className="summary-destination">
                  <MapPin size={14} strokeWidth={2} aria-hidden />
                  {pkg.destination}
                </p>
              </div>
              {!showBookSelection ? (
                <button
                  type="button"
                  className="book-button full-book-button"
                  onClick={() => details.hotels?.length > 0 && setShowBookSelection(true)}
                >
                  {t('package.bookThisPackage')}
                </button>
              ) : (
                <div className="book-selection-form">
                  <label className="book-selection-label">{t('package.adults')}</label>
                  <div className="book-selection-controls">
                    <button type="button" className="book-selection-btn" onClick={() => setBookAdults(a => Math.max(1, a - 1))} aria-label={t('package.fewerAdults')}>−</button>
                    <span className="book-selection-value">{bookAdults}</span>
                    <button type="button" className="book-selection-btn" onClick={() => setBookAdults(a => Math.min(8, a + 1))} aria-label={t('package.moreAdults')}>+</button>
                  </div>
                  <label className="book-selection-label">{t('package.rooms')}</label>
                  <div className="book-selection-controls">
                    <button type="button" className="book-selection-btn" onClick={() => setBookRooms(r => Math.max(1, r - 1))} aria-label={t('package.fewerRooms')}>−</button>
                    <span className="book-selection-value">{bookRooms}</span>
                    <button type="button" className="book-selection-btn" onClick={() => setBookRooms(r => Math.min(5, r + 1))} aria-label={t('package.moreRooms')}>+</button>
                  </div>
                  {packageHotelOptions.length > 0 && (
                    <>
                      <label className="book-selection-label" htmlFor="book-hotel-select">{t('package.hotel')}</label>
                      <select
                        id="book-hotel-select"
                        className="book-selection-select"
                        value={bookHotelKey || packageHotelOptions[0]?.hotelKey || ''}
                        onChange={(e) => setBookHotelKey(e.target.value)}
                      >
                        {packageHotelOptions.map((opt) => (
                          <option key={opt.hotelKey} value={opt.hotelKey}>{opt.hotelName}</option>
                        ))}
                      </select>
                    </>
                  )}
                  <button
                    type="button"
                    className="reserve-now-from-summary-btn"
                    onClick={() => {
                      const key = bookHotelKey || packageHotelOptions[0]?.hotelKey
                      if (!key || !packageHotelOptions.length) return
                      const opt = packageHotelOptions.find(o => o.hotelKey === key) || packageHotelOptions[0]
                      const selectedHotel = opt.variants[0]
                      const selection = { roomType: 'double', adults: bookAdults, children: 0, children2: 0 }
                      const totalPrice = calculateRoomPrice(selectedHotel, selection)
                      setReserveFormData({
                        name: '',
                        email: '',
                        phone: '',
                        hotelKey: key,
                        hotelName: opt.hotelName,
                        departureDate: selectedHotel.departureDate || '',
                        roomType: 'double',
                        adults: bookAdults,
                        children: 0,
                        children2: 0,
                        totalPrice,
                        selectedHotel,
                        numberOfRooms: bookRooms
                      })
                      setReserveToast(null)
                      setShowReserveModal(true)
                      setShowBookSelection(false)
                    }}
                  >
                    {t('package.reserveNow')}
                  </button>
                  <button type="button" className="book-selection-cancel" onClick={() => setShowBookSelection(false)}>
                    {t('common.cancel')}
                  </button>
                </div>
              )}
            </div>

            <div className="why-card">
              <h3>{t('package.whyBook')}</h3>
              <ul>
                <li>{t('package.whyBookItem1')}</li>
                <li>{t('package.whyBookItem2')}</li>
                <li>{t('package.whyBookItem3')}</li>
              </ul>
            </div>

            <PackageContactCard />
            <PackageBrochureCard
              pkg={pkg}
              title={displayTitle}
              priceLabel={formatPackagePrice()}
            />
          </aside>
        </div>
      </div>

      {showGalleryViewer ? (
        <div
          className="package-gallery-viewer"
          role="dialog"
          aria-modal="true"
          aria-label={t('package.photos')}
          onClick={closeGalleryViewer}
        >
          <button
            type="button"
            className="package-gallery-viewer__close"
            onClick={closeGalleryViewer}
            aria-label={t('common.close', { defaultValue: 'Close' })}
          >
            <X size={22} strokeWidth={2} aria-hidden="true" />
          </button>
          {heroGalleryImages.length > 1 ? (
            <>
              <button
                type="button"
                className="package-gallery-viewer__nav package-gallery-viewer__nav--prev"
                onClick={(event) => {
                  event.stopPropagation()
                  setGalleryViewerIndex(
                    (galleryViewerIndex - 1 + heroGalleryImages.length) % heroGalleryImages.length
                  )
                }}
                aria-label={t('common.previous', { defaultValue: 'Previous' })}
              >
                <ChevronLeft size={28} strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="package-gallery-viewer__nav package-gallery-viewer__nav--next"
                onClick={(event) => {
                  event.stopPropagation()
                  setGalleryViewerIndex((galleryViewerIndex + 1) % heroGalleryImages.length)
                }}
                aria-label={t('common.next', { defaultValue: 'Next' })}
              >
                <ChevronRight size={28} strokeWidth={2} aria-hidden="true" />
              </button>
            </>
          ) : null}
          <figure
            className="package-gallery-viewer__figure"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={heroGalleryImages[galleryViewerIndex]}
              alt={`${displayTitle} — ${galleryViewerIndex + 1}/${heroGalleryImages.length}`}
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <figcaption className="package-gallery-viewer__caption">
              {galleryViewerIndex + 1} / {heroGalleryImages.length}
            </figcaption>
          </figure>
        </div>
      ) : null}

      {/* Reserve Now Modal */}
      {/* Page-level toast for reserve success/error */}
      {reserveToast && (
        <div className={`reserve-toast reserve-toast-${reserveToast.type}`} role="alert">
          {reserveToast.message}
        </div>
      )}

      {showReserveModal && reserveFormData.hotelKey && (
        <div className="reserve-modal-overlay" onClick={() => setShowReserveModal(false)}>
          <div className="reserve-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setShowReserveModal(false)}>×</button>
            
            <div className="modal-header">
              <p className="modal-eyebrow">{t('common.brandName')}</p>
              <h2>{t('package.reservationRequest')}</h2>
              <p className="modal-subtitle">{t('package.reservationIntro')}</p>
            </div>

            {(() => {
              const selectedHotel = reserveFormData.selectedHotel
              const selection = {
                roomType: reserveFormData.roomType || 'double',
                adults: reserveFormData.adults || 1,
                children: reserveFormData.children || 0,
                children2: reserveFormData.children2 || 0
              }
              const totalPrice = reserveFormData.totalPrice || 0
              
              return (
                <>
                  <div className="reservation-summary">
                    <div className="reservation-summary-header">
                      <h3 className="summary-title">{t('package.yourSelection')}</h3>
                    </div>
                    <div className="summary-content">
                      <div className="summary-item">
                        <span className="summary-label">{t('package.packageLabel')}</span>
                        <span className="summary-value">{displayTitle}</span>
                      </div>
                      <div className="summary-item">
                        <span className="summary-label">{t('package.hotel')}</span>
                        <span className="summary-value">{reserveFormData.hotelName}</span>
                      </div>
                      {reserveFormData.departureDate && (
                        <div className="summary-item">
                          <span className="summary-label">{t('package.departureDateLabel')}</span>
                          <span className="summary-value">{reserveFormData.departureDate}</span>
                        </div>
                      )}
                      <div className="summary-item">
                        <span className="summary-label">{t('package.roomType')}</span>
                        <span className="summary-value">
                          {selection.roomType.charAt(0).toUpperCase() + selection.roomType.slice(1)}
                          {selectedHotel && selectedHotel.prices && selectedHotel.prices[selection.roomType] && (
                            <span className="summary-value-note">
                              €{selectedHotel.prices[selection.roomType]}/{t('package.perPerson')}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="summary-item">
                        <span className="summary-label">{t('package.guests')}</span>
                        <span className="summary-value">
                          {selection.adults} {selection.adults !== 1 ? t('package.adults') : t('package.adult')}
                          {selection.children > 0 && `, ${selection.children} ${selection.children !== 1 ? t('package.children') : t('package.child')} (${t('package.child1')})`}
                          {selection.children2 > 0 && `, ${selection.children2} ${selection.children2 !== 1 ? t('package.children') : t('package.child')} (${t('package.child2')})`}
                        </span>
                      </div>
                      <div className="summary-item summary-total">
                        <span className="summary-label">{t('package.totalPrice')}</span>
                        <span className="summary-value">€{totalPrice.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <form 
                    className="reserve-form"
                    onSubmit={async (e) => {
                      e.preventDefault()
                      setReserveSending(true)
                      setReserveToast(null)
                      const peopleStr = `${selection.adults} ${selection.adults !== 1 ? t('package.adults') : t('package.adult')}${selection.children > 0 ? `, ${selection.children} ${selection.children !== 1 ? t('package.children') : t('package.child')} (${t('package.child1')})` : ''}${selection.children2 > 0 ? `, ${selection.children2} ${selection.children2 !== 1 ? t('package.children') : t('package.child')} (${t('package.child2')})` : ''}`
                      const emailBody = `
RESERVATION REQUEST

Package: ${displayTitle}
Hotel: ${reserveFormData.hotelName}
${reserveFormData.departureDate ? `Departure Date: ${reserveFormData.departureDate}\n` : ''}Room Type: ${selection.roomType.charAt(0).toUpperCase() + selection.roomType.slice(1)}
Guests: ${peopleStr}
Total Price: €${totalPrice.toLocaleString()}

Contact Information:
Name: ${reserveFormData.name || 'Not provided'}
Email: ${reserveFormData.email}
Phone: ${reserveFormData.phone}

---
This reservation request was submitted through the Honeywell Travel website.
                      `.trim()

                      const result = await submitWebsiteForm({
                        formType: FORM_TYPES.PACKAGE,
                        name: reserveFormData.name || 'Guest',
                        email: reserveFormData.email,
                        phone: reserveFormData.phone || '',
                        destination: displayTitle || '',
                        travelDates: reserveFormData.departureDate || '',
                        passengers: peopleStr,
                        message: emailBody,
                        honeypot: reserveHoneypot,
                        turnstileToken: reserveTurnstileToken,
                        extraFields: {
                          Hotel: reserveFormData.hotelName,
                          'Room type': selection.roomType,
                          'Total price': `€${totalPrice.toLocaleString()}`,
                        },
                        leadData: {
                          full_name: reserveFormData.name || '',
                          phone: reserveFormData.phone || '',
                          email: reserveFormData.email || '',
                          destination: displayTitle || '',
                          travel_dates: reserveFormData.departureDate || '',
                          number_of_travelers: peopleStr,
                          budget: String(totalPrice || ''),
                          message: emailBody,
                          source: 'Package Form',
                        },
                      })

                      if (result.ok) {
                        setReserveToast({ type: 'success', message: result.message })
                        setShowReserveModal(false)
                        setReserveHoneypot('')
                        setReserveTurnstileToken('')
                        reserveTurnstileRef.current?.reset()
                        setReserveFormData({
                          name: '',
                          email: '',
                          phone: '',
                          hotelKey: null,
                          hotelName: '',
                          departureDate: '',
                          roomType: '',
                          adults: 1,
                          children: 0,
                          children2: 0,
                          totalPrice: 0,
                          selectedHotel: null
                        })
                      } else {
                        setReserveToast({
                          type: 'error',
                          message: formSubmitErrorMessage(result, t) || FORM_ERROR_MESSAGE,
                        })
                      }
                      setReserveSending(false)
                    }}
                  >
                    <HoneypotField value={reserveHoneypot} onChange={(e) => setReserveHoneypot(e.target.value)} />
                    <div className="form-group">
                      <label htmlFor="reserve-name">{t('package.fullName')}</label>
                      <input
                        type="text"
                        id="reserve-name"
                        required
                        value={reserveFormData.name || ''}
                        onChange={(e) => setReserveFormData({ ...reserveFormData, name: e.target.value })}
                        placeholder={t('package.namePlaceholder')}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="reserve-phone">{t('package.contactNumber')}</label>
                      <input
                        type="tel"
                        id="reserve-phone"
                        required
                        value={reserveFormData.phone}
                        onChange={(e) => setReserveFormData({ ...reserveFormData, phone: e.target.value })}
                        placeholder={t('forms.phonePlaceholder')}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="reserve-email">{t('package.emailAddress')}</label>
                      <input
                        type="email"
                        id="reserve-email"
                        required
                        value={reserveFormData.email}
                        onChange={(e) => setReserveFormData({ ...reserveFormData, email: e.target.value })}
                        placeholder={t('forms.emailPlaceholder')}
                      />
                    </div>

                    <TurnstileWidget
                      ref={reserveTurnstileRef}
                      theme="auto"
                      onTokenChange={setReserveTurnstileToken}
                    />

                    <button type="submit" className="submit-reservation-btn" disabled={reserveSending}>
                      {reserveSending ? t('common.sending') : t('package.sendReservation')}
                    </button>
                  </form>
                </>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}

export default PackageFullDetail

