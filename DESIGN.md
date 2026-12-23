# DESIGN.md — Trend Extrapolation Sandbox · Reveal Future Today

This file is the design + behaviour authority for the app. Where anything else
conflicts with it, this file wins.

## 1. What this is

A single-page, client-side-only web tool: **"What if this continues?"**
A user picks a preloaded dataset (or pastes two-column data), chooses one of
four trend curves, drags a projection horizon, and instantly sees the fitted
curve projected into the future with a 95% band, key numbers, and an honest
warning when they are naively extrapolating a spike.

- All math runs locally in the browser. No backend, no accounts, no analytics,
  no data leaves the page.
- Brand: **Reveal Future Today** — tagline *"the future, shown in numbers"*.
- Zero empty state: on first load the app shows **Global Solar Capacity** with
  the **Exponential** fit and a **+10Y** horizon, chart alive immediately.

## 2. Design tokens (neon terminal)

Dark, restrained neon: 90% matte dark surfaces, glow only on active data.

| Token | Value | Use |
|---|---|---|
| `--bg-canvas` | `#07090F` | page background |
| `--bg-surface` | `#0D111C` | control rail, KPI cards, chart panel |
| `--bg-elevated` | `#141A29` | inputs, dropdowns, hover states, tooltips |
| `--border-subtle` | `#1E273B` | 1px default borders |
| `--border-active` | `#2E3B59` | hovered/focused control borders |
| `--grid-line` | `#161E31` | chart gridlines |
| `--text-primary` | `#F1F5F9` | numbers, headings, active labels |
| `--text-secondary` | `#8B9BB4` | axis ticks, descriptions, inactive labels |
| `--text-muted` | `#52607A` | placeholders, watermark, footer |
| `--semantic-warning` | `#FF6B00` | naive-extrapolation warning (bg at 8%) |
| `--semantic-error` | `#FF3B5C` | invalid rows, parse errors |
| `--semantic-success` | `#00FF94` | valid-parse indicator, "Copied" feedback |

Curve colours — each model owns one neon colour everywhere (card, line,
slider fill, KPI accents):

| Model | Token | Hex | Band fill |
|---|---|---|---|
| Linear | `--curve-linear` | `#00E5FF` | same at 12% opacity |
| Exponential | `--curve-exponential` | `#FF2E97` | same at 12% |
| S-Curve / Logistic | `--curve-logistic` | `#00FF94` | same at 12% |
| Power Law | `--curve-power` | `#FFB800` | same at 12% |

A single CSS variable `--active-neon` (plus `--active-neon-rgb`) sits on the
app root; switching curves re-themes chart stroke, slider fill, focus rings
and KPI accents in lockstep.

**Glow discipline:** neon shadows ONLY on active data elements —
active curve stroke `drop-shadow(0 0 6px rgba(var(--active-neon-rgb), .65))`;
selected curve card border in the curve colour + `0 0 16px` at 18% + inset
glow; slider thumb `0 0 10px` at 80%. Static containers never glow.
Cards get `inset 0 1px 0 rgba(255,255,255,.05)` top highlight.
Radii: 8px panels/cards, 6px inputs/buttons, 999px pills/chips.

## 3. Typography

- **Space Grotesk** 700 — brand wordmark + display. Wordmark 15px, uppercase,
  letter-spacing .06em.
- **Inter** 400/500/600 — UI labels and controls. Section labels 11px/600,
  uppercase, letter-spacing .08em, `--text-secondary`. Body/controls 13px/500.
- **JetBrains Mono** 400/500/700 — every number, metric, data input, axis
  tick, equation. `font-variant-numeric: tabular-nums` strictly on all dynamic
  readouts so numbers never jitter while dragging. KPI hero value 26px/700.
  Textarea 12px/1.5. Axis ticks 11px.

Load via `next/font/google`.

## 4. Layout

### Desktop (≥1024px), max-width 1600px centred

