# Landing Page Design — Gemini Neon (Learnify account), 2026-12-22
> **OWNER CORRECTION 2026-12-22 23:14 ET: Freefall is NOT part of the landing page or navbar — the guide is only the Skydive video's description-link destination. Landing/navbar/footer link THREE tools only: Sandbox, Population, AI News. /freefall stays live, unlinked from the site. All Freefall sections of this design are void.**
Conversation: gemini.google.com/u/1/app/4e160fc542250847
Asked by Cooper at Ankit's instruction. Design authority for the landing build, subject to Cooper's corrections noted in chat (live population value/rates come from the UN anchor interpolation; Freefall steps match the verified guide; Sandbox presets use the app's real datasets).

## 1. Top Navigation Bar

A single-row sticky utility bar that treats all four tools as first-class destinations with live telemetry cues.

Container: position: sticky; top: 0; z-index: 50; height: 56px (desktop) / 52px (mobile). Background rgba(7, 9, 15, 0.88) with backdrop-filter: blur(12px). Bottom border 1px solid #1E273B. Inner wrapper max-width: 1600px; margin: 0 auto; padding: 0 24px (0 16px mobile), display: flex; align-items: center; justify-content: space-between.

Brand (Left): 6px × 6px live status dot (#00E5FF, 999px radius) + wordmark Reveal Future Today in Space Grotesk 700, 16px, #F1F5F9, letter-spacing: -0.02em. Links to /.

Utility Nav Items (Center-Left, gap: 6px): Base item style: Inter 500, 13px, #8B9BB4, padding: 6px 12px, border-radius: 6px, transition: background 120ms, color 120ms. Hover: background: #141A29; color: #F1F5F9.

1. Sandbox (/sandbox) — Emphasised / Pinned: primary utility pill-control with background: #141A29, border: 1px solid #2E3B59, color: #F1F5F9, prefixed by a 12px cyan (#00E5FF) trend-line icon.
2. Population (/population): Prefixed with a 6px pulsing #00FF94 live dot.
3. AI News (/news): Prefixed with a 6px pulsing #00E5FF live dot.
4. Freefall (/freefall): Suffixed with a GUIDE micro-badge (JetBrains Mono 500, 10px, #FFB800 text, rgba(255, 184, 0, 0.12) bg, padding: 2px 6px, border-radius: 999px).

Right Utility Readout (>= 1024px only): Live UTC timestamp in JetBrains Mono 400, 12px, #52607A, tabular-nums.

Mobile Behaviour (< 768px): Brand shrinks to 14px. Nav links collapse into a right-aligned 36px × 36px menu button (#141A29 bg, 1px solid #1E273B, 6px radius). Tapping opens a full-width drawer below the 52px bar (#0D111C bg, padding: 12px 16px). Each tool renders as a 48px-tall row showing tool name (Inter 600 14px), a 4-word descriptor (Inter 400 12px #8B9BB4), and a right-aligned status pill (ENGINE, LIVE, 15M FEED, GUIDE).

## 2. Hero Section

Compact telemetry header. Container: max-width: 1600px; margin: 0 auto; padding: 32px 24px 24px (desktop), 20px 16px 16px (mobile). Desktop Grid (>= 1024px): grid-template-columns: 1.15fr 1fr; gap: 24px; align-items: end.

Left Column (Identity):
- Eyebrow Pill: inline-flex, gap: 8px, padding: 4px 10px, border-radius: 999px, background: #141A29, border: 1px solid #1E273B. 6px #00FF94 pulsing dot + LIVE TELEMETRY & UTILITY SUITE (JetBrains Mono 500, 11px, #8B9BB4, letter-spacing: 0.08em).
- Headline (h1): "The future, shown in numbers." — Space Grotesk 700, clamp(30px, 3.2vw, 44px), line-height: 1.08, letter-spacing: -0.03em, #F1F5F9, margin-top: 12px.
- Subline: "Live global counters, 15-minute AI research feeds, curve-fitting sandboxes, and open-source install guides." — Inter 400, 15px, line-height: 1.5, #8B9BB4, max-width: 54ch, margin-top: 8px.

Right Column (Hero Live Pulse Panel): Static panel: background: #0D111C; border: 1px solid #1E273B; border-radius: 8px; padding: 16px 20px (no outer glow). Two stacked telemetry strips separated by 1px solid #1E273B.

Strip 1 — Live Population Readout: Top meta row: WORLD POPULATION (Inter 600, 11px, #52607A, uppercase) left; UN WPP 2024 (JetBrains Mono 400, 11px, #52607A) right. Value row: population in JetBrains Mono 700, clamp(24px, 2.2vw, 32px), #00FF94, tabular-nums, with live text glow. Inline right badge: +2.18/s (JetBrains Mono 500, 12px, #00FF94, rgba(0, 255, 148, 0.10) bg, padding: 2px 8px, 999px radius). Clickable: jumps to /population (strip body scrolls to #population-card; right-edge arrow opens /population).

Strip 2 — Latest AI Headline: Top meta row: LATEST AI SIGNAL (Inter 600, 11px, #52607A) left; UPDATED xM AGO (JetBrains Mono 500, 11px, #00E5FF) right. Headline row: single-line truncated headline (Inter 500, 14px, #F1F5F9, hover #00E5FF) + source pill (JetBrains Mono 500, 10px, #8B9BB4, #141A29 bg, 999px radius) + arrow icon. Clicking opens the external article in a new tab.

## 3. Page Section Order (Top to Bottom)

Main canvas: max-width: 1600px; margin: 0 auto; padding: 0 24px 56px; display: flex; flex-direction: column; gap: 20px.

1. Hero & Live Pulse — live inline ticker (Pop + 1 AI headline), 1.15fr 1fr, accents #00FF94 / #00E5FF
2A. World Population Clock — full live inline + link to /population, 5fr of 12-col row, #00FF94
2B. Live AI News Feed — full live inline (6–8 rows) + link to /news, 7fr, #00E5FF
3. Trend Extrapolation Sandbox — interactive mini-preview + CTA to /sandbox, full width (internal 5fr 7fr), #00E5FF / #FF2E97
4. Freefall Install Guide — 3-step terminal preview + CTA to /freefall, full width (internal 5fr 7fr), #FFB800
5. Footer — utility links + small YouTube link, full-width flex bar, #52607A

Section 2: Live Telemetry Row (grid-template-columns: 5fr 7fr; gap: 20px)

2A. World Population Clock Card (#population-card): Container #0D111C, 1px solid #1E273B, 8px radius, padding: 24px. Header: World Population Clock (Space Grotesk 700, 20px) + LIVE pill on left; Full Breakdown → (/population, Inter 500 13px #00E5FF) on right. Primary Counter: JetBrains Mono 700, clamp(28px, 2.6vw, 38px), #00FF94, tabular-nums. Sub-caption: +2.18 people / second · UN WPP 2024 model (JetBrains Mono 400, 12px, #8B9BB4). Live Breakdown Matrix: nested panel (#141A29, 1px solid #1E273B, 6px radius, padding: 14px) — 2-row × 3-column table: Columns BIRTHS (#00FF94), DEATHS (#FF6B00), NET GROWTH (#00E5FF). Row TODAY: live ticking integers (JetBrains Mono 600, 15px). Row THIS YEAR: live ticking integers (JetBrains Mono 500, 13px, #8B9BB4). Visual device: 4px-tall split ratio bar beneath the matrix comparing today's births (#00FF94) vs deaths (#FF6B00).

2B. Live AI News Card (#ai-news-card): Container #0D111C, 1px solid #1E273B, 8px radius, padding: 24px. Header: Live AI News (Space Grotesk 700, 20px) + SYNC ~15M (JetBrains Mono 400, 11px, #52607A) left; Full Feed → (/news, Inter 500 13px #00E5FF) right. Source Filter Bar: horizontal pill row (gap: 6px, overflow-x: auto): All (active #00E5FF), Labs, Papers, HN. Inactive: #141A29 bg, #8B9BB4 text, 1px solid #1E273B, Inter 500 12px, padding: 4px 10px, 999px radius. Feed List: 7 visible rows (min-height: 42px, border-bottom: 1px solid #1E273B, last borderless). Hover: background: #141A29. Left: 78px source pill (JetBrains Mono 500, 10px, centered): Labs tinted #00E5FF, Papers #FF2E97, HN #FFB800 (10% opacity fills). Center: headline (Inter 500, 14px, #F1F5F9, 1-line ellipsis desktop, 2-line clamp mobile). Right: relative age (JetBrains Mono 400, 11px, #52607A) + arrow icon.

Section 3: Trend Extrapolation Sandbox (Preview + Launch): Full-width #0D111C, 1px solid #1E273B, 8px radius, padding: 28px. Internal grid 5fr 7fr, gap: 28px, align-items: center. Left: Pill INTERACTIVE ENGINE (JetBrains Mono 500, 11px, #00E5FF on 10% bg). Title: Trend Extrapolation Sandbox (Space Grotesk 700, 26px). Copy: "What if this continues?" Fit linear, exponential, S-curve, and power-law models to real datasets and project them forward. (Inter 400, 14px, #8B9BB4). Interactive Dataset Presets: 3 clickable chips (active border #00E5FF) — clicking updates the SVG preview immediately. Model Legend Row (JetBrains Mono 11px): Linear (#8B9BB4), Exponential (#FF2E97), S-Curve (#00E5FF), Power-Law (#FFB800). Primary CTA: Launch Full Sandbox → (/sandbox), height: 42px, background: #00E5FF, color: #07090F, Inter 600 14px. Right: Live SVG Preview Plot: #07090F bg, 1px solid #1E273B, 6px radius, height: 248px, subtle gridlines. Real historical data points (#F1F5F9 3px dots) up to a dashed vertical 2026 marker (#2E3B59), then projected fitted curves. Top-right floating numeric readout (#141A29 bg, 1px solid #2E3B59): e.g. 2035 S-CURVE: 4.8× (JetBrains Mono 600, 12px, #00E5FF).

Section 4: Freefall Install Guide (Structured Preview + Link): Full-width #0D111C, 1px solid #1E273B, 8px radius, padding: 24px 28px. Internal grid 5fr 7fr, gap: 28px. Left: Pill OPEN-SOURCE GUIDE (#FFB800 on 10% bg). Title: Freefall Install Guide (Space Grotesk 700, 24px). Copy: Step-by-step instructions to download and run Freefall — the free, open-source alternative to OpenAI Skydive. Specs strip (JetBrains Mono 400 11px #52607A): FREE · OPEN SOURCE · ~10 MIN SETUP · MACOS / WINDOWS / LINUX. CTA: Open Install Guide → (/freefall), height: 40px, background: #141A29, border: 1px solid #2E3B59; hover: border-color #FFB800, color #FFB800. Right: Terminal Roadmap Preview box (#07090F bg, 1px solid #1E273B, 6px radius, padding: 16px 20px; clicking opens /freefall) with 3 step rows (JetBrains Mono 400, 13px): 01 (#FFB800) — Download latest Freefall release & verify checksum; 02 — Install dependencies & configure local runtime; 03 — Launch Freefall & run first Skydive-compatible session. [Cooper correction: steps must match the verified guide — DMG needs no dependencies; use download+verify / install & Open Anyway / connect a model & dry-run first.]

## 4. Exact Live Module Behaviour

World Population Counter: single shared client clock store anchored to the UN WPP 2024 reference (anchor interpolation), rates births ~4.20/s, deaths ~2.02/s, net ~2.18/s [Cooper: use 1-Jan-2026 → 1-Jan-2027 anchor interpolation for total; Gemini's example value 8,331,402,918 is a mock, not the live figure]. Hero strip and Population card subscribe to the same store. Update cadence: setInterval 100ms, mutate DOM only when the floored value increments. Tab sleep: pause when document.hidden, recalculate from Date.now() on visibilitychange (zero drift). Clickable: hero strip → scroll to #population-card, arrow → /population; card header/matrix → /population.

Live AI News Strip: server aggregates RSS (OpenAI, DeepMind, Google AI, Hugging Face, Mistral), HN, arXiv, HF Daily Papers every 15 minutes (ISR/edge cache). Client hydrates from initial JSON, relative timestamps update locally every 60 seconds. Non-disruptive refresh: show a subtle "3 new items · Refresh" pill instead of shifting rows. Clickable: hero headline → external article (new tab); filter pills → instant client-side filter; each row → external article (new tab); Full Feed → /news.

## 5. Footer Spec

Full-width border-top: 1px solid #1E273B; background: #07090F. Inner max-width: 1600px, padding: 24px (20px 16px mobile). Desktop: single horizontal flex bar (space-between, center), stacked on mobile (gap: 16px). Left: Reveal Future Today (Space Grotesk 700, 14px, #8B9BB4) + "— the future, shown in numbers." (Inter 400, 13px, #52607A). Center: flat inline links (gap: 20px, Inter 400, 13px, #52607A, hover #F1F5F9): Sandbox · Population · AI News · Freefall Guide. Right: YouTube link (Inter 500, 12px, #52607A, hover #F1F5F9) with 14px monochrome YouTube icon (turns #FF2E97 on hover): YouTube · @revealfuturetoday ↗ → https://youtube.com/@revealfuturetoday (new tab).

## 6. Mobile Layout Order (< 768px)

Single-column stack (padding: 0 16px, gap: 16px). Hero Live Pulse Panel collapses to Strip 2 (Latest AI Signal) only, full Population card immediately beneath:
1. Sticky Navbar (52px, brand left + menu toggle right)
2. Compact Hero Header (headline + 1-line subline)
3. Hero Latest AI Signal Strip
4. World Population Clock Card (counter + TODAY / THIS YEAR matrix)
5. Live AI News Card (scrollable filter pills + 5 rows + Full Feed →)
6. Trend Extrapolation Sandbox Card (preset chips + 180px SVG preview + full-width Launch button)
7. Freefall Install Guide Card (condensed 3-step terminal block + full-width button)
8. Footer (stacked: brand/tagline, 2×2 utility link grid, small YouTube link)

## 7. Interaction & Motion Rules ("Glow Only on Live Data")

Glow applied ONLY to: live status dots (box-shadow 0 0 8px in accent at 70%, 2.4s ease-in-out pulse 1.0 → 0.4 → 1.0); live population digits (text-shadow 0 0 14px rgba(0,255,148,0.32), 200ms ease-out colour flash on the changed digit #FFFFFF → #00FF94); active projection curve in the Sandbox SVG (drop-shadow 0 0 6px rgba(0,229,255,0.45)); primary CTA hover (box-shadow 0 0 16px rgba(0,229,255,0.28) on hover/focus only).

Glow strictly forbidden on: module cards, navbar, terminal preview box, static pills. Static hover = border elevation only (#1E273B → #2E3B59, 150ms). Row hover = flat surface lift (transparent → #141A29, 120ms).

Reduced motion: under prefers-reduced-motion, disable dot pulsing and digit flashes, throttle counter DOM updates to 1000ms while preserving live accuracy.
