import fs from 'fs'
import path from 'path'

const dir = '/Users/petridesaalex/Developer/projects/honeywell-travel-fresh/src/data'
const api = JSON.parse(fs.readFileSync(path.join(dir, '_tk_spring/byId.json'), 'utf8'))
const listing = JSON.parse(fs.readFileSync(path.join(dir, '_tk_spring/listing.json'), 'utf8'))
const listingById = Object.fromEntries(listing.map((p) => [p.id, p]))

/** Existing HW Good Monday packages that already cover these TK ids — do not regenerate. */
const EXISTING_GM_BY_TK = {
  747: 413,
  742: 415,
  741: 416,
  739: 417,
  738: 418,
  736: 419,
  554: 420,
}

const cityByCode = {
  LCA: 'Larnaca, Cyprus',
  PFO: 'Paphos, Cyprus',
  ATH: 'Athens, Greece',
  SKG: 'Thessaloniki, Greece',
  BTS: 'Bratislava, Slovakia',
  MLA: 'Malta',
  VCE: 'Venice, Italy',
  DUB: 'Dublin, Ireland',
  BUD: 'Budapest, Hungary',
  WAW: 'Warsaw, Poland',
  VIE: 'Vienna, Austria',
  PRG: 'Prague, Czech Republic',
  BCN: 'Barcelona, Spain',
  GDN: 'Gdansk, Poland',
  EVN: 'Yerevan, Armenia',
  FCO: 'Rome, Italy',
  AMM: 'Amman, Jordan',
  CAI: 'Cairo, Egypt',
  CMN: 'Casablanca, Morocco',
  RAK: 'Marrakech, Morocco',
  NAP: 'Naples, Italy',
}

const destCountry = {
  Italy: 'Italy',
  'Czech Republic': 'Czech Republic',
  Czechia: 'Czech Republic',
  Hungary: 'Hungary',
  Armenia: 'Armenia',
  Bulgaria: 'Bulgaria',
  Spain: 'Spain',
  Poland: 'Poland',
  Slovakia: 'Slovakia',
  Greece: 'Greece',
  Malta: 'Malta',
  Ireland: 'Ireland',
  Austria: 'Austria',
  Jordan: 'Jordan',
  Morocco: 'Morocco',
  Egypt: 'Egypt',
}

const enTitles = {
  781: 'Thessaloniki - Kastoria - Blooming Peach and Cherry Trees',
  775: 'Bratislava',
  773: 'Malta',
  772: "April Fools' Day with the Flavor of Greece: Athens & Nafplio",
  768: 'Venice',
  766: 'Dublin',
  763: 'Budapest',
  759: 'Warsaw',
  758: 'March 25th: On the Paths of History – Athens & Nafplio',
  751: 'Carnival Revelry in Xanthi',
  750: 'Carnival celebration in Patras',
  746: 'Vienna',
  744: 'Prague',
  740: 'Carnival celebration in Thessaloniki',
  729: 'Thessaloniki – Nymphs of Epirus',
  571: 'Armenia with Elena Tanou',
  565: 'March 25th in Magical Rome',
  547: 'A Journey to Magical Morocco',
  374: 'Blooming Peach and Cherry Trees',
  231: 'Clean Monday in Warsaw',
  227: 'Cairo & Alexandria – In the Footsteps of the Pharaohs',
  134: 'Clean Monday in Armenia',
}

const slugs = {
  781: 'thessalonikiKastoriaSpringPackage438',
  775: 'bratislavaSpringPackage439',
  773: 'maltaSpringPackage440',
  772: 'athensNafplioAprilFoolsSpringPackage441',
  768: 'veniceSpringPackage442',
  766: 'dublinSpringPackage443',
  763: 'budapestSpringPackage444',
  759: 'warsawSpringPackage445',
  758: 'athensNafplioMarch25SpringPackage446',
  751: 'xanthiCarnivalSpringPackage447',
  750: 'patrasCarnivalSpringPackage448',
  746: 'viennaSpringPackage449',
  744: 'pragueSpringPackage450',
  740: 'thessalonikiCarnivalSpringPackage451',
  729: 'thessalonikiEpirusSpringPackage452',
  571: 'armeniaElenaSpringPackage453',
  565: 'romeMarch25SpringPackage454',
  547: 'moroccoSpringPackage455',
  374: 'naousaBloomingSpringPackage456',
  231: 'warsawGreenMondayPackage457',
  227: 'cairoAlexandriaSpringPackage458',
  134: 'armeniaGreenMondayPackage459',
}

