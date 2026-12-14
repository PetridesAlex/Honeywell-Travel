/** Canonical English category names used for routing / filtering.
 * Aligned with Top Kinisis package categories where they overlap.
 */

export const CATEGORY_KEYS = {
  Destinations: 'destinations',
  Any: 'any',
  'Any Category': 'any-category',
  'Any Destination': 'any-destination',

  // Top Kinisis categories
  'Individual Package': 'individual-package',
  'Good Monday': 'good-monday',
  Concerts: 'concerts',
  'Group Package': 'group-package',
  Spring: 'spring',
  Christmas: 'christmas',
  "New Year's Day": 'new-years-day',
  'City Escapes': 'city-escapes',
  'Summer Holidays': 'summer-holidays',
  'Football Matches': 'football-matches',
  Easter: 'easter',
  'Topique Experience': 'topique-experience',
  'Sporting Events': 'sporting-events',
  'Formula 1': 'formula-1',
  'Wine & Taste Trips': 'wine-and-taste-trips',
  'Family Packages': 'family-packages',
  'Theme Parks': 'theme-parks',

  // Legacy / Honeywell-only categories still used by existing packages
  'Autumn Packages': 'autumn-packages',
  'Exotic Packages': 'exotic-packages',
  'Christmas Markets': 'christmas-markets',
  'Music & Sports': 'music-and-sports',
  'Mary Specials Trips': 'mary-specials-trips',
  'Mary Special Trips': 'mary-special-trips',
  'Summer Packages to Greece': 'summer-packages-to-greece',
  'Winter Packages': 'winter-packages',
  Cruises: 'cruises',
  'SPORTS EVENTS & CONCERTS': 'sports-events-and-concerts',
  'Ski Packages': 'ski-packages',
  'Exotic Destinations': 'exotic-destinations',

  // Back-compat aliases (old names → same i18n keys as new)
  'Summer Packages': 'summer-holidays',
  'Green Monday': 'good-monday',
  'Green Monday Packages': 'good-monday',
  'Spring Packages': 'spring',
  'Christmas Packages': 'christmas',
  'Easter Packages': 'easter',
  'City Breaks': 'city-escapes',
  'Group Travel': 'group-package',
}

/** Map legacy category query values to canonical TK-aligned names. */
export const CATEGORY_ALIASES = {
  'Summer Packages': 'Summer Holidays',
  'Green Monday': 'Good Monday',
  'Green Monday Packages': 'Good Monday',
  'Spring Packages': 'Spring',
  'Christmas Packages': 'Christmas',
  'Easter Packages': 'Easter',
  'City Breaks': 'City Escapes',
  'Group Travel': 'Group Package',
}

export const normalizeCategory = (category) => {
  if (!category) return category
  return CATEGORY_ALIASES[category] || category
}

/** True when the package is a group tour (type), regardless of seasonal category. */
export const isGroupPackage = (pkg) =>
  Boolean(pkg) &&
  (String(pkg.packageType || '').toLowerCase() === 'group' ||
    normalizeCategory(pkg.category) === 'Group Package' ||
    (pkg.extraCategories || []).map(normalizeCategory).includes('Group Package'))

/** True when the package is an individual tour (matches Top Kinisis Ατομικό Πακέτο). */
export const isIndividualPackage = (pkg) => {
  if (!pkg || isGroupPackage(pkg)) return false
  const cats = [pkg.category, ...(pkg.extraCategories || [])].map(normalizeCategory)
  if (cats.includes('Individual Package')) return true
  // TK sports/events rows without Ατομικό Πακέτο are not Individual (e.g. AEK vs Roma).
  if (cats.includes('Sporting Events')) return false
  return true
}

/**
 * Category membership.
 * Group Package / Individual Package are virtual filters driven by packageType;
 * other categories match the package's primary `category` or `extraCategories`.
 */
