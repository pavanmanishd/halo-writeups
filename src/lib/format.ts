import * as React from "react";

/**
 * Formatting and ratio helpers. Every number on a page is derived here from the
 * numbers in `src/data`, so a data edit never needs a component change.
 */

/** Speedup as a ratio, e.g. `1.59x`, `10.95x`. Two decimals, as the manifests write them. */
export function formatSpeedup(value: number): string {
  if (!Number.isFinite(value)) return "-";
  return `${value.toFixed(value < 100 ? 2 : 1)}x`;
}

export function formatGain(value: number): string {
  if (!Number.isFinite(value)) return "-";
  return value.toFixed(2);
}

/** Relative change, e.g. `+133.4%`. */
export function formatPercentChange(ratio: number): string {
  const pct = (ratio - 1) * 100;
  const sign = pct >= 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

/** Share of a total, e.g. `52%`. */
export function formatShare(part: number, total: number): string {
  if (!total) return "-";
  return `${Math.round((part / total) * 100)}%`;
}

export function formatSeconds(value: number): string {
  if (!Number.isFinite(value)) return "-";
  if (value < 10) return value.toFixed(2);
  if (value < 100) return value.toFixed(1);
  return Math.round(value).toLocaleString("en-US");
}

export function formatNumber(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "-";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) return "-";
  return Math.round(value).toLocaleString("en-US");
}

/** Geometric mean of the ratios, over the points both sides fit. */
export function geometricMean(values: number[]): number {
  if (!values.length) return 1;
  const logs = values.filter((v) => v > 0).map((v) => Math.log(v));
  if (!logs.length) return 1;
  return Math.exp(logs.reduce((a, b) => a + b, 0) / logs.length);
}

export function speedup(base: number, ours: number): number {
  if (!ours) return 1;
  return base / ours;
}

/** Seconds a run of `steps` steps spends in its measured window. */
export function stepWindowSeconds(rate: number, steps: number, perStep: number): number {
  return (steps * perStep) / rate;
}

/**
 * Choose a clean axis step so [min, ceil(max/step)*step] produces between 4 and
 * `maxTicks` evenly spaced ticks (typically 5-7), avoiding overlapping tick labels
 * on high-speedup ranges like 35.43x or 10.95x.
 */
export function niceStep(min: number, max: number, targetTicks = 6): number {
  const safeMax = Number.isFinite(max) && max > min ? max : min + 1;
  const maxTicks = Math.max(4, Math.min(8, targetTicks + 1));
  const fixedSteps = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500];
  for (const step of fixedSteps) {
    const top = Math.ceil((safeMax - 1e-9) / step) * step;
    const count = Math.round((top - min) / step) + 1;
    if (count <= maxTicks) return step;
  }
  const span = safeMax - min;
  const raw = span / Math.max(2, targetTicks - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  for (const mult of [1, 2, 2.5, 5, 10]) {
    const step = mult * mag;
    const top = Math.ceil((safeMax - 1e-9) / step) * step;
    const count = Math.round((top - min) / step) + 1;
    if (count <= maxTicks) return step;
  }
  return Math.ceil(raw / mag) * mag;
}

export function niceCeil(value: number, step: number): number {
  if (!Number.isFinite(value) || step <= 0) return value;
  return Number((Math.ceil((value - 1e-9) / step) * step).toFixed(6));
}

export function makeTicks(from: number, to: number, step: number): number[] {
  if (!Number.isFinite(from) || !Number.isFinite(to) || step <= 0) return [from];
  const out: number[] = [];
  const limit = 24;
  for (let v = from, i = 0; v <= to + step * 1e-4 && i < limit; v += step, i += 1) {
    out.push(Number(v.toFixed(4)));
  }
  return out;
}

const NUMERIC_CELL_RE =
  /^(?:—|-|–|n\/a|none)?$|^[+\-−~≈]?\d[\d,._]*(?:\s*(?:%|x|×|s|ms|GiB|GB|MB|k|M|B|pp|pts?))?(?:\s*(?:\/|→|to|-|–)\s*[+\-−~≈]?\d[\d,._]*(?:\s*(?:%|x|×|s|ms|GiB|GB|MB|k|M|B|pp))?)?$/i;

/** True when a table cell holds a pure metric/number rather than prose. */
export function isNumericCell(value: string | number): boolean {
  if (typeof value === "number") return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return NUMERIC_CELL_RE.test(trimmed);
}

/**
 * Classify each column as numeric (right-aligned tabular-nums) vs prose (left-aligned wrapping).
 * Column 0 is treated as the row label (left-aligned) by default.
 */
export function detectNumericColumns(
  columns: string[],
  rows: { cells: (string | number)[] }[],
): boolean[] {
  return columns.map((_col, index) => {
    if (index === 0) return false;
    let sawValue = false;
    for (const row of rows) {
      const cell = row.cells[index];
      if (cell === undefined) continue;
      const text = typeof cell === "number" ? String(cell) : cell.trim();
      if (!text || text === "—" || text === "-") continue;
      sawValue = true;
      if (!isNumericCell(cell)) return false;
    }
    return sawValue;
  });
}

/**
 * Safely parse inline `code` backtick spans in prose/captions/notes into styled <code>
 * elements without any raw HTML injection.
 */
export function renderInlineCode(text: string): React.ReactNode {
  if (!text || !text.includes("`")) return text;
  const parts: React.ReactNode[] = [];
  const regex = /`([^`\n]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIndex = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(React.createElement("code", { key: `ic-${keyIndex++}` }, match[1]));
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex === 0) return text;
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}
