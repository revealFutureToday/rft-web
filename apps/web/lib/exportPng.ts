import type { Fit, ModelId, Point } from "@rft/trend-math";
import { bandPath, buildChartModel, MODEL_META, pathFrom } from "@rft/ui";
import type { Kpis } from "./derive";

export interface PngInput {
  title: string;
  subtitle: string;
  points: readonly Point[];
  fits: Partial<Record<ModelId, Fit>>;
  model: ModelId;
  targetX: number;
  showBand: boolean;
  logScale: boolean;
  compareAll: boolean;
  kpis: Kpis;
}

const W = 1600;
const H = 900;
const C = {
  canvas: "#07090F",
  surface: "#0D111C",
  elevated: "#141A29",
  border: "#1E273B",
  borderActive: "#2E3B59",
  grid: "#161E31",
  text: "#F1F5F9",
  text2: "#8B9BB4",
  muted: "#52607A",
  warn: "#FF6B00",
  brand: "#00E5FF",
};

// Monochrome logo watermark for the export's footer band: the brand mark
// with every fill recoloured to the muted slate (#8B9BB4), so it signs the
// card without fighting the coloured curves.
const LOGO_MONO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none" role="img" aria-label="Reveal Future Today">
  <path fill="#8B9BB4" d="M 6.5 6 A 0.5 0.5 0 0 1 7 6.5 V 7.7 A 0.5 0.5 0 0 1 6.5 8.2 H 4.2 V 23.8 H 6.5 A 0.5 0.5 0 0 1 7 24.3 V 25.5 A 0.5 0.5 0 0 1 6.5 26 H 3 A 1 1 0 0 1 2 25 V 7 A 1 1 0 0 1 3 6 Z" />
  <path fill="#8B9BB4" d="M 25.5 6 H 29 A 1 1 0 0 1 30 7 V 25 A 1 1 0 0 1 29 26 H 25.5 A 0.5 0.5 0 0 1 25 25.5 V 24.3 A 0.5 0.5 0 0 1 25.5 23.8 H 27.8 V 8.2 H 25.5 A 0.5 0.5 0 0 1 25 7.7 V 6.5 A 0.5 0.5 0 0 1 25.5 6 Z" />
  <rect x="8.6" y="16" width="3.6" height="8" rx="0.8" fill="#8B9BB4" />
  <rect x="14.2" y="12" width="3.6" height="12" rx="0.8" fill="#8B9BB4" />
  <rect x="19.8" y="4" width="3.6" height="20" rx="0.8" fill="#8B9BB4" />