export const packageBelongsToCategory = (pkg, category) => {
  if (!pkg || !category || category === 'Any') return true
  const canonical = normalizeCategory(category)
  if (canonical === 'Group Package') return isGroupPackage(pkg)
  if (canonical === 'Individual Package') return isIndividualPackage(pkg)
  const cats = [pkg.category, ...(pkg.extraCategories || [])].map(normalizeCategory)
  return cats.includes(canonical)
}

export const categoryToSlug = (category) => {
  if (!category || category === 'Any') return null
  return category
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/&/g, 'and')
    .replace(/'/g, '')
    .replace(/[^a-z0-9-]/g, '')
}

export const getCategoryKey = (category) => {
  if (!category) return null
  const canonical = normalizeCategory(category)
  return CATEGORY_KEYS[canonical] || CATEGORY_KEYS[category] || categoryToSlug(canonical)
}

/** Display label for a category; slug/routing stays English internally. */
export const getCategoryLabel = (category, t) => {
  if (!category) return ''
  const key = getCategoryKey(category)
  if (key === 'any' || key === 'any-category') return t('categories.anyCategory')
  if (key === 'any-destination') return t('categories.anyDestination')
  const translated = t(`categories.${key}`, { defaultValue: '' })
  if (translated && translated !== `categories.${key}`) return translated
  return normalizeCategory(category) || category
}

/** Top Kinisis category order (filters / structure). */
export const TOP_KINISIS_CATEGORIES = [
  'Individual Package',
  'Good Monday',
  'Concerts',
  'Group Package',
  'Spring',
  'Christmas',
  "New Year's Day",
  'City Escapes',
  'Summer Holidays',
  'Football Matches',
  'Easter',
  'Topique Experience',
  'Sporting Events',
  'Formula 1',
  'Wine & Taste Trips',
  'Family Packages',
  'Theme Parks',
]

/** Extra Honeywell categories that still have catalogue packages. */
export const LEGACY_EXTRA_CATEGORIES = [
  'Christmas Markets',
  'Music & Sports',
  'Exotic Packages',
  'Autumn Packages',
  'Cruises',
  'Winter Packages',
  'Ski Packages',
  'Mary Special Trips',
]

export const HOLIDAY_TYPE_CATEGORIES = [
  ...TOP_KINISIS_CATEGORIES.filter((c) => c !== 'Individual Package'),
  ...LEGACY_EXTRA_CATEGORIES,
]

export const SEARCH_CATEGORIES = [
  { value: 'Any', icon: '🌍' },
  { value: 'Summer Holidays', icon: '☀️' },
  { value: 'Good Monday', icon: '🌿' },
  { value: 'Spring', icon: '🌸' },
  { value: 'Christmas', icon: '🎄' },
  { value: "New Year's Day", icon: '🥂' },
  { value: 'City Escapes', icon: '🏙️' },
  { value: 'Easter', icon: '🐰' },
  { value: 'Group Package', icon: '👥' },
  { value: 'Concerts', icon: '🎤' },
  { value: 'Sporting Events', icon: '🏅' },
  { value: 'Football Matches', icon: '⚽' },
  { value: 'Formula 1', icon: '🏎️' },
  { value: 'Topique Experience', icon: '✨' },
  { value: 'Individual Package', icon: '🧳' },
  { value: 'Christmas Markets', icon: '🎄' },
  { value: 'Music & Sports', icon: '🎫' },
  { value: 'Exotic Packages', icon: '🌴' },
  { value: 'Autumn Packages', icon: '🍂' },
  { value: 'Winter Packages', icon: '❄️' },
  { value: 'Cruises', icon: '🚢' },
  { value: 'Ski Packages', icon: '⛷️' },
  { value: 'Mary Special Trips', icon: '✨' },
]

export const SEARCH_DESTINATIONS = [
  { value: 'Any', icon: '🌐' },
  { value: 'Greece', icon: '🇬🇷' },
  { value: 'Europe', icon: '🇪🇺' },
  { value: 'Asia', icon: '🌏' },
  { value: 'America', icon: '🇺🇸' },
  { value: 'Africa', icon: '🦁' },
  { value: 'Middle East', icon: '🏜️' },
]

