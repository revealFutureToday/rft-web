/**
 * Live AI news aggregation — free sources only, no API keys, no commercial
 * news APIs. Server-side only. Every source fails soft: a dead feed simply
 * contributes nothing. Only headline + source + time + link are kept;
 * no article text is stored or republished.
 */

export type NewsCategory = "Labs" | "Papers" | "HN";

export interface NewsItem {
  title: string;
  url: string;
  source: string;
  category: NewsCategory;
  /** epoch ms */
  publishedAt: number;
  /** Short plain-text teaser from the source itself; "" when the source gives none. */
  snippet: string;
  /** Stage 3 cross-link: calculator model slug when the item names a model family. */
  modelSlug?: string;
  /** Stage 3 cross-link: sandbox dataset id when the item matches a trend keyword set. */
  datasetId?: string;
}

/**
 * Stage 3 (Phase B) cross-links — deterministic keyword matching of an item's
 * title + snippet against the model families in the Can I Run It? calculator
 * and the Sandbox trend datasets. Fixed tables; first match wins.
 */
const MODEL_FAMILY_MATCHES: { re: RegExp; slug: string }[] = [
  { re: /\bgpt-oss\b/i, slug: "gptoss-120b" },
  { re: /\bdeepseek\b/i, slug: "deepseek-distill-32b" },
  { re: /\bllama\b/i, slug: "llama31-8b" },
  { re: /\bqwen\b/i, slug: "qwen25-32b" },
  { re: /\bmistral\b/i, slug: "mistral-small-24b" },
  { re: /\bgemma\b/i, slug: "gemma3-27b" },
  { re: /\bphi-?[34]\b/i, slug: "phi4-14b" },
];

const DATASET_MATCHES: { re: RegExp; datasetId: string }[] = [
  { re: /\b(compute|gpus?|training|clusters?|supercomputers?|data ?cent(?:re|er)s?|flops?)\b/i, datasetId: "ai-compute" },
  { re: /\b(solar|photovoltaics?|pv)\b/i, datasetId: "solar" },
  { re: /\b(evs?|electric vehicles?|batter(?:y|ies))\b/i, datasetId: "us-ev" },
];

export function matchNewsItem(item: { title: string; snippet: string }): { modelSlug?: string; datasetId?: string } {
  const text = `${item.title} ${item.snippet}`;
  const out: { modelSlug?: string; datasetId?: string } = {};
  for (const m of MODEL_FAMILY_MATCHES) {
    if (m.re.test(text)) {
      out.modelSlug = m.slug;
      break;
    }
  }
  for (const d of DATASET_MATCHES) {
    if (d.re.test(text)) {
      out.datasetId = d.datasetId;
      break;
    }
  }
  return out;
}

const UA = { "user-agent": "RevealFutureToday/1.0 (+https://revealFutureToday.com)" };
const TIMEOUT_MS = 12_000;

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: UA,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 900 },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.text();
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: UA,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 900 },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

const SNIPPET_MAX = 160;

/**
 * Paper-feed boilerplate stripper (readability pass): arXiv RSS summaries
 * arrive as "arXiv:<id> Announce Type: new Abstract: <text>", and paper
 * summaries can lead with "TL;DR:" or stray entity leftovers. Strip those
 * prefixes at ingest — after entity decoding, before truncation — so the
 * teaser starts at the actual finding. Two passes cover chained prefixes.
 */
