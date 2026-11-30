import fs from 'fs'
import path from 'path'

const dir = '/Users/petridesaalex/Developer/projects/honeywell-travel-fresh/src/data'
const cdp = JSON.parse(
  fs.readFileSync(
    '/Users/petridesaalex/.cursor/browser-logs/cdp-response-Runtime.evaluate-2026-11-30T10-06-32-298Z.json',
    'utf8',
  ),
)
const api = JSON.parse(cdp.result.value)
const listing = JSON.parse(fs.readFileSync(path.join(dir, '_summerListing.json'), 'utf8'))
const listingById = Object.fromEntries(listing.map((p) => [p.id, p]))

const cityByCode = {
  LCA: 'Larnaca, Cyprus',
  PFO: 'Paphos, Cyprus',
  FCO: 'Rome, Italy',
  PRG: 'Prague, Czech Republic',
  DEB: 'Debrecen, Hungary',
  EVN: 'Yerevan, Armenia',
  VAR: 'Varna, Bulgaria',
  MAD: 'Madrid, Spain',
  KRK: 'Krakow, Poland',
  WAW: 'Warsaw, Poland',
  NAP: 'Naples, Italy',
  BTS: 'Bratislava, Slovakia',
  BCN: 'Barcelona, Spain',
  VCE: 'Venice, Italy',
  CHQ: 'Chania, Greece',
  JMK: 'Mykonos, Greece',
  RHO: 'Rhodes, Greece',
  JIK: 'Ikaria, Greece',
  BUD: 'Budapest, Hungary',
  SKG: 'Thessaloniki, Greece',
  ATH: 'Athens, Greece',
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
}

const enTitles = {
  735: 'Rome – Summer in the Eternal City',
  734: 'Prague – A fairy-tale summer',
  733: 'Summer escape to Hungary',
  732: 'Summer escape to Yerevan',
  730: 'Varna – Summer on the Black Sea',
  728: 'Summer escape to Madrid',
  553: 'Summer escape to Krakow',
  552: 'Summer escape to Warsaw',
  375: 'Summer escape to Naples – Sorrento',
  373: 'Summer escapes to Bratislava',
  371: 'Summer escapes to Barcelona',
  370: 'Summer escapes to Venice',
  368: 'Summer escape to Crete – Chania',
  367: 'Summer escapes to Mykonos',
  366: 'Summer escapes to Rhodes',
  354: 'Ikaria in festival rhythm',
  92: 'Armenia – In the shadow of Ararat',
}

const slugs = {
  735: 'romeSummerPackage421',
  734: 'pragueSummerPackage422',
  733: 'debrecenSummerPackage423',
  732: 'yerevanSummerPackage424',
  730: 'varnaSummerPackage425',
  728: 'madridSummerPackage426',
  553: 'krakowSummerPackage427',
  552: 'warsawSummerPackage428',
  375: 'sorrentoSummerPackage429',
  373: 'bratislavaSummerPackage430',
  371: 'barcelonaSummerPackage431',
  370: 'veniceSummerPackage432',
  368: 'chaniaSummerPackage433',
  367: 'mykonosSummerPackage434',
  366: 'rhodesSummerPackage435',
  354: 'ikariaSummerPackage436',
  92: 'armeniaAraratSummerPackage437',
}

const hwIds = {
  735: 421,
  734: 422,
  733: 423,
  732: 424,
  730: 425,
  728: 426,
  553: 427,
  552: 428,
  375: 429,
  373: 430,
  371: 431,
  370: 432,
  368: 433,
  367: 434,
  366: 435,
  354: 436,
  92: 437,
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
  return code === 'PFO' ? 'Paphos' : 'Larnaca'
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
  }
  return map[destination] || '☀️'
}

const imports = []
const packageBlocks = []
const enJsonEntries = []
const ids = [735, 734, 733, 732, 730, 728, 553, 552, 375, 373, 371, 370, 368, 367, 366, 354, 92]

