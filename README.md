# Trend Extrapolation Sandbox · Reveal Future Today

> **What if this continues?** *The future, shown in numbers.*

A single-page, client-side-only tool. Pick a preloaded real-world dataset (or paste
your own two-column data), choose a trend curve (Linear, Exponential, S-Curve /
Logistic, Power Law), and drag the projection horizon. You get the fitted curve
projected forward with a 95% band, key numbers (projected value, doubling/halving
time, R², equation), and a warning when you are naively extrapolating an
exponential spike.

All regression math runs in your browser. No backend, no accounts, no analytics;
no data leaves the page. `DESIGN.md` is the design and behaviour authority.

## Repo layout (Turborepo + pnpm workspaces)

```
apps/web            @rft/web         Next.js App Router app (the single page)
packages/trend-math @rft/trend-math  Pure TS math: parser, 4 fits, band, warnings (+ vitest)
packages/ui         @rft/ui          Neon design tokens (CSS) + shared React components
```

`trend-math` and `ui` export TypeScript source directly (no pre-build step). The
web app compiles them through `transpilePackages`.

## Requirements

- Node 22+ (developed on Node 24)
- pnpm (version pinned via `packageManager` in `package.json`)

## Commands

Run these from the repo root:

| Command        | What it does                                               |
| -------------- | ---------------------------------------------------------- |
| `pnpm install` | Install all workspace dependencies                         |
| `pnpm dev`     | Start the Next.js dev server (http://localhost:3000)       |
| `pnpm build`   | Type-check the packages and build the production web app   |
| `pnpm test`    | Run the vitest suite in `packages/trend-math`              |
| `pnpm lint`    | ESLint every workspace (Next.js config for `apps/web`)     |

To serve a production build: `pnpm build && pnpm --filter @rft/web start`.

## Features

- Six preloaded datasets with sources: Global Solar Capacity, Cost of DNA
  Sequencing, AI Training Compute, World Population, US EV Sales Share and
  Global CO₂ Emissions.
- Paste CSV / TSV / space-separated data. Header rows, `$ € £`, thousands commas
  and `%` are stripped, and invalid rows are highlighted.
- Live R² for all four models side by side. Exponential and Power Law are
  disabled when any value is ≤ 0.
- Horizon slider, numeric target input and `+5/+10/+25/+50` chips. Scrubbing
  updates are coalesced per animation frame.
- Toggles: 95% band, log-Y, and Compare All (the other three curves ghosted).
- Share: **Copy Link** encodes the view in the URL hash (base64url JSON), and
  opening the link restores it. Export a 1600×900 **PNG** card or a **CSV**
  (`year, actual_value, fitted_or_projected, ci_95_low, ci_95_high`).
- Responsive: a desktop grid at ≥1024px and a chart-first mobile stack below
  that. Respects `prefers-reduced-motion`.

## Math notes (`@rft/trend-math`)

- **Linear**: OLS. **Exponential**: OLS on ln(y). **Power law**: OLS on
  ln(y) vs ln(t), where t = x − x₀ + 1 (elapsed periods, so t ≥ 1).
- **Logistic**: a log-spaced carrying-capacity grid from just above max(y) to
  1000× max(y). Each candidate gets a linearised logit fit and is scored by SSE
  in original space. The best L is then refined with a golden-section search.
- Equations are written in terms of t = x − x₀ so coefficients stay
  numerically sane for year-valued x.
- Every public function guards its logs and divisions. Predictions are clamped
  finite, and models that can't fit the data return a typed `{ ok: false, reason }`.
