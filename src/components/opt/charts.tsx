import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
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
import { formatSpeedup, geometricMean, speedup } from "@/lib/format";

const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" };
const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 6,
  fontSize: 12,
};
const legendStyle = { fontSize: 11, color: "var(--muted-foreground)" };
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

/** Row gain per stage as a ladder of bars, widest last. */
export function LadderBars({ ladder }: { ladder: Ladder }) {
  const max = Math.max(...ladder.stages.map((stage) => stage.gain));
  return (
    <ol className="space-y-3">
      {ladder.stages.map((stage, index) => (
        <li key={stage.label} className="grid gap-1 sm:grid-cols-[13rem_1fr] sm:gap-4">
          <div>
            <p className="text-sm font-medium">{stage.label}</p>
            <p className="text-xs leading-snug text-muted-foreground">{stage.adds}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-5 flex-1 rounded-sm bg-muted">
              <div
                className="h-5 rounded-sm"
                style={{
                  width: `${(stage.gain / max) * 100}%`,
                  background: seqColor(index, ladder.stages.length),
                }}
                title={`${stage.label}: ${formatSpeedup(stage.gain)}, ${stage.source}`}
              />
            </div>
            <span className="num w-14 text-right text-sm font-semibold">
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
  const data = ladder.pointLabels.map((label, i) => ({
    label: shortLabel(label),
    full: label,
    ...Object.fromEntries(ladder.stages.map((stage) => [stage.label, stage.points[i]])),
  }));
  return (
    <div
      role="img"
      aria-label="Grouped bars of the speedup at every point for each stage of the branch."
      className="h-[280px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
          barGap={2}
          barCategoryGap="18%"
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval={0} />
          <YAxis
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            domain={[0, "auto"]}
            tickFormatter={(v: number) => `${v}x`}
          />
          <ReferenceLine y={1} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={tooltipStyle}
            formatter={(value: number, name: string) => [formatSpeedup(value), name]}
            labelFormatter={(_l, payload) =>
              (payload?.[0]?.payload as { full?: string })?.full ?? ""
            }
          />
          <Legend wrapperStyle={legendStyle} iconType="square" iconSize={9} />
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
  );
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
  const curve = Array.from({ length: 51 }, (_, i) => {
    const p = i / 50;
    return {
      p,
      both: 1 / ((1 - p) / a + p / s),
      stepsOnly: 1 / (1 - p + p / s),
    };
  });
  const measured = launches.map((l) => ({
    p: 1 - l.startBase / l.wholeBase,
    measured: speedup(l.wholeBase, l.wholeOurs),
    label: l.label,
  }));

  return (
    <div
      role="img"
      aria-label="Whole-launch speedup against the share of a base launch spent in training steps, model curves and measured points."
      className="h-[300px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart margin={{ top: 8, right: 16, bottom: 18, left: -8 }}>
          <CartesianGrid stroke="var(--border)" />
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
              offset: -10,
              fontSize: 11,
              fill: "var(--muted-foreground)",
            }}
          />
          <YAxis
            type="number"
            domain={[1, Math.ceil(s * 4) / 4]}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v.toFixed(2)}x`}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value: number, name: string) => [formatSpeedup(value), name]}
            labelFormatter={(v: number) => `steps ${Math.round(v * 100)}% of the base launch`}
          />
          <Legend wrapperStyle={{ ...legendStyle, paddingTop: 14 }} iconSize={9} />
          <Line
            data={curve}
            dataKey="stepsOnly"
            name="steps only, start-up unchanged"
            stroke={BASE}
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            isAnimationActive={false}
          />
          <Line
            data={curve}
            dataKey="both"
            name={`steps ${formatSpeedup(s)} and start-up ${formatSpeedup(a)}`}
            stroke={OURS}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Scatter
            data={measured}
            dataKey="measured"
            name="measured launches"
            fill="var(--foreground)"
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Peak allocated memory per point, both sides. */
export function MemoryChart({ entry }: { entry: OptEntry }) {
  const data = entry.points
    .filter((p) => p.peakOurs !== undefined)
    .map((p) => ({
      label: shortLabel(p.label),
      full: p.label,
      base: p.peakBase ?? null,
      ours: p.peakOurs,
    }));
  return (
    <div
      role="img"
      aria-label="Peak allocated GiB at every point, base against this branch."
      className="h-[260px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
          barGap={2}
          barCategoryGap="22%"
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval={0} />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} unit=" GiB" width={64} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={tooltipStyle}
            formatter={(value, name) => [
              typeof value === "number" ? `${value.toFixed(1)} GiB` : "out of memory",
              name === "base" ? "Base" : "Ours",
            ]}
            labelFormatter={(_l, payload) =>
              (payload?.[0]?.payload as { full?: string })?.full ?? ""
            }
          />
          <Legend
            wrapperStyle={legendStyle}
            iconType="square"
            iconSize={9}
            formatter={(value: string) => (value === "base" ? "Base" : "Ours")}
          />
          <Bar dataKey="base" fill={BASE} radius={[2, 2, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="ours" fill={OURS} radius={[2, 2, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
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
          <TableHead className="text-right">Peak GiB, base</TableHead>
          <TableHead className="text-right">Peak GiB, ours</TableHead>
          <TableHead className="text-right">Layers left out of a checkpoint</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => (
          <TableRow key={p.label}>
            <TableCell className="whitespace-nowrap font-medium">{p.label}</TableCell>
            <TableCell className="num text-right">
              {p.peakBase !== undefined ? p.peakBase.toFixed(1) : "out of memory"}
            </TableCell>
            <TableCell className="num text-right">{p.peakOurs?.toFixed(1)}</TableCell>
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
    <div
      role="img"
      aria-label={`Training loss at every step at ${curve.point}, base against this branch.`}
      className="h-[240px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 18, left: -8 }}>
          <CartesianGrid stroke="var(--border)" />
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
              offset: -10,
              fontSize: 11,
              fill: "var(--muted-foreground)",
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
            contentStyle={tooltipStyle}
            formatter={(value: number, name: string) => [
              value.toFixed(4),
              name === "base" ? "Base" : "Ours",
            ]}
            labelFormatter={(v: number) => `step ${v}`}
          />
          <Legend
            wrapperStyle={{ ...legendStyle, paddingTop: 14 }}
            iconSize={9}
            formatter={(value: string) => (value === "base" ? "Base" : "Ours")}
          />
          <Line
            dataKey="base"
            stroke={BASE}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="ours"
            stroke={OURS}
            strokeWidth={2}
            strokeDasharray="6 3"
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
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
          <TableHead className="text-right">Step-1 loss, base / ours</TableHead>
          <TableHead className="text-right">Gap</TableHead>
          <TableHead className="text-right">Mean loss, base / ours</TableHead>
          <TableHead className="text-right">Gap</TableHead>
          <TableHead className="text-right">Base repeats' mean loss</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.point}>
            <TableCell className="whitespace-nowrap font-medium">{r.point}</TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {r.step1Base.toFixed(4)} / {r.step1Ours.toFixed(4)}
            </TableCell>
            <TableCell className="num text-right">{pct(r.step1Base, r.step1Ours)}</TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {r.meanBase.toFixed(4)} / {r.meanOurs.toFixed(4)}
            </TableCell>
            <TableCell className="num text-right">{(r.meanOurs - r.meanBase).toFixed(4)}</TableCell>
            <TableCell className="num whitespace-nowrap text-right text-muted-foreground">
              {r.baseRange[0] === r.baseRange[1]
                ? `${r.baseRange[0].toFixed(4)}, all equal`
                : `${r.baseRange[0].toFixed(4)} to ${r.baseRange[1].toFixed(4)}`}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