```
┌──────────────────────────────────────────────────────────────────┐
│ HEADER 56px: mark + REVEAL FUTURE TODAY | tagline      [pill][●] │
├──────────────┬───────────────────────────────────────────────────┤
│ CONTROL RAIL │ KPI STRIP (4 cards)                               │
│ 340px fixed  │ WARNING BANNER (conditional, collapses to 0)      │
│              │ CHART PANEL (SVG, ~55–65vh)                       │
│ 1 Dataset    │   toggles row: [95% Band] [Log Y]                 │
│ 2 Paste data │   export row: [PNG] [Copy Link] [CSV]             │
│ 3 Curves 2×2 │                                                   │
│ 4 Horizon    │                                                   │
├──────────────┴───────────────────────────────────────────────────┤
│ FOOTER 44px: left brand line · right YouTube link                │
└──────────────────────────────────────────────────────────────────┘
```

Grid: `grid-template-columns: 340px minmax(0,1fr)`, gap 20px, padding 20px 24px.
Rail is scrollable; border-right 1px `--border-subtle`.

### Mobile (<1024px) — chart-first vertical stack, in this exact order

1. Compact header 52px (mark + wordmark; SANDBOX pill; tagline hidden <640px)
2. Chart canvas, height 300px, full width, touch scrub, no pan/zoom
3. Horizon slider bar directly under the chart (target-year readout + chips)
4. Curve selector 2×2 grid (54px cards)
5. Warning banner (conditional, full width)
6. KPI grid 2×2
7. Data input accordion, **collapsed by default** — header reads
   `Active: <dataset name> (N pts) — Edit / Paste ▾`
8. Export bar: three equal full-row buttons
9. Footer, centred two-line stack

## 5. Header & footer

**Header** (56px desktop / 52px mobile), bg `--bg-canvas`,
border-bottom 1px `--border-subtle`:
- Left: 20×20 glowing geometric trend-line mark in `#00E5FF` →
  `REVEAL FUTURE TODAY` (Space Grotesk 700, `--text-primary`) → 1px divider
  16px tall → tagline `the future, shown in numbers` (JetBrains Mono 12px,
  `--text-secondary`; hidden <640px).
- Right: pill `TREND EXTRAPOLATION SANDBOX` (11px mono, `--bg-elevated` fill)
  + `LOCAL MATH` indicator with a 6px **pulsing** `#00FF94` dot and a tooltip
  explaining all regression math executes client-side. Also an
  "About models" affordance opening a modal that explains the four curves in
  plain English, and a Reset action restoring the default dataset/horizon.

**Footer** (44px), border-top 1px `--border-subtle`:
- Left: `Reveal Future Today · All math runs locally in your browser`
  (12px Inter, `--text-muted`).
- Right: muted link with 14px monochrome YouTube play icon,
  `Watch Reveal Future Today ↗` → `https://youtube.com/@revealfuturetoday`
  (`target=_blank rel=noopener`); hover → `#00E5FF` + subtle text-shadow glow.

## 6. KPI strip — 4 cards

Card shell: `--bg-surface`, 1px `--border-subtle`, radius 8px, top highlight.

1. **Projected Value** — value at target year, abbreviated K/M/B/T (exact
   value on hover/title), plus a % change badge vs the last historical point.
2. **Doubling / Halving Time** — label switches: growth → `DOUBLING TIME`,
   decay → `HALVING TIME`. Linear → `N/A`. Logistic → `Asymptote: <L>`
   (the fitted carrying capacity) when the projection is nearing it.
3. **Fit Quality (R²)** — 3-decimal value + a 10-segment horizontal neon bar.
4. **Fitted Equation** — JetBrains Mono formula (e.g. `y = 1.42e^(0.29x)`)
   with a 1-click copy button (copies the equation text).

## 7. Chart (hand-rolled SVG, no chart library)