export function sanitizePaperSnippet(text: string): string {
  let out = text;
  for (let pass = 0; pass < 2; pass++) {
    out = out
      .replace(/^(&[a-zA-Z#0-9]+;\s*)+/, "")
      .replace(/^arXiv:\S+\s*/i, "")
      .replace(/^Announce Type:\s*\w+\s*/i, "")
      .replace(/^Abstract:\s*/i, "")
      .replace(/^TL;DR:\s*/i, "")
      .trim();
  }
  return out;
}

/**
 * Plain-text teaser from a source-provided description/summary: all HTML
 * stripped (including entity-escaped markup), whitespace collapsed, cut at
 * ~160 chars on a word boundary with an ellipsis. Never invents text —
 * returns "" when the source provides nothing usable.
 */
export function makeSnippet(raw: string | null | undefined, opts?: { paper?: boolean }): string {
  if (!raw) return "";
  let text = decodeEntities(raw)
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (opts?.paper) text = sanitizePaperSnippet(text);
  if (text.length <= SNIPPET_MAX) return text;
  const cut = text.slice(0, SNIPPET_MAX);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > SNIPPET_MAX * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.trimEnd()}…`;
}

function tagText(block: string, tag: string): string | null {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? decodeEntities(m[1]) : null;
}

function atomLink(block: string): string | null {
  const links = [...block.matchAll(/<link[^>]*>/gi)].map((m) => m[0]);
  for (const l of links) {
    const href = l.match(/href="([^"]+)"/i)?.[1];
    if (!href) continue;
    if (/rel="self"/i.test(l)) continue;
    return href;
  }
  return null;
}

/** Dependency-free RSS 2.0 / Atom item extractor — good enough for headline feeds. */
export function parseFeed(xml: string, source: string, category: NewsCategory, limit: number): NewsItem[] {
  const blocks = xml.split(/<item[\s>]/i).slice(1).map((b) => b.split(/<\/item>/i)[0]);
  const entries = xml.split(/<entry[\s>]/i).slice(1).map((b) => b.split(/<\/entry>/i)[0]);
  const all = blocks.length >= entries.length ? blocks : entries;
  const items: NewsItem[] = [];
  for (const block of all) {
    if (items.length >= limit) break;
    const title = tagText(block, "title");
    const rssLink = tagText(block, "link");
    const url = rssLink && /^https?:\/\//.test(rssLink) ? rssLink : atomLink(block);
    const dateRaw =
      tagText(block, "pubDate") || tagText(block, "dc:date") || tagText(block, "published") || tagText(block, "updated");
    const publishedAt = dateRaw ? Date.parse(dateRaw) : NaN;
    if (!title || !url || !Number.isFinite(publishedAt)) continue;
    const snippetRaw =
      tagText(block, "description") || tagText(block, "summary") || tagText(block, "content") || null;
    items.push({
      title,
      url,
      source,
      category,
      publishedAt,
      snippet: makeSnippet(snippetRaw, { paper: category === "Papers" }),
    });
  }
  return items;
}

const RSS_SOURCES: { url: string; source: string; category: NewsCategory; limit: number }[] = [
  { url: "https://openai.com/news/rss.xml", source: "OpenAI", category: "Labs", limit: 12 },
  { url: "https://deepmind.google/blog/rss.xml", source: "DeepMind", category: "Labs", limit: 12 },
  { url: "https://blog.google/technology/ai/rss/", source: "Google AI", category: "Labs", limit: 12 },
  { url: "https://huggingface.co/blog/feed.xml", source: "Hugging Face", category: "Labs", limit: 12 },
  { url: "https://mistral.ai/news/rss", source: "Mistral", category: "Labs", limit: 12 },
  { url: "https://export.arxiv.org/rss/cs.AI", source: "arXiv cs.AI", category: "Papers", limit: 15 },
  { url: "https://export.arxiv.org/rss/cs.CL", source: "arXiv cs.CL", category: "Papers", limit: 15 },
];

async function fromRss(src: (typeof RSS_SOURCES)[number]): Promise<NewsItem[]> {
  const xml = await fetchText(src.url);
  return parseFeed(xml, src.source, src.category, src.limit);
}

interface HfPaper {
  paper?: { id?: string; title?: string; publishedAt?: string; summary?: string };
  publishedAt?: string;
  submittedOnDailyAt?: string;
}

async function fromHfDailyPapers(): Promise<NewsItem[]> {
  const data = (await fetchJson("https://huggingface.co/api/daily_papers?limit=15")) as HfPaper[];
  if (!Array.isArray(data)) return [];
  const items: NewsItem[] = [];
  for (const row of data) {
    const id = row.paper?.id;
    const title = row.paper?.title ? decodeEntities(row.paper.title) : null;
    const dateRaw = row.paper?.publishedAt || row.publishedAt || row.submittedOnDailyAt;
    const publishedAt = dateRaw ? Date.parse(dateRaw) : NaN;
    if (!id || !title || !Number.isFinite(publishedAt)) continue;
    items.push({
      title,
      url: `https://arxiv.org/abs/${id}`,
      source: "HF Daily Papers",
      category: "Papers",
      publishedAt,
      snippet: makeSnippet(row.paper?.summary, { paper: true }),
    });
  }
  return items;
}

interface HnHit {
  title?: string;
  url?: string | null;
  objectID?: string;
  created_at_i?: number;
  story_text?: string | null;
}

const HN_TERMS = /\b(ai|llm|gpt|claude|gemini|openai|anthropic|deepmind|mistral|model|agent|neural|machine learning|chatbot|robot)\b/i;

