/**
 * Generate the Top Kinisis spring catalogue from a local API dump.
 * Package fields come from src/lib/topKinisis/mapPackage.js.
 * This script only keeps the spring id map, English titles, and category overrides.
 */
import fs from 'fs'
import path from 'path'
import { mapTopKinisisPackage } from '../src/lib/topKinisis/mapPackage.js'

const dir = '/Users/petridesaalex/Developer/projects/honeywell-travel-fresh/src/data'
const api = JSON.parse(fs.readFileSync(path.join(dir, '_tk_spring/byId.json'), 'utf8'))
const listing = JSON.parse(fs.readFileSync(path.join(dir, '_tk_spring/listing.json'), 'utf8'))
const listingById = Object.fromEntries(listing.map((pkg) => [pkg.id, pkg]))

const EXISTING_GM_BY_TK = {
  747: 413,
  742: 415,
  741: 416,
  739: 417,
  738: 418,
  736: 419,
  554: 420,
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

function escTemplate(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')
}

function ser(value, indent = 0) {
  const pad = ' '.repeat(indent)
  const pad2 = ' '.repeat(indent + 2)
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return String(value)
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    return `[\n${value.map((item) => pad2 + ser(item, indent + 2) + ',').join('\n')}\n${pad}]`
  }
  if (value && typeof value === 'object') {
    const lines = Object.entries(value).map(([key, item]) => `${pad2}${key}: ${ser(item, indent + 2)},`)
    return `{\n${lines.join('\n')}\n${pad}}`
  }
  return JSON.stringify(value)
}

const imports = []
const packageBlocks = []
const enJsonEntries = []
const sortMeta = []

for (let i = 0; i < listing.length; i++) {
  const tkId = listing[i].id
  const sortOrder = i + 1
  if (EXISTING_GM_BY_TK[tkId]) {
    sortMeta.push({ tkId, hwId: EXISTING_GM_BY_TK[tkId], sortOrder, reuse: true })
    continue
  }

  const detail = api[String(tkId)] || api[tkId]
  if (!detail) {
    console.error('missing', tkId)
    continue
  }
  const list = listingById[tkId] || {}
  const honeywellId = hwIds[tkId]
  const slug = slugs[tkId]
  if (!honeywellId || !slug) {
    console.error('no mapping', tkId)
    continue
  }

  const enTitle = enTitles[tkId]
  const pkg = mapTopKinisisPackage(detail, list, {
    honeywellId,
    sortOrder,
    defaultCategory: 'Spring',
    preserved: { enTitle, enDescription: `${enTitle}. From €${pkgPrice(detail, list)}.` },
  })

  const names = (detail.categories || []).map((category) => category.name || '')
  const isGoodMonday = names.some((name) => /Καθαρά|Δευτέρα|Good Monday/i.test(name))
  const isCityEscapes = names.some((name) => /Αποδράσεις|City Escape/i.test(name))
  pkg.category = isGoodMonday ? 'Good Monday' : 'Spring'
  pkg.extraCategories = []
  if (isGoodMonday) pkg.extraCategories.push('Spring')
  if (isCityEscapes) pkg.extraCategories.push('City Escapes')

  const hotelsExport = `${slug}Hotels`
  const progExport = `${slug}Program`
  fs.writeFileSync(
    path.join(dir, `${hotelsExport}.js`),
    `/** Hotel inventory for package ${honeywellId} (${pkg.title} / TK ${tkId}) */\n\nexport const ${hotelsExport} = ${ser(pkg.details.hotels, 0)}\n`,
  )
  fs.writeFileSync(
    path.join(dir, `${progExport}.js`),
    `/** Program copy for package ${honeywellId} (${pkg.title} / TK ${tkId}) */\nexport const ${progExport} = {\n  introduction: \`${escTemplate(pkg.details.program?.introduction || '')}\`,\n}\n`,
  )
  imports.push(`import { ${hotelsExport} } from './${hotelsExport}.js'`)
  imports.push(`import { ${progExport} } from './${progExport}.js'`)

  const extraLine = pkg.extraCategories.length
    ? `\n    extraCategories: ${JSON.stringify(pkg.extraCategories)},`
    : ''
  packageBlocks.push(`  {
    id: ${honeywellId},
    sortOrder: ${sortOrder},
    city: ${JSON.stringify(pkg.city)},
    title: ${JSON.stringify(pkg.title)},
    destination: ${JSON.stringify(pkg.destination)},
    category: ${JSON.stringify(pkg.category)},${extraLine}
    price: ${pkg.price},
    duration: ${JSON.stringify(pkg.duration)},
    description: ${JSON.stringify(pkg.description)},
    longDescription: ${JSON.stringify(pkg.longDescription)},
    image: ${JSON.stringify(pkg.image)},
    featured: true,
    packageType: ${JSON.stringify(pkg.packageType)},
    i18n: {
      el: { title: ${JSON.stringify(pkg.title)} },
      en: {
        title: ${JSON.stringify(pkg.i18n.en.title)},
        description: ${JSON.stringify(pkg.i18n.en.description)},
      },
    },
    details: {
      codeUpdatedAt: '2026-11-30T14:00:00+02:00',
      topKinisisPackageId: ${tkId},
      departureYear: 2027,
      departureDate: ${JSON.stringify(pkg.details.departureDate)},
      departureDates: ${ser(pkg.details.departureDates, 6)},
      departureFrom: ${JSON.stringify(pkg.details.departureFrom)},
      destinationFull: ${JSON.stringify(pkg.details.destinationFull)},
      monthAvailability: ${JSON.stringify(pkg.details.monthAvailability || 'Spring')},
      roomType: 'Standard Room',
      boardBasis: 'Bed and Breakfast',
      airline: ${JSON.stringify(pkg.details.airline)},
      includedLuggage: ${JSON.stringify(pkg.details.includedLuggage)},
      coverImage: ${JSON.stringify(pkg.details.coverImage)},
      thumbnailImage: ${JSON.stringify(pkg.details.thumbnailImage)},
      note: ${JSON.stringify(pkg.details.note)},
      flights: ${ser(pkg.details.flights, 6)},
      hotels: ${hotelsExport},
      included: ${ser(pkg.details.included, 6)},
      notIncluded: ${ser(pkg.details.notIncluded, 6)},
      notes: ${ser(pkg.details.notes, 6)},
      cancellationPolicy: ${JSON.stringify(pkg.details.cancellationPolicy)},
      termsAndConditions: ${ser(pkg.details.termsAndConditions, 6)},
      itinerary: [],
      program: ${progExport},
      gallery: ${ser(pkg.details.gallery, 6)},
    },
  }`)

  enJsonEntries.push({ id: honeywellId, title: enTitle })
  sortMeta.push({
    tkId,
    hwId: honeywellId,
    sortOrder,
    reuse: false,
    category: pkg.category,
    extraCategories: pkg.extraCategories,
  })
  console.log('built', honeywellId, tkId, pkg.category, pkg.title.slice(0, 40))
}

function pkgPrice(detail, list) {
  return Number(detail.startingPrice || list.startingPrice || 0)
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
console.log('Reuse GM:', sortMeta.filter((row) => row.reuse))
