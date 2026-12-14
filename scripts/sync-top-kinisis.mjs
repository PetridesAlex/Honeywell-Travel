/**
 * Dry-run the Top Kinisis sync against the live catalogue and the static site.
 *
 *   node scripts/sync-top-kinisis.mjs
 *   node scripts/sync-top-kinisis.mjs --write-id-map
 *
 * This does not write to Supabase. Publishing stays on the protected cron route
 * after the supplier_packages migration has been applied.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'node:url'
import { syncTopKinisisPackages } from '../src/lib/topKinisis/sync.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const mapPath = path.join(root, 'src/data/topKinisisIdMap.json')
const args = new Set(process.argv.slice(2))
const writeMap = args.has('--write-id-map') || !fs.existsSync(mapPath)

function buildIndex(packages) {
  let maxId = 0
  const byTkId = {}
  for (const pkg of packages) {
    const id = Number(pkg.id)
    if (Number.isFinite(id) && id > maxId) maxId = id
    const tkId = Number(pkg.details?.topKinisisPackageId)
    if (!tkId) continue
    byTkId[String(tkId)] = {
      legacyId: id,
      title: pkg.title || '',
      destination: pkg.destination || '',
      category: pkg.category || '',
      price: pkg.price ?? null,
      featured: Boolean(pkg.featured),
      sortOrder: pkg.sortOrder ?? null,
      enTitle: pkg.i18n?.en?.title || '',
      enDescription: pkg.i18n?.en?.description || '',
    }
  }
  return { minNewLegacyId: maxId + 1, byTkId }
}

const { travelPackages } = await import('../src/data/packages.js')
const staticIndex = buildIndex(travelPackages)

if (writeMap) {
  fs.writeFileSync(mapPath, `${JSON.stringify(staticIndex, null, 2)}\n`)
  console.log(`Wrote ${mapPath} (${Object.keys(staticIndex.byTkId).length} Top Kinisis ids, next Honeywell id ${staticIndex.minNewLegacyId})`)
}

if (args.has('--write-id-map') && !args.has('--dry-run')) {
  process.exit(0)
}

const staticByTkId = new Map()
for (const pkg of travelPackages) {
  const tkId = Number(pkg.details?.topKinisisPackageId)
  if (tkId) staticByTkId.set(tkId, pkg)
}

console.log(`Comparing ${staticByTkId.size} static Top Kinisis packages with the live catalogue...`)

const report = await syncTopKinisisPackages({
  dryRun: true,
  full: true,
  supabase: null,
  staticIndex,
  staticByTkId,
})

const lines = [
  `Listed on topkinisis.com: ${report.listed}`,
  `New: ${report.added.length}`,
  `Changed: ${report.updated.length}`,
  `Unchanged: ${report.unchanged.length}`,
  `Missing from Top Kinisis: ${report.missing.length}`,
  `Inactive: ${report.hidden.length}`,
  `Errors: ${report.errors.length}`,
]

console.log(`\n${lines.join('\n')}`)

function printGroup(label, rows) {
  if (!rows.length) return
  console.log(`\n${label}`)
  for (const row of rows) {
    const changes = row.changes?.length ? ` [${row.changes.join(', ')}]` : ''
    const price = row.price != null ? ` €${row.price}` : ''
    console.log(`- TK ${row.tkId} → HW ${row.legacyId || 'new'}: ${row.title}${price}${changes}`)
  }
}

printGroup('New packages', report.added)
printGroup('Changed packages', report.updated)
printGroup('Missing from Top Kinisis', report.missing)
printGroup('Inactive packages', report.hidden)
if (report.errors.length) {
  console.log('\nErrors')
  for (const error of report.errors) {
    console.log(`- TK ${error.tkId}: ${error.message}`)
  }
}
