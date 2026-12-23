// Can I Run It? — GPU / model / quant data and the fit maths.
//
// Every hardware figure is a published vendor spec (NVIDIA / AMD product
// pages, Apple chip specs). Model parameter counts and KV-cache geometry
// (layers × KV heads × head dim) come from the model cards / config files on
// Hugging Face; rows whose KV geometry follows a family-standard config rather
// than a published config are marked `approx`. Tokens/sec is a bandwidth
// model estimate, NOT a benchmark — see tokensPerSec().

export interface Gpu {
  id: string;
  /** Clean URL slug for deep links (?gpu=rtx4060). */
  slug: string;
  name: string;
  vendor: "NVIDIA" | "AMD" | "Apple";
  /** Total memory in GB (VRAM, or unified memory for Apple). */
  memoryGB: number;
  /** Memory bandwidth in GB/s. */
  bandwidthGBs: number;
  /** Apple unified memory: only a share is usable for the model. */
  unified?: boolean;
}

export interface AiModel {
  id: string;
  /** Clean URL slug for deep links (?model=llama31-8b). */
  slug: string;
  name: string;
  /** Total parameters, billions. Weights always use this. */
  paramsB: number;
  /** Active parameters per token, billions (MoE only). Speed uses this. */
  activeParamsB?: number;
  layers: number;
  kvHeads: number;
  headDim: number;
  /** Overrides the standard KV formula (e.g. DeepSeek MLA latent cache). */
  kvBytesPerToken?: number;
  moe?: boolean;
  approx?: boolean;
  note?: string;
}

export interface Quant {
  id: string;
  name: string;
  /** Effective bytes per weight, incl. scales/metadata overhead (GGUF). */
  bytesPerWeight: number;
  blurb: string;
}

/** Share of Apple unified memory treated as usable for the model. */
export const UNIFIED_USABLE_SHARE = 0.75;
/** Runtime overhead: this fraction of the weights... */
export const OVERHEAD_WEIGHT_FRACTION = 0.12;
/** ...plus this fixed allowance (activations, buffers, runtime), GB. */
export const OVERHEAD_FIXED_GB = 0.6;
/** Share of peak bandwidth assumed achievable in single-user decoding. */
export const BANDWIDTH_EFFICIENCY = 0.72;

