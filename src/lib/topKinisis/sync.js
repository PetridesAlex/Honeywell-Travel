/**
 * Diff the live Top Kinisis catalogue against stored snapshots.
 * Dry runs never write. A short or failed listing never hides packages.
 */
import { createHash } from 'node:crypto'
import {
  fetchTopKinisisListing,
  fetchTopKinisisPackage,
  isCyprusListing,
  listingFingerprint,
} from './client.js'
import { mapTopKinisisPackage, supplierContentFingerprint } from './mapPackage.js'

const MIN_LISTING = 20

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

export function stableHash(value) {
  return createHash('sha256').update(stableStringify(value)).digest('hex')
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length)
  let cursor = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await worker(items[index], index)
    }
  })
  await Promise.all(runners)
  return results
}

export function describePackageChanges(nextPkg, previousPkg) {
  if (!previousPkg) return ['new']
  const changes = []
  if (String(nextPkg.title || '') !== String(previousPkg.title || '')) changes.push('title')
  if (Number(nextPkg.price) !== Number(previousPkg.price)) changes.push('price')
  if (String(nextPkg.category || '') !== String(previousPkg.category || '')) changes.push('category')
  if (String(nextPkg.details?.departureDate || '') !== String(previousPkg.details?.departureDate || '')) {
    changes.push('departureDate')
  }
  const dates = (pkg) => (pkg.details?.departureDates || []).join(',')
  if (dates(nextPkg) !== dates(previousPkg)) changes.push('departureDates')
  const hotels = (pkg) =>
    (pkg.details?.hotels || [])
      .map((hotel) => `${hotel.name}:${hotel.prices?.double ?? ''}`)
      .sort()
      .join('|')
  if (hotels(nextPkg) !== hotels(previousPkg)) changes.push('hotels')
  if (String(nextPkg.details?.coverImage || '') !== String(previousPkg.details?.coverImage || '')) {
    changes.push('coverImage')
  }
  return changes
}

function preservedFrom(row, staticMeta) {
  const savedEn = row?.package?.i18n?.en
  const enTitle = savedEn?.title || staticMeta?.enTitle || ''
  const enDescription = savedEn?.description || staticMeta?.enDescription || ''
  const preserved = {}
  if (row?.featured != null) preserved.featured = row.featured
  else if (staticMeta?.featured != null) preserved.featured = staticMeta.featured
  if (row?.sort_order != null) preserved.sortOrder = row.sort_order
  else if (staticMeta?.sortOrder != null) preserved.sortOrder = staticMeta.sortOrder
  if (enTitle) {
    preserved.enTitle = enTitle
    if (enDescription) preserved.enDescription = enDescription
  }
  return preserved
}

function packageToRow(pkg, { listingHash, contentHash, hidden }) {
  const now = new Date().toISOString()
  return {
    supplier: 'topkinisis',
    external_id: Number(pkg.details.topKinisisPackageId),
    legacy_id: Number(pkg.id),
    title: pkg.title || 'Untitled package',
    destination: pkg.destination || null,
    category: pkg.category || null,
    price: pkg.price != null ? Number(pkg.price) : null,
    duration: pkg.duration || null,
    description: pkg.description || null,
    long_description: pkg.longDescription || null,
    image: pkg.image || null,
    featured: Boolean(pkg.featured),
    sort_order: pkg.sortOrder ?? null,
    package_type: pkg.packageType || null,
    hidden: Boolean(hidden),
    published: !hidden,
    package: { ...pkg, hidden: Boolean(hidden) },
    source_updated_at: pkg.details.sourceUpdatedAt || null,
    source_revision: pkg.details.sourceRevision ?? null,
    content_hash: contentHash,
    listing_hash: listingHash,
    last_synced_at: now,
    updated_at: now,
  }
}

async function loadExisting(supabase) {
  const { data, error } = await supabase
    .from('supplier_packages')
    .select(
      'external_id, legacy_id, title, featured, sort_order, hidden, published, listing_hash, content_hash, package',
    )
    .eq('supplier', 'topkinisis')
  if (error) throw new Error(error.message || 'Could not read supplier_packages')
  return data || []
}

