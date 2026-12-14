import { supabase, isSupabaseConfigured } from './supabase'

export function isSupplierSchemaMissing(error) {
  if (!error) return false
  const msg = `${error?.message || ''} ${error?.details || ''} ${error?.hint || ''} ${error?.code || ''}`.toLowerCase()
  return (
    msg.includes('supplier_package') &&
    (msg.includes('schema cache') ||
      msg.includes('does not exist') ||
      msg.includes('could not find') ||
      msg.includes('relation') ||
      error?.code === '42P01' ||
      error?.code === 'PGRST205' ||
      error?.code === 'PGRST202')
  )
}

/** Map a supplier_packages row back to the website package shape. */
export function supplierRowToSitePackage(row) {
  if (!row) return null
  const stored = row.package && typeof row.package === 'object' ? row.package : {}
  const details = {
    ...(stored.details || {}),
    topKinisisPackageId: stored.details?.topKinisisPackageId || Number(row.external_id),
    source: 'topkinisis',
  }
  return {
    ...stored,
    id: Number(row.legacy_id),
    title: row.title || stored.title,
    destination: row.destination ?? stored.destination,
    category: row.category ?? stored.category,
    price: row.price != null ? Number(row.price) : Number(stored.price || 0),
    duration: row.duration ?? stored.duration,
    description: row.description ?? stored.description ?? '',
    longDescription: row.long_description ?? stored.longDescription ?? '',
    image: row.image || stored.image || '',
    featured: Boolean(row.featured),
    sortOrder: row.sort_order ?? stored.sortOrder,
    packageType: row.package_type || stored.packageType || 'individual',
    hidden: Boolean(row.hidden),
    extraCategories: stored.extraCategories,
    i18n: stored.i18n,
    city: stored.city,
    details,
    _supplierId: row.id,
    _supplierUpdatedAt: row.source_updated_at || row.updated_at,
  }
}

export async function fetchPublishedSupplierPackages() {
  if (!isSupabaseConfigured) {
    return { data: [], error: null }
  }

  const { data, error } = await supabase
    .from('supplier_packages')
    .select('*')
    .eq('supplier', 'topkinisis')
    .eq('published', true)
    .eq('hidden', false)

  if (error) return { data: [], error }
  return {
    data: (data || []).map(supplierRowToSitePackage).filter(Boolean),
    error: null,
  }
}

export async function fetchSuppressedSupplierLegacyIds() {
  if (!isSupabaseConfigured) {
    return { data: [], error: null }
  }

  const { data, error } = await supabase.rpc('supplier_package_suppressed_ids')
  if (error) return { data: [], error }
  return {
    data: (data || []).map((row) => Number(row.legacy_id ?? row)).filter((id) => Number.isFinite(id)),
    error: null,
  }
}