export const GPUS: Gpu[] = [
  // NVIDIA — vendor spec pages (VRAM, bandwidth GB/s)
  { id: "rtx-5090", slug: "rtx5090", name: "RTX 5090", vendor: "NVIDIA", memoryGB: 32, bandwidthGBs: 1792 },
  { id: "rtx-5080", slug: "rtx5080", name: "RTX 5080", vendor: "NVIDIA", memoryGB: 16, bandwidthGBs: 960 },
  { id: "rtx-5070-ti", slug: "rtx5070ti", name: "RTX 5070 Ti", vendor: "NVIDIA", memoryGB: 16, bandwidthGBs: 896 },
  { id: "rtx-5070", slug: "rtx5070", name: "RTX 5070", vendor: "NVIDIA", memoryGB: 12, bandwidthGBs: 672 },
  { id: "rtx-4090", slug: "rtx4090", name: "RTX 4090", vendor: "NVIDIA", memoryGB: 24, bandwidthGBs: 1008 },
  { id: "rtx-4080", slug: "rtx4080", name: "RTX 4080", vendor: "NVIDIA", memoryGB: 16, bandwidthGBs: 717 },
  { id: "rtx-4070-ti", slug: "rtx4070ti", name: "RTX 4070 Ti", vendor: "NVIDIA", memoryGB: 12, bandwidthGBs: 504 },
  { id: "rtx-4070", slug: "rtx4070", name: "RTX 4070", vendor: "NVIDIA", memoryGB: 12, bandwidthGBs: 504 },
  { id: "rtx-4060-ti-16", slug: "rtx4060ti16", name: "RTX 4060 Ti 16GB", vendor: "NVIDIA", memoryGB: 16, bandwidthGBs: 288 },
  { id: "rtx-4060", slug: "rtx4060", name: "RTX 4060", vendor: "NVIDIA", memoryGB: 8, bandwidthGBs: 272 },
  { id: "rtx-3090", slug: "rtx3090", name: "RTX 3090", vendor: "NVIDIA", memoryGB: 24, bandwidthGBs: 936 },
  { id: "rtx-3080", slug: "rtx3080", name: "RTX 3080 10GB", vendor: "NVIDIA", memoryGB: 10, bandwidthGBs: 760 },
  { id: "rtx-3060-12", slug: "rtx306012", name: "RTX 3060 12GB", vendor: "NVIDIA", memoryGB: 12, bandwidthGBs: 360 },
  // AMD — vendor spec pages
  { id: "rx-7900-xtx", slug: "rx7900xtx", name: "RX 7900 XTX", vendor: "AMD", memoryGB: 24, bandwidthGBs: 960 },
  { id: "rx-7900-xt", slug: "rx7900xt", name: "RX 7900 XT", vendor: "AMD", memoryGB: 20, bandwidthGBs: 800 },
  { id: "rx-7800-xt", slug: "rx7800xt", name: "RX 7800 XT", vendor: "AMD", memoryGB: 16, bandwidthGBs: 624 },
  // Apple silicon — unified memory (bandwidth per Apple chip specs)
  { id: "m1-16", slug: "m116", name: "Apple M1", vendor: "Apple", memoryGB: 16, bandwidthGBs: 68, unified: true },
  { id: "m2-16", slug: "m216", name: "Apple M2", vendor: "Apple", memoryGB: 16, bandwidthGBs: 100, unified: true },
  { id: "m2-24", slug: "m224", name: "Apple M2", vendor: "Apple", memoryGB: 24, bandwidthGBs: 100, unified: true },
  { id: "m3-24", slug: "m324", name: "Apple M3", vendor: "Apple", memoryGB: 24, bandwidthGBs: 100, unified: true },
  { id: "m3-pro-36", slug: "m3pro36", name: "Apple M3 Pro", vendor: "Apple", memoryGB: 36, bandwidthGBs: 150, unified: true },
  { id: "m3-max-96", slug: "m3max96", name: "Apple M3 Max", vendor: "Apple", memoryGB: 96, bandwidthGBs: 400, unified: true },
  { id: "m4-32", slug: "m432", name: "Apple M4", vendor: "Apple", memoryGB: 32, bandwidthGBs: 120, unified: true },
  { id: "m4-pro-64", slug: "m4pro64", name: "Apple M4 Pro", vendor: "Apple", memoryGB: 64, bandwidthGBs: 273, unified: true },
  { id: "m4-max-128", slug: "m4max128", name: "Apple M4 Max", vendor: "Apple", memoryGB: 128, bandwidthGBs: 546, unified: true },
];

