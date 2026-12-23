import { MODEL_IDS, type ModelId, type Point } from "@rft/trend-math";
import { getDataset, pointsToText } from "./datasets";
import type { ViewState } from "./state";

/** Compact, versioned share payload (DESIGN §11). */
interface SharePayload {
  v: 1;
  d?: string;
  p?: [number, number][];
  m: ModelId;
  h: number;
  l: 0 | 1;
  b: 0 | 1;
  a: 0 | 1;
}

function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeState(state: ViewState): string {
  const payload: SharePayload = {
    v: 1,
    m: state.model,
    h: state.horizonOffset,
    l: state.logScale ? 1 : 0,
    b: state.showBand ? 1 : 0,
    a: state.compareAll ? 1 : 0,
  };
  if (state.datasetId && getDataset(state.datasetId)) payload.d = state.datasetId;
  else payload.p = state.points.map((pt) => [pt.x, pt.y]);
  return toBase64Url(JSON.stringify(payload));
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Decode a URL hash into a view state; returns null for anything invalid. */
export function decodeState(hash: string): Omit<ViewState, "revision"> | null {
  const raw = hash.replace(/^#/, "").trim();
  if (!raw || raw.length > 200_000) return null;
  try {
    const obj = JSON.parse(fromBase64Url(raw)) as Partial<SharePayload>;
    if (!obj || obj.v !== 1) return null;
    const model = MODEL_IDS.includes(obj.m as ModelId) ? (obj.m as ModelId) : "exponential";
    const horizonOffset = isNum(obj.h) && obj.h > 0 ? obj.h : 10;
    let points: Point[];
    let datasetId: string | null = null;
    const ds = typeof obj.d === "string" ? getDataset(obj.d) : undefined;
    if (ds) {
      points = ds.points;
      datasetId = ds.id;
    } else if (Array.isArray(obj.p)) {
      points = obj.p
        .filter((pair): pair is [number, number] => Array.isArray(pair) && isNum(pair[0]) && isNum(pair[1]))
        .slice(0, 5000)
        .map(([x, y]) => ({ x, y }))
        .sort((a, b) => a.x - b.x);
      if (points.length < 3) return null;
    } else return null;
    return {
      datasetId,
      points,
      text: pointsToText(points),
      model,
      horizonOffset,
      logScale: obj.l === 1,
      showBand: obj.b !== 0,
      compareAll: obj.a === 1,
    };
  } catch {
    return null;
  }
}
