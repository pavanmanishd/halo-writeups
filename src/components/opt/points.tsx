import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ResponsiveContainer } from "recharts";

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

function CheckList({ checks }: { checks: KitCheck[] }) {
  if (!checks.length) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {checks.map((check) => (
        <Badge key={check.name} variant={check.ok ? "ok" : "destructive"} className="normal-case">
          {check.name} {check.ok ? "ok" : "fail"}
        </Badge>
      ))}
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
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={92}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              fontSize: 12,
            }}
            formatter={(value: number, name: string) => [
              `${formatNumber(value, value < 100 ? 2 : 1)} ${entry.unit}`,
              name === "base" ? "Base" : "Ours",
            ]}
            labelFormatter={(_label, payload) => {
              const first = payload && payload[0];
              return first ? (first.payload as { full: string }).full : "";
            }}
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
  );
}

export function ChartLegend() {
  return (
    <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-chart-2" /> Base
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-chart-1" /> Ours
      </span>
    </div>
  );
}

export function PointsTable({ entry }: { entry: OptEntry }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Point</TableHead>
          <TableHead className="text-right">Base {entry.unit}</TableHead>
          <TableHead className="text-right">Ours {entry.unit}</TableHead>
          <TableHead className="text-right">Speedup</TableHead>
          <TableHead className="text-right">Peak GiB</TableHead>
          <TableHead>Kit checks</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entry.points.map((point) => {
          const fits = point.fits !== false;
          return (
            <TableRow key={point.label}>
              <TableCell className="whitespace-nowrap font-medium">{point.label}</TableCell>
              <TableCell className="num text-right">
                {fits ? formatNumber(point.base, point.base < 100 ? 2 : 1) : "—"}
              </TableCell>
              <TableCell className="num text-right">
                {fits || point.oursOnly ? formatNumber(point.ours, point.ours < 100 ? 2 : 1) : "—"}
              </TableCell>
              <TableCell className="num text-right font-medium">
                {fits ? formatSpeedup(point.ours / point.base) : "—"}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right text-muted-foreground">
                {point.peakBase !== undefined && point.peakOurs !== undefined
                  ? `${point.peakBase.toFixed(1)} / ${point.peakOurs.toFixed(1)}`
                  : point.oursOnly && point.peakOurs !== undefined
                    ? `out of memory / ${point.peakOurs.toFixed(1)}`
                    : "—"}
              </TableCell>
              <TableCell className="min-w-[16rem]">
                {fits ? (
                  <CheckList checks={point.checks} />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {point.oursOnly
                      ? "fits on this branch only, so it is left out of the row gain"
                      : "does not fit on either side"}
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