export const MODELS: AiModel[] = [
  { id: "llama-3.1-8b", slug: "llama31-8b", name: "Llama 3.1 8B", paramsB: 8.03, layers: 32, kvHeads: 8, headDim: 128 },
  { id: "llama-3.3-70b", slug: "llama33-70b", name: "Llama 3.3 70B", paramsB: 70.6, layers: 80, kvHeads: 8, headDim: 128 },
  { id: "qwen2.5-7b", slug: "qwen25-7b", name: "Qwen2.5 7B", paramsB: 7.6, layers: 28, kvHeads: 4, headDim: 128 },
  { id: "qwen2.5-14b", slug: "qwen25-14b", name: "Qwen2.5 14B", paramsB: 14.7, layers: 48, kvHeads: 8, headDim: 128 },
  { id: "qwen2.5-32b", slug: "qwen25-32b", name: "Qwen2.5 32B", paramsB: 32.5, layers: 64, kvHeads: 8, headDim: 128 },
  { id: "qwen2.5-72b", slug: "qwen25-72b", name: "Qwen2.5 72B", paramsB: 72.7, layers: 80, kvHeads: 8, headDim: 128 },
  {
    id: "qwen3-30b-a3b", slug: "qwen3-30b-a3b",
    name: "Qwen3 30B-A3B (MoE)",
    paramsB: 30.5,
    activeParamsB: 3.3,
    layers: 48,
    kvHeads: 4,
    headDim: 128,
    moe: true,
    note: "MoE: weights use all 30.5B parameters; speed uses the ~3.3B active per token.",
  },
  {
    id: "deepseek-v3", slug: "deepseek-v3-671b",
    name: "DeepSeek V3 / R1 671B (MoE)",
    paramsB: 671,
    activeParamsB: 37,
    layers: 61,
    kvHeads: 0,
    headDim: 0,
    // MLA stores one compressed latent per layer per token:
    // 61 layers × 576 elements × 2 bytes ≈ 70,272 B/token.
    kvBytesPerToken: 70272,
    moe: true,
    approx: true,
    note: "MoE + MLA: weights use all 671B; speed uses 37B active. KV cache is DeepSeek's compressed latent (MLA), not standard per-head KV.",
  },
  {
    id: "deepseek-distill-32b", slug: "deepseek-distill-32b",
    name: "DeepSeek-R1-Distill-Qwen 32B",
    paramsB: 32.8,
    layers: 64,
    kvHeads: 8,
    headDim: 128,
    approx: true,
  },
  {
    id: "gemma-3-27b", slug: "gemma3-27b",
    name: "Gemma 3 27B",
    paramsB: 27.4,
    layers: 62,
    kvHeads: 16,
    headDim: 128,
    approx: true,
    note: "KV figure is the full-attention upper bound; Gemma 3's sliding-window layers cache less in practice.",
  },
  {
    id: "mistral-small-24b", slug: "mistral-small-24b",
    name: "Mistral Small 24B",
    paramsB: 24,
    layers: 40,
    kvHeads: 8,
    headDim: 128,
    approx: true,
  },
  { id: "phi-4-14b", slug: "phi4-14b", name: "Phi-4 14B", paramsB: 14.7, layers: 40, kvHeads: 10, headDim: 128, approx: true },
  {
    id: "gpt-oss-20b", slug: "gptoss-20b",
    name: "gpt-oss 20b (MoE)",
    paramsB: 21,
    activeParamsB: 3.6,
    layers: 24,
    kvHeads: 8,
    headDim: 64,
    moe: true,
    note: "MoE: weights use all 21B parameters; speed uses the ~3.6B active per token.",
  },
  {
    id: "gpt-oss-120b", slug: "gptoss-120b",
    name: "gpt-oss 120b (MoE)",
    paramsB: 117,
    activeParamsB: 5.1,
    layers: 36,
    kvHeads: 8,
    headDim: 64,
    moe: true,
    note: "MoE: weights use all 117B parameters; speed uses the ~5.1B active per token.",
  },
];

export const QUANTS: Quant[] = [
  { id: "fp16", name: "FP16", bytesPerWeight: 2.0, blurb: "Unquantised — the reference quality." },
  { id: "q8", name: "Q8_0", bytesPerWeight: 1.05, blurb: "Near-lossless 8-bit." },
  { id: "q6k", name: "Q6_K", bytesPerWeight: 0.8, blurb: "High-quality 6-bit." },
  { id: "q4km", name: "Q4_K_M", bytesPerWeight: 0.58, blurb: "The usual sweet spot — 4-bit, medium mix." },
  { id: "q3km", name: "Q3_K_M", bytesPerWeight: 0.45, blurb: "Aggressive 3-bit — fits more, costs quality." },
];

export const CONTEXTS = [
  { label: "4K", slug: "4k", tokens: 4096 },
  { label: "8K", slug: "8k", tokens: 8192 },
  { label: "32K", slug: "32k", tokens: 32768 },
  { label: "128K", slug: "128k", tokens: 131072 },
] as const;

