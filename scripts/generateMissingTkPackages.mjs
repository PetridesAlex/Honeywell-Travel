/**
 * Generate the missing Top Kinisis Cyprus (topkinisis.com) packages
 * that are not already in the Honeywell catalogue.
 */
import fs from 'fs'
import path from 'path'

const dir = '/Users/petridesaalex/Developer/projects/honeywell-travel-fresh/src/data'
const missing = JSON.parse(fs.readFileSync(path.join(dir, '_tk_all/missing.json'), 'utf8'))
const api = JSON.parse(fs.readFileSync(path.join(dir, '_tk_all/byId_missing.json'), 'utf8'))
const listingById = Object.fromEntries(missing.map((p) => [p.id, p]))

const START_HW_ID = 460

const CAT_MAP = {
  Συναυλίες: 'Concerts',
  'Ποδοσφαιρικοί Αγώνες': 'Football Matches',
  'Φόρμουλα 1': 'Formula 1',
  'Αθλητικές Εκδηλώσεις': 'Sporting Events',
  'Kαθαρά Δευτέρα': 'Good Monday',
  'Καθαρά Δευτέρα': 'Good Monday',
  Χριστούγεννα: 'Christmas',
  Πρωτοχρονιά: "New Year's Day",
  Πάσχα: 'Easter',
  Άνοιξη: 'Spring',
  'Καλοκαιρινές Διακοπές': 'Summer Holidays',
  'Αποδράσεις σε Πόλεις': 'City Escapes',
  'Topique Experience': 'Topique Experience',
}

const PRIMARY_ORDER = [
  'Concerts',
  'Football Matches',
  'Formula 1',
  'Sporting Events',
  'Good Monday',
  'Christmas',
  "New Year's Day",
  'Easter',
  'Spring',
  'Summer Holidays',
  'City Escapes',
  'Topique Experience',
]

const cityByCode = {
  LCA: 'Larnaca, Cyprus',
  PFO: 'Paphos, Cyprus',
  ATH: 'Athens, Greece',
  SKG: 'Thessaloniki, Greece',
  AMS: 'Amsterdam, Netherlands',
  BCN: 'Barcelona, Spain',
  BER: 'Berlin, Germany',
  BTS: 'Bratislava, Slovakia',
  BUD: 'Budapest, Hungary',
  BVA: 'Paris, France',
  CAI: 'Cairo, Egypt',
  CDG: 'Paris, France',
  CMB: 'Colombo, Sri Lanka',
  DXB: 'Dubai, UAE',
  EVN: 'Yerevan, Armenia',
  FCO: 'Rome, Italy',
  FRA: 'Frankfurt, Germany',
  HER: 'Heraklion, Greece',
  KIX: 'Osaka, Japan',
  KRK: 'Krakow, Poland',
  LGW: 'London, United Kingdom',
  LHR: 'London, United Kingdom',
  MAD: 'Madrid, Spain',
  MXP: 'Milan, Italy',
  NRT: 'Tokyo, Japan',
  PEK: 'Beijing, China',
  PRG: 'Prague, Czech Republic',
  PVG: 'Shanghai, China',
  SOF: 'Sofia, Bulgaria',
  STN: 'London, United Kingdom',
  VCE: 'Venice, Italy',
  VIE: 'Vienna, Austria',
  VNO: 'Vilnius, Lithuania',
  WAW: 'Warsaw, Poland',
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
  France: 'France',
  'United Kingdom': 'United Kingdom',
  Netherlands: 'Netherlands',
  Lithuania: 'Lithuania',
  Germany: 'Germany',
  China: 'China',
  Japan: 'Japan',
  Turkey: 'Turkey',
  'Sri Lanka': 'Sri Lanka',
  UAE: 'Middle East',
}