</svg>`;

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

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 1.5);
  ctx.lineTo(x + w - 8, y + 1.5);
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.stroke();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

/** Render the 1600×900 share card (DESIGN §11) and return it as a PNG blob. */
export async function renderPng(input: PngInput): Promise<Blob> {
  if (document.fonts?.ready) await document.fonts.ready;
  const display = fontVar("--font-space-grotesk", "system-ui, sans-serif");
  const ui = fontVar("--font-inter", "system-ui, sans-serif");
  const mono = fontVar("--font-jetbrains-mono", "ui-monospace, Menlo, monospace");
  const meta = MODEL_META[input.model];
  // Loaded defensively: a failed decode must never break the export.
  const logoImg = await new Promise<HTMLImageElement | null>((resolve) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => resolve(null);
    i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LOGO_MONO_SVG)}`;
  });
  const neon = meta.hex;
  const neonA = (a: number) => `rgba(${meta.rgb}, ${a})`;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");

  ctx.fillStyle = C.canvas;
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.save();
  ctx.translate(48, 40);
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
  ctx.font = `700 20px ${display}`;
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = "1.2px";
  ctx.fillText("REVEAL FUTURE TODAY", 84, 52);
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
  ctx.font = `400 15px ${mono}`;
  ctx.fillStyle = C.text2;
  ctx.textAlign = "right";
  ctx.fillText("the future, shown in numbers", W - 48, 52);
  ctx.textAlign = "left";

  // Title
  ctx.font = `700 34px ${display}`;
  ctx.fillStyle = C.text;
  ctx.fillText(fitText(ctx, input.title, W - 96), 48, 108);
  ctx.font = `500 16px ${ui}`;
  ctx.fillStyle = C.text2;
  ctx.fillText(fitText(ctx, input.subtitle, W - 96), 48, 142);

  // KPI strip
  const kTop = 170;
  const kH = 112;
  const gap = 16;
  const kW = (W - 96 - gap * 3) / 4;
  const k = input.kpis;
  const cards: { label: string; value: string; sub: string; mono?: boolean }[] = [
    { label: "PROJECTED VALUE", value: k.projected.text, sub: `${k.projected.pctText} vs last actual` },
    { label: k.doubling.label.toUpperCase(), value: k.doubling.value, sub: k.doubling.sub },
    { label: "FIT QUALITY (R²)", value: k.r2.text, sub: "" },
    { label: "FITTED EQUATION", value: k.equation, sub: "", mono: true },
  ];
  cards.forEach((c, i) => {
    const x = 48 + i * (kW + gap);
    panel(ctx, x, kTop, kW, kH);
    ctx.font = `600 12px ${ui}`;
    ctx.fillStyle = C.text2;
    ctx.fillText(c.label, x + 18, kTop + 24);
    ctx.fillStyle = C.text;
    ctx.font = i === 3 ? `500 15px ${mono}` : `700 32px ${mono}`;
    ctx.fillText(fitText(ctx, c.value, kW - 36), x + 18, kTop + (i === 3 ? 58 : 62));
    if (i === 2) {
      const segW = (Math.min(220, kW - 36) - 9 * 4) / 10;
      const on = Math.round(Math.max(0, Math.min(1, k.r2.value)) * 10);
      for (let s = 0; s < 10; s++) {
        ctx.fillStyle = s < on ? neon : C.border;
        roundRect(ctx, x + 18 + s * (segW + 4), kTop + 88, segW, 7, 2);
        ctx.fill();
      }
    } else if (c.sub) {
      ctx.font = `500 14px ${ui}`;
      ctx.fillStyle = i === 0 ? neon : C.text2;
      ctx.fillText(fitText(ctx, c.sub, kW - 36), x + 18, kTop + 92);
    }
  });

  // Chart panel
  const cx = 48;
  const cy = kTop + kH + 20;
  const cw = W - 96;
  const ch = H - cy - 64;
  panel(ctx, cx, cy, cw, ch);
  ctx.strokeStyle = neonA(0.6);
  roundRect(ctx, cx, cy, cw, ch, 8);
  ctx.stroke();

  const m = buildChartModel({
    points: input.points,
    fits: input.fits,
    activeModel: input.model,
    targetX: input.targetX,
    showBand: input.showBand,
    logScale: input.logScale,
    compareAll: input.compareAll,
    width: cw - 24,
    height: ch - 24,
    padding: { left: 84, right: 28, top: 26, bottom: 40 },
  });
  ctx.save();
  ctx.translate(cx + 12, cy + 12);
  const { plot } = m;

  // grid
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  for (const t of m.yTicks) {
    ctx.beginPath();
    ctx.moveTo(plot.x, Math.round(t.px) + 0.5);
    ctx.lineTo(plot.x + plot.w, Math.round(t.px) + 0.5);
    ctx.stroke();
  }
  for (const t of m.xTicks) {
    ctx.beginPath();
    ctx.moveTo(Math.round(t.px) + 0.5, plot.y);
    ctx.lineTo(Math.round(t.px) + 0.5, plot.y + plot.h);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.font = `400 14px ${mono}`;
  ctx.fillStyle = C.text2;
  ctx.textAlign = "right";
  for (const t of m.yTicks) ctx.fillText(t.label, plot.x - 10, t.px);
  ctx.textAlign = "center";
  for (const t of m.xTicks) ctx.fillText(t.label, t.px, plot.y + plot.h + 22);

  // last actual
  ctx.setLineDash([2, 3]);
  ctx.strokeStyle = C.borderActive;
  ctx.beginPath();
  ctx.moveTo(m.lastXpx + 0.5, plot.y - 6);
  ctx.lineTo(m.lastXpx + 0.5, plot.y + plot.h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = "right";
  ctx.font = `500 12px ${mono}`;
  ctx.fillStyle = C.muted;
  ctx.fillText("LAST ACTUAL", m.lastXpx - 8, plot.y + 6);

  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.x, plot.y - 8, plot.w + 8, plot.h + 16);
  ctx.clip();

  for (const o of m.others) {
    const om = MODEL_META[o.model];
    ctx.strokeStyle = `rgba(${om.rgb}, 0.25)`;
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D(pathFrom(o.hist)));
    ctx.setLineDash([5, 6]);
    ctx.stroke(new Path2D(pathFrom(o.proj)));
    ctx.setLineDash([]);
  }
  if (m.active) {
    if (m.active.band) {
      ctx.fillStyle = neonA(0.12);
      ctx.fill(new Path2D(bandPath(m.active.band.upper, m.active.band.lower)));
    }
    ctx.shadowColor = neonA(0.65);
    ctx.shadowBlur = 10;
    ctx.strokeStyle = neon;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(new Path2D(pathFrom(m.active.hist)));
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 2.6;
    ctx.stroke(new Path2D(pathFrom(m.active.proj)));
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // dots
  for (const d of m.dots) {
    ctx.beginPath();
    ctx.arc(d.px, d.py, 5, 0, Math.PI * 2);
    ctx.fillStyle = C.canvas;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
  }
  if (m.active) {
    const e = m.active.end;
    ctx.beginPath();
    ctx.arc(e.px, e.py, 12, 0, Math.PI * 2);
    ctx.strokeStyle = neonA(0.45);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.px, e.py, 6, 0, Math.PI * 2);
    ctx.shadowColor = neonA(0.9);
    ctx.shadowBlur = 10;
    ctx.fillStyle = neon;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // watermark
  ctx.globalAlpha = 0.35;
  ctx.font = `400 13px ${mono}`;
  ctx.fillStyle = C.muted;
  ctx.textAlign = "right";
  ctx.fillText("REVEAL FUTURE TODAY", plot.x + plot.w - 6, plot.y + plot.h - 12);
  ctx.globalAlpha = 1;
  ctx.restore();

  // Logo watermark — bottom-left corner of the footer band, clear of the
  // chart panel (which ends 64px above the canvas bottom).
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.drawImage(logoImg, 48, H - 46, 26, 26);
    ctx.restore();
  }

  // Footer attribution
  ctx.textAlign = "left";
  ctx.font = `500 14px ${ui}`;
  ctx.fillStyle = C.muted;
  ctx.fillText("REVEAL FUTURE TODAY · All math runs locally in your browser", 86, H - 32);
  ctx.textAlign = "right";
  ctx.fillStyle = C.text2;
  ctx.font = `400 14px ${mono}`;
  ctx.fillText(`${meta.label} fit · youtube.com/@revealfuturetoday`, W - 48, H - 32);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encoding failed"))), "image/png"),
  );
}