/** Country / region flags for package destinations. */
export const DESTINATION_FLAGS = {
  Greece: '🇬🇷',
  Europe: '🇪🇺',
  Asia: '🌏',
  America: '🇺🇸',
  Africa: '🦁',
  'Middle East': '🏜️',
  Armenia: '🇦🇲',
  Austria: '🇦🇹',
  Bulgaria: '🇧🇬',
  'Czech Republic': '🇨🇿',
  Finland: '🇫🇮',
  France: '🇫🇷',
  Germany: '🇩🇪',
  Hungary: '🇭🇺',
  Latvia: '🇱🇻',
  Poland: '🇵🇱',
  Romania: '🇷🇴',
  UAE: '🇦🇪',
  'United Kingdom': '🇬🇧',
  Italy: '🇮🇹',
  Spain: '🇪🇸',
  Portugal: '🇵🇹',
  Turkey: '🇹🇷',
  Egypt: '🇪🇬',
  Morocco: '🇲🇦',
  Thailand: '🇹🇭',
  Indonesia: '🇮🇩',
  India: '🇮🇳',
  Japan: '🇯🇵',
  'South Korea': '🇰🇷',
  China: '🇨🇳',
  Bali: '🇮🇩',
  'Sri Lanka': '🇱🇰',
  Vietnam: '🇻🇳',
  'United States': '🇺🇸',
  Malta: '🇲🇹',
  Switzerland: '🇨🇭',
  Iceland: '🇮🇸',
  Georgia: '🇬🇪',
  Slovakia: '🇸🇰',
  'South Africa': '🇿🇦',
  Peru: '🇵🇪',
  'Baltic States': '🇪🇺',
  Jordan: '🇯🇴',
}

export const getDestinationFlag = (destination) => {
  if (!destination) return ''
  if (DESTINATION_FLAGS[destination]) return DESTINATION_FLAGS[destination]
  const match = Object.entries(DESTINATION_FLAGS).find(
    ([key]) => key.toLowerCase() === String(destination).toLowerCase(),
  )
  return match ? match[1] : '🌍'
}

export const getCategoryIcon = (category) => {
  if (!category) return ''
  const canonical = normalizeCategory(category)
  const found = SEARCH_CATEGORIES.find((item) => item.value === canonical)
  if (found?.icon) return found.icon
  const lowered = String(canonical).toLowerCase()
  if (lowered.includes('christmas')) return '🎄'
  if (lowered.includes('summer')) return '☀️'
  if (lowered.includes('winter') || lowered.includes('ski')) return '❄️'
  if (lowered.includes('spring')) return '🌸'
  if (lowered.includes('autumn') || lowered.includes('fall')) return '🍂'
  if (lowered.includes('cruise')) return '🚢'
  if (lowered.includes('exotic')) return '🌴'
  if (lowered.includes('city')) return '🏙️'
  if (lowered.includes('group')) return '👥'
  if (lowered.includes('sport') || lowered.includes('music') || lowered.includes('concert') || lowered.includes('football') || lowered.includes('formula')) return '🎫'
  if (lowered.includes('easter')) return '🐰'
  if (lowered.includes('good monday') || lowered.includes('green monday')) return '🌿'
  return '✈️'
}

const HONEYMOON_KEYS = {
  'Honeymoon Trips': 'header.honeymoonTrips',
  'Honeymoon Calendar': 'header.honeymoonCalendar',
  'Gift Voucher': 'header.giftVoucher',
}

export const getHoneymoonLabel = (item, t) => {
  const key = HONEYMOON_KEYS[item]
  if (key) return t(key)
  return item
}

export const getDestinationLabel = (destination, t) => {
  if (!destination || destination === 'Any') return t('destinations.any')
  const slug = destination.toLowerCase().replace(/\s+/g, '-')
  const translated = t(`destinations.${slug}`, { defaultValue: '' })
  if (translated && translated !== `destinations.${slug}`) return translated
  return destination
}