for (const tkId of ids) {
  const d = api[tkId]
  if (!d) {
    console.error('missing', tkId)
    continue
  }
  const list = listingById[tkId] || {}
  const hwId = hwIds[tkId]
  const slug = slugs[tkId]
  const title = String(d.name || '').replace(/\.$/, '')
  const enTitle = enTitles[tkId]
  const price = Number(d.startingPrice || list.startingPrice || 0)
  const days = d.lengthDays || list.lengthDays || 4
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
  const destinationFull = d.destination || list.destination || ''
  const packageType =
    (d.categories || []).some((c) => /Ομαδικό|Group/i.test(c.name)) ||
    list.packageType === 'group'
      ? 'group'
      : 'individual'
  const airline = flightInfo.airline || 'Airline'
  const shortBits = (list.shortDescription || []).map((s) => s.text).filter(Boolean)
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

  const included = [
    `Αεροπορικά εισιτήρια με απευθείας πτήσεις${airline ? ` της ${airline}` : ''}.`,
    packageType === 'group'
      ? `Διαμονή ${nights} διανυκτερεύσεις σύμφωνα με το πρόγραμμα.`
      : `${nightsWord(nights)} στο ξενοδοχείο της επιλογής σας.`,
    'Πρόγευμα καθημερινά.',
    flightInfo.luggageNote || 'Αποσκευές σύμφωνα με τους όρους της αεροπορικής.',
  ]
  const notIncluded = [
    'Μεταφορές από και προς το αεροδρόμιο (εκτός αν αναφέρονται στα περιλαμβανόμενα).',
    'Προαιρετικές εκδρομές και ξεναγήσεις.',
    'Εισιτήρια εισόδου σε αξιοθέατα.',
    'Γεύματα και ποτά πέραν του προγεύματος (εκτός αν αναφέρονται στα περιλαμβανόμενα).',
    'Ταξιδιωτική ασφάλιση.',
    'Προσωπικά έξοδα και οτιδήποτε δεν αναφέρεται στα περιλαμβανόμενα.',
  ]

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

  const block = `  {
    id: ${hwId},
    title: ${JSON.stringify(title)},
    destination: ${JSON.stringify(destination)},
    category: 'Summer Packages',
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
      codeUpdatedAt: '2026-11-30T12:30:00+02:00',
      topKinisisPackageId: ${tkId},
      departureYear: 2027,
      departureDate: ${JSON.stringify(departureDates[0] || fmtDate(firstDeparture))},
      departureDates: ${ser(departureDates.length ? departureDates : [fmtDate(firstDeparture)], 6)},
      departureFrom: ${JSON.stringify(departureFrom)},
      destinationFull: ${JSON.stringify(destinationFull)},
      monthAvailability: ${JSON.stringify(months.join(', ') || 'Summer')},
      roomType: 'Standard Room',
      boardBasis: 'Bed and Breakfast',
      airline: ${JSON.stringify(airline)},
      includedLuggage: ${JSON.stringify(flightInfo.luggageNote || '')},
      coverImage: ${JSON.stringify(cover)},
      thumbnailImage: ${JSON.stringify(cover)},
      note: ${JSON.stringify([...(shortBits), flightInfo.note].filter(Boolean).join('\n'))},
      flights: ${ser(flightInfo.flights, 6)},
      hotels: ${hotelsExport},
      included: ${ser(included, 6)},
      notIncluded: ${ser(notIncluded, 6)},
      notes: [],
      cancellationPolicy: ${JSON.stringify(policyText)},
      termsAndConditions: ${ser(terms, 6)},
      itinerary: [],
      program: ${progExport},
      gallery: ${ser(gallery, 6)},
    },
  }`

  packageBlocks.push(block)
  enJsonEntries.push({ id: hwId, title: enTitle })
  console.log(
    'built',
    hwId,
    tkId,
    title,
    'hotels',
    hotels.length,
    'gallery',
    gallery.length,
    'flights',
    flightInfo.flights.length,
    'periods',
    departureDates.length,
  )
}

const catalog = `/**
 * Top Kinisis summer-season catalogue (Καλοκαιρινές Διακοπές) — ${packageBlocks.length} packages.
 * Category: Summer Packages. Departures year: 2027.
 */

${imports.join('\n')}

export const summerPackagesTopKinisis2027 = [
${packageBlocks.join(',\n')}
]
`

fs.writeFileSync(path.join(dir, 'summerPackagesTopKinisis2027.js'), catalog)
fs.writeFileSync(path.join(dir, '_summerEnTitles.json'), JSON.stringify(enJsonEntries, null, 2))
console.log('\nWROTE catalog with', packageBlocks.length, 'packages')
