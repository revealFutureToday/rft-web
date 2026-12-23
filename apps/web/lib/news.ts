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
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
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
    items.push({ title, url, source, category, publishedAt });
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
  paper?: { id?: string; title?: string; publishedAt?: string };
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
    });
  }
  return items;
}

interface HnHit {
  title?: string;
  url?: string | null;
  objectID?: string;
  created_at_i?: number;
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
      });
    }
  }
  return items;
}

/** Merged, deduped, newest-first feed. Never throws. */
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
  return merged.slice(0, limit);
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
