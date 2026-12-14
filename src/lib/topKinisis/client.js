/**
 * Read the public Top Kinisis catalogue the website itself loads.
 * No partner key is involved. Call this from the server, not from each visitor.
 */

const LIST_URL = 'https://www.topkinisis.com/api/query/client/packages'
const DETAIL_URL = 'https://www.topkinisis.com/api/query/client/packages/by-id'

const headers = {
  'content-type': 'application/json',
  accept: 'application/json',
  origin: 'https://www.topkinisis.com',
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`Top Kinisis request failed (${response.status}) for ${url}`)
  }
  const json = await response.json()
  if (!json?.success) {
    throw new Error(`Top Kinisis request was unsuccessful for ${url}`)
  }
  return json.data
}

/** Page through the Cyprus listing. pageSize is capped at 100 by their API. */
export async function fetchTopKinisisListing() {
  const pageSize = 100
  const items = []
  let page = 1
  let total = Infinity

  while (items.length < total && page <= 20) {
    const data = await postJson(LIST_URL, {
      adults: 2,
      children: 0,
      roomMode: 'optimize',
      page,
      pageSize,
    })
    const batch = Array.isArray(data?.items) ? data.items : []
    total = Number(data?.total ?? batch.length)
    items.push(...batch)
    if (!batch.length) break
    page += 1
  }

  if (!Number.isFinite(total) || items.length < total) {
    throw new Error(`Incomplete Top Kinisis listing (${items.length}/${total}). Refusing to continue.`)
  }

  const byId = new Map()
  for (const item of items) {
    if (item?.id != null) byId.set(Number(item.id), item)
  }
  return [...byId.values()]
}

export async function fetchTopKinisisPackage(id) {
  const data = await postJson(DETAIL_URL, {
    id: Number(id),
    adults: 2,
    children: 0,
    roomMode: 'optimize',
  })
  if (!data?.id) {
    throw new Error(`Top Kinisis package ${id} had no detail payload`)
  }
  return data
}

export function isCyprusListing(item) {
  if (!Array.isArray(item?.domains) || item.domains.length === 0) return true
  return item.domains.includes('topkinisis.com')
}

/** Card fields that change when a package is edited. The list omits updatedAt. */
export function listingFingerprint(item) {
  return {
    id: item?.id ?? null,
    name: item?.name ?? '',
    startingPrice: item?.startingPrice ?? null,
    imageUrl: item?.imageUrl ?? '',
    lengthDays: item?.lengthDays ?? null,
    city: item?.city ?? '',
    country: item?.country ?? '',
    departureAirportCode: item?.departureAirportCode ?? '',
    firstDeparture: item?.firstDeparture ?? null,
    categories: (item?.categories || []).map((category) =>
      typeof category === 'string' ? category : category?.name || '',
    ),
    periods: (item?.periods || []).map((period) => ({
      start: period.startDate || null,
      end: period.endDate || null,
      available: period.available !== false,
      isPast: Boolean(period.isPast),
      isFull: Boolean(period.isFull),
    })),
  }
}