const hwIds = {
  781: 438,
  775: 439,
  773: 440,
  772: 441,
  768: 442,
  766: 443,
  763: 444,
  759: 445,
  758: 446,
  751: 447,
  750: 448,
  746: 449,
  744: 450,
  740: 451,
  729: 452,
  571: 453,
  565: 454,
  547: 455,
  374: 456,
  231: 457,
  227: 458,
  134: 459,
}

const monthNames = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function star(s) {
  if (s == null) return 4
  const m = String(s).match(/(\d)/)
  return m ? Number(m[1]) : 4
}

function htmlToText(html) {
  if (!html) return ''
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/<\/?(div|span|section|article|figure|figcaption)[^>]*>/gi, '')
    .replace(/<h1[^>]*>/gi, '\n\n')
    .replace(/<\/h1>/gi, '\n\n')
    .replace(/<h2[^>]*>/gi, '\n\n')
    .replace(/<\/h2>/gi, '\n\n')
    .replace(/<h3[^>]*>/gi, '\n\n')
    .replace(/<\/h3>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function fmtDate(iso) {
  if (!iso) return ''
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

function luggageText(f) {
  const hand = f.handLuggageWeight || 0
  const hold = f.holdLuggageWeight || 0
  const parts = []
  parts.push(
    f.allowFreeCarryOnLuggage
      ? `Χειραποσκευή: ${hand} kg περιλαμβάνεται`
      : `Χειραποσκευή: ${hand} kg`,
  )
  parts.push(
    f.allowFreeCheckedLuggage && hold > 0
      ? `Παραδοτέα αποσκευή: ${hold} kg περιλαμβάνεται`
      : `Παραδοτέα αποσκευή: ${hold} kg`,
  )
  return parts.join(' · ')
}

function includedLuggageNote(f) {
  const hand = f.handLuggageWeight || 0
  const hold = f.holdLuggageWeight || 0
  if (hold > 0 && f.allowFreeCheckedLuggage) {
    return `Μία αποσκευή ${hold} κιλών και μία χειραποσκευή ${hand} κιλών ανά άτομο`
  }
  if (hand > 0) {
    return `Μία μικρή προσωπική τσάντα και μία αποσκευή ${hand} κιλών ανά άτομο`
  }
  return 'Αποσκευές σύμφωνα με τους όρους της αεροπορικής εταιρείας'
}

function mapFlight(f, direction) {
  const legsSrc = f.itinerary || []
  const luggage = luggageText(f)
  const legs = legsSrc.map((leg) => ({
    type: 'segment',
    fromCode: leg.fromAirportCode,
    fromName: leg.fromAirportName,
    fromCity: cityByCode[leg.fromAirportCode] || leg.fromAirportName,
    depart: leg.departureTime,
    toCode: leg.toAirportCode,
    toName: leg.toAirportName,
    toCity: cityByCode[leg.toAirportCode] || leg.toAirportName,
    arrive: leg.arrivalTime,
    flight: leg.flightNumber,
    luggage,
    ...(leg.isArrivalNextDay ? { note: 'Αυτή η πτήση φθάνει την επόμενη μέρα' } : {}),
  }))
  const fromCode = legs[0]?.fromCode
  const toCode = legs[legs.length - 1]?.toCode
  const obj = {
    direction,
    date: fmtDate(f.departureDate),
    route: `${(cityByCode[fromCode] || fromCode).split(',')[0]} (${fromCode}) → ${(cityByCode[toCode] || toCode).split(',')[0]} (${toCode})`,
    luggage,
    legs,
  }
  if (legsSrc.some((l) => l.isArrivalNextDay)) {
    obj.note = 'Αυτή η πτήση φθάνει την επόμενη μέρα'
  }
  return obj
}

function formatPolicy(policy) {
  const rules = policy?.rules || []
  if (!rules.length) return 'Σύμφωνα με τους όρους του πακέτου.'
  if (
    rules.length === 1 &&
    Number(rules[0].timeMultiplier) === 100 &&
    rules[0].penaltyValue === '100.00'
  ) {
    return '100 ημέρες πριν την άφιξη\n\n100% ανά κράτηση'
  }
  const parts = []
  for (const r of rules) {
    if (r.basicType === 'After Booking' && r.penaltyUnit === 'Money') {
      parts.push(
        `Σε περίπτωση ακύρωσης αμέσως μετά την κράτηση: €${Number(r.penaltyValue).toFixed(0)} ανά άτομο.`,
      )
    } else if (r.basicType === 'Before Arrival') {
      const pct = Number(r.penaltyValue).toFixed(0)
      const days = r.timeMultiplier
      if (days === 0) {
        parts.push(`Ακύρωση 0 ημέρες πριν / μη εμφάνιση: ${pct}% της συνολικής τιμής.`)
      } else {
        parts.push(
          `Ακύρωση έως ${days} ημέρες πριν την άφιξη: ${pct}% ${r.penaltyType === 'Per Pax' ? 'ανά άτομο' : 'της συνολικής τιμής'}.`,
        )
      }
    }
  }
  return parts.join('\n') || 'Σύμφωνα με τους όρους του πακέτου.'
}

function formatTerms(policy) {
  const rules = policy?.rules || []
  if (rules.length === 1 && Number(rules[0].timeMultiplier) === 100) {
    return ['100 ημέρες πριν την άφιξη: 100% ανά κράτηση.']
  }
  return rules.map((r) => {
    if (r.basicType === 'After Booking' && r.penaltyUnit === 'Money') {
      return `Μετά την κράτηση: €${Number(r.penaltyValue).toFixed(0)} ανά άτομο.`
    }
    const pct = Number(r.penaltyValue).toFixed(0)
    const days = r.timeMultiplier
    if (days === 0) return `0 ημέρες πριν / no-show: ${pct}% ανά κράτηση.`
    return `${days} ημέρες πριν την άφιξη: ${pct}% ανά κράτηση.`
  })
}

function escTemplate(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')
}

function hotelImage(h, fallback) {
  const img =
    Array.isArray(h.images) && h.images[0]
      ? typeof h.images[0] === 'string'
        ? h.images[0]
        : h.images[0].url || h.images[0].src
      : null
  return img || fallback
}

function buildHotels(d, cover, nights, firstDeparture) {
  const hotelByCode = Object.fromEntries((d.hotels || []).map((h) => [String(h.code), h]))
  const rates = d.hotelRates || []
  const byHotel = new Map()
  for (const rate of rates) {
    const dates = rate.periodStartDates || []
    if (firstDeparture && dates.length && !dates.includes(firstDeparture)) continue
    const pp = Number(rate.adultPrices?.['2'] || rate.adultPrices?.[2] || 0)
    if (!pp) continue
    const code = String(rate.hotelCode)
    const prev = byHotel.get(code)
    if (!prev || pp < prev.pp) byHotel.set(code, { rate, pp })
  }
  if (byHotel.size === 0) {
    for (const rate of rates) {
      const pp = Number(rate.adultPrices?.['2'] || rate.adultPrices?.[2] || 0)
      if (!pp) continue
      const code = String(rate.hotelCode)
      const prev = byHotel.get(code)
      if (!prev || pp < prev.pp) byHotel.set(code, { rate, pp })
    }
  }
  return [...byHotel.values()]
    .map(({ rate, pp }) => {
      const h = hotelByCode[String(rate.hotelCode)] || {}
      const room = rate.roomVariation || 'Standard'
      return {
        name: h.name || String(rate.hotelCode),
        stars: star(h.category || h.hotelRating),
        roomType: /room/i.test(room) ? room : `${room} Room`,
        boardBasis: rate.boardVariation || 'Bed and Breakfast',
        location: [h.city, h.countryCode].filter(Boolean).join(', ') || d.destination,
        image: hotelImage(h, cover),
        nights,
        departureDate: fmtDate(firstDeparture),
        packagePrice: Math.round(pp * 2),
        prices: { double: pp },
        note: `${nights} διανυκτερεύσεις με πρόγευμα`,
      }
    })
    .sort((a, b) => a.prices.double - b.prices.double)
}

function buildFlightsForFirstPeriod(d) {
  const period = (d.periods || []).find((p) => p.available !== false) || d.periods?.[0]
  if (!period) return { flights: [], airline: '', note: '', period, luggageNote: '' }
  const byId = Object.fromEntries((d.flights || []).map((f) => [f.id, f]))
  let outbound = byId[period.outboundFlightId]
  let ret = byId[period.returnFlightId]
  if (!outbound || !ret) {
    const sorted = [...(d.flights || [])].sort((a, b) =>
      String(a.departureDate).localeCompare(String(b.departureDate)),
    )
    outbound = sorted[0]
    ret = sorted[sorted.length - 1]
  }
  if (!outbound || !ret) return { flights: [], airline: '', note: '', period, luggageNote: '' }
  const flights = [mapFlight(outbound, 'Departure'), mapFlight(ret, 'Return')]
  return {
    flights,
    airline: outbound.airlineName || '',
    note: `Αναχώρηση: ${flights[0].date} ${outbound.itinerary?.[0]?.flightNumber || ''} ${outbound.itinerary?.[0]?.departureTime || ''} ${outbound.itinerary?.[0]?.fromAirportCode} → ${outbound.itinerary?.[0]?.toAirportCode} · Επιστροφή: ${flights[1].date} ${ret.itinerary?.[0]?.flightNumber || ''} ${ret.itinerary?.[0]?.departureTime || ''} ${ret.itinerary?.[0]?.fromAirportCode} → ${ret.itinerary?.[0]?.toAirportCode}`,
    period,
    luggageNote: includedLuggageNote(outbound),
  }
}

function departureFromCode(code) {
  if (code === 'PFO') return 'Paphos'
  if (code === 'ATH') return 'Athens'
  return 'Larnaca'
}

function durationLabel(days) {
  const nights = Math.max(1, days - 1)
  return `${days} Μέρες / ${nights} Νύχτες`
}

function nightsWord(n) {
  if (n === 1) return 'Μία διανυκτέρευση'
  if (n === 3) return 'Τρεις διανυκτερεύσεις'
  if (n === 4) return 'Τέσσερις διανυκτερεύσεις'
  return `${n} διανυκτερεύσεις`
}

function ser(value, indent = 0) {
  const pad = ' '.repeat(indent)
  const pad2 = ' '.repeat(indent + 2)
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return String(value)
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    return (
      '[\n' +
      value.map((item) => pad2 + ser(item, indent + 2) + ',').join('\n') +
      '\n' +
      pad +
      ']'
    )
  }
  if (value && typeof value === 'object') {
    const lines = Object.entries(value).map(
      ([k, v]) => `${pad2}${k}: ${ser(v, indent + 2)},`,
    )
    return '{\n' + lines.join('\n') + '\n' + pad + '}'
  }
  return JSON.stringify(value)
}

function emojiFor(destination) {
  const map = {
    Greece: '🇬🇷',
    Italy: '🇮🇹',
    Spain: '🇪🇸',
    Poland: '🇵🇱',
    'Czech Republic': '🇨🇿',
    Hungary: '🇭🇺',
    Armenia: '🇦🇲',
    Bulgaria: '🇧🇬',
    Slovakia: '🇸🇰',
    Malta: '🇲🇹',
    Ireland: '🇮🇪',
    Austria: '🇦🇹',
    Jordan: '🇯🇴',
    Morocco: '🇲🇦',
    Egypt: '🇪🇬',
  }
  return map[destination] || '🌸'
}

function sectionPoints(sections, titleMatch) {
  const sec = (sections || []).find((s) => titleMatch.test(s.title || ''))
  return (sec?.points || []).map((p) => String(p).replace(/^[•\t\s]+/, '').trim()).filter(Boolean)
}

const imports = []
const packageBlocks = []
const enJsonEntries = []
const sortMeta = []

// Full TK Spring order (including existing GM duplicates — recorded for sortOrder patching)
for (let i = 0; i < listing.length; i++) {
  const tkId = listing[i].id
  const sortOrder = i + 1
  if (EXISTING_GM_BY_TK[tkId]) {
    sortMeta.push({
      tkId,
      hwId: EXISTING_GM_BY_TK[tkId],
      sortOrder,
      reuse: true,
    })
    continue
  }

  const d = api[String(tkId)] || api[tkId]
  if (!d) {
    console.error('missing', tkId)
    continue
  }
  const list = listingById[tkId] || {}
  const hwId = hwIds[tkId]
  const slug = slugs[tkId]
  if (!hwId || !slug) {
    console.error('no mapping', tkId)
    continue
  }

  const title = String(d.name || '').replace(/\.$/, '')
  const enTitle = enTitles[tkId]
  const price = Number(d.startingPrice || list.startingPrice || 0)
  const days = d.lengthDays || list.days || 4
  const nights = Math.max(1, days - 1)
  const cover = d.imageUrl || list.imageUrl
  const gallery = (d.images || [])
    .map((img) => (typeof img === 'string' ? img : img.url))
    .filter(Boolean)
  if (cover && !gallery.includes(cover)) gallery.unshift(cover)

  const periods = (d.periods || []).filter((p) => p.available !== false && !p.isPast)
  const departureDates = periods.map((p) => fmtDate(p.startDate)).filter(Boolean)
  const firstDeparture = periods[0]?.startDate || d.periods?.[0]?.startDate
  const months = [
    ...new Set(
      periods
        .map((p) => monthNames[Number((p.startDate || '').split('-')[1])])
        .filter(Boolean),
    ),
  ]

  const flightInfo = buildFlightsForFirstPeriod(d)
  const hotels = buildHotels(d, cover, nights, firstDeparture)
  const depCode =
    list.departureAirportCode || flightInfo.flights[0]?.legs?.[0]?.fromCode || 'LCA'
  const departureFrom = departureFromCode(depCode)
  const country = list.country || (d.destination || '').split(',').pop()?.trim() || ''
  const destination = destCountry[country] || country || 'Europe'
  const destinationFull = d.destination || `${list.city}, ${list.country}` || ''
  const city = list.city || (destinationFull.split(',')[0] || '').trim()
  const cats = d.categories || []
  const isGoodMonday = cats.some((c) => /Καθαρά|Δευτέρα|Good Monday/i.test(c.name))
  const isCityEscapes = cats.some((c) => /Αποδράσεις|City Escape/i.test(c.name))
  const packageType =
    cats.some((c) => /Ομαδικό|Group/i.test(c.name)) || list.packageType === 'group'
      ? 'group'
      : 'individual'
  const airline = flightInfo.airline || 'Airline'
  const shortBits = (list.shortDescription || d.design?.shortDescription || [])
    .map((s) => s.text)
    .filter(Boolean)
  const description = shortBits.length
    ? `${title}. ${shortBits.join('. ')}. Από €${price}.`
    : `${title}. Από €${price}.`
  const overview = d.design?.overviewContent || description
  const programTextReal = [
    d.design?.overviewTitle || title,
    overview,
    htmlToText(d.design?.program || ''),
  ]
    .filter(Boolean)
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  const policyText = formatPolicy(d.policy)
  const terms = formatTerms(d.policy)

  const sections = d.design?.additionalSections || []
  let included = sectionPoints(sections, /Περιλαμβάνονται|Included/i)
  let notIncluded = sectionPoints(sections, /Δεν περιλαμβάνονται|Not included/i)
  const notes = sectionPoints(sections, /Σημείωση|Note/i)

  if (!included.length) {
    included = [
      `Αεροπορικά εισιτήρια${airline ? ` με ${airline}` : ''}.`,
      packageType === 'group'
        ? `Διαμονή ${nights} διανυκτερεύσεις σύμφωνα με το πρόγραμμα.`
        : `${nightsWord(nights)} στο ξενοδοχείο της επιλογής σας.`,
      'Πρόγευμα καθημερινά.',
      flightInfo.luggageNote || 'Αποσκευές σύμφωνα με τους όρους της αεροπορικής.',
    ]
  }
  if (!notIncluded.length) {
    notIncluded = [
      'Μεταφορές από και προς το αεροδρόμιο (εκτός αν αναφέρονται στα περιλαμβανόμενα).',
      'Προαιρετικές εκδρομές και ξεναγήσεις.',
      'Εισιτήρια εισόδου σε αξιοθέατα.',
      'Γεύματα και ποτά πέραν του προγεύματος (εκτός αν αναφέρονται στα περιλαμβανόμενα).',
      'Ταξιδιωτική ασφάλιση.',
      'Προσωπικά έξοδα και οτιδήποτε δεν αναφέρεται στα περιλαμβανόμενα.',
    ]
  }

  const category = isGoodMonday ? 'Good Monday' : 'Spring'
  const extraCategories = []
  if (isGoodMonday) extraCategories.push('Spring')
  if (isCityEscapes) extraCategories.push('City Escapes')

  const hotelsExport = `${slug}Hotels`
  const hotelsFile = `${slug}Hotels.js`
  fs.writeFileSync(
    path.join(dir, hotelsFile),
    `/** Hotel inventory for package ${hwId} (${title} / TK ${tkId}) */\n\nexport const ${hotelsExport} = ${ser(hotels, 0)}\n`,
  )

  const progExport = `${slug}Program`
  const progFile = `${slug}Program.js`
  fs.writeFileSync(
    path.join(dir, progFile),
    `/** Program copy for package ${hwId} (${title} / TK ${tkId}) */\nexport const ${progExport} = {\n  introduction: \`${escTemplate(programTextReal)}\`,\n}\n`,
  )

  imports.push(`import { ${hotelsExport} } from './${hotelsFile}'`)
  imports.push(`import { ${progExport} } from './${progFile}'`)

  const extraLine =
    extraCategories.length > 0
      ? `\n    extraCategories: ${JSON.stringify(extraCategories)},`
      : ''

  const block = `  {
    id: ${hwId},
    sortOrder: ${sortOrder},
    city: ${JSON.stringify(city)},
    title: ${JSON.stringify(title)},
    destination: ${JSON.stringify(destination)},
    category: ${JSON.stringify(category)},${extraLine}
    price: ${price},
    duration: ${JSON.stringify(durationLabel(days))},
    description: ${JSON.stringify(description)},
    longDescription: ${JSON.stringify(overview)},
    image: ${JSON.stringify(emojiFor(destination))},
    featured: true,
    packageType: ${JSON.stringify(packageType)},
    i18n: {
      el: { title: ${JSON.stringify(title)} },
      en: {
        title: ${JSON.stringify(enTitle)},
        description: ${JSON.stringify(`${enTitle}. From €${price}.`)},
      },
    },
    details: {
      codeUpdatedAt: '2026-11-30T14:00:00+02:00',
      topKinisisPackageId: ${tkId},
      departureYear: 2027,
      departureDate: ${JSON.stringify(departureDates[0] || fmtDate(firstDeparture))},
      departureDates: ${ser(departureDates.length ? departureDates : [fmtDate(firstDeparture)], 6)},
      departureFrom: ${JSON.stringify(departureFrom)},
      destinationFull: ${JSON.stringify(destinationFull)},
      monthAvailability: ${JSON.stringify(months.join(', ') || 'Spring')},
      roomType: 'Standard Room',
      boardBasis: 'Bed and Breakfast',
      airline: ${JSON.stringify(airline)},
      includedLuggage: ${JSON.stringify(flightInfo.luggageNote || '')},
      coverImage: ${JSON.stringify(cover)},
      thumbnailImage: ${JSON.stringify(cover)},
      note: ${JSON.stringify([...(shortBits), flightInfo.note].filter(Boolean).join('\\n'))},
      flights: ${ser(flightInfo.flights, 6)},
      hotels: ${hotelsExport},
      included: ${ser(included, 6)},
      notIncluded: ${ser(notIncluded, 6)},
      notes: ${ser(notes, 6)},
      cancellationPolicy: ${JSON.stringify(policyText)},
      termsAndConditions: ${ser(terms, 6)},
      itinerary: [],
      program: ${progExport},
      gallery: ${ser(gallery, 6)},
    },
  }`

  packageBlocks.push(block)
  enJsonEntries.push({ id: hwId, title: enTitle })
  sortMeta.push({ tkId, hwId, sortOrder, reuse: false, category, extraCategories })
  console.log(
    'built',
    hwId,
    tkId,
    category,
    title.slice(0, 40),
    'hotels',
    hotels.length,
    'flights',
    flightInfo.flights.length,
    'from',
    departureFrom,
  )
}

const catalog = `/**
 * Top Kinisis spring-season catalogue (Άνοιξη) — ${packageBlocks.length} new packages.
 * Reuses existing Good Monday HW ids for overlapping TK packages (see EXISTING_GM_BY_TK).
 * Category: Spring (or Good Monday + extraCategories Spring). Departures year: 2027.
 */

${imports.join('\n')}

export const springPackagesFresh2027 = [
${packageBlocks.join(',\n')}
]
`

fs.writeFileSync(path.join(dir, 'springPackagesFresh2027.js'), catalog)
fs.writeFileSync(path.join(dir, '_springEnTitles.json'), JSON.stringify(enJsonEntries, null, 2))
fs.writeFileSync(path.join(dir, '_springSortMeta.json'), JSON.stringify(sortMeta, null, 2))
console.log('\nWROTE catalog with', packageBlocks.length, 'packages')
console.log('Reuse GM:', sortMeta.filter((s) => s.reuse))
