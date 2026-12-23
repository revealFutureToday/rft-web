"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CONTEXTS,
  GPUS,
  MODELS,
  QUANTS,
  fitFor,
  maxContextTokens,
  tokensPerSec,
  usableGB,
  type Gpu,
} from "../lib/can-i-run-it";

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
            <span className="cir-kpi-label">Est. speed</span>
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
