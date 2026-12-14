/**
 * Generate the Top Kinisis summer catalogue from a local API dump.
 * Package fields come from src/lib/topKinisis/mapPackage.js.
 */
import fs from 'fs'
import path from 'path'
import { mapTopKinisisPackage } from '../src/lib/topKinisis/mapPackage.js'

const dir = '/Users/petridesaalex/Developer/projects/honeywell-travel-fresh/src/data'
const cdp = JSON.parse(
  fs.readFileSync(
    '/Users/petridesaalex/.cursor/browser-logs/cdp-response-Runtime.evaluate-2026-11-30T10-06-32-298Z.json',
    'utf8',
  ),
)
const api = JSON.parse(cdp.result.value)
const listing = JSON.parse(fs.readFileSync(path.join(dir, '_summerListing.json'), 'utf8'))
const listingById = Object.fromEntries(listing.map((pkg) => [pkg.id, pkg]))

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
const ids = [735, 734, 733, 732, 730, 728, 553, 552, 375, 373, 371, 370, 368, 367, 366, 354, 92]

for (const tkId of ids) {
  const detail = api[tkId]
  if (!detail) {
    console.error('missing', tkId)
    continue
  }
  const list = listingById[tkId] || {}
  const honeywellId = hwIds[tkId]
  const slug = slugs[tkId]
  const enTitle = enTitles[tkId]
  const price = Number(detail.startingPrice || list.startingPrice || 0)
  const pkg = mapTopKinisisPackage(detail, list, {
    honeywellId,
    defaultCategory: 'Summer Holidays',
    preserved: { enTitle, enDescription: `${enTitle}. From €${price}.` },
  })
  pkg.category = 'Summer Packages'
  delete pkg.extraCategories
  pkg.image = pkg.image === '✈️' ? '☀️' : pkg.image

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

  packageBlocks.push(`  {
    id: ${honeywellId},
    title: ${JSON.stringify(pkg.title)},
    destination: ${JSON.stringify(pkg.destination)},
    category: 'Summer Packages',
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
      codeUpdatedAt: '2026-11-30T12:30:00+02:00',
      topKinisisPackageId: ${tkId},
      departureYear: 2027,
      departureDate: ${JSON.stringify(pkg.details.departureDate)},
      departureDates: ${ser(pkg.details.departureDates, 6)},
      departureFrom: ${JSON.stringify(pkg.details.departureFrom)},
      destinationFull: ${JSON.stringify(pkg.details.destinationFull)},
      monthAvailability: ${JSON.stringify(pkg.details.monthAvailability || 'Summer')},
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
      notes: [],
      cancellationPolicy: ${JSON.stringify(pkg.details.cancellationPolicy)},
      termsAndConditions: ${ser(pkg.details.termsAndConditions, 6)},
      itinerary: [],
      program: ${progExport},
      gallery: ${ser(pkg.details.gallery, 6)},
    },
  }`)
  enJsonEntries.push({ id: honeywellId, title: enTitle })
  console.log('built', honeywellId, tkId, pkg.title)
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
