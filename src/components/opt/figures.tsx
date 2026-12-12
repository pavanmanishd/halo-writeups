import * as React from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ReportTooltip, Swatches } from "@/components/opt/charts";
import { rowGain } from "@/data/entries";
import type { Anatomy, Ladder, LossGap, OptEntry } from "@/data/types";
import {
  formatNumber,
  formatPercentChange,
  formatSeconds,
  formatShare,
  formatSpeedup,
  geometricMean,
  makeTicks,
  niceCeil,
  niceStep,
  renderInlineCode,
  speedup,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export { ContentsRail, Toc } from "@/components/article";
export { KpiStrip } from "@/components/section";
export { ReportTooltip, Swatches } from "@/components/opt/charts";

const BASE = "var(--chart-2)";
const OURS = "var(--chart-1)";
const PHASE_FILLS = ["var(--phase-1)", "var(--phase-2)", "var(--phase-3)", OURS];

function shortLabel(label: string) {
  return label.replace("seq ", "").replace(", batch ", " × ");
}

/** A numbered figure: the chart on a slab, then "Figure n." with its finding and how to read it. */
export function Figure({
  n,
  title,
  caption,
  legend,
  label,
  wide = false,
  children,
  className,
}: {
  n: number;
  title: string;
  caption?: React.ReactNode;
  legend?: React.ReactNode;
  label?: string | undefined;
  wide?: boolean | undefined;
  children: React.ReactNode;
  className?: string | undefined;
}) {
  const renderedCaption = typeof caption === "string" ? renderInlineCode(caption) : caption;
  return (
    <figure className={cn("fig", wide && "wide", className)}>
      <div className="fig-stage min-w-0">
        {label ? <div className="fig-label">{label}</div> : null}
        {legend ? <div className="mb-4">{legend}</div> : null}
        <div className="figure-body min-w-0">{children}</div>
      </div>
      <figcaption>
        <b>Figure {n}.</b> {renderInlineCode(title.replace(/[.:]$/, ""))}.
        {renderedCaption ? <> {renderedCaption}</> : null}
      </figcaption>
    </figure>
  );
}

function Axis({
  values,
  min,
  max,
  format,
}: {
  values: number[];
  min: number;
  max: number;
  format: (v: number) => string;
}) {
  const span = Math.max(1e-9, max - min);
  const midIndex = Math.floor((values.length - 1) / 2);
  const isMulti = values.length >= 4;
  return (
    <div className={cn("report-axis relative h-4", isMulti && "is-multi")}>
      {values.map((v, i) => {
        const keepMobile = !isMulti || i === 0 || i === values.length - 1 || i === midIndex;
        return (
          <span
            key={v}
            data-mobile-keep={keepMobile ? "true" : undefined}
            className={cn(
              "num absolute whitespace-nowrap font-mono text-2xs text-ink-2",
              i === values.length - 1 ? "-translate-x-full" : i === 0 ? "" : "-translate-x-1/2",
            )}
            style={{ left: `${((v - min) / span) * 100}%` }}
          >
            {format(v)}
          </span>
        );
      })}
    </div>
  );
}

function Gridlines({ values, min, max }: { values: number[]; min: number; max: number }) {
  const span = Math.max(1e-9, max - min);
  return (
    <>
      {values.map((v) => (
        <span
          key={v}
          aria-hidden="true"
          className="absolute inset-y-0 w-px"
          style={{ left: `${((v - min) / span) * 100}%`, background: "var(--track-grid)" }}
        />
      ))}
    </>
  );
}

function formatAxisRate(v: number): string {
  if (v === 0) return "0";
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v % 1_000 === 0 ? 0 : 1)}k`;
  return String(v);
}

/**
 * Single-point throughput comparison (used for CPU rows where `points.length === 1`),
 * rendering crisp proportional Base vs. Ours bars instead of a sparse 1-dot rail.
 */
function SinglePointComparison({
  entry,
  point,
}: {
  entry: OptEntry;
  point: { label: string; base: number; ours: number };
}) {
  const ratio = point.ours / point.base;
  const step = niceStep(0, point.ours * 1.05, 5);
  const top = niceCeil(point.ours * 1.03, step);
  const grid = makeTicks(0, top, step);
  const basePct = (point.base / top) * 100;
  const oursPct = (point.ours / top) * 100;
  const digits = point.base < 100 ? 2 : 1;

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Swatches
          items={[
            { label: `Base (${entry.unit})`, color: BASE },
            { label: `This branch (${entry.unit})`, color: OURS },
          ]}
        />
        <span className="num inline-flex items-center gap-1.5 rounded-full bg-yellow-dim px-2.5 py-0.5 font-mono text-xs font-semibold text-yellow">
          {formatSpeedup(ratio)} faster
          <span className="font-normal opacity-80">({formatPercentChange(ratio)})</span>
        </span>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_6.5rem] items-end gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)_8.5rem]">
          <span />
          <Axis values={grid} min={0} max={top} format={formatAxisRate} />
          <span className="text-right font-mono text-2xs text-ink-2">{entry.unit}</span>
        </div>

        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_6.5rem] items-center gap-3 rounded-md py-1 transition-colors hover:bg-hover/80 sm:grid-cols-[4.5rem_minmax(0,1fr)_8.5rem]">
          <span className="text-xs font-medium text-ink-2">Base</span>
          <div className="relative h-8">
            <Gridlines values={grid} min={0} max={top} />
            <div
              className="absolute inset-y-1 left-0 rounded-[4px]"
              style={{
                width: `${basePct}%`,
                minWidth: 6,
                background: BASE,
              }}
            />
          </div>
          <span className="num text-right font-mono text-xs text-ink-2 sm:text-sm">
            {formatNumber(point.base, digits)}
          </span>
        </div>

        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_6.5rem] items-center gap-3 rounded-md py-1 transition-colors hover:bg-hover/80 sm:grid-cols-[4.5rem_minmax(0,1fr)_8.5rem]">
          <span className="text-xs font-semibold text-ink">Ours</span>
          <div className="relative h-8">
            <Gridlines values={grid} min={0} max={top} />
            <div
              className="absolute inset-y-1 left-0 flex items-center justify-end rounded-[4px] px-2.5"
              style={{
                width: `${oursPct}%`,
                minWidth: 10,
                background: OURS,
              }}
            >
              {oursPct > 28 ? (
                <span
                  className="num font-mono text-2xs font-semibold"
                  style={{ color: "var(--on-ours)" }}
                >
                  {formatSpeedup(ratio)}
                </span>
              ) : null}
            </div>
          </div>
          <span className="num text-right font-mono text-xs font-semibold text-ink sm:text-sm">
            {formatNumber(point.ours, digits)}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Speedup per point as dots on a line from 1.0x (or 0x for >5x rows), with the row gain marked. */
export function SpeedupDots({ entry }: { entry: OptEntry }) {
  const gain = rowGain(entry);
  const fitted = entry.points.filter((p) => p.fits !== false && p.base > 0);
  const extra = entry.points.filter((p) => p.oursOnly);
  const [hovered, setHovered] = React.useState<string | null>(null);

  if (fitted.length === 1 && extra.length === 0 && fitted[0]) {
    return <SinglePointComparison entry={entry} point={fitted[0]} />;
  }

  const values = fitted.map((p) => p.ours / p.base);
  const peakVal = Math.max(gain, ...values, 1.25);
  const min = peakVal > 5 ? 0 : 1;
  const step = niceStep(min, peakVal * 1.05, 6);
  const max = niceCeil(peakVal * 1.04, step);
  const grid = makeTicks(min, max, step);
  const pos = (v: number) => `${((v - min) / Math.max(1e-9, max - min)) * 100}%`;
  const fmtTick = (v: number) =>
    step >= 1 ? `${v}x` : step >= 0.5 ? `${v.toFixed(1)}x` : `${v.toFixed(2)}x`;

  const activePoint = hovered ? fitted.find((p) => p.label === hovered) : undefined;

  return (
    <div className="min-w-0 space-y-1.5">
      <div className="speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.75rem] items-end gap-3 sm:grid-cols-[8rem_1fr_4.25rem]">
        <span />
        <Axis values={grid} min={min} max={max} format={fmtTick} />
        <span />
      </div>

      {fitted.map((p) => {
        const v = p.ours / p.base;
        const isActive = hovered === p.label;
        const digits = p.base < 100 ? 2 : 1;
        return (
          <div
            key={p.label}
            className={cn(
              "speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.75rem] items-center gap-3 rounded-md px-1 -mx-1 transition-colors sm:grid-cols-[8rem_1fr_4.25rem]",
              isActive && "bg-hover/90",
            )}
            onMouseEnter={() => setHovered(p.label)}
            onMouseLeave={() => setHovered((cur) => (cur === p.label ? null : cur))}
            onFocus={() => setHovered(p.label)}
            onBlur={() => setHovered((cur) => (cur === p.label ? null : cur))}
            tabIndex={0}
            aria-label={`${p.label}: base ${formatNumber(p.base, digits)} to ours ${formatNumber(p.ours, digits)} ${entry.unit}, ${formatSpeedup(v)}`}
          >
            <span className="truncate text-xs text-ink-2">{shortLabel(p.label)}</span>
            <div className="relative h-7">
              <Gridlines values={grid} min={min} max={max} />
              {min === 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 w-px bg-edge"
                  style={{ left: pos(1) }}
                />
              ) : null}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 border-l border-dashed border-yellow/45"
                style={{ left: pos(gain) }}
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full"
                style={{
                  left: min === 0 ? pos(1) : 0,
                  width: min === 0 ? `${((v - 1) / Math.max(1e-9, max - min)) * 100}%` : pos(v),
                  background: OURS,
                  opacity: isActive ? 0.85 : 0.45,
                }}
              />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface transition-transform",
                  isActive ? "h-4 w-4 scale-110" : "h-3.5 w-3.5",
                )}
                style={{ left: pos(v), background: OURS }}
              />
            </div>
            <span className="num text-right font-mono text-sm font-semibold text-ink">
              {formatSpeedup(v)}
            </span>
          </div>
        );
      })}

      {extra.map((p) => (
        <div
          key={p.label}
          className="speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.75rem] items-center gap-3 sm:grid-cols-[8rem_1fr_4.25rem]"
        >
          <span className="truncate text-xs text-ink-2">{shortLabel(p.label)}</span>
          <div className="relative flex min-h-7 flex-wrap items-center gap-1.5">
            <span className="rounded-[4px] bg-red-dim px-1.5 py-0.5 font-mono text-2xs font-medium text-red">
              base OOM
            </span>
            <span className="num font-mono text-2xs text-ink-2">
              {formatNumber(p.ours, 1)} {entry.unit} here
            </span>
          </div>
          <span className="num text-right font-mono text-xs font-semibold text-yellow">fits</span>
        </div>
      ))}

      <div className="speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.75rem] items-center gap-3 border-t border-border pt-2 sm:grid-cols-[8rem_1fr_4.25rem]">
        <span className="text-xs font-semibold text-ink">Row gain</span>
        <div className="relative h-7">
          <Gridlines values={grid} min={min} max={max} />
          <span
            aria-hidden="true"
            className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full"
            style={{ left: 0, width: pos(gain), background: OURS }}
          />
        </div>
        <span className="num text-right font-mono text-sm font-bold text-yellow">
          {formatSpeedup(gain)}
        </span>
      </div>

      <div
        className="flex min-h-[1.5rem] items-center justify-between gap-3 pt-1 font-mono text-[11.5px] text-ink-2"
        aria-live="polite"
      >
        {activePoint ? (
          <>
            <span className="truncate font-medium text-ink">{activePoint.label}</span>
            <span className="num shrink-0">
              {formatNumber(activePoint.base, activePoint.base < 100 ? 2 : 1)} →{" "}
              <strong className="text-ink">
                {formatNumber(activePoint.ours, activePoint.ours < 100 ? 2 : 1)}
              </strong>{" "}
              {entry.unit} ({formatSpeedup(activePoint.ours / activePoint.base)})
            </span>
          </>
        ) : (
          <span>Hover or focus any row to inspect exact {entry.unit} rates.</span>
        )}
      </div>
    </div>
  );
}

interface SegmentHover {
  rowLabel: string;
  segmentLabel: string;
  seconds: number;
  total: number;
}

/** Rows of stacked segments on one seconds scale. */
function StackedRows({
  rows,
  max,
  showAxis = true,
  onHoverSegment,
}: {
  showAxis?: boolean | undefined;
  rows: {
    key: string;
    label: string;
    segments: { label: string; seconds: number; fill: string }[];
    note?: string | undefined;
  }[];
  max: number;
  onHoverSegment?: ((seg: SegmentHover | null) => void) | undefined;
}) {
  const step = niceStep(0, max, 6);
  const top = niceCeil(max, step);
  const grid = makeTicks(0, top, step);

  return (
    <div className="min-w-0 space-y-2">
      {showAxis ? (
        <div className="launch-row grid grid-cols-[2.75rem_minmax(0,1fr)_5rem] items-end gap-3">
          <span />
          <Axis values={grid} min={0} max={top} format={(v) => `${v} s`} />
          <span />
        </div>
      ) : null}
      {rows.map((row) => {
        const total = row.segments.reduce((sum, s) => sum + s.seconds, 0);
        return (
          <div
            key={row.key}
            className="launch-row grid grid-cols-[2.75rem_minmax(0,1fr)_5rem] items-center gap-3"
          >
            <span className="text-xs font-medium text-ink-2">{row.label}</span>
            <div className="relative h-8">
              <Gridlines values={grid} min={0} max={top} />
              <div
                className="absolute inset-y-0 left-0 flex overflow-hidden rounded-[5px]"
                style={{ width: `${(total / Math.max(1e-9, top)) * 100}%`, gap: 2 }}
              >
                {row.segments.map((s) => {
                  const share = total > 0 ? (s.seconds / total) * 100 : 0;
                  const widthPctOfScale = (s.seconds / Math.max(1e-9, top)) * 100;
                  const darkFill = s.fill === OURS || s.fill === "var(--blue)";
                  return (
                    <div
                      key={s.label}
                      className="flex h-full cursor-default items-center justify-center overflow-hidden transition-opacity hover:opacity-90"
                      style={{ width: `${share}%`, background: s.fill }}
                      onMouseEnter={() =>
                        onHoverSegment?.({
                          rowLabel: row.label,
                          segmentLabel: s.label,
                          seconds: s.seconds,
                          total,
                        })
                      }
                      onMouseLeave={() => onHoverSegment?.(null)}
                    >
                      {widthPctOfScale > 7.5 ? (
                        <span
                          className={cn(
                            "num whitespace-nowrap px-1 font-mono text-2xs font-semibold",
                            widthPctOfScale < 15 && "hidden sm:inline",
                          )}
                          style={{
                            color: darkFill ? "var(--on-ours)" : "var(--ink)",
                          }}
                        >
                          {s.seconds.toFixed(1)}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <span className="num text-right font-mono text-xs">
              <span className="font-semibold text-ink">{formatSeconds(total)} s</span>
              {row.note ? <span className="block text-2xs text-ink-2">{row.note}</span> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** One launch, phase by phase, base against this branch. */
export function LaunchAnatomy({ anatomy }: { anatomy: Anatomy[] }) {
  const [hovered, setHovered] = React.useState<(SegmentHover & { point: string }) | null>(null);
  const max = Math.max(
    ...anatomy.flatMap((a) =>
      [a.base, a.ours].map((side) => side.reduce((s, p) => s + p.seconds, 0)),
    ),
  );
  const labels = anatomy[0]?.base.map((p) => p.label) ?? [];

  return (
    <div className="space-y-4">
      <Swatches items={labels.map((label, i) => ({ label, color: PHASE_FILLS[i] ?? OURS }))} />
      {anatomy.map((a, index) => (
        <div key={a.point} className="space-y-1.5">
          <p className="m-0 text-xs font-semibold text-ink">{a.point}</p>
          <StackedRows
            showAxis={index === 0}
            max={max}
            onHoverSegment={(seg) => setHovered(seg ? { ...seg, point: a.point } : null)}
            rows={[
              {
                key: "b",
                label: "Base",
                segments: a.base.map((p, i) => ({ ...p, fill: PHASE_FILLS[i] ?? OURS })),
              },
              {
                key: "o",
                label: "Ours",
                segments: a.ours.map((p, i) => ({ ...p, fill: PHASE_FILLS[i] ?? OURS })),
                note: "one launch",
              },
            ]}
          />
        </div>
      ))}
      <div
        className="flex min-h-[1.25rem] items-center justify-between gap-2 pt-0.5 font-mono text-[11.5px] text-ink-2"
        aria-live="polite"
      >
        {hovered ? (
          <>
            <span className="truncate font-medium text-ink">
              {hovered.point} · {hovered.rowLabel} · {hovered.segmentLabel}
            </span>
            <span className="num shrink-0">
              <strong className="text-ink">{formatSeconds(hovered.seconds)} s</strong> (
              {formatShare(hovered.seconds, hovered.total)} of {formatSeconds(hovered.total)} s)
            </span>
          </>
        ) : (
          <span>Hover any phase segment to inspect exact seconds and share.</span>
        )}
      </div>
    </div>
  );
}

/** Start-up and steps of one launch at every point. */
export function LaunchBars({ entry }: { entry: OptEntry }) {
  const launches = entry.launches ?? [];
  const [hovered, setHovered] = React.useState<(SegmentHover & { point: string }) | null>(null);
  const max = Math.max(...launches.map((l) => l.wholeBase));

  return (
    <div className="space-y-4">
      <Swatches
        items={[
          { label: "Start-up, launch to the end of step 1", color: PHASE_FILLS[1] ?? BASE },
          { label: "Training steps", color: OURS },
        ]}
      />
      {launches.map((l, index) => (
        <div key={l.label} className="space-y-1.5">
          <p className="m-0 text-xs font-semibold text-ink">{l.label}</p>
          <StackedRows
            showAxis={index === 0}
            max={max}
            onHoverSegment={(seg) => setHovered(seg ? { ...seg, point: l.label } : null)}
            rows={[
              {
                key: "b",
                label: "Base",
                segments: [
                  { label: "Start-up", seconds: l.startBase, fill: PHASE_FILLS[1] ?? BASE },
                  { label: "Training steps", seconds: l.wholeBase - l.startBase, fill: OURS },
                ],
              },
              {
                key: "o",
                label: "Ours",
                segments: [
                  { label: "Start-up", seconds: l.startOurs, fill: PHASE_FILLS[1] ?? BASE },
                  { label: "Training steps", seconds: l.wholeOurs - l.startOurs, fill: OURS },
                ],
                note: `${formatSpeedup(speedup(l.wholeBase, l.wholeOurs))} faster`,
              },
            ]}
          />
        </div>
      ))}
      <div
        className="flex min-h-[1.25rem] items-center justify-between gap-2 pt-0.5 font-mono text-[11.5px] text-ink-2"
        aria-live="polite"
      >
        {hovered ? (
          <>
            <span className="truncate font-medium text-ink">
              {hovered.point} · {hovered.rowLabel} · {hovered.segmentLabel}
            </span>
            <span className="num shrink-0">
              <strong className="text-ink">{formatSeconds(hovered.seconds)} s</strong> (
              {formatShare(hovered.seconds, hovered.total)} of {formatSeconds(hovered.total)} s)
            </span>
          </>
        ) : (
          <span>Hover any segment to inspect exact seconds and launch share.</span>
        )}
      </div>
    </div>
  );
}

/** How each stage multiplied the row gain, as a horizontal waterfall from 1.0x. */
export function Waterfall({ ladder }: { ladder: Ladder }) {
  const final = ladder.stages[ladder.stages.length - 1]?.gain ?? 1;
  const min = 1;
  const step = niceStep(min, final * 1.06, 6);
  const max = niceCeil(final * 1.05, step);
  const grid = makeTicks(min, max, step);
  const pos = (v: number) => ((v - min) / Math.max(1e-9, max - min)) * 100;
  const fmtTick = (v: number) =>
    step >= 1 ? `${v}x` : step >= 0.5 ? `${v.toFixed(1)}x` : `${v.toFixed(2)}x`;

  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const stageRows = ladder.stages.map((stage, index) => {
    const from = index === 0 ? 1 : (ladder.stages[index - 1]?.gain ?? 1);
    const factor = stage.gain / from;
    const left = pos(Math.min(from, stage.gain));
    const width = Math.abs(pos(stage.gain) - pos(from));
    return { stage, index, from, factor, left, width };
  });

  const activeRow = hoveredIdx !== null ? stageRows[hoveredIdx] : undefined;

  return (
    <div className="space-y-2">
      <div className="waterfall-row grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3.75rem] items-end gap-3">
        <span />
        <Axis values={grid} min={min} max={max} format={fmtTick} />
        <span />
      </div>
      {stageRows.map(({ stage, index, from, factor, left, width }) => {
        const isActive = hoveredIdx === index;
        const barWidth = Math.max(width, 0.8);
        const insideLabel = width > 11;
        return (
          <div
            key={stage.label}
            className={cn(
              "waterfall-row grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3.75rem] items-center gap-3 rounded-md px-1 -mx-1 py-0.5 transition-colors",
              isActive && "bg-hover/90",
            )}
            onMouseEnter={() => setHoveredIdx(index)}
            onMouseLeave={() => setHoveredIdx((cur) => (cur === index ? null : cur))}
            onFocus={() => setHoveredIdx(index)}
            onBlur={() => setHoveredIdx((cur) => (cur === index ? null : cur))}
            tabIndex={0}
          >
            <div className="min-w-0">
              <p className="m-0 text-sm font-medium leading-tight text-ink">{stage.label}</p>
              <p className="m-0 mt-0.5 text-2xs leading-snug text-ink-2">{stage.adds}</p>
            </div>
            <div className="relative h-9">
              <Gridlines values={grid} min={min} max={max} />
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 border-l border-dashed border-edge"
                  style={{ left: `${pos(from)}%` }}
                />
              ) : null}
              <div
                className="absolute top-1/2 flex h-6 -translate-y-1/2 items-center justify-center rounded-[5px]"
                style={{
                  left: `${left}%`,
                  width: `${barWidth}%`,
                  background: factor >= 1 ? OURS : BASE,
                }}
              >
                {insideLabel ? (
                  <span
                    className="num font-mono text-2xs font-bold"
                    style={{ color: "var(--on-ours)" }}
                  >
                    ×{factor.toFixed(2)}
                  </span>
                ) : null}
              </div>
              {!insideLabel ? (
                <span
                  className="num absolute top-1/2 -translate-y-1/2 font-mono text-2xs font-medium text-ink-2"
                  style={{ left: `calc(${Math.min(left + barWidth, 88)}% + 6px)` }}
                >
                  ×{factor.toFixed(2)}
                </span>
              ) : null}
            </div>
            <span className="num text-right font-mono text-sm font-semibold text-ink">
              {formatSpeedup(stage.gain)}
            </span>
          </div>
        );
      })}
      <div className="waterfall-row grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3.75rem] items-center gap-3 border-t border-border pt-2">
        <p className="m-0 text-sm font-semibold text-ink">Submitted row gain</p>
        <div className="relative h-9">
          <Gridlines values={grid} min={min} max={max} />
          <div
            className="absolute top-1/2 h-6 -translate-y-1/2 rounded-[5px]"
            style={{ left: 0, width: `${pos(final)}%`, background: OURS }}
          />
        </div>
        <span className="num text-right font-mono text-sm font-bold text-yellow">
          {formatSpeedup(final)}
        </span>
      </div>
      <div
        className="flex min-h-[1.25rem] items-center justify-between gap-2 pt-0.5 font-mono text-[11.5px] text-ink-2"
        aria-live="polite"
      >
        {activeRow ? (
          <>
            <span className="truncate font-medium text-ink">
              {activeRow.stage.label}: {formatSpeedup(activeRow.from)} →{" "}
              {formatSpeedup(activeRow.stage.gain)} (×{activeRow.factor.toFixed(2)})
            </span>
            <span className="truncate">{activeRow.stage.source}</span>
          </>
        ) : (
          <span>Hover any stage to inspect its cumulative factor and measurement source.</span>
        )}
      </div>
    </div>
  );
}

/** Peak memory per point, base to this branch, with the checkpointing plan's choice. */
export function MemoryDumbbell({
  entry,
  budget,
}: {
  entry: OptEntry;
  budget?: number | undefined;
}) {
  const rows = entry.points.filter((p) => p.peakOurs !== undefined);
  const max = 140;
  const grid = makeTicks(0, max, 20);
  const pos = (v: number) => (v / max) * 100;
  const [hovered, setHovered] = React.useState<string | null>(null);
  const activePoint = hovered ? rows.find((p) => p.label === hovered) : undefined;

  return (
    <div className="min-w-0 space-y-1.5">
      {budget ? (
        <div className="memory-row grid grid-cols-[5rem_minmax(0,1fr)_4.25rem] items-end gap-3 sm:grid-cols-[8rem_1fr_6.5rem]">
          <span />
          <div className="relative h-4">
            <span
              className="num absolute top-0 -translate-x-1/2 whitespace-nowrap font-mono text-[10.5px] text-ink-2"
              style={{ left: `${Math.min(pos(budget), 86)}%` }}
            >
              {budget} GiB budget
            </span>
          </div>
          <span />
        </div>
      ) : null}

      <div className="memory-row grid grid-cols-[5rem_minmax(0,1fr)_4.25rem] items-end gap-3 sm:grid-cols-[8rem_1fr_6.5rem]">
        <span />
        <Axis values={grid} min={0} max={max} format={(v) => `${v}`} />
        <span className="text-right font-mono text-2xs text-ink-2">layers kept</span>
      </div>

      {rows.map((p) => {
        const b = p.peakBase;
        const o = p.peakOurs ?? 0;
        const lo = b === undefined ? o : Math.min(b, o);
        const hi = b === undefined ? o : Math.max(b, o);
        const isActive = hovered === p.label;

        return (
          <div
            key={p.label}
            className={cn(
              "memory-row grid grid-cols-[5rem_minmax(0,1fr)_4.25rem] items-center gap-3 rounded-md px-1 -mx-1 py-0.5 transition-colors sm:grid-cols-[8rem_1fr_6.5rem]",
              isActive && "bg-hover/90",
            )}
            onMouseEnter={() => setHovered(p.label)}
            onMouseLeave={() => setHovered((cur) => (cur === p.label ? null : cur))}
            onFocus={() => setHovered(p.label)}
            onBlur={() => setHovered((cur) => (cur === p.label ? null : cur))}
            tabIndex={0}
          >
            <div className="min-w-0">
              <span className="block truncate text-xs text-ink-2">{shortLabel(p.label)}</span>
              {b === undefined ? (
                <span className="mt-0.5 inline-block rounded-[4px] bg-red-dim px-1 py-px font-mono text-[10px] font-medium leading-tight text-red">
                  base OOM
                </span>
              ) : null}
            </div>

            <div className="relative h-7">
              <Gridlines values={grid} min={0} max={max} />
              {budget ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 border-l border-dashed border-ink-2/60"
                  style={{ left: `${pos(budget)}%` }}
                />
              ) : null}
              {b !== undefined ? (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-2/40"
                    style={{ left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%` }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
                    style={{ left: `${pos(b)}%`, background: BASE }}
                  />
                </>
              ) : (
                <span
                  aria-hidden="true"
                  title="Base runs out of memory (> 141 GiB)"
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold leading-none text-red"
                >
                  ×
                </span>
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface transition-transform",
                  isActive ? "h-4 w-4 scale-110" : "h-3.5 w-3.5",
                )}
                style={{ left: `${pos(o)}%`, background: OURS }}
              />
            </div>

            <span className="num text-right font-mono text-xs">
              {p.planLayers !== undefined ? (
                <>
                  <span className="font-semibold text-ink">{p.planLayers}</span>
                  <span className="text-ink-2"> of 52</span>
                </>
              ) : (
                <span className="text-ink-2">not logged</span>
              )}
            </span>
          </div>
        );
      })}

      <div className="memory-row grid grid-cols-[5rem_minmax(0,1fr)_4.25rem] gap-3 pt-1 sm:grid-cols-[8rem_1fr_6.5rem]">
        <span />
        <p className="m-0 text-center font-mono text-2xs text-ink-2">peak allocated GiB</p>
        <span />
      </div>

      <div
        className="flex min-h-[1.25rem] items-center justify-between gap-2 font-mono text-[11.5px] text-ink-2"
        aria-live="polite"
      >
        {activePoint ? (
          <>
            <span className="truncate font-medium text-ink">{activePoint.label}</span>
            <span className="num shrink-0">
              base{" "}
              {activePoint.peakBase !== undefined ? (
                `${activePoint.peakBase.toFixed(1)} GiB`
              ) : (
                <span className="font-medium text-red">OOM</span>
              )}{" "}
              → <strong className="text-ink">{activePoint.peakOurs?.toFixed(1)} GiB</strong>
            </span>
          </>
        ) : (
          <span>Hover any point to compare base and branch peak GiB.</span>
        )}
      </div>
    </div>
  );
}

