"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { formatCompact, formatX, type ModelId } from "@rft/trend-math";
import { CurveCard, HorizonSlider, MODEL_META, MODEL_ORDER, Toggle, TrendChart, WarningBanner } from "@rft/ui";
import { AboutModal } from "./AboutModal";
import { DataInput } from "./DataInput";
import { DatasetPicker } from "./DatasetPicker";
import { track } from "../lib/track";
import { ExportBar } from "./ExportBar";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { copyText, KpiStrip } from "./KpiStrip";
import { getDataset } from "../lib/datasets";
import { computeFits, derive } from "../lib/derive";
import {
  fetchMarketSeries,
  formatPrice,
  formatXDate,
  getMarketMeta,
  isMarketId,
  marketNoteText,
  type MarketSeries,
} from "../lib/markets";
import { MarketHud } from "./MarketHud";
import { buildCsv, downloadBlob, slugify } from "../lib/exportCsv";
import { renderPng } from "../lib/exportPng";
import { decodeState, encodeState } from "../lib/share";
import { initialState, reducer } from "../lib/state";

const CHIP_OFFSETS = [5, 10, 25, 50];

export function Sandbox() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [scrubbing, setScrubbing] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [pngBusy, setPngBusy] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Live Markets: series fetched from /api/markets, refreshed every 60s.
  const [marketSeries, setMarketSeries] = useState<MarketSeries | null>(null);
  const [marketError, setMarketError] = useState(false);
  const [marketOkAt, setMarketOkAt] = useState<number | null>(null);
  const marketReq = useRef(0);
  const pendingMarket = useRef<string | null>(null);

  const loadMarket = useCallback(async (id: string, refresh = false) => {
    const meta = getMarketMeta(id);
    if (!meta) return;
    pendingMarket.current = id;
    const req = ++marketReq.current;
    try {
      const s = await fetchMarketSeries(id);
      if (marketReq.current !== req) return;
      setMarketSeries(s);
      setMarketError(false);
      setMarketOkAt(Date.now());
      if (refresh) dispatch({ type: "updateMarket", id, points: s.points });
      else dispatch({ type: "loadMarket", id, points: s.points, text: marketNoteText(meta, s.points.length) });
    } catch {
      if (marketReq.current === req) setMarketError(true);
    }
  }, []);
  const loadMarketRef = useRef(loadMarket);
  useEffect(() => {
    loadMarketRef.current = loadMarket;
  }, [loadMarket]);

  const selectAny = useCallback(
    (id: string) => {
      track("sandbox-dataset", { dataset: id });
      if (isMarketId(id)) void loadMarket(id);
      else dispatch({ type: "selectDataset", id });
    },
    [loadMarket],
  );

  const retryMarket = useCallback(() => {
    const id = state.datasetId && isMarketId(state.datasetId) ? state.datasetId : pendingMarket.current;
    if (id) void loadMarket(id, isMarketId(state.datasetId) && marketSeries !== null);
  }, [loadMarket, state.datasetId, marketSeries]);

  // Restore a shared view from the URL hash (DESIGN §11).
  useEffect(() => {
    const apply = () => {
      const restored = decodeState(window.location.hash);
      if (restored) dispatch({ type: "restore", state: restored });
    };
    apply();
    // Stage 3 (Phase B): ?dataset=<id> as an ADDITIONAL entry input (news
    // cross-link pills). The hash stays authoritative — this only runs when
    // no hash state was restored, and hash behaviour is untouched.
    if (!decodeState(window.location.hash)) {
      const wanted = new URLSearchParams(window.location.search).get("dataset");
      if (wanted && isMarketId(wanted)) {
        void loadMarketRef.current(wanted);
      } else if (wanted && getDataset(wanted)) {
        dispatch({ type: "selectDataset", id: wanted });
      }
    }
    window.addEventListener("hashchange", apply);
    return () => {
      window.removeEventListener("hashchange", apply);
      clearTimeout(copyTimer.current);
    };
  }, []);

  // Poll the active market every 60s (our own route — never the exchange).
  useEffect(() => {
    if (!state.datasetId || !isMarketId(state.datasetId)) return;
    const id = state.datasetId;
    const t = setInterval(() => void loadMarketRef.current(id, true), 60_000);
    return () => clearInterval(t);
  }, [state.datasetId]);

  const { points } = state;
  const fits = useMemo(() => computeFits(points), [points]);
  const d = useMemo(() => derive(points, fits, state.model, state.horizonOffset), [points, fits, state.model, state.horizonOffset]);
  const dataset = getDataset(state.datasetId);
  const marketMeta = getMarketMeta(state.datasetId);
  const name = dataset ? dataset.name : marketMeta ? marketMeta.name : "Custom paste";
  const unit = dataset?.unit ?? marketMeta?.unit;
  const sourceLabel = dataset?.source ?? (marketSeries && marketSeries.id === state.datasetId ? marketSeries.source : marketMeta?.source);
  const fmtX = marketMeta ? formatXDate : formatX;
  const shortUnit = unit && unit.length <= 8 ? unit : undefined;
  const logDisabled = d.hasNonPositive;
  const fmtTarget = useCallback((v: number) => (isMarketId(state.datasetId) ? formatXDate(v) : formatX(v)), [state.datasetId]);

  const setTarget = useCallback(
    (targetX: number) => dispatch({ type: "setHorizonOffset", offset: targetX - d.lastX }),
    [d.lastX],
  );

  const chips = CHIP_OFFSETS.map((o) => ({ label: `+${o}${d.unitShort}`, value: d.lastX + o * d.step }));

  const onCopyLink = async () => {
    const hash = encodeState(state);
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${hash}`;
    window.history.replaceState(null, "", `#${hash}`);
    await copyText(url);
    setLinkCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setLinkCopied(false), 1800);
  };

  const onCsv = () => {
    if (!d.fit) return;
    const csv = buildCsv(points, d.fit, d.targetX, d.step);
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${slugify(name)}-${d.model}-${formatX(d.targetX)}.csv`);
  };

  const onPng = async () => {
    if (!d.fit || !d.kpis || pngBusy) return;
    setPngBusy(true);
    setCapturing(true);
    setTimeout(() => setCapturing(false), 150);
    try {
      const blob = await renderPng({
        title: `${name}${unit ? ` (${unit})` : ""}`,
        subtitle: `${MODEL_META[d.model].label} fit · ${points.length} points ${fmtX(d.firstX)}–${fmtX(d.lastX)} · projected to ${fmtX(d.targetX)}${sourceLabel ? ` · source: ${sourceLabel}` : ""}`,
        points,
        fits,
        model: d.model,
        targetX: d.targetX,
        showBand: state.showBand,
        logScale: state.logScale && !logDisabled,
        compareAll: state.compareAll,
        kpis: d.kpis,
      });
      downloadBlob(blob, `${slugify(name)}-${d.model}-${formatX(d.targetX)}.png`);
    } catch (err) {
      console.error(err);
    } finally {
      setPngBusy(false);
    }
  };

  const onReset = () => {
    dispatch({ type: "reset" });
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  const w = d.warning;
  const unitNoun = d.years ? "year" : "unit";
  const warningText = (
    <>
      <strong className="warn-lead">Naive exponential warning:</strong> projecting a short {formatX(Number(w.span.toFixed(2)))}-
      {unitNoun} spike {formatX(Number(w.horizon.toFixed(2)))} {unitNoun}s out implies{" "}
      <b>{formatCompact(w.multiple)}× growth</b>. Real-world systems hit physical or market limits.
    </>
  );

  const exportProps = {
    onPng,
    onCopyLink,
    onCsv,
    copied: linkCopied,
    busy: pngBusy,
    disabled: !d.fit,
  };

  const curveTabIdx = MODEL_ORDER.indexOf(d.model);

  return (
    <div className={`app app-sandbox${scrubbing ? " is-scrubbing" : ""}`} data-curve={d.model}>
      <Header onAbout={() => setAboutOpen(true)} onReset={onReset} />

      <main className="shell" id="main-content">
        <aside className="rail" aria-label="Controls">
          {/* 1 — Dataset (mobile: lifted to the very top of the Sandbox via
              .sec-dataset order, so the picker is the first control a phone
              user meets; desktop rail order is unchanged) */}
          <section className="rail-sec sec-dataset">
            <div className="rail-block">
              <h2 className="rft-section-label sec-title">
                <span className="sec-num">1</span> Dataset
              </h2>
              <DatasetPicker value={state.datasetId} customCount={points.length} onSelect={selectAny} />
            </div>
          </section>

          {/* 2 — Paste data (mobile: collapsed accordion, stays below) */}
          <section className={`rail-sec sec-data${dataOpen ? " is-open" : ""}`}>
            <button
              type="button"
              className="data-accordion"
              aria-expanded={dataOpen}
              aria-controls="data-body"
              onClick={() => setDataOpen((o) => !o)}
            >
              <span>
                Active: <b>{name}</b> <span className="rft-num">({points.length} pts)</span> — Edit / Paste
              </span>
              <span className="acc-caret" aria-hidden="true">
                ▾
              </span>
            </button>
            <div id="data-body" className="data-body">
              <div className="rail-block">
                <h2 className="rft-section-label sec-title">
                  <span className="sec-num">2</span> Paste data
                </h2>
                <DataInput
                  text={state.text}
                  onChange={(text) => dispatch({ type: "editText", text })}
                  datasetName={state.datasetId ? name : undefined}
                  datasetPoints={points.length}
                />
              </div>
            </div>
          </section>

          {/* 3 — Curves */}
          <section className="rail-sec sec-curves">
            <h2 className="rft-section-label sec-title" id="curves-label">
              <span className="sec-num">3</span> Curve
            </h2>
            <div
              className="curve-grid"
              role="radiogroup"
              aria-labelledby="curves-label"
              onKeyDown={(e) => {
                const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!dir) return;
                e.preventDefault();
                const enabled = MODEL_ORDER.filter((m) => d.fits[m].ok);
                const i = enabled.indexOf(d.model);
                const next = enabled[(i + dir + enabled.length) % enabled.length];
                if (next) {
                  dispatch({ type: "setModel", model: next });
                  const el = e.currentTarget.querySelector<HTMLButtonElement>(`[data-model="${next}"]`);
                  el?.focus();
                }
              }}
            >
              {MODEL_ORDER.map((m, i) => {
                const f = d.fits[m];
                const needsPositive = m === "exponential" || m === "power";
                const disabled = !f.ok;
                return (
                  <CurveCard
                    key={m}
                    model={m}
                    r2={f.ok ? f.r2 : null}
                    selected={d.model === m}
                    disabled={disabled}
                    disabledReason={needsPositive && d.hasNonPositive ? "Requires all values > 0" : !f.ok ? f.reason : undefined}
                    tabIndex={i === curveTabIdx ? 0 : -1}
                    onSelect={(model: ModelId) => dispatch({ type: "setModel", model })}
                  />
                );
              })}
            </div>
          </section>

          {/* 4 — Horizon */}
          <section className="rail-sec sec-horizon">
            <h2 className="rft-section-label sec-title">
              <span className="sec-num">4</span> Horizon
            </h2>
            <HorizonSlider
              min={d.bounds.min}
              max={d.bounds.max}
              step={d.step}
              value={d.targetX}
              onChange={setTarget}
              onScrubStart={() => setScrubbing(true)}
              onScrubEnd={() => setScrubbing(false)}
              chips={chips}
              formatValue={fmtTarget}
              offsetLabel={`+${formatX(Number(d.offset.toFixed(4)))}${d.unitShort} past ${formatX(d.lastX)}`}
            />
          </section>
        </aside>

        <div className="main">
          <section className="sec-kpis" aria-label="Key numbers">
            <KpiStrip kpis={d.kpis} targetX={d.targetX} unit={shortUnit} />
          </section>

          <section className="sec-warning" aria-live="polite">
            <WarningBanner
              open={w.show}
              actionLabel="Compare S-Curve →"
              onAction={() => dispatch({ type: "setModel", model: "logistic" })}
            >
              {warningText}
            </WarningBanner>
          </section>

          <section className={`rft-panel chart-panel sec-chart${capturing ? " is-capturing" : ""}`} aria-label="Trend chart">
            <div className="chart-head">
              <div className="chart-title">
                <h1>
                  {name}
                  {unit && <span className="chart-unit"> · {unit}</span>}
                </h1>
                <p>
                  <span className="legend-swatch" aria-hidden="true" />
                  {MODEL_META[d.model].label} fit · {fmtX(d.firstX)}–{fmtX(d.lastX)} → {fmtX(d.targetX)}
                  {sourceLabel && <span className="chart-source"> · source: {sourceLabel}</span>}
                </p>
              </div>
              <div className="toggles" role="group" aria-label="Chart options">
                <Toggle
                  label="95% Band"
                  checked={state.showBand}
                  onChange={(value) => dispatch({ type: "setShowBand", value })}
                />
                <Toggle
                  label="Log Y"
                  checked={state.logScale && !logDisabled}
                  disabled={logDisabled}
                  title={logDisabled ? "Requires all values > 0" : "Logarithmic y-axis"}
                  onChange={(value) => dispatch({ type: "setLogScale", value })}
                />
                <Toggle
                  label="Compare All"
                  checked={state.compareAll}
                  onChange={(value) => dispatch({ type: "setCompareAll", value })}
                />
              </div>
            </div>
            {marketMeta && marketSeries && marketSeries.id === state.datasetId && (
              <MarketHud series={marketSeries} lastOkAt={marketOkAt} error={marketError} onRetry={retryMarket} />
            )}
            {marketError && !marketSeries && (
              <div className="market-hud market-hud-stale" role="status">
                <span className="market-hud-main">
                  <span className="market-hud-tri" aria-hidden="true">
                    ▲
                  </span>
                  FEED DELAYED · market data couldn&apos;t be loaded
                </span>
                <button type="button" className="market-hud-retry" onClick={retryMarket}>
                  Retry
                </button>
              </div>
            )}
            <div className="chart-canvas">
              <TrendChart
                points={points}
                fits={fits}
                activeModel={d.model}
                targetX={d.targetX}
                showBand={state.showBand}
                logScale={state.logScale && !logDisabled}
                compareAll={state.compareAll}
                scrubbing={scrubbing}
                animateKey={`${state.datasetId ?? "custom"}-${state.revision}`}
                unit={shortUnit}
                xFormat={marketMeta ? formatXDate : undefined}
                splitLabel={marketMeta ? (marketMeta.kind === "live" ? "NOW" : "LAST CLOSE") : undefined}
                fitLabel={marketMeta ? "Model fit" : undefined}
                projectionNote={marketMeta ? "CURVE EXTRAPOLATION · NOT A FORECAST" : undefined}
                actualLine={
                  marketMeta && marketSeries && marketSeries.id === state.datasetId
                    ? {
                        tail: marketMeta.kind === "live" ? marketSeries.tail : [],
                        beacon: marketMeta.kind === "live" ? "live" : "static",
                        priceY: marketSeries.lastPrice,
                        priceLabel: formatPrice(marketSeries.lastPrice),
                        priceTone: marketMeta.kind === "live" ? "live" : "daily",
                      }
                    : undefined
                }
              />
              {!d.fit && <div className="chart-empty">No model can fit this data yet.</div>}
            </div>
            {marketMeta && (
              <p className="market-disclaimer">
                Mathematical curve fit to historical prices. Not financial advice or a price prediction.
                {marketMeta.kind === "daily" ? ` ${marketMeta.sourceDetail}` : ""}
              </p>
            )}
            <ExportBar {...exportProps} className="export-desktop" />
          </section>

          <section className="sec-export-mobile">
            <ExportBar {...exportProps} />
          </section>
        </div>
      </main>

      <Footer />
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}