Layers, back to front:
1. subtle dashed gridlines (`--grid-line`)
2. vertical `LAST ACTUAL` split line at the last historical x
3. translucent 95% confidence cone (active curve colour, 12%)
4. solid fitted line over the historical range
5. dashed projection line from last actual → horizon
6. hollow glowing historical scatter dots (white stroke, glow on hover)
7. hover scrubber + endpoint node at the horizon

- Crosshair: 1px dashed vertical scanline snapping to the nearest x step;
  hovered node grows 4px→7px with a glow ring; frosted tooltip
  (`rgba(13,17,28,.88)`, `backdrop-filter: blur(8px)`, border
  `--border-active`) showing x, value, and band range; auto-flips near edges.
- Watermark: `REVEAL FUTURE TODAY`, 10px mono, bottom-right, 35% opacity —
  also present in PNG exports.
- Log-Y toggle rescales the axis logarithmically (disabled when min ≤ 0).
- Draw-in on load/dataset change: line draws left-to-right
  (stroke-dashoffset, ~550ms `cubic-bezier(.22,1,.36,1)`), dots stagger in,
  band fades in. Curve switch morphs colour + path over 280ms same easing.
- While the horizon slider is being dragged: transitions on chart path and
  KPI numbers are **disabled**, updates run through `requestAnimationFrame`
  so everything tracks at 60fps with zero lag.
- All non-essential animation wrapped in
  `@media (prefers-reduced-motion: reduce)`.

## 8. Controls

### Dataset picker
Searchable dropdown grouped by category (Energy, Compute, Economics,
Climate, Space, Demographics). Each row: dataset name + point-count badge.
Ships with the six preloaded datasets in §10 (plus "Custom paste" state when
the user pastes their own data).

### Paste / edit data
Monospace textarea (min 128px, max 200px, scrollable) accepting CSV, TSV or
space-delimited `x, value` rows. The parser:
- auto-strips header rows, currency symbols (`$ € £`), thousands commas
  inside numbers, and trailing `%` signs;
- sorts by x; needs ≥3 valid points to fit.
Validation bar under the textarea: `N points · YYYY–YYYY` in success green,
or invalid rows highlighted `--semantic-error` with an inline message when
<3 valid points.

### Curve selector — 2×2 grid of radio cards
Each card: 32×16 SVG curve-shape icon, model name, and a **live R² pill for
that model** — all four R² values are computed simultaneously so users can
compare fit quality before clicking. Selected card glows in its colour.
**Guard:** if any data value ≤ 0, the Exponential and Power Law cards are
disabled (opacity .4, `not-allowed` cursor) with tooltip
`Requires all values > 0`.

### Horizon control
- Range slider from `lastX + 1` to `lastX + 50` **or** `lastX + 3 × span`,
  whichever is larger. Track 4px `--border-subtle`, filled portion in
  `--active-neon`, 16px thumb with glow halo.
- Paired editable numeric target-year input.
- Quick chips: `+5Y +10Y +25Y +50Y` (unit suffix follows the data interval).

### Toggles
- `95% Band` — default ON.
- `Log Y` — default OFF; disabled if min value ≤ 0.
- `Compare All` — overlays the other three curves ghosted at 25% opacity.

## 9. Naive-extrapolation warning

Amber banner (`--semantic-warning` at 8% bg, 3px left border in the warning
colour), appears **only** when the active curve is Exponential AND either:

1. (pointCount ≤ 5 OR yearSpan ≤ 5) AND horizon extends beyond 2× the
   historical span, **or**
2. projected value at horizon > 100× the last historical value.

Copy pattern (numbers computed live):
> ⚠ Naive exponential warning: projecting a short {span}-year spike {horizon}
> years out implies **{multiple}× growth**. Real-world systems hit physical
> or market limits.

Plus a 1-click button `Compare S-Curve →` that switches the active model to
Logistic. Reveal: height expands 240ms ease-out with a single 1.2s warning
border-glow pulse that then settles static.

