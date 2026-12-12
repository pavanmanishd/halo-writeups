import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { rowGain } from "@/data/entries";
import type { Ladder, LossCurve, NumericsRow, OptEntry } from "@/data/types";
import {
  formatSeconds,
  formatSpeedup,
  geometricMean,
  makeTicks,
  niceCeil,
  niceStep,
  speedup,
} from "@/lib/format";

const axisTick = { fontSize: 11, fill: "var(--ink-2)" };
const BASE = "var(--chart-2)";
const OURS = "var(--chart-1)";

const seqColor = (index: number, count: number) => {
  const steps =
    count <= 2 ? [2, 4] : count === 3 ? [1, 3, 4] : count === 4 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5];
  return `var(--seq-${steps[Math.min(index, steps.length - 1)]})`;
};

function shortLabel(label: string) {
  return label.replace("seq ", "").replace(", batch ", "×");
}

export function useIsCompact(maxWidth = 540): boolean {
  const [compact, setCompact] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [maxWidth]);

  return compact;
}

export interface SwatchItem {
  label: string;
  color: string;
  ring?: boolean | undefined;
  variant?: "square" | "line" | "dashed" | "band" | "dot" | undefined;
}

/** High-contrast header legend swatches replacing low-contrast Recharts <Legend> elements. */
export function Swatches({ items }: { items: SwatchItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink">
      {items.map((item) => {
        const variant = item.variant ?? "square";
        return (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {variant === "line" ? (
              <span
                aria-hidden="true"
                className="inline-block h-[2.5px] w-3.5 rounded-full"
                style={{ background: item.color }}
              />
            ) : variant === "dashed" ? (
              <span
                aria-hidden="true"
                className="inline-block w-3.5"
                style={{ borderTop: `2px dashed ${item.color}` }}
              />
            ) : variant === "band" ? (
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-3.5 border"
                style={{
                  borderRadius: "var(--radius-swatch, 2px)",
                  background: `color-mix(in srgb, ${item.color} 32%, transparent)`,
                  borderColor: `color-mix(in srgb, ${item.color} 65%, transparent)`,
                }}
              />
            ) : variant === "dot" ? (
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-surface"
                style={{ background: item.color }}
              />
            ) : (
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 shrink-0"
                style={{
                  borderRadius: "var(--radius-swatch, 2px)",
                  background: item.ring ? "transparent" : item.color,
                  boxShadow: item.ring ? `inset 0 0 0 2px ${item.color}` : undefined,
                }}
              />
            )}
            <span className="text-ink-2">{item.label}</span>
          </span>
        );
      })}
    </div>
  );
}

export interface TooltipPayloadItem {
  name?: string | number | undefined;
  dataKey?: string | number | undefined;
  value?: unknown;
  color?: string | undefined;
  stroke?: string | undefined;
  fill?: string | undefined;
  payload?: Record<string, unknown> | undefined;
}

export interface ReportTooltipProps {
  active?: boolean | undefined;
  payload?: ReadonlyArray<TooltipPayloadItem> | undefined;
  label?: string | number | undefined;
  labelFormatter?:
    | ((
        label: string | number | undefined,
        payload: ReadonlyArray<TooltipPayloadItem>,
      ) => React.ReactNode)
    | undefined;
  valueFormatter?: ((value: unknown, name: string, item: TooltipPayloadItem) => string) | undefined;
  nameFormatter?: ((name: string, item: TooltipPayloadItem) => string) | undefined;
  colorResolver?: ((item: TooltipPayloadItem) => string) | undefined;
  excludeKeys?: string[] | undefined;
  renderExtra?:
    | ((
        label: string | number | undefined,
        payload: ReadonlyArray<TooltipPayloadItem>,
      ) => React.ReactNode)
    | undefined;
}

/**
 * Shared WCAG-AA/AAA contrast-safe tooltip for Recharts.
 * Never tints text with low-contrast series fills — always renders labels in --ink / --ink-2
 * paired with an explicit 2px-radius color swatch.
 */