/** Memory actually available to the model, GB. */
export function usableGB(gpu: { memoryGB: number; unified?: boolean }): number {
  return gpu.unified ? gpu.memoryGB * UNIFIED_USABLE_SHARE : gpu.memoryGB;
}

/** Model weights on disk / in memory, GB. Always total parameters. */
export function weightsGB(model: AiModel, quant: Quant): number {
  return model.paramsB * quant.bytesPerWeight;
}

/** KV cache bytes per token of context (FP16 KV). */
export function kvBytesPerToken(model: AiModel): number {
  if (model.kvBytesPerToken) return model.kvBytesPerToken;
  return 2 * model.layers * model.kvHeads * model.headDim * 2;
}

/** KV cache size, GB, at a given context length. */
export function kvGB(model: AiModel, contextTokens: number): number {
  return (kvBytesPerToken(model) * contextTokens) / 1e9;
}

/** Runtime overhead allowance, GB. */
export function overheadGB(weights: number): number {
  return weights * OVERHEAD_WEIGHT_FRACTION + OVERHEAD_FIXED_GB;
}

export interface FitResult {
  weights: number;
  kv: number;
  overhead: number;
  total: number;
  usable: number;
  headroom: number;
  verdict: "fits" | "tight" | "no";
}

export function fitFor(
  model: AiModel,
  quant: Quant,
  contextTokens: number,
  gpu: { memoryGB: number; unified?: boolean },
): FitResult {
  const weights = weightsGB(model, quant);
  const kv = kvGB(model, contextTokens);
  const overhead = overheadGB(weights);
  const total = weights + kv + overhead;
  const usable = usableGB(gpu);
  const headroom = usable - total;
  const verdict: FitResult["verdict"] =
    total > usable ? "no" : headroom <= usable * 0.1 ? "tight" : "fits";
  return { weights, kv, overhead, total, usable, headroom, verdict };
}

/**
 * Estimated decode speed, tokens/sec. Single-user decoding is bandwidth
 * bound: every token reads the active weights once, so
 * tok/s ≈ (bandwidth × efficiency) ÷ active weight bytes.
 * This is an estimate from the bandwidth model, not a benchmark.
 */
export function tokensPerSec(model: AiModel, quant: Quant, bandwidthGBs: number): number {
  const activeParams = model.activeParamsB ?? model.paramsB;
  const bytesPerToken = activeParams * quant.bytesPerWeight;
  return (bandwidthGBs * BANDWIDTH_EFFICIENCY) / bytesPerToken;
}

/** Largest context (tokens) that fits at this quant on this GPU. 0 if the weights alone don't fit. */
export function maxContextTokens(
  model: AiModel,
  quant: Quant,
  gpu: { memoryGB: number; unified?: boolean },
): number {
  const weights = weightsGB(model, quant);
  const fixed = weights + overheadGB(weights);
  const room = usableGB(gpu) - fixed;
  if (room <= 0) return 0;
  return Math.floor((room * 1e9) / kvBytesPerToken(model));
}

/** Deep-link lookups (Stage 2 Phase A). Unknown slugs return undefined. */
export function gpuBySlug(slug: string | null | undefined): Gpu | undefined {
  if (!slug) return undefined;
  return GPUS.find((g) => g.slug === slug);
}

export function modelBySlug(slug: string | null | undefined): AiModel | undefined {
  if (!slug) return undefined;
  return MODELS.find((m) => m.slug === slug);
}

export function quantBySlug(slug: string | null | undefined): Quant | undefined {
  if (!slug) return undefined;
  return QUANTS.find((q) => q.id === slug);
}

export function contextBySlug(slug: string | null | undefined): (typeof CONTEXTS)[number] | undefined {
  if (!slug) return undefined;
  return CONTEXTS.find((c) => c.slug === slug);
}
