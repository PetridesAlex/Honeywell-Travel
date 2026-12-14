/**
 * Map a Top Kinisis client-API package into the Honeywell package shape.
 * Shared by the offline generators and the live sync.
 */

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
  'Ατομικό Πακέτο': 'Individual Package',
  'Ομαδικό Πακέτο': 'Group Package',
  'Ταξίδια Γεύσης & Οίνου': 'Wine & Taste Trips',
  'Οικογενειακά Πακέτα': 'Family Packages',
  'Θεματικά Πάρκα': 'Theme Parks',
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
  'Wine & Taste Trips',
  'Family Packages',
  'Theme Parks',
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
  DEB: 'Debrecen, Hungary',
  VAR: 'Varna, Bulgaria',
  NAP: 'Naples, Italy',
  CHQ: 'Chania, Greece',
  JMK: 'Mykonos, Greece',
  RHO: 'Rhodes, Greece',
  JIK: 'Ikaria, Greece',
  MLA: 'Malta',
  DUB: 'Dublin, Ireland',
  GDN: 'Gdansk, Poland',
  AMM: 'Amman, Jordan',
  CMN: 'Casablanca, Morocco',
  RAK: 'Marrakech, Morocco',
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

function categoryNames(categories) {
  return (categories || [])
    .map((category) => (typeof category === 'string' ? category : category?.name))
    .filter(Boolean)
}

export function mapCategories(greekCats) {
  const mapped = []
  for (const name of categoryNames(greekCats)) {
    const english = CAT_MAP[name]
    if (english && !mapped.includes(english)) mapped.push(english)
  }
  return PRIMARY_ORDER.filter((category) => mapped.includes(category)).concat(
    mapped.filter((category) => !PRIMARY_ORDER.includes(category)),
  )
}

export function toEnTitle(greek) {
  let title = String(greek || '')
  title = title.replace(/\s+Vs\s+/gi, ' vs ')
  title = title.replace(/\s+στην\s+/gi, ' in ')
  title = title.replace(/\s+στον\s+/gi, ' in ')
  title = title.replace(/\s+στη\s+/gi, ' in ')
  title = title.replace(/\s+στο\s+/gi, ' in ')
  title = title.replace(/\s+με\s+τους\s+/gi, ' with ')
  title = title.replace(/\s+με\s+/gi, ' with ')
  title = title.replace(/\s+&\s+/g, ' & ')
  const places = Object.keys(PLACE_EN).sort((a, b) => b.length - a.length)
  for (const place of places) {
    title = title.split(place).join(PLACE_EN[place])
  }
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
  for (const [from, to] of phrase) title = title.split(from).join(to)
  const greekLeft = (title.match(/[\u0370-\u03FF]/g) || []).join('')
  if (greekLeft.length > 8) return String(greek)
  return title.replace(/\s+/g, ' ').trim()
}