/** The per-step loss gap against the band it has to stay inside. */
export function LossGapChart({ gap }: { gap: LossGap }) {
  const data = gap.gap.map((g, i) => ({
    step: i + 1,
    gap: g,
    band: [gap.lo[i] ?? 0, gap.hi[i] ?? 0] as [number, number],
  }));
  const unit = gap.mode === "relative" ? "%" : "";
  const fmt = (v: number) => (gap.mode === "relative" ? `${v.toFixed(2)}%` : v.toFixed(4));

  return (
    <div className="space-y-3">
      <Swatches
        items={[
          { label: "this branch − base", color: OURS, variant: "line" },
          { label: gap.bandLabel, color: BASE, variant: "band" },
        ]}
      />
      <div
        role="img"
        aria-label={`Loss gap per step at ${gap.point}, against ${gap.bandLabel}.`}
        className="h-[252px] w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 22, left: 0 }}>
            <CartesianGrid stroke="var(--track-grid)" vertical={false} />
            <XAxis
              dataKey="step"
              type="number"
              domain={[1, data.length]}
              tick={{ fontSize: 11, fill: "var(--ink-2)" }}
              tickLine={false}
              axisLine={false}
              label={{
                value: "step",
                position: "insideBottom",
                offset: -14,
                fontSize: 11,
                fill: "var(--ink-2)",
              }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--ink-2)" }}
              tickLine={false}
              axisLine={false}
              width={58}
              domain={gap.domain ?? ["auto", "auto"]}
              tickFormatter={(v: number) => `${v}${unit}`}
            />
            <Tooltip
              content={
                <ReportTooltip
                  labelFormatter={(v) => `Step ${v}`}
                  nameFormatter={(name) => (name === "gap" ? "This branch − base" : gap.bandLabel)}
                  valueFormatter={(value) => {
                    if (Array.isArray(value)) {
                      return `${fmt(Number(value[0]))} to ${fmt(Number(value[1]))}`;
                    }
                    return fmt(Number(value));
                  }}
                  colorResolver={(item) => (item.dataKey === "gap" ? OURS : BASE)}
                />
              }
            />
            <ReferenceLine y={0} stroke="var(--ink-2)" strokeDasharray="3 3" />
            <Area
              dataKey="band"
              name={gap.bandLabel}
              stroke="none"
              fill={BASE}
              fillOpacity={0.28}
              isAnimationActive={false}
            />
            <Line
              dataKey="gap"
              name="gap"
              stroke={OURS}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3.5, fill: OURS, stroke: "var(--popover)", strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function startupGain(entry: OptEntry) {
  const launches = entry.launches ?? [];
  return geometricMean(launches.map((l) => speedup(l.startBase, l.startOurs)));
}
