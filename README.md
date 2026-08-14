# oriz-broker-compare

**Every Indian stock broker's *real* charges, compared — verified, sortable, filterable.**

[![Live](https://img.shields.io/badge/live-broker--compare.oriz.in-6c5ce7)](https://broker-compare.oriz.in)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Stars](https://img.shields.io/github/stars/chirag127/oriz-broker-compare?style=social)](https://github.com/chirag127/oriz-broker-compare/stargazers)
![Last commit](https://img.shields.io/github/last-commit/chirag127/oriz-broker-compare)
[![deploy](https://github.com/chirag127/oriz-broker-compare/actions/workflows/deploy.yml/badge.svg)](https://github.com/chirag127/oriz-broker-compare/actions/workflows/deploy.yml)
![Astro](https://img.shields.io/badge/Astro-5-BC52EE?logo=astro&logoColor=white)

> **[▶ Open the comparison → broker-compare.oriz.in](https://broker-compare.oriz.in)**

## What it is / why it exists

"Zero brokerage" is only part of the bill. Every Indian broker advertises the *one* number that looks best and buries the rest — the demat AMC, the MTF interest teaser that only applies to your first ₹1 lakh, and the per-scrip DP-sell fee that **no** discount broker escapes.

**oriz-broker-compare** puts **30 Indian stock brokers × 12 charge fields** in one sortable, filterable table — each figure carrying a badge for whether it was **verified on the broker's own pricing page** or flagged unverified. No number is ever fabricated; a fee we couldn't confirm reads `not found`, never a guess. 100% client-side, instant, no tracking, no signup.

- 🔗 **Live site:** https://broker-compare.oriz.in
- 📄 **GHP landing:** https://chirag127.github.io/oriz-broker-compare/
- 📦 **Repo:** https://github.com/chirag127/oriz-broker-compare

⭐ **If this saved you from an overpriced broker, please [star the repo](https://github.com/chirag127/oriz-broker-compare/stargazers)** — it helps others find it. And tag [@chirag127](https://github.com/chirag127) if you share it.

## How it works

```mermaid
flowchart LR
  R[Broker research<br/>fan-out subagents] -->|two verified<br/>task outputs| M[scripts/build-data.mjs<br/>merge · dedupe · derive flags]
  M -->|no fabrication| J[(data/brokers.json<br/>30 brokers × 12 fields<br/>+ verified + source_url)]
  J --> A[Astro static build]
  A --> I[BrokerTable.tsx<br/>React island · client:load]
  I -->|filter · sort · search<br/>all client-side| U[👤 broker-compare.oriz.in]
  J -. push to data/** .-> D[deploy.yml → Cloudflare Pages]
  D --> U
```

## Features

- **30 brokers, 12 charge fields each** — account opening, demat AMC, delivery / intraday / F&O brokerage, MTF interest, MTF leverage, DP-sell, pledge, other fees, promo plan.
- **Verified or flagged, never faked** — `✓ official` = confirmed on the broker's own charges page; `⚠ unverified` = JS-only page / field not published. Every row links its `source_url`.
- **Filters that matter** — toggle ₹0-AMC and ₹0-delivery, split discount vs full-service, sort by lowest MTF interest, search by name. All client-side, instant.
- **Honest framing** — statutory charges (STT/CTT, stamp duty, exchange txn, SEBI turnover, GST) are identical everywhere and called out as such; only broker-set fees are compared.
- **The fee nobody escapes** — the per-scrip DP-sell charge (~₹10–₹20 + GST) that applies even at ₹0 delivery brokerage.
- **Zero backend, zero tracking** — static Astro + one React island. Your filtering never leaves the browser.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | [Astro 5](https://astro.build) (`output: 'static'`) |
| Interactivity | React 19 island (`BrokerTable.tsx`, `client:load`) |
| Data | `data/brokers.json` (git-committed, verified, sourced) |
| Hosting | Cloudflare Pages — **$0** |
| Deploy | GitHub Actions → `cloudflare/wrangler-action@v4` |

## Repo structure

```
oriz-broker-compare/
├─ data/brokers.json         # THE data — 30 brokers, verified, sourced (source of truth on CI)
├─ scripts/build-data.mjs    # regen from local research artifacts; no-ops without them (keeps committed JSON)
├─ src/
│  ├─ pages/index.astro      # hero + notes + <BrokerTable> + guides + "how to read"
│  ├─ components/BrokerTable.tsx   # the sortable/filterable React island
│  ├─ layouts/Layout.astro
│  ├─ lib/types.ts           # Broker / BrokerData interfaces
│  └─ styles/                # theme.css + home.css (this site's own identity)
├─ astro.config.mjs          # site: broker-compare.oriz.in, react + sitemap
└─ .github/workflows/deploy.yml    # build + deploy to CF Pages on data/** or src/** change
```

## Quick start

```bash
npm install
npm run dev        # local dev at http://localhost:4321
npm run build      # npm run data (no-op without research sources) + astro build → dist/
npm run preview    # serve the built dist/
```

Deploy is automatic: pushing changes to `data/**` or `src/**` triggers `.github/workflows/deploy.yml`, which builds and deploys `dist/` to the Cloudflare Pages project `oriz-broker-compare`.

### Configuration

| Env / secret | Where | Purpose |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | GitHub secret | CF Pages deploy auth |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub secret | CF account for the Pages project |

No app secrets — the site is fully static and public.

## Updating the data

The numbers are time-sensitive; brokers revise pricing often. To refresh:

1. Re-run the broker charge research (fan-out), producing the two verified source outputs.
2. `npm run data` — merges, dedupes, derives the UI flags, prints the count + the unverified list.
3. Review the console output, commit `data/brokers.json`. The push to `data/**` redeploys.

## Related

- 📖 **The cheapest Indian broker on ALL charges (2026)** — https://finance-blog.oriz.in/cheapest-broker-all-charges-india-2026/
- 📖 **MTF interest: every broker's slab rates, compared** — https://finance-blog.oriz.in/mtf-charges-slab-rates-indian-brokers-2026/

## Part of the oriz family

One of ~80 free, fast, client-side [oriz.in](https://oriz.in) sites — tools, live-data apps, and open packages. Built solo, **$0 on the Cloudflare free tier**. See how the whole fleet is built: [run 80 sites solo, zero-cost](https://devtools-blog.oriz.in/run-80-sites-solo-zero-cost-free-tier-stack-2026/).

## Meta

- **Author:** Chirag Singhal · chirag@oriz.in
- **License:** [MIT](./LICENSE)
- **Status:** stable · data refreshed on demand
- **Changelog:** conventional commits are the changelog
- **Security:** no secrets in repo; deploy tokens live in GitHub secrets (sops+age vault upstream)

> **Disclaimer:** General information, **not investment advice**, and not a recommendation of any broker. Rates change frequently — always confirm the current figure on the broker's own charges page (linked in each row) before deciding.
