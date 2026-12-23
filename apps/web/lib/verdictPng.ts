import type { FitResult } from "./can-i-run-it";

/**
 * "Copy Snapshot" for Can I Run It? — renders a clean 1200×630 dark-terminal
 * verdict card to canvas, entirely in the browser (Stage 2 Phase A).
 */

export interface VerdictCardInput {
  gpuName: string;
  gpuSpec: string;
  modelName: string;
  quantName: string;
  ctxLabel: string;
  fit: FitResult;
  tps: number;
  maxCtxText: string;
}

const W = 1200;
const H = 630;
const C = {
  canvas: "#07090F",
  surface: "#0D111C",
  elevated: "#141A29",
  border: "#1E273B",
  borderActive: "#2E3B59",
  text: "#F1F5F9",
  text2: "#8B9BB4",
  muted: "#52607A",
  brand: "#00E5FF",
  weights: "#00E5FF",
  kv: "#FF2E97",
  overhead: "#52607A",
};

const VERDICT = {
  fits: { label: "FITS", color: "#00FF94", rgb: "0, 255, 148" },
  tight: { label: "TIGHT", color: "#FFB800", rgb: "255, 184, 0" },
  no: { label: "WON'T FIT", color: "#FF3B5C", rgb: "255, 59, 92" },
} as const;

function fontVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtGB(x: number): string {
  if (x >= 100) return x.toFixed(0);
  if (x >= 10) return x.toFixed(1);
  return x.toFixed(2);
}

export async function renderVerdictPng(input: VerdictCardInput): Promise<Blob> {
  if (document.fonts?.ready) await document.fonts.ready;
  const display = fontVar("--font-space-grotesk", "system-ui, sans-serif");
  const ui = fontVar("--font-inter", "system-ui, sans-serif");
  const mono = fontVar("--font-jetbrains-mono", "ui-monospace, Menlo, monospace");
  const v = VERDICT[input.fit.verdict];
  const { fit } = input;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");

  ctx.fillStyle = C.canvas;
  ctx.fillRect(0, 0, W, H);

  // Panel
  roundRect(ctx, 28, 28, W - 56, H - 56, 10);
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Brand row
  ctx.save();
  ctx.translate(64, 62);
  ctx.shadowColor = "rgba(0,229,255,0.7)";
  ctx.shadowBlur = 8;
  ctx.strokeStyle = C.brand;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(1, 19);
  ctx.lineTo(8, 12);
  ctx.lineTo(13, 15);
  ctx.lineTo(23, 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(17, 3);
  ctx.lineTo(23, 3);
  ctx.lineTo(23, 9);
  ctx.stroke();
  ctx.restore();
  ctx.textBaseline = "middle";
  ctx.fillStyle = C.text;
  ctx.font = `700 19px ${display}`;
  ctx.fillText("REVEAL FUTURE TODAY", 100, 74);
  ctx.textAlign = "right";
  ctx.font = `500 15px ${mono}`;
  ctx.fillStyle = C.text2;
  ctx.fillText("CAN I RUN IT?", W - 64, 74);
  ctx.textAlign = "left";

  // Verdict word
  ctx.save();
  ctx.shadowColor = `rgba(${v.rgb}, 0.45)`;
  ctx.shadowBlur = 24;
  ctx.fillStyle = v.color;
  ctx.font = `700 92px ${display}`;
  ctx.fillText(v.label, 62, 168);
  ctx.restore();

  // Combo line
  ctx.font = `500 24px ${ui}`;
  ctx.fillStyle = C.text;
  ctx.fillText(
    `${input.gpuName} · ${input.modelName} · ${input.quantName} · ${input.ctxLabel} context`,
    64,
    238,
  );
  ctx.font = `400 16px ${ui}`;
  ctx.fillStyle = C.text2;
  ctx.fillText(input.gpuSpec, 64, 268);

  // Big number
  ctx.font = `700 54px ${mono}`;
  ctx.fillStyle = C.text;
  const totalText = `${fmtGB(fit.total)} GB`;
  ctx.fillText(totalText, 64, 336);
  const totalW = ctx.measureText(totalText).width;
  ctx.font = `400 22px ${ui}`;
  ctx.fillStyle = C.text2;
  ctx.fillText(`of ${fmtGB(fit.usable)} GB usable`, 64 + totalW + 16, 344);

  // Stacked bar
  const barX = 64;
  const barY = 386;
  const barW = W - 128;
  const barH = 26;
  roundRect(ctx, barX, barY, barW, barH, 13);
  ctx.fillStyle = C.elevated;
  ctx.fill();
  const seg = (gb: number, color: string, offsetGb: number) => {
    const w = Math.max(0, Math.min(barW, (gb / fit.usable) * barW));
    if (w <= 0) return;
    ctx.save();
    roundRect(ctx, barX, barY, barW, barH, 13);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(barX + (offsetGb / fit.usable) * barW, barY, w, barH);
    ctx.restore();
  };
  seg(fit.weights, C.weights, 0);
  seg(fit.kv, C.kv, fit.weights);
  seg(fit.overhead, C.overhead, fit.weights + fit.kv);

  // Legend
  ctx.font = `500 16px ${mono}`;
  const legend: [string, string][] = [
    [C.weights, `Weights ${fmtGB(fit.weights)} GB`],
    [C.kv, `KV cache ${fmtGB(fit.kv)} GB`],
    [C.overhead, `Overhead ${fmtGB(fit.overhead)} GB`],
  ];
  let lx = barX;
  const ly = barY + barH + 30;
  for (const [color, text] of legend) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx + 6, ly, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.text2;
    ctx.fillText(text, lx + 20, ly + 1);
    lx += ctx.measureText(text).width + 64;
  }

  // Right stats
  const stats: [string, string][] = [
    ["EST. SPEED", `~${Math.round(input.tps)} tok/s`],
    ["MAX CONTEXT", input.maxCtxText],
    ["HEADROOM", `${fit.headroom >= 0 ? "" : "−"}${fmtGB(Math.abs(fit.headroom))} GB`],
  ];
  ctx.textAlign = "right";
  stats.forEach(([label, value], i) => {
    const y = 322 + i * 52;
    ctx.font = `500 13px ${mono}`;
    ctx.fillStyle = C.muted;
    ctx.fillText(label, W - 264, y);
    ctx.font = `700 26px ${mono}`;
    ctx.fillStyle = C.text;
    ctx.fillText(value, W - 64, y);
  });
  ctx.textAlign = "left";

  // Footer
  ctx.font = `600 16px ${mono}`;
  ctx.fillStyle = C.brand;
  ctx.fillText("revealFutureToday.com/can-i-run-it", 64, H - 62);
  ctx.textAlign = "right";
  ctx.font = `400 14px ${ui}`;
  ctx.fillStyle = C.muted;
  ctx.fillText("Bandwidth-model estimate — not a benchmark", W - 64, H - 62);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encoding failed"))), "image/png"),
  );
}

/** Copy the verdict card to the clipboard where supported; download otherwise. */
export async function copyOrDownloadVerdictPng(
  input: VerdictCardInput,
): Promise<"copied" | "downloaded"> {
  const blob = await renderVerdictPng(input);
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return "copied";
    }
    throw new Error("Clipboard image unsupported");
  } catch {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "can-i-run-it-verdict.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return "downloaded";
  }
}
