/**
 * Scheduled Top Kinisis sync.
 * Vercel Cron calls GET /api/sync/top-kinisis with Authorization: Bearer CRON_SECRET.
 * Add ?dryRun=1 to report changes without writing. Add ?full=1 to refresh every package.
 * This route does not create the supplier_packages table.
 */
import { createRequire } from 'node:module'
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js'
import { syncTopKinisisPackages } from '../../src/lib/topKinisis/sync.js'

const require = createRequire(import.meta.url)
const staticIndex = require('../../src/data/topKinisisIdMap.json')

function isAuthorized(req) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const header = req.headers.authorization || ''
  return header === `Bearer ${secret}`
}

function flag(value) {
  return value === '1' || value === 'true'
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const dryRun = flag(req.query?.dryRun)
  const full = dryRun || flag(req.query?.full)

  try {
    const supabase = dryRun ? null : getSupabaseAdmin()
    if (!dryRun && !supabase) {
      return res.status(503).json({
        error: 'Supabase admin is not configured. Set SUPABASE_SECRET_KEY before publishing a sync.',
      })
    }

    const report = await syncTopKinisisPackages({
      dryRun,
      full,
      supabase,
      staticIndex,
    })
    return res.status(200).json(report)
  } catch (error) {
    return res.status(500).json({ error: error?.message || 'Top Kinisis sync failed' })
  }
}
