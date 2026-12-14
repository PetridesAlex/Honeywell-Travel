/**
 * Generate the missing Top Kinisis Cyprus (topkinisis.com) packages
 * that are not already in the Honeywell catalogue.
 *
 * Field mapping lives in src/lib/topKinisis/mapPackage.js so the live sync
 * uses the same rules.
 */
import fs from 'fs'
import path from 'path'
import { mapTopKinisisPackage, slugify } from '../src/lib/topKinisis/mapPackage.js'

const dir = '/Users/petridesaalex/Developer/projects/honeywell-travel-fresh/src/data'
const missing = JSON.parse(fs.readFileSync(path.join(dir, '_tk_all/missing.json'), 'utf8'))
const api = JSON.parse(fs.readFileSync(path.join(dir, '_tk_all/byId_missing.json'), 'utf8'))

const START_HW_ID = 460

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
    return (
      '[\n' +
      value.map((item) => pad2 + ser(item, indent + 2) + ',').join('\n') +
      '\n' +
      pad +
      ']'
    )
  }
  if (value && typeof value === 'object') {
    const lines = Object.entries(value).map(([key, item]) => `${pad2}${key}: ${ser(item, indent + 2)},`)
    return '{\n' + lines.join('\n') + '\n' + pad + '}'
  }
  return JSON.stringify(value)
}

const imports = []
const packageBlocks = []
const enJsonEntries = []
const idMap = []

missing.forEach((list, index) => {
  const tkId = list.id
  const detail = api[String(tkId)] || api[tkId]
  if (!detail) {
    console.error('missing detail', tkId)
    return
  }
  const honeywellId = START_HW_ID + index
  const sortOrder = list.i + 1
  const pkg = mapTopKinisisPackage(detail, list, {
    honeywellId,
    sortOrder,
    defaultCategory: 'Concerts',
  })
  const slug = slugify(pkg.i18n?.en?.title || pkg.title, honeywellId)
  const hotelsExport = `${slug}Hotels`
  const hotelsFile = `${slug}Hotels.js`
  fs.writeFileSync(
    path.join(dir, hotelsFile),
    `/** Hotel inventory for package ${honeywellId} (${pkg.title} / TK ${tkId}) */\n\nexport const ${hotelsExport} = ${ser(pkg.details.hotels, 0)}\n`,
  )

  const progExport = `${slug}Program`
  const progFile = `${slug}Program.js`
  fs.writeFileSync(
    path.join(dir, progFile),
    `/** Program copy for package ${honeywellId} (${pkg.title} / TK ${tkId}) */\nexport const ${progExport} = {\n  introduction: \`${escTemplate(pkg.details.program?.introduction || '')}\`,\n}\n`,
  )

  imports.push(`import { ${hotelsExport} } from './${hotelsFile}'`)
  imports.push(`import { ${progExport} } from './${progFile}'`)

  const extraLine = pkg.extraCategories?.length
    ? `\n    extraCategories: ${JSON.stringify(pkg.extraCategories)},`
    : ''

  const block = `  {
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
      codeUpdatedAt: '2026-11-30T15:00:00+02:00',
      topKinisisPackageId: ${tkId},
      departureYear: ${pkg.details.departureYear},
      departureDate: ${JSON.stringify(pkg.details.departureDate)},
      departureDates: ${ser(pkg.details.departureDates, 6)},
      departureFrom: ${JSON.stringify(pkg.details.departureFrom)},
      destinationFull: ${JSON.stringify(pkg.details.destinationFull)},
      monthAvailability: ${JSON.stringify(pkg.details.monthAvailability)},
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
  }`

  packageBlocks.push(block)
  enJsonEntries.push({
    id: honeywellId,
    tkId,
    title: pkg.i18n.en.title,
    category: pkg.category,
    extraCategories: pkg.extraCategories || [],
  })
  idMap.push({
    hwId: honeywellId,
    tkId,
    category: pkg.category,
    extraCategories: pkg.extraCategories || [],
    sortOrder,
  })
  console.log('built', honeywellId, tkId, pkg.category, String(pkg.i18n.en.title).slice(0, 50), '€' + pkg.price)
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
