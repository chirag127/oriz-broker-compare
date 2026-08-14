// Merge the two verified research task outputs into one clean data/brokers.json.
// Reads result.brokers[] from both files, dedupes by normalized broker name,
// derives per-broker boolean flags used by the UI filters, and preserves the
// verified flag + source_url. Does NOT fabricate any fee.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

const SOURCES = [
  'C:/Users/C5420321/AppData/Local/Temp/claude/C--g-ws/af09d348-ebb1-460d-bb3d-da7ec4b539ea/tasks/w3s2iygs4.output',
  'C:/Users/C5420321/AppData/Local/Temp/claude/C--g-ws/af09d348-ebb1-460d-bb3d-da7ec4b539ea/tasks/wuvvrrvif.output',
]

/** Short display name — strip the parenthetical legal-entity suffix. */
function shortName(raw) {
  return String(raw).replace(/\s*\(.*$/s, '').replace(/\s*—.*$/s, '').trim()
}

/** discount | full-service — normalized from the free-form type string. */
function normType(raw) {
  const t = String(raw).toLowerCase().trim()
  // The leading word of the type string is the broker's own primary self-description.
  if (t.startsWith('discount')) return 'discount'
  if (t.startsWith('full')) return 'full-service'
  // Kotak/SBI describe themselves as bank-backed/full-service running a discount plan.
  if (/full[-\s]?service|bank[-\s]?backed|bank-based/.test(t)) return 'full-service'
  if (t.includes('discount')) return 'discount'
  return 'discount'
}

/** true if a fee string clearly reads as zero for the primary retail case. */
function isZero(v) {
  if (!v) return false
  const s = String(v).toLowerCase()
  if (/not found|unverified|could not/.test(s)) return false
  // must start with a zero token
  return /^(₹\s*0|rs\.?\s*0|zero|free|nil|0\b|0\.0)/i.test(s.trim()) ||
    /^(₹\s*0|rs\.?\s*0)\b/.test(s.trim())
}

/** true if the string looks like "not found" / unverified for this field. */
function isUnverified(v) {
  if (!v) return true
  return /not found|unverified|could not|not disclosed|not stated|not verifiable/i.test(String(v))
}

/** Pull a leading numeric annual % from the mtf string for sort-by-lowest-MTF. */
function mtfLowPct(v) {
  if (!v) return null
  const s = String(v)
  // collect all "NN.NN% p.a." or "NN% per annum" occurrences
  const re = /(\d{1,2}(?:\.\d{1,2})?)\s*%\s*(?:p\.?a\.?|per\s*annum|annum|per\s*year|\/\s*year)/gi
  const vals = []
  let m
  while ((m = re.exec(s))) vals.push(parseFloat(m[1]))
  if (!vals.length) return null
  return Math.min(...vals)
}

const seen = new Map()
for (const src of SOURCES) {
  let raw
  try {
    raw = readFileSync(src, 'utf8')
  } catch {
    // Source is a local research artifact absent on CI / other machines.
    // Skip it; the committed data/brokers.json is the source of truth there.
    console.log(`source not present, skipping regen from: ${src}`)
    continue
  }
  const j = JSON.parse(raw)
  const list = j?.result?.brokers ?? j?.brokers ?? []
  for (const b of list) {
    const name = shortName(b.broker)
    const key = name.toLowerCase()
    if (seen.has(key)) continue // dedupe — first occurrence wins
    const rec = {
      broker: name,
      broker_full: b.broker,
      type: normType(b.type),
      type_note: b.type,
      account_opening: b.account_opening ?? 'not found',
      amc: b.amc ?? 'not found',
      delivery_brokerage: b.delivery_brokerage ?? 'not found',
      intraday_brokerage: b.intraday_brokerage ?? 'not found',
      fno_brokerage: b.fno_brokerage ?? 'not found',
      mtf_interest: b.mtf_interest ?? 'not found',
      mtf_leverage: b.mtf_leverage ?? 'not found',
      dp_sell: b.dp_sell ?? 'not found',
      pledge: b.pledge ?? 'not found',
      other_fees: b.other_fees ?? 'not found',
      promo_plan: b.promo_plan ?? 'not found',
      source_url: (b.source_url ?? '').split(/\s|;/)[0] || '',
      source_url_full: b.source_url ?? '',
      verified: b.verified ?? 'unverified',
      // derived flags / sort keys
      flags: {
        zero_amc: isZero(b.amc),
        zero_delivery: isZero(b.delivery_brokerage),
        amc_unverified: isUnverified(b.amc),
        delivery_unverified: isUnverified(b.delivery_brokerage),
        mtf_unverified: isUnverified(b.mtf_interest),
      },
      mtf_low_pct: mtfLowPct(b.mtf_interest),
    }
    seen.set(key, rec)
  }
}

const brokers = [...seen.values()].sort((a, b) => a.broker.localeCompare(b.broker))

if (!brokers.length) {
  // No research sources on this machine (e.g. CI): keep the committed data.
  console.log('no sources loaded — keeping existing data/brokers.json unchanged')
  process.exit(0)
}

const out = {
  generated: new Date().toISOString().slice(0, 10),
  count: brokers.length,
  note: 'Rates are time-sensitive and change frequently — always verify on the broker\'s own site. Statutory charges (STT/CTT, stamp duty, exchange transaction, SEBI turnover, GST) are set by regulators/exchanges and are identical across brokers. General information, not investment advice.',
  brokers,
}

mkdirSync(resolve(root, 'data'), { recursive: true })
writeFileSync(resolve(root, 'data/brokers.json'), JSON.stringify(out, null, 2) + '\n')
console.log(`Wrote ${brokers.length} brokers → data/brokers.json`)
const unver = brokers.filter((b) => b.verified !== 'official').map((b) => b.broker)
console.log('Fully-unverified brokers:', unver.length ? unver.join(', ') : '(none)')
const fieldGaps = brokers
  .filter((b) => b.flags.mtf_unverified || b.flags.delivery_unverified || b.flags.amc_unverified)
  .map((b) => b.broker)
console.log('Brokers with >=1 unverified key field:', [...new Set(fieldGaps)].join(', '))
