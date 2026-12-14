import { isPackageVisible, travelPackages } from '../data/packages'
import { packageBelongsToCategory } from '../utils/categoryI18n'
import { hasUpcomingPackageDepartures } from '../utils/packageDepartureDates'
import { isSupabaseConfigured } from './supabase'
import {
  fetchPublishedSupplierPackages,
  fetchSuppressedSupplierLegacyIds,
  isSupplierSchemaMissing
} from './supplierPackages'
import { sortPackagesByLeadPriceAsc } from '../utils/packageLeadPrice'

let cache = null
let cacheAt = 0
let loadPromise = null

/** Keep public catalog nearly live after CMS saves (was 60s). */
const CACHE_MS = 8_000
const CATALOG_BUST_KEY = 'hw_packages_catalog_bust'
const CATALOG_CHANNEL = 'hw-packages-catalog'

function staticVisiblePackages() {
  return sortPackagesByLeadPriceAsc(travelPackages.filter(isPackageVisible))
}

function resetCatalogMemory() {
  cache = null
  cacheAt = 0
  loadPromise = null
}

/**
 * Merge static website packages with published CMS rows.
 * CMS wins for matching legacy ids so employee edits appear on the site,
 * unless the static package sets details.codeUpdatedAt newer than the CMS row.
 * suppressedIds = CMS draft/hidden packages that must not fall back to static data.
 */
/**
 * When code marks a package schedule as updated, static departure/hotel/flight data wins over CMS.
 */
export function applyStaticScheduleOverlay(mergedPkg, staticPkg) {
  if (!mergedPkg || !staticPkg?.details) return mergedPkg

  const staticTs = Date.parse(staticPkg.details.codeUpdatedAt || '')
  const cmsTs = Date.parse(mergedPkg._cmsUpdatedAt || '')
  const staticIsNewer =
    Number.isFinite(staticTs) && (!Number.isFinite(cmsTs) || staticTs > cmsTs)

  if (!staticIsNewer) return mergedPkg

  return {
    ...mergedPkg,
    ...staticPkg,
    details: {
      ...(mergedPkg.details || {}),
      ...(staticPkg.details || {}),
    },
    _cmsId: mergedPkg._cmsId,
    _cmsUpdatedAt: mergedPkg._cmsUpdatedAt,
  }
}

/** Supplier rows skip the frozen Top Kinisis id allowlist. Past departures still drop off. */
export function isLiveSupplierPackageVisible(pkg) {
  return (
    Boolean(pkg) &&
    !pkg.hidden &&
    pkg.details?.packageStatus !== 'completed' &&
    hasUpcomingPackageDepartures(pkg)
  )
}

/**
 * Static packages stay until a supplier row replaces or suppresses them.
 * New Top Kinisis ids are not required to be in the hardcoded allowlist.
 */
export function mergeStaticWithSupplier(staticList, supplierPackages, suppressedLegacyIds = []) {
  const suppressed = new Set((suppressedLegacyIds || []).map((id) => Number(id)))
  const supplierLegacy = new Set()
  const supplierTk = new Set()

  for (const pkg of supplierPackages || []) {
    if (pkg?.id != null) supplierLegacy.add(Number(pkg.id))
    const tkId = Number(pkg?.details?.topKinisisPackageId)
    if (tkId) supplierTk.add(tkId)
  }

  const kept = []
  for (const pkg of staticList || []) {
    const id = Number(pkg.id)
    const tkId = Number(pkg?.details?.topKinisisPackageId)
    if (suppressed.has(id)) continue
    if (supplierLegacy.has(id) || (tkId && supplierTk.has(tkId))) continue
    kept.push(pkg)
  }

  const live = []
  for (const pkg of supplierPackages || []) {
    if (suppressed.has(Number(pkg.id))) continue
    if (!isLiveSupplierPackageVisible(pkg)) continue
    live.push(pkg)
  }

  const byKey = new Map()
  for (const pkg of [...kept, ...live]) {
    const tkId = Number(pkg?.details?.topKinisisPackageId)
    const key = tkId
      ? `tk:${tkId}`
      : `${String(pkg.destination || '').trim().toLowerCase()}|${String(pkg.title || '').trim().toLowerCase()}`
    const existing = byKey.get(key)
    if (!existing || Number(pkg.id) > Number(existing.id)) byKey.set(key, pkg)
  }

  return sortPackagesByLeadPriceAsc([...byKey.values()])
}