## 10. Preloaded datasets (real series, approximate values, source noted in UI)

Each dataset carries a `source` string shown in the picker/about area.
Values are the widely published figures, rounded.

1. **Global Solar Capacity (GW)** — Energy — source: IRENA
   2010:40, 2011:71, 2012:102, 2013:139, 2014:177, 2015:227, 2016:296,
   2017:390, 2018:480, 2019:586, 2020:714, 2021:855, 2022:1053, 2023:1412,
   2024:1859
2. **Cost of DNA Sequencing ($ per genome)** — Compute/Biotech — source: NHGRI
   2001:95260000, 2003:50000000, 2005:13300000, 2007:9000000, 2009:100000,
   2011:10000, 2013:5000, 2015:1500, 2017:1100, 2019:900, 2021:700,
   2023:350, 2025:200
3. **AI Training Compute (FLOP, largest runs)** — Compute — source: Epoch AI
   2012:1e17, 2014:1e18, 2016:2e19, 2018:1e21, 2020:3e23, 2022:2e24,
   2024:4e25
4. **World Population (billions)** — Demographics — source: UN
   1960:3.03, 1970:3.70, 1980:4.45, 1990:5.33, 2000:6.14, 2010:6.99,
   2020:7.84, 2024:8.16
5. **US EV Sales Share (% of new cars)** — Energy/Transport — source: Cox Automotive / Argonne (approx.)
   2015:0.6, 2016:0.9, 2017:1.2, 2018:2.1, 2019:2.0, 2020:2.2, 2021:4.6,
   2022:7.3, 2023:9.1, 2024:10.0
6. **Global CO₂ Emissions (Gt)** — Climate — source: Global Carbon Project
   1990:22.7, 2000:25.5, 2010:33.5, 2015:35.5, 2019:36.7, 2020:34.8,
   2021:36.4, 2022:36.8, 2023:37.4, 2024:37.8

Default on load: dataset 1, Exponential, horizon +10Y.

## 11. Export & share

- **Export PNG** — renders a 1600×900 dark card: chart + KPI strip + dataset
  title + `REVEAL FUTURE TODAY` attribution; brief 150ms border flash in the
  active neon around the chart panel as capture feedback, then download.
- **Copy Link** — serialises `{dataset|custom data, curve, horizon, logScale,
  showBand, compareAll}` into the URL hash (compact JSON → base64url; a small
  LZ-style compression is welcome but optional). On load, a valid hash
  restores the exact view. Button feedback: green check + `Copied` for 1800ms.
- **Download CSV** — columns `year, actual_value, fitted_or_projected,
  ci_95_low, ci_95_high`, rows from first x through the target horizon.

## 12. Math behaviour (implemented in `@rft/trend-math`)

- **Linear** — ordinary least squares.
- **Exponential** — least squares on ln(y) vs x (requires all y > 0).
- **Power Law** — least squares on ln(y) vs ln(x) (requires all x,y > 0).
- **Logistic** — carrying-capacity search: scan L over a log-spaced grid from
  just above max(y) to ~1000× max(y); for each L, linearised fit of
  ln(y/(L−y)) vs x using points with 0 < y < L; score by SSE in original
  space; refine around the best L. Must be numerically stable and **never**
  produce NaN/Infinity — on degenerate data return a graceful no-fit result.
- **R²** computed for every model against the historical points.
- **95% band** — residual-based: half-width = 1.96 × residual SD, widened by
  a factor growing with distance beyond the last historical x
  (e.g. × √(1 + (x − lastX)/span)); computed in original value space.
- **Doubling/halving time** — exponential: ln2 / rate per x-unit. Power law:
  solve from last point, x·2^(1/b) − x. Logistic: report asymptote L.
  Linear: N/A.
- **Parser** — per §8. Also flags `hasNonPositive` when any value ≤ 0.