const PLACE_EN = {
  Αθήνα: 'Athens',
  Αθηνα: 'Athens',
  Θεσσαλονίκη: 'Thessaloniki',
  Χαλκιδική: 'Halkidiki',
  Μιλάνο: 'Milan',
  Κρακοβία: 'Kraków',
  Άμστερνταμ: 'Amsterdam',
  Αμστερνταμ: 'Amsterdam',
  Παρίσι: 'Paris',
  Λονδίνο: 'London',
  Ρώμη: 'Rome',
  Βαρκελώνη: 'Barcelona',
  Βουδαπέστη: 'Budapest',
  Πράγα: 'Prague',
  Βιέννη: 'Vienna',
  Βαρσοβία: 'Warsaw',
  Βενετία: 'Venice',
  Μαδρίτη: 'Madrid',
  Ερεβάν: 'Yerevan',
  Αρμενία: 'Armenia',
  Βερολίνο: 'Berlin',
  Φρανκφούρτη: 'Frankfurt',
  Σόφια: 'Sofia',
  Βίλνιους: 'Vilnius',
  Μπρατισλάβα: 'Bratislava',
  Μάλτα: 'Malta',
  Δουβλίνο: 'Dublin',
  Κάιρο: 'Cairo',
  Αλεξάνδρεια: 'Alexandria',
  Κωνσταντινούπολη: 'Constantinople',
  Τόκιο: 'Tokyo',
  Πεκίνο: 'Beijing',
  Σαγκάη: 'Shanghai',
  Κολόμπο: 'Colombo',
  Ναύπλιο: 'Nafplio',
  Πάτρα: 'Patras',
  Ξάνθη: 'Xanthi',
  Καστοριά: 'Kastoria',
  Disneyland: 'Disneyland',
  Μόνζα: 'Monza',
  'Real Betis': 'Real Betis',
  Barcelona: 'Barcelona',
}

const KNOWN_EN = {
  784: 'Sting in Halkidiki',
  783: 'Scorpions in Milan',
  782: 'Scorpions in Kraków',
  780: 'U2 in Amsterdam',
  779: 'U2 in Milan',
  755: 'Welcoming the New Year in Athens',
  737: 'Spring escape to Yerevan',
}

function mapCategories(greekCats) {
  const mapped = []
  for (const g of greekCats || []) {
    if (CAT_MAP[g] && !mapped.includes(CAT_MAP[g])) mapped.push(CAT_MAP[g])
  }
  return PRIMARY_ORDER.filter((c) => mapped.includes(c)).concat(
    mapped.filter((c) => !PRIMARY_ORDER.includes(c)),
  )
}

function toEnTitle(greek) {
  let s = String(greek || '')
  // Vs patterns for football
  s = s.replace(/\s+Vs\s+/gi, ' vs ')
  // common Greek prepositions → in
  s = s.replace(/\s+στην\s+/gi, ' in ')
  s = s.replace(/\s+στον\s+/gi, ' in ')
  s = s.replace(/\s+στη\s+/gi, ' in ')
  s = s.replace(/\s+στο\s+/gi, ' in ')
  s = s.replace(/\s+με\s+τους\s+/gi, ' with ')
  s = s.replace(/\s+με\s+/gi, ' with ')
  s = s.replace(/\s+&\s+/g, ' & ')
  // replace known places (longest first)
  const places = Object.keys(PLACE_EN).sort((a, b) => b.length - a.length)
  for (const g of places) {
    s = s.split(g).join(PLACE_EN[g])
  }
  // leftover Greek phrase helpers
  const phrase = [
    ['Καλωσορίζοντας τον Νέο Χρόνο', 'Welcoming the New Year'],
    ['Ανοιξιάτικη απόδραση', 'Spring escape'],
    ['Χριστουγεννιάτικη Μαγεία', 'Christmas Magic'],
    ['Χριστούγεννα', 'Christmas'],
    ['Πρωτοχρονιά', "New Year's"],
    ['Πάσχα', 'Easter'],
    ['Καθαρά Δευτέρα', 'Clean Monday'],
    ['Αποκριάτικο ξεφάντωμα', 'Carnival celebration'],
    ['Αποκριάτικο Ξεφάντωμα', 'Carnival Revelry'],
    ['Formula 1', 'Formula 1'],
  ]
  for (const [g, e] of phrase) s = s.split(g).join(e)
  // If still mostly Greek, keep original Greek as fallback title for EN
  const greekLeft = (s.match(/[\u0370-\u03FF]/g) || []).join('')
  if (greekLeft.length > 8) return String(greek)
  return s.replace(/\s+/g, ' ').trim()
}