export function ReportTooltip({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
  nameFormatter,
  colorResolver,
  excludeKeys,
  renderExtra,
}: ReportTooltipProps) {
  if (!active || !payload?.length) return null;

  const heading = labelFormatter ? labelFormatter(label, payload) : label;
  const visible = payload.filter(
    (item) =>
      item.value !== undefined &&
      item.value !== null &&
      (!excludeKeys || !excludeKeys.includes(String(item.dataKey ?? ""))),
  );
  const extra = renderExtra ? renderExtra(label, payload) : null;

  if (!visible.length && !extra) return null;

  return (
    <div className="report-tooltip">
      {heading !== undefined && heading !== "" ? (
        <div className="report-tooltip-label">{heading}</div>
      ) : null}
      {visible.map((item, idx) => {
        const rawName = String(item.name ?? item.dataKey ?? "");
        const displayName = nameFormatter ? nameFormatter(rawName, item) : rawName;
        const displayValue = valueFormatter
          ? valueFormatter(item.value, rawName, item)
          : typeof item.value === "number"
            ? String(item.value)
            : Array.isArray(item.value)
              ? item.value.join(" – ")
              : String(item.value ?? "");
        const swatchColor =
          (colorResolver ? colorResolver(item) : undefined) ??
          item.color ??
          item.stroke ??
          item.fill ??
          "var(--chart-1)";

        return (
          <div key={`${rawName}-${idx}`} className="report-tooltip-row">
            <span className="report-tooltip-name">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 shrink-0"
                style={{
                  borderRadius: "var(--radius-swatch, 2px)",
                  background: swatchColor,
                }}
              />
              <span className="truncate">{displayName}</span>
            </span>
            <span className="report-tooltip-val">{displayValue}</span>
          </div>
        );
      })}
      {extra}
    </div>
  );
}

