import * as React from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { rowGain } from "@/data/entries";
import type { Anatomy, Ladder, LossGap, OptEntry } from "@/data/types";
import { formatNumber, formatSeconds, formatSpeedup, geometricMean, speedup } from "@/lib/format";
import { cn } from "@/lib/utils";

const BASE = "var(--chart-2)";
const OURS = "var(--chart-1)";
const PHASE_FILLS = ["var(--phase-1)", "var(--phase-2)", "var(--phase-3)", OURS];

function shortLabel(label: string) {
  return label.replace("seq ", "").replace(", batch ", " × ");
}

/** A numbered figure: a title that states the finding, the chart, and a caption on how to read it. */
export function Figure({
  n,
  title,
  caption,
  legend,
  children,
  className,
}: {
  n: number;
  title: string;
  caption?: React.ReactNode;
  legend?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <figure
      className={cn("report-figure min-w-0 rounded-lg border border-border bg-card", className)}
    >
      <div className="grid min-w-0 gap-3 border-b border-border px-4 py-5 sm:px-6">
        <div className="min-w-0">
          <p className="text-2xs font-semibold uppercase tracking-widest text-primary">
            Figure {n}
          </p>
          <p className="mt-1 text-[0.9375rem] font-semibold leading-snug">{title}</p>
        </div>
        {legend ? <div className="pt-0.5">{legend}</div> : null}
      </div>
      <div className="figure-body min-w-0 px-4 py-6 sm:px-6 sm:py-7">{children}</div>
      {caption ? (
        <figcaption className="border-t border-border px-4 py-4 text-xs leading-[1.8] text-muted-foreground sm:px-6">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function Swatches({ items }: { items: { label: string; color: string; ring?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2.5 w-2.5 rounded-sm"
            style={{
              background: item.ring ? "transparent" : item.color,
              boxShadow: item.ring ? `inset 0 0 0 2px ${item.color}` : undefined,
            }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function KpiStrip({ items }: { items: { value: string; label: string; detail: string }[] }) {
  return (
    <dl
      className={cn(
        "report-kpis grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2",
        items.length > 2 ? "lg:grid-cols-4" : "lg:grid-cols-2",
      )}
    >
      {items.map((item, index) => (
        <div key={item.label} className="min-w-0 bg-card px-5 py-5 sm:px-6 sm:py-6">
          <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
            {item.label}
          </dt>
          <dd
            className={cn(
              "num mt-3 font-semibold leading-none",
              index === 0 ? "text-4xl text-primary" : "text-3xl",
            )}
          >
            {item.value}
          </dd>
          <dd className="mt-3 max-w-[34ch] text-xs leading-relaxed text-muted-foreground">
            {item.detail}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function niceMax(value: number, step: number) {
  return Math.ceil(value / step) * step;
}

function ticks(from: number, to: number, step: number) {
  const out: number[] = [];
  for (let v = from; v <= to + 1e-9; v += step) out.push(Number(v.toFixed(4)));
  return out;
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
  return (
    <div className="report-axis relative h-4">
      {values.map((v, i) => (
        <span
          key={v}
          className={cn(
            "num absolute whitespace-nowrap text-2xs text-muted-foreground",
            i === values.length - 1 ? "-translate-x-full" : i === 0 ? "" : "-translate-x-1/2",
          )}
          style={{ left: `${((v - min) / (max - min)) * 100}%` }}
        >
          {format(v)}
        </span>
      ))}
    </div>
  );
}

function Gridlines({ values, min, max }: { values: number[]; min: number; max: number }) {
  return (
    <>
      {values.map((v) => (
        <span
          key={v}
          aria-hidden
          className="absolute inset-y-0 w-px bg-border"
          style={{ left: `${((v - min) / (max - min)) * 100}%` }}
        />
      ))}
    </>
  );
}

/** Speedup per point as dots on a line from 1.0x, with the row gain marked. */
export function SpeedupDots({ entry }: { entry: OptEntry }) {
  const gain = rowGain(entry);
  const fitted = entry.points.filter((p) => p.fits !== false && p.base > 0);
  const extra = entry.points.filter((p) => p.oursOnly);
  const values = fitted.map((p) => p.ours / p.base);
  const min = 1;
  const max = niceMax(Math.max(...values) * 1.04, 0.25);
  const step = max - min > 1.5 ? 0.5 : 0.25;
  const grid = ticks(min, max, step);
  const pos = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div className="min-w-0 space-y-2">
      <div className="speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-end gap-3 sm:grid-cols-[8rem_1fr_4rem]">
        <span />
        <Axis values={grid} min={min} max={max} format={(v) => `${v.toFixed(2)}x`} />
        <span />
      </div>
      {fitted.map((p) => {
        const v = p.ours / p.base;
        return (
          <div
            key={p.label}
            className="speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 sm:grid-cols-[8rem_1fr_4rem]"
          >
            <span className="truncate text-xs text-muted-foreground">{shortLabel(p.label)}</span>
            <div
              className="relative h-7"
              title={`${p.label}: ${formatNumber(p.base, p.base < 100 ? 2 : 1)} → ${formatNumber(p.ours, p.ours < 100 ? 2 : 1)} ${entry.unit}, ${formatSpeedup(v)}`}
            >
              <Gridlines values={grid} min={min} max={max} />
              <span
                aria-hidden
                className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full"
                style={{ left: 0, width: pos(v), background: OURS, opacity: 0.45 }}
              />
              <span
                aria-hidden
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card"
                style={{ left: pos(v), background: OURS }}
              />
            </div>
            <span className="num text-right text-sm font-semibold">{formatSpeedup(v)}</span>
          </div>
        );
      })}
      {extra.map((p) => (
        <div
          key={p.label}
          className="speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 sm:grid-cols-[8rem_1fr_4rem]"
        >
          <span className="truncate text-xs text-muted-foreground">{shortLabel(p.label)}</span>
          <div className="relative flex min-h-7 items-center">
            <span className="rounded-md border border-dashed border-primary/50 px-2 py-0.5 text-2xs text-muted-foreground">
              base runs out of memory · {formatNumber(p.ours, 1)} {entry.unit} here
            </span>
          </div>
          <span className="num text-right text-sm font-semibold text-muted-foreground">new</span>
        </div>
      ))}
      <div className="speedup-row grid grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 pt-1 sm:grid-cols-[8rem_1fr_4rem]">
        <span className="text-xs font-semibold">Row gain</span>
        <div className="relative h-7">
          <Gridlines values={grid} min={min} max={max} />
          <span
            aria-hidden
            className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full"
            style={{ left: 0, width: pos(gain), background: OURS }}
          />
        </div>
        <span className="num text-right text-sm font-bold text-primary">{formatSpeedup(gain)}</span>
      </div>
    </div>
  );
}

/** Rows of stacked segments on one seconds scale. */
function StackedRows({
  rows,
  max,
  showAxis = true,
}: {
  showAxis?: boolean;
  rows: {
    key: string;
    label: string;
    segments: { label: string; seconds: number; fill: string }[];
    note?: string;
  }[];
  max: number;
}) {
  const step = max > 150 ? 50 : max > 60 ? 20 : 10;
  const grid = ticks(0, niceMax(max, step), step);
  const top = grid[grid.length - 1] ?? max;
  return (
    <div className="min-w-0 space-y-2">
      {showAxis ? (
        <div className="launch-row grid grid-cols-[2.5rem_minmax(0,1fr)_4.5rem] items-end gap-3">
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
            className="launch-row grid grid-cols-[2.5rem_minmax(0,1fr)_4.5rem] items-center gap-3"
          >
            <span className="text-xs text-muted-foreground">{row.label}</span>
            <div className="relative h-8">
              <Gridlines values={grid} min={0} max={top} />
              <div
                className="absolute inset-y-0 left-0 flex overflow-hidden rounded-md"
                style={{ width: `${(total / top) * 100}%`, gap: 2 }}
              >
                {row.segments.map((s) => {
                  const share = (s.seconds / total) * 100;
                  return (
                    <div
                      key={s.label}
                      className="flex h-full items-center justify-center overflow-hidden"
                      style={{ width: `${share}%`, background: s.fill }}
                      title={`${s.label}: ${formatSeconds(s.seconds)} s`}
                    >
                      {(s.seconds / top) * 100 > 7 ? (
                        <span
                          className={cn(
                            "num whitespace-nowrap px-1 text-2xs font-semibold",
                            (s.seconds / top) * 100 < 16 && "hidden sm:inline",
                          )}
                          style={{
                            color:
                              s.fill === OURS ? "var(--primary-foreground)" : "var(--foreground)",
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
            <span className="num text-right text-xs">
              <span className="font-semibold">{formatSeconds(total)} s</span>
              {row.note ? (
                <span className="block text-2xs text-muted-foreground">{row.note}</span>
              ) : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** One launch, phase by phase, base against this branch. */
export function LaunchAnatomy({ anatomy }: { anatomy: Anatomy[] }) {
  const max = Math.max(
    ...anatomy.flatMap((a) =>
      [a.base, a.ours].map((side) => side.reduce((s, p) => s + p.seconds, 0)),
    ),
  );
  const labels = anatomy[0]?.base.map((p) => p.label) ?? [];
  return (
    <div className="space-y-5">
      <Swatches items={labels.map((label, i) => ({ label, color: PHASE_FILLS[i] ?? OURS }))} />
      {anatomy.map((a, index) => {
        const totalBase = a.base.reduce((s, p) => s + p.seconds, 0);
        const totalOurs = a.ours.reduce((s, p) => s + p.seconds, 0);
        return (
          <div key={a.point} className="space-y-1">
            <p className="text-xs font-semibold">{a.point}</p>
            <StackedRows
              showAxis={index === 0}
              max={max}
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
                  note: `${formatSpeedup(speedup(totalBase, totalOurs))} faster`,
                },
              ]}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Start-up and steps of one launch at every point. */
export function LaunchBars({ entry }: { entry: OptEntry }) {
  const launches = entry.launches ?? [];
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
        <div key={l.label} className="space-y-1">
          <p className="text-xs font-semibold">{l.label}</p>
          <StackedRows
            showAxis={index === 0}
            max={max}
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
    </div>
  );
}

/** How each stage multiplied the row gain, as a horizontal waterfall from 1.0x. */
export function Waterfall({ ladder }: { ladder: Ladder }) {
  const final = ladder.stages[ladder.stages.length - 1]?.gain ?? 1;
  const min = 1;
  const max = niceMax(final * 1.05, 0.25);
  const grid = ticks(min, max, 0.25);
  const pos = (v: number) => ((v - min) / (max - min)) * 100;
  let previous = 1;
  return (
    <div className="space-y-2">
      <div className="waterfall-row grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3.5rem] items-end gap-3">
        <span />
        <Axis values={grid} min={min} max={max} format={(v) => `${v.toFixed(2)}x`} />
        <span />
      </div>
      {ladder.stages.map((stage, index) => {
        const from = previous;
        previous = stage.gain;
        const factor = stage.gain / from;
        const left = pos(Math.min(from, stage.gain));
        const width = Math.abs(pos(stage.gain) - pos(from));
        return (
          <div
            key={stage.label}
            className="waterfall-row grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3.5rem] items-center gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium leading-tight">{stage.label}</p>
              <p className="text-2xs leading-snug text-muted-foreground">{stage.adds}</p>
            </div>
            <div
              className="relative h-9"
              title={`${stage.label}: ${formatSpeedup(from)} → ${formatSpeedup(stage.gain)}, ${stage.source}`}
            >
              <Gridlines values={grid} min={min} max={max} />
              {index > 0 ? (
                <span
                  aria-hidden
                  className="absolute top-0 h-2 w-px bg-muted-foreground/60"
                  style={{ left: `${pos(from)}%`, top: -6 }}
                />
              ) : null}
              <div
                className="absolute top-1/2 flex h-6 -translate-y-1/2 items-center justify-center rounded-md"
                style={{
                  left: `${left}%`,
                  width: `${Math.max(width, 0.5)}%`,
                  background: factor >= 1 ? OURS : BASE,
                }}
              >
                {width > 9 ? (
                  <span
                    className="num text-2xs font-bold"
                    style={{ color: "var(--primary-foreground)" }}
                  >
                    ×{factor.toFixed(2)}
                  </span>
                ) : null}
              </div>
            </div>
            <span className="num text-right text-sm font-semibold">
              {formatSpeedup(stage.gain)}
            </span>
          </div>
        );
      })}
      <div className="waterfall-row grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_3.5rem] items-center gap-3 border-t border-border pt-2">
        <p className="text-sm font-semibold">Submitted row gain</p>
        <div className="relative h-9">
          <Gridlines values={grid} min={min} max={max} />
          <div
            className="absolute top-1/2 h-6 -translate-y-1/2 rounded-md bg-primary"
            style={{ left: 0, width: `${pos(final)}%` }}
          />
        </div>
        <span className="num text-right text-sm font-bold text-primary">
          {formatSpeedup(final)}
        </span>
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
  const grid = ticks(0, max, 20);
  const pos = (v: number) => (v / max) * 100;
  return (
    <div className="min-w-0 space-y-2">
      <div className="memory-row grid grid-cols-[5rem_minmax(0,1fr)_4rem] items-end gap-3 sm:grid-cols-[8rem_1fr_6.5rem]">
        <span />
        <Axis values={grid} min={0} max={max} format={(v) => `${v}`} />
        <span className="text-right text-2xs text-muted-foreground">layers kept</span>
      </div>
      {rows.map((p) => {
        const b = p.peakBase;
        const o = p.peakOurs ?? 0;
        const lo = b === undefined ? o : Math.min(b, o);
        const hi = b === undefined ? o : Math.max(b, o);
        return (
          <div
            key={p.label}
            className="memory-row grid grid-cols-[5rem_minmax(0,1fr)_4rem] items-center gap-3 sm:grid-cols-[8rem_1fr_6.5rem]"
          >
            <span className="truncate text-xs text-muted-foreground">{shortLabel(p.label)}</span>
            <div
              className="relative h-7"
              title={`${p.label}: base ${b === undefined ? "out of memory" : `${b.toFixed(1)} GiB`}, ours ${o.toFixed(1)} GiB`}
            >
              <Gridlines values={grid} min={0} max={max} />
              {budget ? (
                <span
                  aria-hidden
                  className="absolute inset-y-0 border-l border-dashed border-primary/60"
                  style={{ left: `${pos(budget)}%` }}
                />
              ) : null}
              <span
                aria-hidden
                className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-muted-foreground/40"
                style={{ left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%` }}
              />
              {b !== undefined ? (
                <span
                  aria-hidden
                  className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card"
                  style={{ left: `${pos(b)}%`, background: BASE }}
                />
              ) : (
                <span className="absolute left-1 top-1/2 -translate-y-1/2 text-2xs text-muted-foreground">
                  base: out of memory
                </span>
              )}
              <span
                aria-hidden
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card"
                style={{ left: `${pos(o)}%`, background: OURS }}
              />
            </div>
            <span className="num text-right text-xs">
              {p.planLayers !== undefined ? (
                <>
                  <span className="font-semibold">{p.planLayers}</span>
                  <span className="text-muted-foreground"> of 52</span>
                </>
              ) : (
                <span className="text-muted-foreground">not logged</span>
              )}
            </span>
          </div>
        );
      })}
      <div className="memory-row grid grid-cols-[5rem_minmax(0,1fr)_4rem] gap-3 sm:grid-cols-[8rem_1fr_6.5rem]">
        <span />
        <p className="text-center text-2xs text-muted-foreground">peak allocated GiB</p>
        <span />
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
    <div
      role="img"
      aria-label={`Loss gap per step at ${gap.point}, against ${gap.bandLabel}.`}
      className="h-[260px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 12, bottom: 18, left: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="step"
            type="number"
            domain={[1, data.length]}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            label={{
              value: "step",
              position: "insideBottom",
              offset: -10,
              fontSize: 11,
              fill: "var(--muted-foreground)",
            }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            width={58}
            domain={gap.domain ?? ["auto", "auto"]}
            tickFormatter={(v: number) => `${v}${unit}`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              fontSize: 12,
            }}
            formatter={(value, name) => {
              if (Array.isArray(value))
                return [`${fmt(Number(value[0]))} to ${fmt(Number(value[1]))}`, gap.bandLabel];
              return [fmt(Number(value)), name === "gap" ? "this branch − base" : String(name)];
            }}
            labelFormatter={(v) => `step ${v}`}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "var(--muted-foreground)", paddingTop: 14 }}
            iconSize={9}
            formatter={(value: string) => (value === "gap" ? "this branch − base" : gap.bandLabel)}
          />
          <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
          <Area
            dataKey="band"
            stroke="none"
            fill={BASE}
            fillOpacity={0.28}
            isAnimationActive={false}
          />
          <Line dataKey="gap" stroke={OURS} strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Contents rail that tracks the section in view. */
export function ContentsRail({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = React.useState(items[0]?.id ?? "");
  React.useEffect(() => {
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = items.find((item) => seen.get(item.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-80px 0px -60% 0px" },
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);
  const [open, setOpen] = React.useState(false);
  const navigate = (id: string) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  };
  return (
    <nav aria-label="Contents" className="contents-menu text-sm lg:sticky lg:top-24">
      <Button
        variant="ghost"
        aria-expanded={open}
        aria-controls="report-contents-list"
        onClick={() => setOpen(!open)}
        className="h-11 w-full justify-between rounded-lg border border-border bg-background px-4 lg:hidden"
      >
        <span className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          Contents
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "h-4 w-4 transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </Button>
      <p className="mb-4 hidden text-2xs font-semibold uppercase tracking-widest text-muted-foreground lg:block">
        Contents
      </p>
      <div
        id="report-contents-list"
        className={cn("contents-list mt-2 space-y-1 lg:mt-0 lg:block", open ? "block" : "hidden")}
      >
        {items.map((item, index) => (
          <Button
            key={item.id}
            type="button"
            variant="ghost"
            onClick={() => navigate(item.id)}
            aria-current={active === item.id ? "location" : undefined}
            className={cn(
              "h-auto min-h-10 w-full items-baseline justify-start gap-3 whitespace-normal rounded-none border-l-2 px-3 py-2 text-left text-sm font-normal motion-reduce:transition-none",
              active === item.id
                ? "border-primary bg-primary/5 text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="num w-4 shrink-0 text-2xs">{index + 1}</span>
            <span className="min-w-0 leading-snug">{item.label}</span>
          </Button>
        ))}
      </div>
    </nav>
  );
}

export function startupGain(entry: OptEntry) {
  const launches = entry.launches ?? [];
  return geometricMean(launches.map((l) => speedup(l.startBase, l.startOurs)));
}
