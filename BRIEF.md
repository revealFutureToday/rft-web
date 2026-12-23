# BRIEF — Build the Trend Extrapolation Sandbox monorepo

You are building production code in `~/rft-web` on this Mac. Read `DESIGN.md`
in this directory completely first — it is the design and behaviour
authority. Then implement everything below, autonomously, end to end.
Do not stop to ask questions; where the brief leaves a choice open, pick the
simpler robust option.

## Stack & repo shape

Turborepo monorepo, pnpm workspaces (pnpm is installed; Node 24).

```
rft-web/
  package.json            (private root, packageManager pnpm, turbo scripts)
  pnpm-workspace.yaml     (apps/*, packages/*)
  turbo.json              (tasks: build, lint, test, dev — with outputs)
  DESIGN.md               (already present — do not modify)
  BRIEF.md                (this file)
  README.md               (you write: what it is + how to run)
  apps/
    web/                  @rft/web — Next.js (App Router, TypeScript, React 19)
  packages/
    trend-math/           @rft/trend-math — pure TS library + vitest tests
    ui/                     @rft/ui — neon tokens (CSS) + shared React components
```

Keep it lean: exactly these three workspaces. No extra packages, no backend,
no database, no analytics, no auth.

### Wiring (avoid build-tooling friction)
- `trend-math` and `ui` export TypeScript source directly
  (`"main": "src/index.ts"`, `"types": "src/index.ts"`, no pre-build step).
- `apps/web/next.config` uses `transpilePackages: ["@rft/trend-math", "@rft/ui"]`.
- Root scripts delegate through turbo: `pnpm build`, `pnpm test`,
  `pnpm lint`, `pnpm dev`.
- Scaffold manually (write the config files yourself). Do NOT use
  create-turbo / create-next-app interactive scaffolds.

## packages/trend-math

Pure TypeScript, zero runtime dependencies. Public API (names may be refined
but capabilities must all exist):

- `parseSeries(text: string): { points: Point[]; errors: string[]; hasNonPositive: boolean }`
  - Accepts CSV / TSV / space-delimited two-column rows.
  - Strips header rows, currency symbols ($ € £), thousands commas inside
    numbers, trailing % signs. Sorts by x. Needs ≥3 points to be fittable
    (return what parsed + an error string when fewer).
- `fitLinear(points)`, `fitExponential(points)`, `fitPowerLaw(points)`,
  `fitLogistic(points)` → each returns a `FitResult`:
  `{ model, params, predict(x), r2, equation: string, doublingTime: number | null, asymptote?: number }`
  or a typed no-fit result when the model is not applicable
  (e.g. exponential with any y ≤ 0). **No NaN/Infinity may ever escape.**
- `fitAll(points)` → all four results (for the live R² pills).
- `confidenceBand(fit, points, x)` → `{ low, high }`, residual-based 95%
  band, widening with distance past the last historical x.
- Logistic fit: carrying-capacity grid search (log-spaced L from just above
  max(y) to ~1000× max(y)) + linearised logit fit, scored by SSE in original
  space, with a refinement pass. This is the numerically delicate part —
  implement it carefully and guard every division/log.

### Tests (vitest, in packages/trend-math) — all must pass
1. A known exponential series (e.g. y = 3·e^(0.25x) sampled at integer x,
   plus the exact doubling series 1,2,4,8,16,32) recovers its rate /
   doubling time ≈ ln2/0.25 within tolerance.
2. Logistic: a saturating series (e.g. generated from L=100, k=0.4)
   fits with an asymptote near the true L and predictions that saturate
   (predict(far future) ≤ L × 1.001, monotone approaching L).
3. Parser: input containing a header row, `$1,234.50`, `45%`, tab-separated
   rows parses to the right numbers; headers/currency/commas/% stripped.
4. Values ≤ 0 are flagged (`hasNonPositive`) and exponential/power fits
   refuse gracefully (no-fit result, no throw, no NaN).
5. Confidence band widens with distance: band width at lastX + 20 > width
   at lastX + 2 for the same fit.
6. Linear fit on a perfect line gives R² = 1 (within 1e-9).

## packages/ui

- `tokens.css` — every CSS variable from DESIGN.md §2–3, the `--active-neon`
  mechanism (a `[data-curve]` attribute on a root element switches
  `--active-neon` / `--active-neon-rgb`), glow utilities, radii, base resets.
- Shared React components used by the app: the SVG `TrendChart` (the full
  layered chart from DESIGN.md §7, including crosshair scrub + tooltip +
  confidence cone + LAST ACTUAL split + watermark), `CurveCard`,
  `KpiCard`, `HorizonSlider`, `WarningBanner`. Keep components props-driven
  and free of app-specific state.
- Fonts are loaded by the app via `next/font/google` (Space Grotesk, Inter,
  JetBrains Mono); ui only references the font-family names via CSS vars.

## apps/web

Next.js App Router, TypeScript, a single page (`app/page.tsx`) that is a
client component tree. Implement DESIGN.md faithfully:

- Header, footer, control rail, KPI strip, chart panel, warning banner,
  About-models modal, Reset — per DESIGN.md §4–9.
- All six preloaded datasets from DESIGN.md §10 with their source strings.
- State: dataset (or custom pasted data), active curve, horizon target,
  toggles (band, log-Y, compare-all). Recompute fits with `useMemo`;
  slider scrubbing via requestAnimationFrame with transitions disabled
  during drag (DESIGN.md §7).
- URL hash share state: serialise view state into the hash on Copy Link;
  restore from hash on load (DESIGN.md §11).
- PNG export (1600×900 card) and CSV export per DESIGN.md §11.
- Responsive: desktop grid ≥1024px; mobile stack in the exact order of
  DESIGN.md §4 (chart → horizon → curves → warning → KPIs → data accordion
  → export → footer).
- `prefers-reduced-motion` respected.

## Acceptance — do not finish until all are true

1. `pnpm install` completes.
2. `pnpm build` succeeds for the whole monorepo (turbo).
3. `pnpm test` passes (vitest suite in trend-math).
4. `pnpm lint` runs (configure ESLint for apps/web via Next's eslint setup;
   trend-math/ui may use a minimal config — but lint must exit 0).
5. The dev server (`pnpm dev` in apps/web) serves the page and the default
   view (Global Solar Capacity, Exponential, +10Y) renders with a live chart.
6. README.md at repo root explains the project and the run commands.

## Hard constraints

- Client-side only. No API routes, no server actions, no external network
  calls at runtime (fonts via next/font are fine).
- No deployment, no DNS changes, no git remote/push. (A local git repo
  already exists; you may commit locally if useful but it is not required.)
- Do not modify DESIGN.md.
- Disk is tight (~8 GB free): do not install anything beyond this project's
  dependencies; do not run create-next-app/create-turbo downloads.
- When done, print a summary: tree of workspaces, build result, test result
  (with test count), and anything you stubbed or simplified vs DESIGN.md.