/** Row gain per stage as a ladder of bars, widest last. */
export function LadderBars({ ladder }: { ladder: Ladder }) {
  const max = Math.max(...ladder.stages.map((stage) => stage.gain));
  return (
    <ol className="space-y-3">
      {ladder.stages.map((stage, index) => (
        <li key={stage.label} className="grid gap-1 sm:grid-cols-[13rem_1fr] sm:gap-4">
          <div>
            <p className="m-0 text-sm font-medium text-ink">{stage.label}</p>
            <p className="m-0 text-xs leading-snug text-ink-2">{stage.adds}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-5 flex-1 overflow-hidden rounded-[4px] bg-muted">
              <div
                className="h-5 rounded-[4px]"
                style={{
                  width: `${(stage.gain / max) * 100}%`,
                  background: seqColor(index, ladder.stages.length),
                }}
                title={`${stage.label}: ${formatSpeedup(stage.gain)}, ${stage.source}`}
              />
            </div>
            <span className="num w-14 text-right font-mono text-sm font-semibold text-ink">
              {formatSpeedup(stage.gain)}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Speedup per point for every stage, grouped by point. */
export function LadderChart({ ladder }: { ladder: Ladder }) {
  const compact = useIsCompact(540);
  const data = ladder.pointLabels.map((label, i) => ({
    label: shortLabel(label),
    full: label,
    ...Object.fromEntries(ladder.stages.map((stage) => [stage.label, stage.points[i]])),
  }));

  const maxVal = Math.max(1.25, ...ladder.stages.flatMap((s) => s.points));
  const yStep = niceStep(0, maxVal * 1.06, 5);
  const yTop = niceCeil(maxVal * 1.04, yStep);
  const yTicks = makeTicks(0, yTop, yStep);
  const angleTicks = compact && data.length > 4;

  return (
    <div className="space-y-3">
      <Swatches
        items={[
          ...ladder.stages.map((stage, index) => ({
            label: stage.label,
            color: seqColor(index, ladder.stages.length),
          })),
          { label: "1.0x base", color: "var(--ink-2)", variant: "dashed" as const },
        ]}
      />
      <div
        role="img"
        aria-label="Grouped bars of the speedup at every point for each stage of the branch."
        className="h-[268px] w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 8, bottom: angleTicks ? 12 : 2, left: -10 }}
            barGap={2}
            barCategoryGap="18%"
          >
            <CartesianGrid vertical={false} stroke="var(--track-grid)" />
            <XAxis
              dataKey="label"
              tick={angleTicks ? { ...axisTick, fontSize: 10 } : axisTick}
              tickLine={false}
              axisLine={false}
              interval={0}
              angle={angleTicks ? -38 : 0}
              textAnchor={angleTicks ? "end" : "middle"}
              height={angleTicks ? 48 : 26}
            />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              domain={[0, yTop]}
              ticks={yTicks}
              tickFormatter={(v: number) => (yStep >= 1 ? `${v}x` : `${v.toFixed(1)}x`)}
            />
            <ReferenceLine y={1} stroke="var(--ink-2)" strokeDasharray="3 3" />
            <Tooltip
              cursor={{ fill: "var(--hover)" }}
              content={
                <ReportTooltip
                  labelFormatter={(_l, payload) =>
                    String((payload?.[0]?.payload as { full?: string } | undefined)?.full ?? "")
                  }
                  valueFormatter={(value) => formatSpeedup(Number(value))}
                />
              }
            />
            {ladder.stages.map((stage, index) => (
              <Bar
                key={stage.label}
                dataKey={stage.label}
                fill={seqColor(index, ladder.stages.length)}
                radius={[2, 2, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface MeasuredLaunchPoint {
  p: number;
  measured: number;
  label: string;
  wholeBase: number;
  wholeOurs: number;
  startBase: number;
  startOurs: number;
}

/**
 * Whole-launch gain against the steps' share of a base launch. The curves are
 * 1 / ((1 - p) / a + p / s) with s the row gain and a the start-up gain; the dots
 * are the measured points.
 */
export function EndToEndChart({ entry }: { entry: OptEntry }) {
  const launches = entry.launches ?? [];
  if (!launches.length) return null;

  const s = rowGain(entry);
  const a = geometricMean(launches.map((l) => speedup(l.startBase, l.startOurs)));
  const evalBoth = (p: number) => 1 / ((1 - p) / a + p / s);
  const evalStepsOnly = (p: number) => 1 / (1 - p + p / s);

  const measured: MeasuredLaunchPoint[] = launches.map((l) => ({
    p: 1 - l.startBase / l.wholeBase,
    measured: speedup(l.wholeBase, l.wholeOurs),
    label: l.label,
    wholeBase: l.wholeBase,
    wholeOurs: l.wholeOurs,
    startBase: l.startBase,
    startOurs: l.startOurs,
  }));

  // Merge analytical curve samples and measured launch points into one sorted dataset so
  // Recharts hover lookup reliably highlights measured Scatter dots alongside both curves.
  const combined = [
    ...Array.from({ length: 51 }, (_, i) => {
      const p = i / 50;
      return {
        p,
        both: evalBoth(p),
        stepsOnly: evalStepsOnly(p),
        measured: undefined as number | undefined,
        measuredLabel: undefined as string | undefined,
      };
    }),
    ...measured.map((m) => ({
      p: m.p,
      both: evalBoth(m.p),
      stepsOnly: evalStepsOnly(m.p),
      measured: m.measured,
      measuredLabel: m.label,
    })),
  ].sort((x, y) => x.p - y.p);

  const maxY = Math.max(s, ...measured.map((m) => m.measured));
  const yStep = niceStep(1, maxY * 1.04, 5);
  const yTop = niceCeil(maxY * 1.03, yStep);
  const yTicks = makeTicks(1, yTop, yStep);

  return (
    <div className="space-y-3">
      <Swatches
        items={[
          {
            label: `steps ${formatSpeedup(s)} and start-up ${formatSpeedup(a)}`,
            color: OURS,
            variant: "line",
          },
          { label: "steps only, start-up unchanged", color: BASE, variant: "dashed" },
          { label: "measured launches", color: "var(--ink)", variant: "dot" },
        ]}
      />
      <div
        role="img"
        aria-label="Whole-launch speedup against the share of a base launch spent in training steps, model curves and measured points."
        className="h-[280px] w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={combined} margin={{ top: 10, right: 16, bottom: 22, left: -4 }}>
            <CartesianGrid stroke="var(--track-grid)" />
            <XAxis
              type="number"
              dataKey="p"
              domain={[0, 1]}
              ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
              tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              label={{
                value: "training steps' share of a base launch",
                position: "insideBottom",
                offset: -14,
                fontSize: 11,
                fill: "var(--ink-2)",
              }}
            />
            <YAxis
              type="number"
              domain={[1, yTop]}
              ticks={yTicks}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => (yStep >= 1 ? `${v.toFixed(1)}x` : `${v.toFixed(2)}x`)}
            />
            <Tooltip
              content={
                <ReportTooltip
                  labelFormatter={(v) =>
                    typeof v === "number" ? `Steps ${Math.round(v * 100)}% of base launch` : ""
                  }
                  valueFormatter={(value) => formatSpeedup(Number(value))}
                  nameFormatter={(name) =>
                    name === "stepsOnly"
                      ? "Steps only (a = 1)"
                      : name === "both"
                        ? "Steps + start-up model"
                        : name
                  }
                  colorResolver={(item) =>
                    item.dataKey === "measured"
                      ? "var(--ink)"
                      : item.dataKey === "stepsOnly"
                        ? BASE
                        : OURS
                  }
                  excludeKeys={["measured"]}
                  renderExtra={(hoveredLabel, payload) => {
                    const pVal =
                      typeof hoveredLabel === "number"
                        ? hoveredLabel
                        : Number((payload?.[0]?.payload as { p?: number } | undefined)?.p ?? NaN);
                    if (!Number.isFinite(pVal)) return null;
                    const nearby = measured.filter((m) => Math.abs(m.p - pVal) <= 0.025);
                    if (!nearby.length) return null;
                    return (
                      <div className="mt-1.5 border-t border-border pt-1.5">
                        {nearby.map((m) => (
                          <div key={m.label} className="report-tooltip-row">
                            <span className="report-tooltip-name">
                              <span
                                aria-hidden="true"
                                className="inline-block h-2 w-2 shrink-0 rounded-full bg-ink"
                              />
                              <span className="truncate font-medium text-ink">{m.label}</span>
                            </span>
                            <span className="report-tooltip-val">
                              {formatSpeedup(m.measured)}{" "}
                              <span className="font-normal text-ink-2">
                                ({formatSeconds(m.wholeBase)}→{formatSeconds(m.wholeOurs)} s)
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
              }
            />
            <Line
              dataKey="stepsOnly"
              name="stepsOnly"
              stroke={BASE}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 3.5, fill: BASE, stroke: "var(--popover)", strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
            <Line
              dataKey="both"
              name="both"
              stroke={OURS}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3.5, fill: OURS, stroke: "var(--popover)", strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
            <Scatter
              dataKey="measured"
              name="Measured launch"
              fill="var(--ink)"
              stroke="var(--surface)"
              strokeWidth={2}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Peak allocated memory per point, both sides. */
export function MemoryChart({ entry }: { entry: OptEntry }) {
  const compact = useIsCompact(540);
  const data = entry.points
    .filter((p) => p.peakOurs !== undefined)
    .map((p) => ({
      label: shortLabel(p.label),
      full: p.label,
      base: p.peakBase ?? null,
      ours: p.peakOurs,
    }));
  const angleTicks = compact && data.length > 4;

  return (
    <div className="space-y-3">
      <Swatches
        items={[
          { label: "Base", color: BASE },
          { label: "Ours", color: OURS },
        ]}
      />
      <div
        role="img"
        aria-label="Peak allocated GiB at every point, base against this branch."
        className="h-[250px] w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, bottom: angleTicks ? 12 : 0, left: -10 }}
            barGap={2}
            barCategoryGap="22%"
          >
            <CartesianGrid vertical={false} stroke="var(--track-grid)" />
            <XAxis
              dataKey="label"
              tick={angleTicks ? { ...axisTick, fontSize: 10 } : axisTick}
              tickLine={false}
              axisLine={false}
              interval={0}
              angle={angleTicks ? -38 : 0}
              textAnchor={angleTicks ? "end" : "middle"}
              height={angleTicks ? 48 : 26}
            />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} unit=" GiB" width={64} />
            <Tooltip
              cursor={{ fill: "var(--hover)" }}
              content={
                <ReportTooltip
                  labelFormatter={(_l, payload) =>
                    String((payload?.[0]?.payload as { full?: string } | undefined)?.full ?? "")
                  }
                  nameFormatter={(name) => (name === "base" ? "Base" : "Ours")}
                  valueFormatter={(value) =>
                    typeof value === "number" ? `${value.toFixed(1)} GiB` : "out of memory"
                  }
                />
              }
            />
            <Bar dataKey="base" fill={BASE} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="ours" fill={OURS} radius={[2, 2, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function PlanTable({ entry }: { entry: OptEntry }) {
  const rows = entry.points.filter((p) => p.peakOurs !== undefined);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Point</TableHead>
          <TableHead className="text-right">Base peak (GiB)</TableHead>
          <TableHead className="text-right">Ours peak (GiB)</TableHead>
          <TableHead className="text-right">Layers uncheckpointed</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => (
          <TableRow key={p.label}>
            <TableCell className="whitespace-nowrap font-medium text-foreground">
              {p.label}
            </TableCell>
            <TableCell className="num text-right">
              {p.peakBase !== undefined ? (
                p.peakBase.toFixed(1)
              ) : (
                <span className="font-medium text-red">OOM</span>
              )}
            </TableCell>
            <TableCell className="num text-right font-medium text-foreground">
              {p.peakOurs?.toFixed(1)}
            </TableCell>
            <TableCell className="num text-right">
              {p.planLayers !== undefined ? `${p.planLayers} of 52` : "not logged"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Loss at every step of one launch, base against this branch. */
export function LossChart({ curve }: { curve: LossCurve }) {
  const data = curve.base.map((b, i) => ({ step: i + 1, base: b, ours: curve.ours[i] }));
  return (
    <div className="space-y-3">
      <Swatches
        items={[
          { label: "Base", color: BASE, variant: "line" },
          { label: "Ours", color: OURS, variant: "dashed" },
        ]}
      />
      <div
        role="img"
        aria-label={`Training loss at every step at ${curve.point}, base against this branch.`}
        className="h-[236px] w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 22, left: -4 }}>
            <CartesianGrid stroke="var(--track-grid)" />
            <XAxis
              dataKey="step"
              type="number"
              domain={[1, data.length]}
              tick={axisTick}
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
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              domain={["auto", "auto"]}
              width={56}
            />
            <Tooltip
              content={
                <ReportTooltip
                  labelFormatter={(v) => `Step ${v}`}
                  nameFormatter={(name) => (name === "base" ? "Base" : "Ours")}
                  valueFormatter={(value) => Number(value).toFixed(4)}
                />
              }
            />
            <Line
              dataKey="base"
              stroke={BASE}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3.5, fill: BASE, stroke: "var(--popover)", strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
            <Line
              dataKey="ours"
              stroke={OURS}
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={false}
              activeDot={{ r: 3.5, fill: OURS, stroke: "var(--popover)", strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function pct(a: number, b: number) {
  const value = ((b - a) / Math.abs(a)) * 100;
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function NumericsTable({ rows }: { rows: NumericsRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Point</TableHead>
          <TableHead className="text-right">
            Step-1 loss
            <span className="block text-[11px] font-normal">base / ours</span>
          </TableHead>
          <TableHead className="text-right">Step-1 gap</TableHead>
          <TableHead className="text-right">
            Mean loss
            <span className="block text-[11px] font-normal">base / ours</span>
          </TableHead>
          <TableHead className="text-right">Mean gap</TableHead>
          <TableHead className="text-right">
            Base repeats
            <span className="block text-[11px] font-normal">mean-loss range</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.point}>
            <TableCell className="whitespace-nowrap font-medium text-foreground">
              {r.point}
            </TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {r.step1Base.toFixed(4)} / {r.step1Ours.toFixed(4)}
            </TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {pct(r.step1Base, r.step1Ours)}
            </TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {r.meanBase.toFixed(4)} / {r.meanOurs.toFixed(4)}
            </TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {(r.meanOurs - r.meanBase >= 0 ? "+" : "") + (r.meanOurs - r.meanBase).toFixed(4)}
            </TableCell>
            <TableCell className="num whitespace-nowrap text-right text-muted-foreground">
              {r.baseRange[0] === r.baseRange[1]
                ? `${r.baseRange[0].toFixed(4)} (identical)`
                : `${r.baseRange[0].toFixed(4)} – ${r.baseRange[1].toFixed(4)}`}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
