import * as React from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ReportTooltip, Swatches } from "@/components/opt/charts";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { KitCheck, OptEntry } from "@/data/types";
import { formatNumber, formatSpeedup } from "@/lib/format";

/**
 * Compact kit-check summary pill: collapses all-passing rows to a crisp `✓ N/N ok`
 * toggleable pill (saving ~180px of horizontal table bloat) while prominently surfacing
 * any failed check in semantic red.
 */
function CheckList({ checks }: { checks: KitCheck[] }) {
  const [expanded, setExpanded] = React.useState(false);

  if (!checks.length) return <span className="text-xs text-muted-foreground">—</span>;
  const failed = checks.filter((c) => !c.ok);
  const passed = checks.length - failed.length;

  if (failed.length > 0) {
    return (
      <span className="flex flex-wrap items-center gap-1">
        {failed.map((check) => (
          <Badge key={check.name} variant="destructive" className="normal-case">
            {check.name} fail
          </Badge>
        ))}
        {passed > 0 ? (
          <span className="num font-mono text-2xs text-muted-foreground">+{passed} ok</span>
        ) : null}
      </span>
    );
  }

  const names = checks.map((c) => c.name).join(", ");
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        title={`All checks passed: ${names}`}
        aria-expanded={expanded}
        className="num inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-edge bg-card px-2 py-0.5 font-mono text-2xs font-medium text-ink transition-colors hover:border-ink-2"
      >
        <span aria-hidden="true" className="text-yellow">
          ✓
        </span>
        <span>
          {passed}/{checks.length} ok
        </span>
      </button>
      {expanded ? (
        <span className="flex max-w-[16rem] flex-wrap gap-1 pt-0.5">
          {checks.map((check) => (
            <span
              key={check.name}
              className="rounded-[3px] border border-border bg-surface px-1.5 py-px font-mono text-[10.5px] text-ink-2"
            >
              {check.name}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

export function PointsChart({ entry }: { entry: OptEntry }) {
  const rows = entry.points.filter((point) => point.fits !== false);
  const data = rows.map((point) => ({
    label: point.label.replace("seq ", "").replace("whole sample", "sample"),
    base: point.base,
    ours: point.ours,
    full: point.label,
  }));

  return (
    <div className="space-y-3">
      <ChartLegend />
      <div
        role="img"
        aria-label={`${entry.unit} at each point of ${entry.row}, base against this branch.`}
        style={{ height: Math.max(160, data.length * 34 + 40) }}
        className="w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
            barGap={2}
          >
            <CartesianGrid horizontal={false} stroke="var(--track-grid)" />
            <XAxis
              type="number"
              tick={{ fontSize: 11, fill: "var(--ink-2)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={92}
              tick={{ fontSize: 11, fill: "var(--ink-2)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--hover)" }}
              content={
                <ReportTooltip
                  labelFormatter={(_label, payload) =>
                    String((payload?.[0]?.payload as { full?: string } | undefined)?.full ?? "")
                  }
                  nameFormatter={(name) => (name === "base" ? "Base" : "Ours")}
                  valueFormatter={(value) => {
                    const n = Number(value);
                    return `${formatNumber(n, n < 100 ? 2 : 1)} ${entry.unit}`;
                  }}
                />
              }
            />
            <Bar
              dataKey="base"
              fill="var(--chart-2)"
              radius={[0, 2, 2, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="ours"
              fill="var(--chart-1)"
              radius={[0, 2, 2, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function ChartLegend() {
  return (
    <Swatches
      items={[
        { label: "Base", color: "var(--chart-2)" },
        { label: "Ours", color: "var(--chart-1)" },
      ]}
    />
  );
}

export function PointsTable({ entry }: { entry: OptEntry }) {
  const hasPeak = entry.points.some((p) => p.peakBase !== undefined || p.peakOurs !== undefined);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Point</TableHead>
          <TableHead className="text-right">
            Base
            <span className="block text-[11px] font-normal">{entry.unit}</span>
          </TableHead>
          <TableHead className="text-right">
            Ours
            <span className="block text-[11px] font-normal">{entry.unit}</span>
          </TableHead>
          <TableHead className="text-right">Speedup</TableHead>
          {hasPeak ? (
            <TableHead className="text-right">
              Peak GiB
              <span className="block text-[11px] font-normal">base / ours</span>
            </TableHead>
          ) : null}
          <TableHead>Kit checks</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entry.points.map((point) => {
          const fits = point.fits !== false;
          return (
            <TableRow key={point.label}>
              <TableCell className="whitespace-nowrap font-medium text-foreground">
                {point.label}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right">
                {fits ? formatNumber(point.base, point.base < 100 ? 2 : 1) : "—"}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right font-medium text-foreground">
                {fits || point.oursOnly ? formatNumber(point.ours, point.ours < 100 ? 2 : 1) : "—"}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right font-semibold text-foreground">
                {fits ? (
                  <span className="text-yellow">{formatSpeedup(point.ours / point.base)}</span>
                ) : (
                  "—"
                )}
              </TableCell>
              {hasPeak ? (
                <TableCell className="num whitespace-nowrap text-right text-muted-foreground">
                  {point.peakBase !== undefined && point.peakOurs !== undefined ? (
                    `${point.peakBase.toFixed(1)} / ${point.peakOurs.toFixed(1)}`
                  ) : point.oursOnly && point.peakOurs !== undefined ? (
                    <>
                      <span className="font-medium text-red">OOM</span> /{" "}
                      {point.peakOurs.toFixed(1)}
                    </>
                  ) : (
                    "—"
                  )}
                </TableCell>
              ) : null}
              <TableCell className="whitespace-nowrap">
                {fits ? (
                  <CheckList checks={point.checks} />
                ) : (
                  <span className="whitespace-normal text-xs text-muted-foreground">
                    {point.oursOnly
                      ? "Fits on this branch only (excluded from row gain)"
                      : "Does not fit on either side"}
                  </span>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