async function upsertRow(supabase, row) {
  const { error } = await supabase
    .from('supplier_packages')
    .upsert(row, { onConflict: 'supplier,external_id' })
  if (error) throw new Error(error.message || `Could not save Top Kinisis package ${row.external_id}`)
}

function highestSortOrder(staticIndex, existing) {
  let max = 0
  for (const meta of Object.values(staticIndex?.byTkId || {})) {
    const value = Number(meta?.sortOrder)
    if (Number.isFinite(value)) max = Math.max(max, value)
  }
  for (const row of existing) {
    const value = Number(row?.sort_order)
    if (Number.isFinite(value)) max = Math.max(max, value)
  }
  return max
}

function createAllocator(staticIndex, existing) {
  const used = new Set()
  for (const meta of Object.values(staticIndex?.byTkId || {})) {
    if (meta?.legacyId != null) used.add(Number(meta.legacyId))
  }
  for (const row of existing) {
    if (row?.legacy_id != null) used.add(Number(row.legacy_id))
  }
  let next = Number(staticIndex?.minNewLegacyId) || 1
  return () => {
    while (used.has(next)) next += 1
    const id = next
    used.add(id)
    next += 1
    return id
  }
}

/**
 * @param {object} options
 * @param {boolean} [options.dryRun] Report only. Never writes.
 * @param {boolean} [options.full] Fetch every package detail, not only changed cards.
 * @param {import('@supabase/supabase-js').SupabaseClient | null} [options.supabase]
 * @param {object} [options.staticIndex] Stable Honeywell ids and saved English copy.
 * @param {Map<number, object>|Record<string, object>} [options.staticByTkId] Current site packages, for the dry-run diff.
 */
