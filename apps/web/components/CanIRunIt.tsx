"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CONTEXTS,
  GPUS,
  MODELS,
  QUANTS,
  contextBySlug,
  fitFor,
  gpuBySlug,
  maxContextTokens,
  modelBySlug,
  quantBySlug,
  tokensPerSec,
  usableGB,
  type Gpu,
} from "../lib/can-i-run-it";
import { clearRig, loadRig, saveRig, type Rig } from "../lib/rig";
import { copyOrDownloadVerdictPng } from "../lib/verdictPng";
import { MethodPopover } from "./MethodPopover";

const CUSTOM_ID = "custom";

function fmtGB(x: number): string {
  if (x >= 100) return x.toFixed(0);
  if (x >= 10) return x.toFixed(1);
  return x.toFixed(2);
}

function fmtCtx(tokens: number): string {
  if (tokens <= 0) return "0";
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(2)}M`;
  if (tokens >= 1024) {
    const k = tokens / 1024;
    return `${k >= 100 ? Math.round(k) : k.toFixed(1)}K`;
  }
  return `${tokens}`;
}

const VERDICT_LABEL = { fits: "FITS", tight: "TIGHT", no: "WON'T FIT" } as const;

export function CanIRunIt() {
  const [gpuId, setGpuId] = useState<string>("rtx-4060");
  const [customMemory, setCustomMemory] = useState<number>(16);
  const [customBandwidth, setCustomBandwidth] = useState<number>(500);
  const [customUnified, setCustomUnified] = useState<boolean>(false);
  const [modelId, setModelId] = useState<string>("llama-3.1-8b");
  const [quantId, setQuantId] = useState<string>("q4km");
  const [ctxTokens, setCtxTokens] = useState<number>(8192);
  const [webgpu, setWebgpu] = useState<string>("Checking this device for WebGPU…");
  const [hydrated, setHydrated] = useState(false);
  const [savedRig, setSavedRig] = useState<Rig | null>(null);
  const [snapBusy, setSnapBusy] = useState(false);
  const [snapNote, setSnapNote] = useState<string | null>(null);
  const snapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Deep links first (Stage 2 Phase A): ?gpu=&model=&quant=&ctx= win over
  // the saved rig; the rig wins over the defaults. Invalid values are
  // ignored silently.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let usedParams = false;
    const g = gpuBySlug(params.get("gpu"));
    if (g) {
      // One-time hydration from external state (URL + localStorage) — the
      // canonical exception to set-state-in-effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGpuId(g.id);
      usedParams = true;
    } else if (params.get("gpu") === "custom") {
      const mem = Number(params.get("mem"));
      const bw = Number(params.get("bw"));
      if (Number.isFinite(mem) && mem > 0 && Number.isFinite(bw) && bw > 0) {
        setGpuId(CUSTOM_ID);
        setCustomMemory(mem);
        setCustomBandwidth(bw);
        setCustomUnified(params.get("unified") === "1");
        usedParams = true;
      }
    }
    const m = modelBySlug(params.get("model"));
    if (m) {
      setModelId(m.id);
      usedParams = true;
    }
    const q = quantBySlug(params.get("quant"));
    if (q) {
      setQuantId(q.id);
      usedParams = true;
    }
    const c = contextBySlug(params.get("ctx"));
    if (c) {
      setCtxTokens(c.tokens);
      usedParams = true;
    }
    const rig = loadRig();
    setSavedRig(rig);
    if (!usedParams && rig) {
      if (rig.gpuId === CUSTOM_ID) {
        setGpuId(CUSTOM_ID);
        setCustomMemory(rig.customMemoryGB ?? 16);
        setCustomBandwidth(rig.customBandwidthGBs ?? 500);
        setCustomUnified(rig.customUnified ?? false);
      } else {
        setGpuId(rig.gpuId);
      }
    }
    setHydrated(true);
    return () => clearTimeout(snapTimer.current);
  }, []);

  // Keep the URL in sync with the controls so every verdict is linkable.
  useEffect(() => {
    if (!hydrated) return;
    const p = new URLSearchParams();
    if (gpuId === CUSTOM_ID) {
      p.set("gpu", "custom");
      p.set("mem", String(customMemory));
      p.set("bw", String(customBandwidth));
      if (customUnified) p.set("unified", "1");
    } else {
      const g = GPUS.find((x) => x.id === gpuId);
      if (g) p.set("gpu", g.slug);
    }
    const m = MODELS.find((x) => x.id === modelId);
    if (m) p.set("model", m.slug);
    p.set("quant", quantId);
    const c = CONTEXTS.find((x) => x.tokens === ctxTokens);
    if (c) p.set("ctx", c.slug);
    const next = `${window.location.pathname}?${p.toString()}`;
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, "", next);
    }
  }, [hydrated, gpuId, modelId, quantId, ctxTokens, customMemory, customBandwidth, customUnified]);

  useEffect(() => {
    let live = true;
    const nav = navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } };
    Promise.resolve()
      .then(() => (nav.gpu ? nav.gpu.requestAdapter() : null))
      .then((adapter) => {
        if (!live) return;
        setWebgpu(
          adapter
            ? "WebGPU: available on this device — a future version will offer a live in-browser benchmark. v1 downloads nothing."
            : nav.gpu
              ? "WebGPU: present, but no adapter was offered — the calculator above needs no GPU to run."
              : "WebGPU: not available in this browser — the calculator above needs no GPU to run.",
        );
      })
      .catch(() => {
        if (live) setWebgpu("WebGPU: could not be initialised on this device — the calculator above needs no GPU to run.");
      });
    return () => {
      live = false;
    };
  }, []);

  const gpu: Gpu = useMemo(() => {
    if (gpuId === CUSTOM_ID) {
      return {
        id: CUSTOM_ID,
        slug: "custom",
        name: "Custom",
        vendor: "NVIDIA",
        memoryGB: Math.max(1, customMemory || 1),
        bandwidthGBs: Math.max(1, customBandwidth || 1),
        unified: customUnified,
      };
    }
    return GPUS.find((g) => g.id === gpuId) ?? GPUS[0];
  }, [gpuId, customMemory, customBandwidth, customUnified]);

  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[0];
  const quant = QUANTS.find((q) => q.id === quantId) ?? QUANTS[3];
  const ctxLabel = CONTEXTS.find((c) => c.tokens === ctxTokens)?.label ?? `${ctxTokens}`;

  const fit = fitFor(model, quant, ctxTokens, gpu);
  const tps = tokensPerSec(model, quant, gpu.bandwidthGBs);
  const maxCtx = maxContextTokens(model, quant, gpu);
  const rows = QUANTS.map((q) => ({
    quant: q,
    fit: fitFor(model, q, ctxTokens, gpu),
    tps: tokensPerSec(model, q, gpu.bandwidthGBs),
  }));

  const verdictSentence =
    fit.verdict === "fits"
      ? `${quant.name} fits comfortably at ${ctxLabel} context — ~${Math.round(tps)} tok/s estimated.`
      : fit.verdict === "tight"
        ? `${quant.name} fits at ${ctxLabel} context, but with only ${fmtGB(fit.headroom)} GB to spare — ~${Math.round(tps)} tok/s estimated.`
        : `${quant.name} won't fit at ${ctxLabel} context — it needs ${fmtGB(fit.total)} GB of the ${fmtGB(fit.usable)} GB usable. Max context at this quant: ${maxCtx > 0 ? `~${fmtCtx(maxCtx)} tokens` : "none — the weights alone don't fit"}.`;

  const rigLabel = savedRig
    ? savedRig.gpuId === CUSTOM_ID
      ? `Custom ${savedRig.customMemoryGB ?? "?"} GB`
      : (GPUS.find((g) => g.id === savedRig.gpuId)?.name ?? savedRig.gpuId)
    : null;

  const onSaveRig = () => {
    const rig: Rig =
      gpuId === CUSTOM_ID
        ? {
            gpuId: CUSTOM_ID,
            customMemoryGB: customMemory,
            customBandwidthGBs: customBandwidth,
            customUnified,
          }
        : { gpuId };
    saveRig(rig);
    setSavedRig(rig);
  };

  const onResetRig = () => {
    clearRig();
    setSavedRig(null);
  };

  const onSnap = async () => {
    if (snapBusy) return;
    setSnapBusy(true);
    try {
      const result = await copyOrDownloadVerdictPng({
        gpuName: gpuId === CUSTOM_ID ? `Custom ${fmtGB(gpu.memoryGB)} GB` : gpu.name,
        gpuSpec: `${fmtGB(gpu.memoryGB)} GB · ${gpu.bandwidthGBs.toLocaleString()} GB/s bandwidth · ${fmtGB(fit.usable)} GB usable`,
        modelName: model.name,
        quantName: quant.name,
        ctxLabel,
        fit,
        tps,
        maxCtxText: maxCtx > 0 ? `~${fmtCtx(maxCtx)}` : "—",
      });
      setSnapNote(
        result === "copied"
          ? "Snapshot copied — paste it anywhere."
          : "Snapshot downloaded as a PNG (this browser can't copy images to the clipboard).",
      );
    } catch {
      setSnapNote("Snapshot failed in this browser — sorry.");
    }
    setSnapBusy(false);
    clearTimeout(snapTimer.current);
    snapTimer.current = setTimeout(() => setSnapNote(null), 3200);
  };

  const vendors = ["NVIDIA", "AMD", "Apple"] as const;

  return (
    <div className="cir">
      <section className="cir-panel" aria-label="Your hardware and model">
        <div className="cir-controls">
          <label className="cir-field">
            <span className="cir-label">GPU / device</span>
            <select className="cir-select" value={gpuId} onChange={(e) => setGpuId(e.target.value)}>
              {vendors.map((v) => (
                <optgroup key={v} label={v}>
                  {GPUS.filter((g) => g.vendor === v).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} — {g.memoryGB} GB · {g.bandwidthGBs.toLocaleString()} GB/s
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={CUSTOM_ID}>Custom — enter your own</option>
            </select>
          </label>

          <label className="cir-field">
            <span className="cir-label">Model</span>
            <select className="cir-select" value={modelId} onChange={(e) => setModelId(e.target.value)}>
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {m.approx ? " (approx)" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>

        {gpuId === CUSTOM_ID && (
          <div className="cir-controls cir-custom">
            <label className="cir-field">
              <span className="cir-label">Memory (GB)</span>
              <input
                className="cir-input"
                type="number"
                min={1}
                max={2048}
                value={customMemory}
                onChange={(e) => setCustomMemory(Number(e.target.value))}
              />
            </label>
            <label className="cir-field">
              <span className="cir-label">Bandwidth (GB/s)</span>
              <input
                className="cir-input"
                type="number"
                min={1}
                max={10000}
                value={customBandwidth}
                onChange={(e) => setCustomBandwidth(Number(e.target.value))}
              />
            </label>
            <label className="cir-check">
              <input
                type="checkbox"
                checked={customUnified}
                onChange={(e) => setCustomUnified(e.target.checked)}
              />
              <span>Unified memory (Apple-style) — count 75% as usable</span>
            </label>
          </div>
        )}

        <p className="cir-spec">
          {gpuId === CUSTOM_ID ? "Custom device" : gpu.name}: {fmtGB(gpu.memoryGB)} GB total ·{" "}
          {gpu.bandwidthGBs.toLocaleString()} GB/s bandwidth ·{" "}
          <strong>{fmtGB(usableGB(gpu))} GB usable for the model</strong>
          {gpu.unified
            ? " — Apple unified memory is shared with macOS and your apps, so this tool counts 75% of it as usable."
            : ""}
        </p>
        {model.note && <p className="cir-spec">{model.note}</p>}

        <div className="cir-rig">
          <button type="button" className="cir-rig-btn" onClick={onSaveRig}>
            Set as my rig
          </button>
          {savedRig && (
            <button type="button" className="cir-rig-btn cir-rig-reset" onClick={onResetRig}>
              Reset
            </button>
          )}
          <span className="cir-rig-note">
            {savedRig
              ? `Saved rig: ${rigLabel} — this calculator and the homepage preview default to it.`
              : "Save your GPU and this calculator — and the homepage preview — will default to it on your next visit."}
          </span>
        </div>

        <div className="cir-controls">
          <div className="cir-field">
            <span className="cir-label">Quant (for the headline verdict)</span>
            <div className="cir-seg" role="group" aria-label="Quantisation">
              {QUANTS.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  className={q.id === quantId ? "cir-seg-btn cir-seg-on" : "cir-seg-btn"}
                  onClick={() => setQuantId(q.id)}
                >
                  {q.name}
                </button>
              ))}
            </div>
          </div>
          <div className="cir-field">
            <span className="cir-label">Context length</span>
            <div className="cir-seg" role="group" aria-label="Context length">
              {CONTEXTS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  className={c.tokens === ctxTokens ? "cir-seg-btn cir-seg-on" : "cir-seg-btn"}
                  onClick={() => setCtxTokens(c.tokens)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={`cir-verdict cir-verdict-${fit.verdict}`} aria-live="polite">
        <p className="cir-verdict-word">{VERDICT_LABEL[fit.verdict]}</p>
        <p className="cir-verdict-line">{verdictSentence}</p>
        <div className="cir-snap">
          <button type="button" className="cir-snap-btn" onClick={onSnap} disabled={snapBusy}>
            {snapBusy ? "Rendering…" : "Copy PNG snapshot"}
          </button>
          {snapNote && (
            <span className="cir-snap-note" role="status">
              {snapNote}
            </span>
          )}
        </div>
        <div className="cir-kpis">
          <div className="cir-kpi">
            <span className="cir-kpi-label">Total needed</span>
            <span className="cir-kpi-value">
              {fmtGB(fit.total)} <small>GB</small>
            </span>
          </div>
          <div className="cir-kpi">
            <span className="cir-kpi-label">Usable</span>
            <span className="cir-kpi-value">
              {fmtGB(fit.usable)} <small>GB</small>
            </span>
          </div>
          <div className="cir-kpi">
            <span className="cir-kpi-label">Headroom</span>
            <span className="cir-kpi-value">
              {fit.headroom >= 0 ? "" : "−"}
              {fmtGB(Math.abs(fit.headroom))} <small>GB</small>
            </span>
          </div>
          <div className="cir-kpi">
            <span className="cir-kpi-label">
              Est. speed{" "}
              <MethodPopover label="How the speed estimate is calculated" title="The tok/s estimate">
                <p>
                  Single-user decoding is memory-bandwidth bound — every token reads the active weights
                  once — so estimated tok/s = (bandwidth × 0.72 efficiency) ÷ active weight bytes. MoE
                  models use their active parameter count, dense models their total.
                </p>
                <p>
                  This is a bandwidth-model estimate, not a measured benchmark. Specs: NVIDIA, AMD and
                  Apple published figures.
                </p>
              </MethodPopover>
            </span>
            <span className="cir-kpi-value">
              ~{Math.round(tps)} <small>tok/s</small>
            </span>
          </div>
          <div className="cir-kpi">
            <span className="cir-kpi-label">Max context @ {quant.name}</span>
            <span className="cir-kpi-value">{maxCtx > 0 ? fmtCtx(maxCtx) : "—"}</span>
          </div>
        </div>
        <div className="cir-breakdown">
          <span>
            Weights <strong>{fmtGB(fit.weights)} GB</strong>
          </span>
          <span aria-hidden="true">+</span>
          <span>
            KV cache @ {ctxLabel} <strong>{fmtGB(fit.kv)} GB</strong>
          </span>
          <span aria-hidden="true">+</span>
          <span>
            Runtime overhead <strong>{fmtGB(fit.overhead)} GB</strong>
          </span>
          <span aria-hidden="true">=</span>
          <span>
            <strong>{fmtGB(fit.total)} GB</strong>
          </span>
        </div>
      </section>

      <section className="cir-panel" aria-label="All quantisations compared">
        <h2 className="cir-h2">Every quant, same {ctxLabel} context</h2>
        <div className="cir-table-wrap">
          <table className="cir-table">
            <thead>
              <tr>
                <th>Quant</th>
                <th>Weights</th>
                <th>KV cache</th>
                <th>Total</th>
                <th>Headroom</th>
                <th>Est. tok/s</th>
                <th>Verdict</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ quant: q, fit: f, tps: t }) => (
                <tr key={q.id} className={q.id === quantId ? "cir-row-on" : undefined}>
                  <td>
                    <span className="cir-qname">{q.name}</span>
                    <span className="cir-qblurb">{q.blurb}</span>
                  </td>
                  <td>{fmtGB(f.weights)} GB</td>
                  <td>{fmtGB(f.kv)} GB</td>
                  <td>{fmtGB(f.total)} GB</td>
                  <td>
                    {f.headroom >= 0 ? "" : "−"}
                    {fmtGB(Math.abs(f.headroom))} GB
                  </td>
                  <td>~{Math.round(t)}</td>
                  <td>
                    <span className={`cir-pill cir-pill-${f.verdict}`}>{VERDICT_LABEL[f.verdict]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="cir-webgpu" role="status">
        {webgpu}
      </p>
    </div>
  );
}
