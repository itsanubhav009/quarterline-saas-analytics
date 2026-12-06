# Quarterline

**A SaaS revenue analytics dashboard: MRR, ARR, net revenue retention, churn, ARPU, an MRR movements waterfall, cohort retention and a customers table, with every number computed by pure, unit-tested functions from the subscription events behind it.**

**Live:** https://quarterline-saas-analytics.vercel.app · [Customers](https://quarterline-saas-analytics.vercel.app/customers) · [Cohorts](https://quarterline-saas-analytics.vercel.app/cohorts) · [Dark mode](https://quarterline-saas-analytics.vercel.app/?range=24m) (toggle in the header)

![Quarterline: SaaS revenue analytics](screenshots/cover.png)

## What it does

- **Overview:** MRR, ARR, NRR (trailing 12 months), monthly logo churn and ARPU as KPI cards with sparklines and change against the previous period (percentage points for rates).
- **MRR trend with compare:** pick 3, 6, 12 or 24 months or year to date; overlay the previous period of the same length. Range and compare live in the URL.
- **MRR movements waterfall:** start MRR → new, expansion, reactivation, contraction, churned → end MRR for the range, plus a monthly movements table.
- **Revenue by plan:** donut and bar list with customer counts per plan.
- **Cohort retention heatmap:** 24 sign-up cohorts by 24 months, logo or revenue retention, with month-3/6/12 averages.
- **Customers table (TanStack Table):** search, status, plan and country filters, sorting, column visibility, pagination and CSV export of exactly what's filtered and shown.
- **Customer detail:** MRR history and the subscription event timeline (new, expansion, contraction, churn, reactivation).
- **Settings:** connect Stripe with a read-only restricted key; ⌘K command menu to jump to any customer; light and dark modes.

## Screens

| | |
|---|---|
| ![Overview, light](screenshots/desktop-overview.png) | ![Overview, dark](screenshots/desktop-overview-dark.png) |
| ![Cohort retention heatmap](screenshots/desktop-cohorts.png) | ![Customers table](screenshots/desktop-customers.png) |

| Mobile: overview | Mobile: charts | Mobile: customer timeline |
|---|---|---|
| ![Mobile overview](screenshots/mobile-overview.png) | ![Mobile charts](screenshots/mobile-overview-charts.png) | ![Mobile customer](screenshots/mobile-customer.png) |

Walkthrough video (mobile): [`screenshots/walkthrough.webm`](screenshots/walkthrough.webm) · [MP4](screenshots/walkthrough.mp4)

## Stack

- **Framework:** Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict)
- **UI:** shadcn/ui on Base UI (lyra style, Phosphor icons), Tremor Raw charts (AreaChart, DonutChart, BarList; copied in under Apache-2.0) on Recharts 2, a custom Recharts waterfall, TanStack Table v8, cmdk, date-fns
- **Design:** zinc neutrals with an indigo accent, Inter with tabular figures, light and dark themes with no flash on load
- **Data:** a seeded 24-month dataset generator and all metric maths as pure functions (`src/lib/metrics`), tested with Vitest; a read-only Stripe adapter (`src/lib/stripe`)
- **Tests:** Vitest (20 unit tests), Playwright end to end · **Hosting:** Vercel

## Architecture

Everything starts from subscription events: each customer has an ordered list of `new`, `expansion`, `contraction`, `churn` and `reactivation` events, each carrying the MRR change and the MRR after it. MRR at any month is the running sum of changes; movements are the changes in a month grouped by type; NRR is today's MRR from the customers who were paying 12 months ago divided by what they paid then; cohorts group customers by first paid month. These are plain functions in `src/lib/metrics/compute.ts`, so the dashboard, the tests and the Stripe adapter all share one source of truth. The sample dataset is generated from a fixed seed with seasonal sign-ups, plan-dependent churn that is higher in a customer's first months, seat expansion, upgrades, downgrades and win-backs. With a Stripe key set, the adapter maps subscriptions into the same event model.

```mermaid
flowchart LR
  G[Seeded generator<br/>24 months] --> E[(Subscription events)]
  S[Stripe API<br/>restricted read-only key] -->|subscriptionsToCustomers| E
  E --> M[Pure metric functions<br/>MRR · movements · NRR · churn · ARPU · cohorts]
  M --> O[Overview: KPIs, trend + compare, waterfall, plan mix]
  M --> C[Cohort heatmap]
  E --> T[Customers table · CSV]
  E --> D[Customer timeline]
  V[Vitest] -.checks.-> M
```

## Run it

```bash
pnpm install
pnpm dev                       # http://localhost:3000
pnpm test                      # Vitest: metric maths, dataset invariants, Stripe mapping
pnpm lint && pnpm typecheck && pnpm build
pnpm start --port 3600 &
pnpm test:e2e                  # Playwright, against :3600
BASE_URL=https://quarterline-saas-analytics.vercel.app pnpm test:e2e
BASE_URL=https://quarterline-saas-analytics.vercel.app pnpm shots
```

## Environment variables

Nothing is required. See `.env.example`.

| Variable | Turns on |
|---|---|
| `STRIPE_RESTRICTED_KEY` | Settings → Test connection reads subscriptions from Stripe (read-only: Subscriptions, Customers, Prices, Products) |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata |

Stripe only keeps 30 days of events, so mid-life seat changes can't be rebuilt from history; current MRR, plan mix, customers and churn dates come straight from subscriptions.

## Lighthouse

Mobile, measured on the live site with Lighthouse 13.7.

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| `/` overview (12 months) | 99 | 100 | 100 | 100 | 1.2 s | 0 |
| `/?range=24m` overview (24 months) | 100 | 100 | 100 | 100 | 0.9 s | 0 |
| `/customers` | 100 | 100 | 100 | 100 | 0.9 s | 0 |
| `/customers/cus_11f` | 100 | 100 | 100 | 100 | 0.9 s | 0 |
| `/cohorts` | 100 | 100 | 100 | 100 | 0.9 s | 0 |
| `/settings` | 100 | 100 | 100 | 100 | 1.0 s | 0 |

Measured 6 December 2026. The overview computes every range on the server and mounts charts as they scroll into view, which took total blocking time from 810 ms to under 150 ms.

## Image credits

No photography. Charts and UI are the product itself. Tremor Raw components are © Tremor Labs, Apache License 2.0 (see `src/components/tremor/LICENSE`). Company names in the sample dataset are generated and use example.com domains.

---

Built by Boolean Works — [booleanworks.com](https://booleanworks.com) — available for projects like this.
