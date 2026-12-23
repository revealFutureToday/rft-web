"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { GPUS, MODELS, QUANTS, fitFor, tokensPerSec } from "../lib/can-i-run-it";

const GPU_IDS = ["rtx-4060", "rtx-4090", "m2-16"] as const;
const MODEL_IDS = ["llama-3.1-8b", "qwen2.5-32b", "gpt-oss-120b"] as const;
/** Quick-toggle cycles (redesign Band 3): quant cycles Q4_K_M → Q8_0 → FP16, context 8K → 32K. */
const QUANT_CYCLE = ["q4km", "q8", "fp16"] as const;
const CTX_CYCLE = [8192, 32768] as const;
const CTX_LABEL: Record<number, string> = { 8192: "8K", 32768: "32K" };

const VERDICT_LABEL = { fits: "FITS", tight: "TIGHT", no: "WON'T FIT" } as const;

function fmtGB(x: number): string {
  if (x >= 100) return x.toFixed(0);
  if (x >= 10) return x.toFixed(1);
  return x.toFixed(2);
}

export function CanIRunItPreview() {
  const [gpuId, setGpuId] = useState<string>("rtx-4060");
  const [modelId, setModelId] = useState<string>("llama-3.1-8b");
  const [quantId, setQuantId] = useState<string>("q4km");
  const [ctxTokens, setCtxTokens] = useState<number>(8192);

  const quant = QUANTS.find((q) => q.id === quantId) ?? QUANTS[3];
  const ctxLabel = CTX_LABEL[ctxTokens] ?? `${ctxTokens}`;

  const view = useMemo(() => {
    const gpu = GPUS.find((g) => g.id === gpuId) ?? GPUS[0];
    const model = MODELS.find((m) => m.id === modelId) ?? MODELS[0];
    const fit = fitFor(model, quant, ctxTokens, gpu);
    const tps = tokensPerSec(model, quant, gpu.bandwidthGBs);
    return { gpu, model, fit, tps };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gpuId, modelId, quantId, ctxTokens]);

  const { gpu, model, fit, tps } = view;
  const pct = (x: number) => Math.min(100, Math.max(0, (x / fit.usable) * 100));

  const cycleQuant = () => {
    const i = QUANT_CYCLE.indexOf(quantId as (typeof QUANT_CYCLE)[number]);
    setQuantId(QUANT_CYCLE[(i + 1) % QUANT_CYCLE.length]);
  };
  const cycleCtx = () => {
    const i = CTX_CYCLE.indexOf(ctxTokens as (typeof CTX_CYCLE)[number]);
    setCtxTokens(CTX_CYCLE[(i + 1) % CTX_CYCLE.length]);
  };

  return (
    <section className="preview-card preview-runit" id="can-i-run-it-preview" aria-label="Can I Run It? preview">
      <div className="preview-grid">
        <div className="preview-left">
          <span className="preview-pill preview-pill-amber">VRAM CALCULATOR</span>
          <h2 className="preview-title">Can I Run It?</h2>
          <p className="preview-copy">
            Will that open-weight model fit on your GPU — and how fast will it run? Real VRAM maths from
            published specs.
          </p>
          <p className="runit-group-label">GPU</p>
          <div className="preview-chips" role="tablist" aria-label="GPU presets">
            {GPU_IDS.map((id) => {
              const g = GPUS.find((x) => x.id === id);
              if (!g) return null;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={gpuId === id}
                  className={`preview-chip${gpuId === id ? " is-active" : ""}`}
                  onClick={() => setGpuId(id)}
                >
                  {g.name} · {g.memoryGB}GB
                </button>
              );
            })}
          </div>
          <p className="runit-group-label">MODEL</p>
          <div className="preview-chips" role="tablist" aria-label="Model presets">
            {MODEL_IDS.map((id) => {
              const m = MODELS.find((x) => x.id === id);
              if (!m) return null;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={modelId === id}
                  className={`preview-chip${modelId === id ? " is-active" : ""}`}
                  onClick={() => setModelId(id)}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
          <p className="preview-legend runit-fixed-note">
            <span>Q4_K_M · 8K CONTEXT · SAME MATHS AS THE FULL CALCULATOR</span>
          </p>
          <div className="runit-quick">
            <button type="button" className="runit-quick-pill" onClick={cycleQuant} aria-label="Cycle quantisation">
              {quant.name} ▾
            </button>
            <button type="button" className="runit-quick-pill" onClick={cycleCtx} aria-label="Cycle context length">
              {ctxLabel} CTX ▾
            </button>
            <span className="runit-quick-note">SAME MATHS AS THE FULL CALCULATOR</span>
          </div>
          <Link href="/can-i-run-it" className="preview-cta">
            Open the Calculator →
          </Link>
        </div>
        <div className={`preview-plot runit-readout runit-readout-${fit.verdict}`} aria-live="polite">
          <div className="runit-readout-head">
            <span className="runit-verdict-word">{VERDICT_LABEL[fit.verdict]}</span>
            <span className="runit-combo">
              {gpu.name} · {model.name}
            </span>
          </div>
          <p className="runit-total">
            {fmtGB(fit.total)} GB <span className="runit-total-of">needed of {fmtGB(fit.usable)} GB usable</span>
          </p>
          <div className="runit-bar" aria-hidden="true">
            <span className="runit-bar-weights" style={{ width: `${pct(fit.weights)}%` }} />
            <span className="runit-bar-kv" style={{ width: `${pct(fit.kv)}%` }} />
            <span className="runit-bar-overhead" style={{ width: `${pct(fit.overhead)}%` }} />
          </div>
          <ul className="runit-breakdown">
            <li>
              <span>Weights</span>
              <strong>{fmtGB(fit.weights)} GB</strong>
            </li>
            <li>
              <span>KV cache @ {ctxLabel}</span>
              <strong>{fmtGB(fit.kv)} GB</strong>
            </li>
            <li>
              <span>Runtime overhead</span>
              <strong>{fmtGB(fit.overhead)} GB</strong>
            </li>
            <li>
              <span>Est. speed</span>
              <strong>~{Math.round(tps)} tok/s</strong>
            </li>
          </ul>
          <p className="preview-source">
            {gpu.name}: {fmtGB(gpu.memoryGB)} GB · {gpu.bandwidthGBs} GB/s · tokens/sec is a bandwidth-model
            estimate, not a benchmark
          </p>
        </div>
      </div>
    </section>
  );
}
