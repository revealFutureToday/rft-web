import type { ParseResult, Point } from "./types";

const CURRENCY = /[$€£¥]/g;

/** Split a CSV line on commas, respecting double quotes. */
function splitQuoted(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else inQ = !inQ;
    } else if (ch === "," && !inQ) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** Break a row into cells using the most plausible delimiter. */
export function splitRow(line: string): string[] {
  let cells: string[];
  if (line.includes("\t")) cells = line.split("\t");
  else if (line.includes(";")) cells = line.split(";");
  else if (line.includes('"')) cells = splitQuoted(line);
  else if (/,\s+/.test(line)) cells = line.split(/,\s+/);
  else if (/\s/.test(line.trim())) {
    // Space-delimited — but keep "$ 1,234" style currency tokens together.
    cells = line.trim().replace(/([$€£¥])\s+/g, "$1").split(/\s+/);
  } else if (line.includes(",")) {
    const parts = line.split(",");
    // "2010,1,234.50" → x = 2010, y = "1,234.50" (thousands separators in the value).
    cells = parts.length > 2 ? [parts[0], parts.slice(1).join(",")] : parts;
  } else cells = [line];
  return cells.map((c) => c.trim()).filter((c) => c.length > 0);
}

/** Parse one cell into a number, stripping currency, thousands commas, % and quotes. */
export function parseNumber(cell: string): number | null {
  let s = cell.trim().replace(/^"|"$/g, "").trim();
  if (!s) return null;
  let negative = false;
  // Accounting negatives: (1,234)
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  s = s.replace(CURRENCY, "").replace(/\s+/g, "");
  s = s.replace(/%$/, "");
  // Thousands separators: only accept well-formed groups, or plain commas between digits.
  if (s.includes(",")) {
    if (!/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) && !/^[-+]?\d+(,\d+)+(\.\d+)?$/.test(s)) return null;
    s = s.replace(/,/g, "");
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

/**
 * Parse two-column data (CSV / TSV / space-delimited). Header rows are skipped,
 * currency symbols / thousands commas / trailing % are stripped, rows sorted by x.
 */
export function parseSeries(text: string): ParseResult {
  const points: Point[] = [];
  const errors: string[] = [];
  const invalidLines: number[] = [];
  const lines = (text ?? "").split(/\r\n|\r|\n/);

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) return;
    const cells = splitRow(line);
    const x = cells.length >= 2 ? parseNumber(cells[0]) : null;
    const y = cells.length >= 2 ? parseNumber(cells[1]) : null;
    if (x !== null && y !== null) {
      points.push({ x, y });
      return;
    }
    // A row containing letters before any valid data is treated as a header.
    const looksLikeHeader = /[a-z]/i.test(line.replace(/\de[-+]?\d/gi, ""));
    if (looksLikeHeader && points.length === 0) return;
    invalidLines.push(idx);
    const shown = line.length > 32 ? `${line.slice(0, 31)}…` : line;
    errors.push(`Row ${idx + 1}: could not read "${shown}"`);
  });

  points.sort((a, b) => a.x - b.x);
  const fittable = points.length >= 3;
  if (!fittable) {
    errors.push(`Need at least 3 valid points to fit (found ${points.length}).`);
  }
  return {
    points,
    errors,
    invalidLines,
    hasNonPositive: points.some((p) => p.y <= 0),
    fittable,
  };
}
