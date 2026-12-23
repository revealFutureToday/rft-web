import { GPUS, MODELS, QUANTS, fitFor, tokensPerSec, type AiModel, type Gpu } from "./can-i-run-it";

/**
 * Free-text hardware parsing for the command palette (Stage 4 Phase C).
 * Understands strings like "4090 qwen 32b" or "4060 llama 8b": a GPU alias
 * plus a model alias, resolved against the shared calculator data. The
 * verdict uses the real shared maths at the default quant (Q4_K_M) and
 * context (8K) — the same defaults the calculator opens with.
 */

const GPU_ALIASES: { re: RegExp; id: string }[] = [
  { re: /rtx\s?5090|\b5090\b/, id: "rtx-5090" },
  { re: /rtx\s?5080|\b5080\b/, id: "rtx-5080" },
  { re: /rtx\s?5070\s?ti|\b5070\s?ti\b/, id: "rtx-5070-ti" },
  { re: /rtx\s?5070|\b5070\b/, id: "rtx-5070" },
  { re: /rtx\s?4090|\b4090\b/, id: "rtx-4090" },
  { re: /rtx\s?4080|\b4080\b/, id: "rtx-4080" },
  { re: /rtx\s?4070\s?ti|\b4070\s?ti\b/, id: "rtx-4070-ti" },
  { re: /rtx\s?4070|\b4070\b/, id: "rtx-4070" },
  { re: /rtx\s?4060\s?ti|\b4060\s?ti\b/, id: "rtx-4060-ti-16" },
  { re: /rtx\s?4060|\b4060\b/, id: "rtx-4060" },
  { re: /rtx\s?3090|\b3090\b/, id: "rtx-3090" },
  { re: /rtx\s?3080|\b3080\b/, id: "rtx-3080" },
  { re: /rtx\s?3060|\b3060\b/, id: "rtx-3060-12" },
  { re: /7900\s?xtx/, id: "rx-7900-xtx" },
  { re: /7900\s?xt/, id: "rx-7900-xt" },
  { re: /7800\s?xt/, id: "rx-7800-xt" },
  { re: /m4\s?max/, id: "m4-max-128" },
  { re: /m4\s?pro/, id: "m4-pro-64" },
  { re: /\bm4\b/, id: "m4-32" },
  { re: /m3\s?max/, id: "m3-max-96" },
  { re: /m3\s?pro/, id: "m3-pro-36" },
  { re: /\bm3\b/, id: "m3-24" },
  { re: /\bm2\b/, id: "m2-16" },
  { re: /\bm1\b/, id: "m1-16" },
];

const MODEL_ALIASES: { re: RegExp; id: string }[] = [
  { re: /llama[^0-9a-z]*70b/, id: "llama-3.3-70b" },
  { re: /llama/, id: "llama-3.1-8b" },
  { re: /qwen\s?3[^0-9a-z]*30b|qwen[^0-9a-z]*30b/, id: "qwen3-30b-a3b" },
  { re: /qwen[^0-9a-z]*72b/, id: "qwen2.5-72b" },
  { re: /qwen[^0-9a-z]*32b/, id: "qwen2.5-32b" },
  { re: /qwen[^0-9a-z]*14b/, id: "qwen2.5-14b" },
  { re: /qwen[^0-9a-z]*7b/, id: "qwen2.5-7b" },
  { re: /qwen/, id: "qwen2.5-32b" },
  { re: /deepseek[^0-9a-z]*(671b|v3)/, id: "deepseek-v3" },
  { re: /deepseek/, id: "deepseek-distill-32b" },
  { re: /mistral/, id: "mistral-small-24b" },
  { re: /gemma/, id: "gemma-3-27b" },
  { re: /phi/, id: "phi-4-14b" },
  { re: /gpt[-\s]?oss[^0-9a-z]*20b/, id: "gpt-oss-20b" },
  { re: /gpt[-\s]?oss/, id: "gpt-oss-120b" },
];

export interface HardwareMatch {
  gpu: Gpu;
  model: AiModel;
  verdict: "fits" | "tight" | "no";
  totalGB: number;
  usableGB: number;
  tps: number;
  /** Deep link to the calculator with this combo preselected. */
  href: string;
}

export function parseHardwareQuery(raw: string): HardwareMatch | null {
  const q = raw.toLowerCase();
  const gpuId = GPU_ALIASES.find((a) => a.re.test(q))?.id;
  const modelId = MODEL_ALIASES.find((a) => a.re.test(q))?.id;
  if (!gpuId || !modelId) return null;
  const gpu = GPUS.find((g) => g.id === gpuId);
  const model = MODELS.find((m) => m.id === modelId);
  if (!gpu || !model) return null;
  const quant = QUANTS.find((x) => x.id === "q4km") ?? QUANTS[3];
  const fit = fitFor(model, quant, 8192, gpu);
  const tps = tokensPerSec(model, quant, gpu.bandwidthGBs);
  return {
    gpu,
    model,
    verdict: fit.verdict,
    totalGB: fit.total,
    usableGB: fit.usable,
    tps,
    href: `/can-i-run-it?gpu=${gpu.slug}&model=${model.slug}&quant=q4km&ctx=8k`,
  };
}