export function slugify(name, honeywellId) {
  const base = String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .map((word, index) =>
      index === 0 ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join('')
  const clean = base.replace(/[^a-zA-Z0-9]/g, '') || 'package'
  return `${clean}Package${honeywellId}`
}

function star(value) {
  if (value == null) return 4
  const match = String(value).match(/(\d)/)
  return match ? Number(match[1]) : 4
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

export function fmtDate(iso) {
  if (!iso) return ''
  const day = String(iso).slice(0, 10)
  const [, month, date] = day.split('-')
  if (!month || !date) return ''
  return `${date}/${month}`
}

function luggageText(flight) {
  const hand = flight.handLuggageWeight || 0
  const hold = flight.holdLuggageWeight || 0
  const parts = []
  parts.push(
    flight.allowFreeCarryOnLuggage
      ? `Χειραποσκευή: ${hand} kg περιλαμβάνεται`
      : `Χειραποσκευή: ${hand} kg`,
  )
  parts.push(
    flight.allowFreeCheckedLuggage && hold > 0
      ? `Παραδοτέα αποσκευή: ${hold} kg περιλαμβάνεται`
      : `Παραδοτέα αποσκευή: ${hold} kg`,
  )
  return parts.join(' · ')
}

function includedLuggageNote(flight) {
  if (!flight) return 'Αποσκευές σύμφωνα με τους όρους της αεροπορικής εταιρείας'
  const hand = flight.handLuggageWeight || 0
  const hold = flight.holdLuggageWeight || 0
  if (hold > 0 && flight.allowFreeCheckedLuggage) {
    return `Μία αποσκευή ${hold} κιλών και μία χειραποσκευή ${hand} κιλών ανά άτομο`
  }
  if (hand > 0) {
    return `Μία μικρή προσωπική τσάντα και μία αποσκευή ${hand} κιλών ανά άτομο`
  }
  return 'Αποσκευές σύμφωνα με τους όρους της αεροπορικής εταιρείας'
}

function mapFlight(flight, direction) {
  const legsSrc = flight.itinerary || []
  const luggage = luggageText(flight)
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
  const mapped = {
    direction,
    date: fmtDate(flight.departureDate),
    route: `${(cityByCode[fromCode] || fromCode || '').split(',')[0]} (${fromCode || ''}) → ${(cityByCode[toCode] || toCode || '').split(',')[0]} (${toCode || ''})`,
    luggage,
    legs,
  }
  if (legsSrc.some((leg) => leg.isArrivalNextDay)) {
    mapped.note = 'Αυτή η πτήση φθάνει την επόμενη μέρα'
  }
  return mapped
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
  for (const rule of rules) {
    if (rule.basicType === 'After Booking' && rule.penaltyUnit === 'Money') {
      parts.push(
        `Σε περίπτωση ακύρωσης αμέσως μετά την κράτηση: €${Number(rule.penaltyValue).toFixed(0)} ανά άτομο.`,
      )
    } else if (rule.basicType === 'Before Arrival') {
      const pct = Number(rule.penaltyValue).toFixed(0)
      const days = rule.timeMultiplier
      if (days === 0) {
        parts.push(`Ακύρωση 0 ημέρες πριν / μη εμφάνιση: ${pct}% της συνολικής τιμής.`)
      } else {
        parts.push(
          `Ακύρωση έως ${days} ημέρες πριν την άφιξη: ${pct}% ${rule.penaltyType === 'Per Pax' ? 'ανά άτομο' : 'της συνολικής τιμής'}.`,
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
  return rules.map((rule) => {
    if (rule.basicType === 'After Booking' && rule.penaltyUnit === 'Money') {
      return `Μετά την κράτηση: €${Number(rule.penaltyValue).toFixed(0)} ανά άτομο.`
    }
    const pct = Number(rule.penaltyValue).toFixed(0)
    const days = rule.timeMultiplier
    if (days === 0) return `0 ημέρες πριν / no-show: ${pct}% ανά κράτηση.`
    return `${days} ημέρες πριν την άφιξη: ${pct}% ανά κράτηση.`
  })
}

function hotelImage(hotel, fallback) {
  const image =
    Array.isArray(hotel.images) && hotel.images[0]
      ? typeof hotel.images[0] === 'string'
        ? hotel.images[0]
        : hotel.images[0].url || hotel.images[0].src || hotel.images[0].path
      : null
  return image || fallback
}

function buildHotels(detail, cover, nights, firstDeparture) {
  const hotelByCode = Object.fromEntries((detail.hotels || []).map((hotel) => [String(hotel.code), hotel]))
  const rates = detail.hotelRates || []
  const byHotel = new Map()
  const consider = (onlyFirstDeparture) => {
    for (const rate of rates) {
      const dates = rate.periodStartDates || []
      if (onlyFirstDeparture && firstDeparture && dates.length && !dates.includes(firstDeparture)) continue
      const price = Number(rate.adultPrices?.['2'] || rate.adultPrices?.[2] || 0)
      if (!price) continue
      const code = String(rate.hotelCode)
      const prev = byHotel.get(code)
      if (!prev || price < prev.price) byHotel.set(code, { rate, price })
    }
  }
  consider(true)
  if (byHotel.size === 0) consider(false)
  return [...byHotel.values()]
    .map(({ rate, price }) => {
      const hotel = hotelByCode[String(rate.hotelCode)] || {}
      const room = rate.roomVariation || 'Standard'
      return {
        name: hotel.name || String(rate.hotelCode),
        stars: star(hotel.category || hotel.hotelRating),
        roomType: /room/i.test(room) ? room : `${room} Room`,
        boardBasis: rate.boardVariation || 'Bed and Breakfast',
        location: [hotel.city, hotel.countryCode].filter(Boolean).join(', ') || detail.destination,
        image: hotelImage(hotel, cover),
        nights,
        departureDate: fmtDate(firstDeparture),
        packagePrice: Math.round(price * 2),
        prices: { double: price },
        note: `${nights} διανυκτερεύσεις με πρόγευμα`,
      }
    })
    .sort((a, b) => a.prices.double - b.prices.double)
}

function buildFlightsForFirstPeriod(detail) {
  const period = (detail.periods || []).find((item) => item.available !== false) || detail.periods?.[0]
  if (!period) return { flights: [], airline: '', note: '', period, luggageNote: '' }
  const byId = Object.fromEntries((detail.flights || []).map((flight) => [flight.id, flight]))
  let outbound = byId[period.outboundFlightId]
  let inbound = byId[period.returnFlightId]
  if (!outbound || !inbound) {
    const sorted = [...(detail.flights || [])].sort((a, b) =>
      String(a.departureDate).localeCompare(String(b.departureDate)),
    )
    outbound = sorted[0]
    inbound = sorted[sorted.length - 1]
  }
  if (!outbound || !inbound) return { flights: [], airline: '', note: '', period, luggageNote: '' }
  const flights = [mapFlight(outbound, 'Departure'), mapFlight(inbound, 'Return')]
  return {
    flights,
    airline: outbound.airlineName || '',
    note: `Αναχώρηση: ${flights[0].date} ${outbound.itinerary?.[0]?.flightNumber || ''} ${outbound.itinerary?.[0]?.departureTime || ''} ${outbound.itinerary?.[0]?.fromAirportCode} → ${outbound.itinerary?.[0]?.toAirportCode} · Επιστροφή: ${flights[1].date} ${inbound.itinerary?.[0]?.flightNumber || ''} ${inbound.itinerary?.[0]?.departureTime || ''} ${inbound.itinerary?.[0]?.fromAirportCode} → ${inbound.itinerary?.[0]?.toAirportCode}`,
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

function nightsWord(nights) {
  if (nights === 1) return 'Μία διανυκτέρευση'
  if (nights === 3) return 'Τρεις διανυκτερεύσεις'
  if (nights === 4) return 'Τέσσερις διανυκτερεύσεις'
  return `${nights} διανυκτερεύσεις`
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
  const section = (sections || []).find((item) => titleMatch.test(item.title || ''))
  return (section?.points || [])
    .map((point) => String(point).replace(/^[•\t\s]+/, '').trim())
    .filter(Boolean)
}

function shortTexts(value) {
  if (!Array.isArray(value)) return []
  return value.map((item) => (typeof item === 'string' ? item : item?.text)).filter(Boolean)
}

function isGroupPackage(listing, detail) {
  const names = [
    ...categoryNames(listing?.categories),
    ...categoryNames(detail?.categories),
  ]
  return names.some((name) => /Ομαδικό|Group/i.test(name))
}

/**
 * Keep Honeywell-only fields when a later sync rewrites supplier content.
 * `preserved.en` is kept only when a title was already saved.
 */
export function applyPreservedFields(pkg, preserved = {}) {
  if (!pkg || !preserved) return pkg
  const next = {
    ...pkg,
    i18n: {
      el: { ...(pkg.i18n?.el || {}) },
      en: { ...(pkg.i18n?.en || {}) },
    },
  }
  if (preserved.featured != null) next.featured = Boolean(preserved.featured)
  if (preserved.sortOrder != null) next.sortOrder = preserved.sortOrder
  if (preserved.enTitle) {
    next.i18n.en = {
      ...next.i18n.en,
      title: preserved.enTitle,
      ...(preserved.enDescription ? { description: preserved.enDescription } : {}),
    }
  }
  return next
}

/**
 * @param {object} detail Top Kinisis by-id payload (`data`)
 * @param {object} listing Matching catalogue card, when available
 * @param {object} options honeywellId, sortOrder, defaultCategory, preserved
 */
export function mapTopKinisisPackage(detail, listing = {}, options = {}) {
  const source = detail || {}
  const card = listing || {}
  const tkId = Number(source.id || card.id)
  const honeywellId = Number(options.honeywellId)
  const cats = mapCategories(card.categories || source.categories)
  const category = cats[0] || options.defaultCategory || 'City Escapes'
  const extraCategories = cats.slice(1)
  const title = String(source.name || card.name || '').replace(/\.$/, '')
  const enTitle = KNOWN_EN[tkId] || toEnTitle(title)
  const price = Number(source.startingPrice || card.startingPrice || 0)
  const days = source.lengthDays || card.lengthDays || card.days || 4
  const nights = Math.max(1, days - 1)
  const cover = source.imageUrl || card.imageUrl || ''
  const gallery = (source.images || [])
    .map((image) => (typeof image === 'string' ? image : image?.url || image?.src || image?.path))
    .filter(Boolean)
  if (cover && !gallery.includes(cover)) gallery.unshift(cover)

  const periods = (source.periods || []).filter((period) => period.available !== false && !period.isPast)
  const departureDates = periods.map((period) => fmtDate(period.startDate)).filter(Boolean)
  const firstDeparture = periods[0]?.startDate || source.periods?.[0]?.startDate || card.firstDeparture
  const months = [
    ...new Set(
      periods
        .map((period) => monthNames[Number(String(period.startDate || '').slice(0, 10).split('-')[1])])
        .filter(Boolean),
    ),
  ]

  const flightInfo = buildFlightsForFirstPeriod(source)
  const hotels = buildHotels(source, cover, nights, firstDeparture)
  const depCode = card.departureAirportCode || flightInfo.flights[0]?.legs?.[0]?.fromCode || 'LCA'
  const departureFrom = departureFromCode(depCode)
  const country = card.country || String(source.destination || '').split(',').pop()?.trim() || ''
  const destination = destCountry[country] || country || 'Europe'
  const destinationFull =
    source.destination || card.destination || [card.city, card.country].filter(Boolean).join(', ')
  const city = card.city || String(destinationFull).split(',')[0]?.trim() || ''
  const packageType = isGroupPackage(card, source) ? 'group' : 'individual'
  const airline = flightInfo.airline || 'Airline'
  const shortBits = shortTexts(card.shortDescription || source.design?.shortDescription)
  const description = shortBits.length
    ? `${title}. ${shortBits.join('. ')}. Από €${price}.`
    : `${title}. Από €${price}.`
  const overview = source.design?.overviewContent || description
  const programText = [source.design?.overviewTitle || title, overview, htmlToText(source.design?.program || '')]
    .filter(Boolean)
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  const sections = source.design?.additionalSections || []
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

  const departureYear = Number(String(firstDeparture || '').slice(0, 4)) || new Date().getFullYear()
  const pkg = {
    id: honeywellId,
    sortOrder: options.sortOrder ?? 0,
    city,
    title,
    destination,
    category,
    ...(extraCategories.length ? { extraCategories } : {}),
    price,
    duration: durationLabel(days),
    description,
    longDescription: overview,
    image: emojiFor(destination, category),
    featured: options.featured != null ? Boolean(options.featured) : true,
    packageType,
    i18n: {
      el: { title },
      en: {
        title: enTitle,
        description: `${enTitle}. From €${price}.`,
      },
    },
    details: {
      codeUpdatedAt: source.updatedAt || new Date().toISOString(),
      topKinisisPackageId: tkId,
      source: 'topkinisis',
      sourceRevision: source.revision ?? null,
      sourceUpdatedAt: source.updatedAt || null,
      departureYear,
      departureDate: departureDates[0] || fmtDate(firstDeparture),
      departureDates: departureDates.length ? departureDates : [fmtDate(firstDeparture)].filter(Boolean),
      departureFrom,
      destinationFull,
      monthAvailability: months.join(', ') || 'All year',
      roomType: 'Standard Room',
      boardBasis: 'Bed and Breakfast',
      airline,
      includedLuggage: flightInfo.luggageNote || '',
      coverImage: cover,
      thumbnailImage: cover,
      note: [...shortBits, flightInfo.note].filter(Boolean).join('\n'),
      flights: flightInfo.flights,
      hotels,
      included,
      notIncluded,
      notes,
      cancellationPolicy: formatPolicy(source.policy),
      termsAndConditions: formatTerms(source.policy),
      itinerary: [],
      program: { introduction: programText },
      gallery,
    },
  }

  return applyPreservedFields(pkg, options.preserved)
}

/** Fields that come from Top Kinisis. Honeywell-only edits stay out of the hash. */
export function supplierContentFingerprint(pkg) {
  if (!pkg) return null
  const { featured, sortOrder, i18n, ...rest } = pkg
  return {
    ...rest,
    i18n: { el: i18n?.el || null },
  }
}