function slugify(name, hwId) {
  const base = String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join('')
  const clean = base.replace(/[^a-zA-Z0-9]/g, '') || 'package'
  return `${clean}Package${hwId}`
}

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
    .replace(/<h[1-3][^>]*>/gi, '\n\n')
    .replace(/<\/h[1-3]>/gi, '\n\n')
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
  const byF = Object.fromEntries((d.flights || []).map((f) => [f.id, f]))
  let outbound = byF[period.outboundFlightId]
  let ret = byF[period.returnFlightId]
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

function emojiFor(destination, category) {
  if (category === 'Concerts') return '🎤'
  if (category === 'Football Matches') return '⚽'
  if (category === 'Formula 1') return '🏎️'
  if (category === 'Sporting Events') return '🏆'
  if (category === 'Christmas' || category === "New Year's Day") return '🎄'
  if (category === 'Easter') return '🐣'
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
    France: '🇫🇷',
    'United Kingdom': '🇬🇧',
    Netherlands: '🇳🇱',
    Germany: '🇩🇪',
    Austria: '🇦🇹',
    China: '🇨🇳',
    Japan: '🇯🇵',
    Turkey: '🇹🇷',
    Egypt: '🇪🇬',
    'Sri Lanka': '🇱🇰',
    Lithuania: '🇱🇹',
  }
  return map[destination] || '✈️'
}

function sectionPoints(sections, titleMatch) {
  const sec = (sections || []).find((s) => titleMatch.test(s.title || ''))
  return (sec?.points || [])
    .map((p) => String(p).replace(/^[•\t\s]+/, '').trim())
    .filter(Boolean)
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

const imports = []
const packageBlocks = []
const enJsonEntries = []
const idMap = []

missing.forEach((list, index) => {
  const tkId = list.id
  const d = api[String(tkId)] || api[tkId]
  if (!d) {
    console.error('missing detail', tkId)
    return
  }
  const hwId = START_HW_ID + index
  const cats = mapCategories(list.categories || (d.categories || []).map((c) => c.name))
  const category = cats[0] || 'Concerts'
  const extraCategories = cats.slice(1)
  const title = String(d.name || list.name || '').replace(/\.$/, '')
  const enTitle = KNOWN_EN[tkId] || toEnTitle(title)
  const slug = slugify(enTitle || title, hwId)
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
  const destinationFull = d.destination || list.destination || `${list.city}, ${list.country}`
  const city = list.city || (destinationFull.split(',')[0] || '').trim()
  const packageType =
    (list.categories || []).some((c) => /Ομαδικό|Group/i.test(c)) ||
    (d.categories || []).some((c) => /Ομαδικό|Group/i.test(c.name))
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

  const sortOrder = list.i + 1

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
    image: ${JSON.stringify(emojiFor(destination, category))},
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
      codeUpdatedAt: '2026-11-30T15:00:00+02:00',
      topKinisisPackageId: ${tkId},
      departureYear: ${Number((firstDeparture || '2027').slice(0, 4)) || 2027},
      departureDate: ${JSON.stringify(departureDates[0] || fmtDate(firstDeparture))},
      departureDates: ${ser(departureDates.length ? departureDates : [fmtDate(firstDeparture)], 6)},
      departureFrom: ${JSON.stringify(departureFrom)},
      destinationFull: ${JSON.stringify(destinationFull)},
      monthAvailability: ${JSON.stringify(months.join(', ') || 'All year')},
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
  enJsonEntries.push({ id: hwId, tkId, title: enTitle, category, extraCategories })
  idMap.push({ hwId, tkId, category, extraCategories, sortOrder })
  console.log('built', hwId, tkId, category, enTitle.slice(0, 50), '€' + price)
})

const catalog = `/**
 * Top Kinisis Cyprus catalogue — missing packages (${packageBlocks.length}).
 * Completes the topkinisis.com set alongside Spring / Summer / Good Monday already imported.
 */

${imports.join('\n')}

export const topKinisisMissingPackages2027 = [
${packageBlocks.join(',\n')}
]
`

fs.writeFileSync(path.join(dir, 'topKinisisMissingPackages2027.js'), catalog)
fs.writeFileSync(path.join(dir, '_tk_all/enTitles.json'), JSON.stringify(enJsonEntries, null, 2))
fs.writeFileSync(path.join(dir, '_tk_all/idMap.json'), JSON.stringify(idMap, null, 2))
console.log('\nWROTE', packageBlocks.length, 'packages')