export async function syncTopKinisisPackages({
  dryRun = false,
  full = false,
  supabase = null,
  staticIndex = { byTkId: {}, minNewLegacyId: 1 },
  staticByTkId = null,
} = {}) {
  if (!dryRun && !supabase) {
    throw new Error('Refusing to publish without a Supabase admin client. Run with dryRun first.')
  }

  const listing = (await fetchTopKinisisListing()).filter(isCyprusListing)
  if (listing.length < MIN_LISTING) {
    throw new Error(`Top Kinisis listing was too small (${listing.length}). Nothing was hidden.`)
  }

  const existing = supabase ? await loadExisting(supabase) : []
  const existingByTk = new Map(existing.map((row) => [Number(row.external_id), row]))
  const staticPackages = staticByTkId instanceof Map
    ? staticByTkId
    : new Map(Object.entries(staticByTkId || {}).map(([id, pkg]) => [Number(id), pkg]))
  const allocate = createAllocator(staticIndex, existing)

  const report = {
    dryRun: Boolean(dryRun),
    listed: listing.length,
    added: [],
    updated: [],
    unchanged: [],
    missing: [],
    hidden: [],
    errors: [],
  }

  let nextSortOrder = highestSortOrder(staticIndex, existing)
  const pending = []
  for (const item of listing) {
    const tkId = Number(item.id)
    const row = existingByTk.get(tkId)
    const finger = stableHash(listingFingerprint(item))
    if (!full && row && row.listing_hash === finger && !row.hidden) {
      report.unchanged.push({ tkId, legacyId: row.legacy_id, title: row.title })
      continue
    }
    const staticMeta = staticIndex?.byTkId?.[String(tkId)] || staticIndex?.byTkId?.[tkId] || null
    let sortOrder = row?.sort_order ?? staticMeta?.sortOrder
    if (!Number.isFinite(Number(sortOrder))) {
      nextSortOrder += 1
      sortOrder = nextSortOrder
    }
    pending.push({ item, finger, row, sortOrder: Number(sortOrder) })
  }

  await mapPool(pending, 5, async ({ item, finger, row, sortOrder }) => {
    const tkId = Number(item.id)
    try {
      const detail = await fetchTopKinisisPackage(tkId)
      const staticMeta = staticIndex?.byTkId?.[String(tkId)] || staticIndex?.byTkId?.[tkId] || null
      const legacyId = Number(row?.legacy_id || staticMeta?.legacyId || allocate())
      const mapped = mapTopKinisisPackage(detail, item, {
        honeywellId: legacyId,
        sortOrder,
        preserved: preservedFrom(row, staticMeta),
      })
      const contentHash = stableHash(supplierContentFingerprint(mapped))
      const previous = staticPackages.get(tkId) || null
      const inactive = detail.isActive === false

      if (inactive) {
        report.hidden.push({ tkId, legacyId, title: mapped.title, reason: 'inactive' })
        if (!dryRun) {
          await upsertRow(supabase, packageToRow(mapped, { listingHash: finger, contentHash, hidden: true }))
        }
        return
      }

      if (!row && !previous) {
        report.added.push({
          tkId,
          legacyId,
          title: mapped.title,
          price: mapped.price,
          category: mapped.category,
          sourceUpdatedAt: detail.updatedAt || null,
        })
      } else if (row && row.content_hash === contentHash && !row.hidden) {
        report.unchanged.push({ tkId, legacyId, title: mapped.title })
      } else {
        const changes = previous ? describePackageChanges(mapped, previous) : row ? ['snapshot'] : ['new']
        if (previous && changes.length === 0 && !row) {
          report.unchanged.push({ tkId, legacyId, title: mapped.title })
        } else if (previous && changes.length === 0 && row) {
          report.unchanged.push({ tkId, legacyId, title: mapped.title })
        } else {
          report.updated.push({
            tkId,
            legacyId,
            title: mapped.title,
            price: mapped.price,
            changes: changes.length ? changes : ['snapshot'],
            sourceUpdatedAt: detail.updatedAt || null,
          })
        }
      }

      if (!dryRun && !(row && row.content_hash === contentHash && row.listing_hash === finger && !row.hidden)) {
        await upsertRow(supabase, packageToRow(mapped, { listingHash: finger, contentHash, hidden: false }))
      }
    } catch (error) {
      report.errors.push({ tkId, message: error?.message || String(error) })
    }
  })

  const listedIds = new Set(listing.map((item) => Number(item.id)))
  const missingIds = new Set()

  for (const [tkKey, meta] of Object.entries(staticIndex?.byTkId || {})) {
    const tkId = Number(tkKey)
    if (listedIds.has(tkId) || missingIds.has(tkId)) continue
    missingIds.add(tkId)
    const row = existingByTk.get(tkId)
    report.missing.push({
      tkId,
      legacyId: Number(meta.legacyId || row?.legacy_id || 0),
      title: meta.title || row?.title || '',
    })
    if (!dryRun && meta.legacyId) {
      const hiddenPackage = {
        id: Number(meta.legacyId),
        title: meta.title || row?.title || `Package ${meta.legacyId}`,
        destination: meta.destination || null,
        category: meta.category || null,
        price: meta.price ?? null,
        featured: meta.featured ?? false,
        sortOrder: meta.sortOrder ?? null,
        hidden: true,
        details: {
          topKinisisPackageId: tkId,
          source: 'topkinisis',
          packageStatus: 'completed',
          sourceUpdatedAt: null,
          sourceRevision: null,
        },
      }
      await upsertRow(
        supabase,
        packageToRow(hiddenPackage, {
          listingHash: row?.listing_hash || null,
          contentHash: row?.content_hash || null,
          hidden: true,
        }),
      )
    }
  }

  for (const row of existing) {
    const tkId = Number(row.external_id)
    if (listedIds.has(tkId) || missingIds.has(tkId) || row.hidden) continue
    missingIds.add(tkId)
    report.missing.push({ tkId, legacyId: row.legacy_id, title: row.title })
    if (!dryRun) {
      const hiddenPackage = row.package || {
        id: row.legacy_id,
        title: row.title,
        details: { topKinisisPackageId: tkId, source: 'topkinisis', packageStatus: 'completed' },
      }
      await upsertRow(
        supabase,
        packageToRow(
          { ...hiddenPackage, id: row.legacy_id, hidden: true },
          { listingHash: row.listing_hash, contentHash: row.content_hash, hidden: true },
        ),
      )
    }
  }

  return report
}
