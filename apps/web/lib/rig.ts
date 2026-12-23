import { GPUS } from "./can-i-run-it";

/**
 * "My rig" — the visitor's saved GPU for Can I Run It?, stored in
 * localStorage under the rft- prefix. Nothing else is personalised.
 */
export interface Rig {
  /** Preset GPU id from GPUS, or "custom". */
  gpuId: string;
  /** Only for gpuId === "custom". */
  customMemoryGB?: number;
  customBandwidthGBs?: number;
  customUnified?: boolean;
}

const KEY = "rft-rig";

export function loadRig(): Rig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as Partial<Rig>;
    if (!obj || typeof obj.gpuId !== "string") return null;
    if (obj.gpuId === "custom") {
      const mem = Number(obj.customMemoryGB);
      const bw = Number(obj.customBandwidthGBs);
      if (!Number.isFinite(mem) || mem <= 0 || !Number.isFinite(bw) || bw <= 0) return null;
      return {
        gpuId: "custom",
        customMemoryGB: mem,
        customBandwidthGBs: bw,
        customUnified: obj.customUnified === true,
      };
    }
    if (!GPUS.some((g) => g.id === obj.gpuId)) return null;
    return { gpuId: obj.gpuId };
  } catch {
    return null;
  }
}

export function saveRig(rig: Rig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(rig));
  } catch {
    /* storage unavailable — the rig simply won't persist */
  }
}

export function clearRig(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