async function fromHackerNews(): Promise<NewsItem[]> {
  const since = Math.floor(Date.now() / 1000) - 48 * 3600;
  const queries = ["AI", "LLM"];
  const items: NewsItem[] = [];
  for (const q of queries) {
    const url =
      `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(q)}` +
      `&tags=story&numericFilters=${encodeURIComponent(`points>30,created_at_i>${since}`)}&hitsPerPage=40`;
    const data = (await fetchJson(url)) as { hits?: HnHit[] };
    for (const hit of data.hits ?? []) {
      if (!hit.title || !HN_TERMS.test(hit.title)) continue;
      const link = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID ?? ""}`;
      items.push({
        title: decodeEntities(hit.title),
        url: link,
        source: "Hacker News",
        category: "HN",
        publishedAt: (hit.created_at_i ?? 0) * 1000,
        snippet: makeSnippet(hit.story_text),
      });
    }
  }
  return items;
}

const CATEGORY_ORDER: NewsCategory[] = ["Labs", "Papers", "HN"];

function isArxiv(item: NewsItem): boolean {
  return item.source.startsWith("arXiv");
}

/** Round-robin a category's items across its sources, newest first within each source. */
function interleaveSources(items: NewsItem[]): NewsItem[] {
  const bySource = new Map<string, NewsItem[]>();
  for (const item of items) {
    const queue = bySource.get(item.source) ?? [];
    queue.push(item);
    bySource.set(item.source, queue);
  }
  const queues = [...bySource.values()];
  const out: NewsItem[] = [];
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const queue of queues) {
      const next = queue.shift();
      if (next) {
        out.push(next);
        progressed = true;
      }
    }
  }
  return out;
}

/**
 * Balanced display order for the merged pool. Pure chronology lets the
 * high-volume sources (HN, arXiv) flood the top, so instead: the single
 * newest item stays first (hero), then items round-robin across categories
 * (Labs → Papers → HN) and across sources within each category, newest first
 * inside a source. Window caps keep the top rows mixed — first 7 rows hold
 * at most 2 HN; first 40 rows at most 6 arXiv and 10 HN — and capped-out
 * items are deferred to fill in afterwards, never dropped.
 */
export function balanceNews(items: NewsItem[]): NewsItem[] {
  if (items.length === 0) return items;
  const [head, ...rest] = items;
  const byCategory = new Map<NewsCategory, NewsItem[]>();
  for (const item of rest) {
    const queue = byCategory.get(item.category) ?? [];
    queue.push(item);
    byCategory.set(item.category, queue);
  }
  const queues = CATEGORY_ORDER.map((c) => interleaveSources(byCategory.get(c) ?? []));
  const sequence: NewsItem[] = [head];
  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const queue of queues) {
      const next = queue.shift();
      if (next) {
        sequence.push(next);
        progressed = true;
      }
    }
  }
  const out: NewsItem[] = [];
  const deferred: NewsItem[] = [];
  let hnInFirst7 = 0;
  let arxivInFirst40 = 0;
  let hnInFirst40 = 0;
  for (const item of sequence) {
    const pos = out.length;
    if (pos < 7 && item.category === "HN" && hnInFirst7 >= 2) {
      deferred.push(item);
      continue;
    }
    if (pos < 40 && isArxiv(item) && arxivInFirst40 >= 6) {
      deferred.push(item);
      continue;
    }
    if (pos < 40 && item.category === "HN" && hnInFirst40 >= 10) {
      deferred.push(item);
      continue;
    }
    out.push(item);
    if (pos < 7 && item.category === "HN") hnInFirst7 += 1;
    if (pos < 40 && isArxiv(item)) arxivInFirst40 += 1;
    if (pos < 40 && item.category === "HN") hnInFirst40 += 1;
  }
  return [...out, ...deferred];
}

/** Merged, deduped, balanced feed. Never throws. */
export async function getNews(limit = 60): Promise<NewsItem[]> {
  const jobs: Promise<NewsItem[]>[] = [
    ...RSS_SOURCES.map((s) => fromRss(s)),
    fromHfDailyPapers(),
    fromHackerNews(),
  ];
  const settled = await Promise.allSettled(jobs);
  const seen = new Set<string>();
  const merged: NewsItem[] = [];
  for (const r of settled) {
    if (r.status !== "fulfilled") continue;
    for (const item of r.value) {
      const key = item.url.replace(/#.*$/, "").replace(/\?utm_[^&]*(&|$)/g, "").replace(/\/$/, "");
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
  }
  merged.sort((a, b) => b.publishedAt - a.publishedAt);
  // Stage 3 cross-link matches are attached here, in the data layer, so every
  // consumer (landing card, /news, footer) sees the same pills.
  return balanceNews(merged)
    .slice(0, limit)
    .map((item) => ({ ...item, ...matchNewsItem(item) }));
}

export async function getNewsFeed(limit = 60): Promise<{ items: NewsItem[]; fetchedAt: number }> {
  const items = await getNews(limit);
  return { items, fetchedAt: Date.now() };
}

export function relativeTime(publishedAt: number, nowMs: number): string {
  const diff = Math.max(0, nowMs - publishedAt);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "JUST NOW";
  if (mins < 60) return `${mins}M AGO`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}H AGO`;
  const days = Math.floor(hrs / 24);
  return `${days}D AGO`;
}