export function mergeStaticWithCms(staticList, cmsList, suppressedIds = []) {
  const map = new Map()

  for (const pkg of staticList || []) {
    if (pkg?.id != null) map.set(Number(pkg.id), pkg)
  }

  for (const pkg of cmsList || []) {
    if (pkg?.id == null) continue
    const id = Number(pkg.id)
    const staticPkg = map.get(id)

    if (!staticPkg) {
      map.set(id, pkg)
      continue
    }

    const staticTs = Date.parse(staticPkg.details?.codeUpdatedAt || '')
    const cmsTs = Date.parse(pkg._cmsUpdatedAt || '')
    const staticIsNewer =
      Number.isFinite(staticTs) && (!Number.isFinite(cmsTs) || staticTs > cmsTs)

    if (staticIsNewer) {
      map.set(id, applyStaticScheduleOverlay({ ...pkg, _cmsId: pkg._cmsId, _cmsUpdatedAt: pkg._cmsUpdatedAt }, staticPkg))
    } else {
      map.set(id, applyStaticScheduleOverlay(pkg, staticPkg))
    }
  }

  for (const id of suppressedIds || []) {
    const numericId = Number(id)
    if (Number.isFinite(numericId)) map.delete(numericId)
  }
  return sortPackagesByLeadPriceAsc(Array.from(map.values()).filter(isPackageVisible))
}

/**
 * Clear in-memory catalog and notify other tabs/windows so the live site refetches ASAP.
 */
export function clearPackagesCatalogCache() {
  resetCatalogMemory()

  if (typeof window === 'undefined') return

  try {
    const token = String(Date.now())
    window.localStorage.setItem(CATALOG_BUST_KEY, token)
  } catch {
    // ignore quota / private mode
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CATALOG_CHANNEL)
      channel.postMessage({ type: 'bust', at: Date.now() })
      channel.close()
    }
  } catch {
    // ignore unsupported environments
  }
}

/**
 * Load merged catalog (static + CMS). Falls back to static if CMS is empty or unavailable.
 * Pass `{ force: true }` after CMS saves or when opening public package pages.
 */
export async function loadMergedPackages({ force = false } = {}) {
  const now = Date.now()

  if (!force && cache && now - cacheAt < CACHE_MS) {
    return cache
  }

  if (!force && loadPromise) {
    return loadPromise
  }

  const thisPromise = (async () => {
    const staticList = staticVisiblePackages()

    // Staff CMS stays paused. Supplier snapshots are the live Top Kinisis feed.
    if (!isSupabaseConfigured) {
      cache = staticList
      cacheAt = Date.now()
      return cache
    }

    try {
      const [publishedResult, suppressedResult] = await Promise.all([
        fetchPublishedSupplierPackages(),
        fetchSuppressedSupplierLegacyIds()
      ])

      if (publishedResult.error) {
        if (!isSupplierSchemaMissing(publishedResult.error)) {
          console.warn(
            'Supplier package load failed, using static catalog:',
            publishedResult.error.message
          )
        }
        cache = staticList
        cacheAt = Date.now()
        return cache
      }

      const suppressedIds = suppressedResult.error || isSupplierSchemaMissing(suppressedResult.error)
        ? []
        : suppressedResult.data || []
      const data = publishedResult.data || []

      if (!data.length && !suppressedIds.length) {
        cache = staticList
        cacheAt = Date.now()
        return cache
      }

      cache = mergeStaticWithSupplier(staticList, data, suppressedIds)
      cacheAt = Date.now()
      return cache
    } catch (err) {
      console.warn('Supplier package load failed, using static catalog:', err)
      cache = staticList
      cacheAt = Date.now()
      return cache
    } finally {
      if (loadPromise === thisPromise) {
        loadPromise = null
      }
    }
  })()

  loadPromise = thisPromise
  return thisPromise
}

export async function getMergedPackageById(id, { force = false } = {}) {
  const packages = await loadMergedPackages({ force })
  const numericId = parseInt(id, 10)
  return packages.find((pkg) => pkg.id === numericId)
}

export async function getMergedPackagesByFilter(category = 'Any', destination = 'Any', { force = false } = {}) {
  const packages = await loadMergedPackages({ force })
  let filtered = packages

  if (category !== 'Any') {
    filtered = filtered.filter((pkg) => packageBelongsToCategory(pkg, category))
  }

  if (destination !== 'Any') {
    filtered = filtered.filter((pkg) => pkg.destination === destination)
  }

  return sortPackagesByLeadPriceAsc(filtered)
}

/** Keep public pages synced when CMS saves in another tab or the user returns to the page. */
export function subscribePackagesCatalogRefresh(onRefresh) {
  if (typeof window === 'undefined' || typeof onRefresh !== 'function') {
    return () => {}
  }

  const run = () => {
    onRefresh()
  }

  const onStorage = (event) => {
    if (event.key === CATALOG_BUST_KEY) {
      resetCatalogMemory()
      run()
    }
  }

  const onVisible = () => {
    if (document.visibilityState === 'visible') run()
  }

  window.addEventListener('storage', onStorage)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('focus', run)

  let channel = null
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CATALOG_CHANNEL)
      channel.onmessage = () => {
        resetCatalogMemory()
        run()
      }
    }
  } catch {
    channel = null
  }

  return () => {
    window.removeEventListener('storage', onStorage)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('focus', run)
    try {
      channel?.close()
    } catch {
      // ignore
    }
  }
}
