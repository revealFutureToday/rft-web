import type { Metadata } from "next";
import { SiteNav } from "../../components/SiteNav";
import { SiteFooter } from "../../components/SiteFooter";
import { CanIRunIt } from "../../components/CanIRunIt";
import "./can-i-run-it.css";

export const metadata: Metadata = {
  title: "Can I Run It? — Local AI Hardware & Model Fit Calculator · Reveal Future Today",
  description:
    "Pick your GPU and an open-weight model: exact VRAM for the weights and KV cache at every quant, a fits / tight / won't-fit verdict, max context, and an estimated tokens/sec — all maths shown, all in your browser.",
  alternates: { canonical: "/can-i-run-it" },
  openGraph: {
    type: "website",
    siteName: "Reveal Future Today",
    url: "/can-i-run-it",
    title: "Can I Run It? — Local AI Hardware & Model Fit Calculator · Reveal Future Today",
    description:
      "Pick your GPU and an open-weight model: exact VRAM for the weights and KV cache at every quant, a fits / tight / won't-fit verdict, max context, and an estimated tokens/sec — all maths shown, all in your browser.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Can I Run It? — Local AI Hardware & Model Fit Calculator · Reveal Future Today",
    description:
      "Pick your GPU and an open-weight model: exact VRAM for the weights and KV cache at every quant, a fits / tight / won't-fit verdict, max context, and an estimated tokens/sec — all maths shown, all in your browser.",
  },
};

const WEBAPP_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Can I Run It? — Local AI Hardware & Model Fit Calculator",
  url: "https://www.revealFutureToday.com/can-i-run-it",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "All",
  browserRequirements: "Requires JavaScript",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function CanIRunItPage() {
  return (
    <div className="app">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBAPP_JSON_LD) }}
      />
      <SiteNav />
      <main className="guide cir-page">
        <p className="guide-kicker">LOCAL AI · VRAM CALCULATOR</p>
        <h1 className="guide-title">Can I Run It?</h1>
        <p className="guide-lede">
          Will that open-weight model actually fit on your GPU — and how fast will it run? Pick your
          hardware, a model, a quant and a context length. Every number below is computed in your browser
          from the published specs and the formulas on this page. Nothing is uploaded, nothing is
          downloaded.
        </p>

        <CanIRunIt />

        <section className="guide-sec">
          <h2>The maths, in the open</h2>
          <p>
            <strong>Weights.</strong> Total GB = parameters (billions) × bytes per weight. The bytes per
            weight are effective GGUF averages including quantisation scales and metadata: FP16 2.00,
            Q8_0 1.05, Q6_K 0.80, Q4_K_M 0.58, Q3_K_M 0.45. Mixture-of-experts models (Qwen3-A3B,
            DeepSeek, gpt-oss) must load <em>all</em> their parameters, so weights always use the total
            count.
          </p>
          <p>
            <strong>KV cache.</strong> GB = 2 (keys + values) × layers × KV heads × head dim × context
            tokens × 2 bytes (FP16 cache) ÷ 10⁹. This is why context length eats VRAM: a 70B at 128K
            context carries a bigger cache than an 8B&rsquo;s weights. DeepSeek V3/R1 instead uses MLA, a
            compressed latent cache (~70 KB per token), and is marked approx.
          </p>
          <p>
            <strong>Runtime overhead.</strong> Total = weights + KV cache + (12% of weights + 0.6 GB) for
            activations, compute buffers and the runtime itself. A verdict of TIGHT means the total fits
            with 10% or less of your usable memory to spare.
          </p>
          <p>
            <strong>Speed estimate.</strong> Single-user decoding is memory-bandwidth bound — each token
            reads the active weights once — so estimated tok/s = (bandwidth × 0.72 efficiency) ÷ active
            weight bytes. For MoE models the active parameter count is used, which is why they run far
            faster than their size suggests. Treat this as a bandwidth-model estimate, not a benchmark:
            real speed varies with the runtime (llama.cpp, Ollama, MLX, vLLM), batching and CPU offload.
          </p>
          <p>
            <strong>Apple silicon.</strong> Unified memory is shared with macOS and every other app, so
            for Apple devices this tool counts 75% of the total as usable for the model — the same
            practical ceiling local runners hit before the system starts swapping.
          </p>
        </section>

        <section className="guide-sec guide-sources">
          <h2>Sources &amp; honesty notes</h2>
          <ul>
            <li>
              GPU memory and bandwidth: NVIDIA and AMD product specification pages; Apple chip
              specifications (M1–M4 tech specs). Desktop cards are the reference designs — partner
              cards share the same memory configuration.
            </li>
            <li>
              Model parameter counts and KV geometry (layers, KV heads, head dim): the model cards and
              config files published by Meta, Alibaba (Qwen), DeepSeek, Google (Gemma), Mistral AI,
              Microsoft (Phi) and OpenAI (gpt-oss) on Hugging Face.
            </li>
            <li>
              Models marked <strong>approx</strong> use their family&rsquo;s standard KV configuration
              where a complete config isn&rsquo;t published, or a cache upper bound (Gemma 3&rsquo;s
              sliding-window layers cache less than the figure shown).
            </li>
            <li>
              Quant bytes-per-weight are published GGUF averages; an individual model file can differ by
              a few percent. Tokens/sec is an estimate from the bandwidth model above — it is not a
              measured benchmark, and no model was downloaded to produce it.
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
