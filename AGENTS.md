# oriz-broker-compare — agent guide

Interactive all-charges comparison of 30 Indian stock brokers. Static Astro + one React island. Live at broker-compare.oriz.in.

> Self-contained rules. Source of truth: chirag127/workspace/knowledge/. Manual sync.

<!-- CANONICAL-RULES v1 (manual sync — source of truth: chirag127/workspace/knowledge/) -->
<!--
  This block is copied verbatim into every active repo's AGENTS.md so rules
  enforce even when the repo is cloned/opened standalone (outside the workspace
  umbrella). MANUAL SYNC: when a rule changes, edit the source in
  workspace/knowledge/ AND hand-update this block in each repo. The v1 marker
  makes stale copies greppable. Full rule text lives in workspace/knowledge/.
-->

## Fleet rules (canonical — apply on every task)

### Prose + output
- **Caveman/terse.** Drop articles, filler, pleasantries, hedging. Fragments > sentences. Answer in word 1 — no preamble, no restatement. Code/data BEFORE prose. Explanation ≤3 lines trivial, ≤10 complex. Concrete not abstract (file:line, exact command, next action). Same terseness for commit messages, PR/issue bodies, code comments. Full sentences ONLY for irreversible-action confirmations (`rm -rf`, force-push, `DROP TABLE`, prod deploy).
- **Terse GitHub issues.** Bug ≤150 words, feature ≤100, comment ≤50. Use repo's template. No speculation/unverified versions/API names. Shorter = fewer hallucinations.

### Code
- **Minimum everything.** Smallest unit that works. LOC/tool-calls/files/imports = what the task needs, not one more. Zero comments unless the line is non-obvious. Trivial fix ≤3 tool calls, routine ≤10, multi-step ≤30 (else delegate).
- **The ladder** (stop at first rung): does it need to exist? → native platform/OS/browser? → already in codebase (reuse)? → stdlib? → one line? → only then minimal own code. Trace the problem end-to-end before coding.
- **No speculative scaffolding, no defensive code for impossible cases, no premature optimization.** `// shouldn't happen` → delete the code. **Edit > Write** (Write only for new files / full replacement). Reuse existing patterns/style even if suboptimal. Don't re-read unchanged files.
- **MAXIMIZE community packages, MINIMIZE own code.** Reach for a well-kept package before writing logic; every line not written is a line not maintained. Own code only where no package fits. Shared own-code = the atomic `@chirag127/*` set — reuse mechanism, theme each site's OWN look.
- **Build COMPLETE, not MVP.** Full feature set, latest dep versions (beta/alpha ok when newest), unit + integration tests everywhere. Ship same session.

### Code intelligence — codebase-memory-mcp FIRST
- On ANY code question use a **cbm** tool BEFORE Grep/Glob/Read: `search_graph` (find symbol), `trace_path` (callers/callees/blast-radius), `get_code_snippet` (exact source), `get_architecture` (overview), `query_graph` (openCypher), `search_code` (grep over indexed), `detect_changes` (diff impact). If the repo isn't indexed → `index_repository` first. Grep/Read only for non-code files or a file you're about to edit. **Use cbm VERY frequently** — 120× fewer tokens than grep/read; many calls per task is good.

### Git
- **main only.** Direct commit on own repos (`chirag127/*`), push by default, never force-push main. Conventional commits (they ARE the changelog). Branches only for upstream PRs. Identity = chirag127 noreply. Scan for secrets before push (no hardcoded secrets; sops+age vault).

### Web + facts
- **Search the web ≥2× before any non-trivial decision** on tools/pricing/library-status/URLs (two phrasings, cross-check). No memory-only answers on externally-knowable, mutable facts.

### Product + security posture
- **No auth on FREE surfaces** — free features 100% public; auth ONLY gates paid goods. Clerk = shared `*.oriz.in` SSO; `PUBLIC_CLERK_PUBLISHABLE_KEY` client-side, secret key server/deploy only, never `PUBLIC_*_SECRET`.
- **No card-on-file for own tooling** (donations via BMC/GH-Sponsors/UPI); customers may pay any method. Never hit free-tier quotas.
- **Every site its OWN distinct visual identity** — reuse `@chirag127/*` for mechanism/a11y/token-contract; never reuse another site's palette/type/layout/motion/signature. Run the frontend-design process per site.

### Interaction (STT-friendly)
- User uses speech-to-text: infer intent from typos/homophones, pick the most-likely reading, STATE it, proceed. Don't ask the user to re-type. Ask only when truly blocked.

<!-- /CANONICAL-RULES v1 -->

## Project-specific (this repo)

Static Astro site (`output: 'static'`) + one React island (`BrokerTable.tsx`, `client:load`). No backend, no auth, 100% client-side filtering/sorting. Deploys to Cloudflare Pages project `oriz-broker-compare` → broker-compare.oriz.in.

- **Data is the product, and it must never be fabricated.** `data/brokers.json` holds 30 brokers × 12 charge fields, each with a `verified` flag (`official` = confirmed on the broker's own pricing page; `unverified` = page was JS-only / field not published) and a `source_url`. A missing fee is `"not found"`, NEVER a guessed number. Every figure must be traceable to `source_url`.
- **`scripts/build-data.mjs` regenerates `data/brokers.json` from local research artifacts** (the two `tasks/*.output` files under the Windows temp dir). Those sources are absent on CI / other machines — the script detects that and **keeps the committed `data/brokers.json` unchanged** (skips regen, exits 0). So the committed JSON is the source of truth everywhere except the one machine holding the raw research.
- **`npm run build` = `npm run data && astro build`.** Safe on CI (data step no-ops without sources). Deploy = `.github/workflows/deploy.yml` (CF Pages via `cloudflare/wrangler-action@v4`, secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`). Astro app is at repo ROOT (no `web/` subdir) — unlike some siblings.
- **Statutory charges are identical across all brokers** (STT/CTT, stamp duty, exchange txn, SEBI turnover, GST) — the site says so explicitly and only compares broker-set fees. Keep that framing; it's the whole honesty premise.
- **Finance disclaimer is mandatory** on every user-facing surface: "General information, not investment advice." Rates are time-sensitive — always defer to the broker's own linked charges page.
- **Refresh workflow**: re-run the broker research (fan-out), update the two source outputs, `npm run data`, verify counts + unverified list in the console output, commit `data/brokers.json`. The push to `data/**` triggers the deploy workflow.
- Build with **npm** (Windows esbuild gotcha). Node 22.
