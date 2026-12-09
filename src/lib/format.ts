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
