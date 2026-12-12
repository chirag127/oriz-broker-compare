import { Badge } from '@chirag127/oriz-shell/ui/badge'
import { Button } from '@chirag127/oriz-shell/ui/button'
import { Input } from '@chirag127/oriz-shell/ui/input'
import { Label } from '@chirag127/oriz-shell/ui/label'
import { useMemo, useState } from 'react'
import type { Broker, BrokerData } from '../lib/types'
import './BrokerTable.css'

type SortKey = 'broker' | 'type' | 'mtf'
type SortDir = 'asc' | 'desc'

/** Compact a long free-form fee string down to its leading, most-useful clause. */
function condense(v: string): string {
  if (!v) return '—'
  // take up to the first sentence-ending period or the first " — "/parenthetical note
  const cut = v.split(/(?<=\.)\s|\s—\s|\s\(/)[0]
  return cut.length > 78 ? cut.slice(0, 76).trimEnd() + '…' : cut
}

function VerifiedBadge({ v }: { v: string }) {
  if (v === 'official') {
    return (
      <Badge variant="outline" className="badge--ok" title="Verified from the broker’s own official pricing page">
        ✓ official
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="badge--warn" title="Could not be verified on an official page — check the broker’s site">
      ⚠ unverified
    </Badge>
  )
}

/** A single fee cell, muted + flagged when the source data was "not found". */
function Fee({ value, unverified }: { value: string; unverified?: boolean }) {
  const missing = unverified || /not found|could not|not disclosed|not stated|not verifiable/i.test(value || '')
  if (missing) {
    return (
      <span className="fee fee--missing" title="Not published / not verified — check the broker’s own site">
        unverified — check site
      </span>
    )
  }
  return <span className="fee">{condense(value)}</span>
}

export default function BrokerTable({ data }: { data: BrokerData }) {
  const [q, setQ] = useState('')
  const [zeroAmc, setZeroAmc] = useState(false)
  const [zeroDelivery, setZeroDelivery] = useState(false)
  const [kind, setKind] = useState<'all' | 'discount' | 'full-service'>('all')
  const [sortKey, setSortKey] = useState<SortKey>('broker')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [open, setOpen] = useState<Record<string, boolean>>({})

  const rows = useMemo(() => {
    let r = data.brokers.slice()
    const term = q.trim().toLowerCase()
    if (term) r = r.filter((b) => b.broker.toLowerCase().includes(term) || b.broker_full.toLowerCase().includes(term))
    if (zeroAmc) r = r.filter((b) => b.flags.zero_amc)
    if (zeroDelivery) r = r.filter((b) => b.flags.zero_delivery)
    if (kind !== 'all') r = r.filter((b) => b.type === kind)

    r.sort((a, b) => {
      let cmp = 0
      if (sortKey === 'broker') cmp = a.broker.localeCompare(b.broker)
      else if (sortKey === 'type') cmp = a.type.localeCompare(b.type) || a.broker.localeCompare(b.broker)
      else if (sortKey === 'mtf') {
        // nulls (unknown MTF) always sort last regardless of direction
        const av = a.mtf_low_pct
        const bv = b.mtf_low_pct
        if (av == null && bv == null) return a.broker.localeCompare(b.broker)
        if (av == null) return 1
        if (bv == null) return -1
        cmp = av - bv
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return r
  }, [data.brokers, q, zeroAmc, zeroDelivery, kind, sortKey, sortDir])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const arrow = (key: SortKey) => (sortKey === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '')

  function reset() {
    setQ('')
    setZeroAmc(false)
    setZeroDelivery(false)
    setKind('all')
    setSortKey('broker')
    setSortDir('asc')
  }

  return (
    <section id="compare" className="bt" aria-label="Broker charges comparison">
      <div className="bt-controls">
        <div className="bt-search">
          <Label htmlFor="bt-q" className="sr-only">
            Search brokers by name
          </Label>
          <Input
            id="bt-q"
            type="search"
            inputMode="search"
            placeholder="Search broker (e.g. Zerodha, Dhan)…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
        </div>

        <div className="bt-segbtns" role="group" aria-label="Broker type">
          {(['all', 'discount', 'full-service'] as const).map((k) => (
            <Button
              key={k}
              type="button"
              size="sm"
              variant={kind === k ? 'default' : 'outline'}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              {k === 'all' ? 'All' : k === 'discount' ? 'Discount' : 'Full-service'}
            </Button>
          ))}
        </div>

        <div className="bt-toggles">
          <Button type="button" size="sm" variant={zeroAmc ? 'default' : 'outline'} aria-pressed={zeroAmc} onClick={() => setZeroAmc((v) => !v)}>
            ₹0 AMC only
          </Button>
          <Button type="button" size="sm" variant={zeroDelivery ? 'default' : 'outline'} aria-pressed={zeroDelivery} onClick={() => setZeroDelivery((v) => !v)}>
            ₹0 delivery only
          </Button>
          <Button type="button" size="sm" variant={sortKey === 'mtf' ? 'default' : 'outline'} onClick={() => toggleSort('mtf')} aria-pressed={sortKey === 'mtf'}>
            Sort by lowest MTF{arrow('mtf')}
          </Button>
        </div>
      </div>

      <p className="bt-count" aria-live="polite">
        Showing <b>{rows.length}</b> of {data.brokers.length} brokers
        {(zeroAmc || zeroDelivery || kind !== 'all' || q) && (
          <Button type="button" variant="link" size="sm" onClick={reset}>
            reset filters
          </Button>
        )}
      </p>

      <div className="bt-tablewrap" role="region" aria-label="Comparison table (scrollable)" tabIndex={0}>
        <table className="bt-table">
          <thead>
            <tr>
              <th scope="col" className="c-broker">
                <Button type="button" variant="ghost" size="xs" onClick={() => toggleSort('broker')}>
                  Broker{arrow('broker')}
                </Button>
              </th>
              <th scope="col">
                <Button type="button" variant="ghost" size="xs" onClick={() => toggleSort('type')}>
                  Type{arrow('type')}
                </Button>
              </th>
              <th scope="col">AMC</th>
              <th scope="col">Delivery</th>
              <th scope="col">Intraday</th>
              <th scope="col">F&amp;O</th>
              <th scope="col">
                <Button type="button" variant="ghost" size="xs" onClick={() => toggleSort('mtf')}>
                  MTF interest{arrow('mtf')}
                </Button>
              </th>
              <th scope="col">DP-sell</th>
              <th scope="col">Promo</th>
              <th scope="col" className="sr-only">
                Details
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <BrokerRow key={b.broker} b={b} open={!!open[b.broker]} onToggle={() => setOpen((o) => ({ ...o, [b.broker]: !o[b.broker] }))} />
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="bt-empty">
                  No brokers match those filters. <Button type="button" variant="link" size="sm" onClick={reset}>Reset</Button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function BrokerRow({ b, open, onToggle }: { b: Broker; open: boolean; onToggle: () => void }) {
  const rowId = `d-${b.broker.replace(/\W+/g, '-')}`
  return (
    <>
      <tr className={open ? 'row is-open' : 'row'}>
        <th scope="row" className="c-broker">
          <span className="bname">{b.broker}</span>
          <VerifiedBadge v={b.verified} />
        </th>
        <td>
          <Badge variant="secondary" className={b.type === 'discount' ? 'tag--disc' : 'tag--full'}>{b.type}</Badge>
        </td>
        <td className={b.flags.zero_amc ? 'zero' : ''}>
          <Fee value={b.amc} unverified={b.flags.amc_unverified} />
        </td>
        <td className={b.flags.zero_delivery ? 'zero' : ''}>
          <Fee value={b.delivery_brokerage} unverified={b.flags.delivery_unverified} />
        </td>
        <td>
          <Fee value={b.intraday_brokerage} />
        </td>
        <td>
          <Fee value={b.fno_brokerage} />
        </td>
        <td>
          {b.mtf_low_pct != null && <span className="mtf-pct">{b.mtf_low_pct}%+</span>}
          <Fee value={b.mtf_interest} unverified={b.flags.mtf_unverified} />
        </td>
        <td>
          <Fee value={b.dp_sell} />
        </td>
        <td>
          <Fee value={b.promo_plan} />
        </td>
        <td className="c-toggle">
          <Button type="button" variant="outline" size="sm" aria-expanded={open} aria-controls={rowId} onClick={onToggle}>
            {open ? 'Hide' : 'Details'}
          </Button>
        </td>
      </tr>
      {open && (
        <tr className="detail-row">
          <td colSpan={10}>
            <div id={rowId} className="detail">
              <div className="detail-head">
                <h3>{b.broker_full}</h3>
                <VerifiedBadge v={b.verified} />
              </div>
              <dl className="detail-grid">
                <Field label="Type" value={b.type_note} />
                <Field label="Account opening" value={b.account_opening} />
                <Field label="Demat AMC" value={b.amc} />
                <Field label="Delivery brokerage" value={b.delivery_brokerage} />
                <Field label="Intraday brokerage" value={b.intraday_brokerage} />
                <Field label="F&O brokerage" value={b.fno_brokerage} />
                <Field label="MTF interest" value={b.mtf_interest} />
                <Field label="MTF leverage" value={b.mtf_leverage} />
                <Field label="DP-sell (per scrip)" value={b.dp_sell} />
                <Field label="Pledge / unpledge" value={b.pledge} />
                <Field label="Other fees" value={b.other_fees} />
                <Field label="Promo / plans" value={b.promo_plan} />
              </dl>
              {b.source_url && (
                <p className="detail-src">
                  Source:{' '}
                  <a href={b.source_url} target="_blank" rel="noopener nofollow">
                    {b.source_url.replace(/^https?:\/\//, '')}
                  </a>{' '}
                  · rates are time-sensitive — verify on the broker’s own site.
                </p>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  const missing = /not found|could not|not disclosed|not stated|not verifiable/i.test(value || '')
  return (
    <div className="field">
      <dt>{label}</dt>
      <dd className={missing ? 'is-missing' : ''}>{value || '—'}</dd>
    </div>
  )
}
