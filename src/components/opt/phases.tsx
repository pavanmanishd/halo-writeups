import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { OptEntry } from "@/data/types";
import { formatSeconds, formatSpeedup, formatShare, geometricMean, speedup } from "@/lib/format";

const phaseColors: Record<string, string> = {
  "Start-up": "var(--chart-2)",
  Tokenization: "var(--chart-1)",
  "Data processing": "var(--chart-3)",
  "Training steps": "var(--chart-5)",
};

function measuredPhases(entry: OptEntry) {
  return entry.phases.filter((phase) => phase.baseSeconds !== null && phase.oursSeconds !== null);
}

export function phaseTotals(entry: OptEntry) {
  const base = measuredPhases(entry).reduce((sum, phase) => sum + (phase.baseSeconds ?? 0), 0);
  const ours = measuredPhases(entry).reduce((sum, phase) => sum + (phase.oursSeconds ?? 0), 0);
  return { base, ours, gain: speedup(base, ours) };
}

export function PhaseChart({ entry }: { entry: OptEntry }) {
  const measured = measuredPhases(entry);
  const data = [
    { name: "Base", ...Object.fromEntries(measured.map((p) => [p.label, p.baseSeconds])) },
    { name: "Ours", ...Object.fromEntries(measured.map((p) => [p.label, p.oursSeconds])) },
  ];

  return (
    <div
      role="img"
      aria-label={`Stacked bars of the time each phase takes in one launch, base against this branch, for ${entry.row}.`}
      className="h-[132px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            unit=" s"
          />
          <YAxis
            type="category"
            dataKey="name"
            width={44}
            tick={{ fontSize: 12, fill: "var(--foreground)" }}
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
            formatter={(value: number, name: string) => [`${formatSeconds(value)} s`, name]}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "var(--muted-foreground)" }}
            iconType="square"
            iconSize={9}
          />
          {measured.map((phase) => (
            <Bar
              key={phase.label}
              dataKey={phase.label}
              stackId="run"
              fill={phaseColors[phase.label] ?? "var(--chart-2)"}
              radius={[0, 2, 2, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PhaseTable({ entry }: { entry: OptEntry }) {
  const { base, ours, gain } = phaseTotals(entry);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Phase</TableHead>
          <TableHead className="text-right">Base s</TableHead>
          <TableHead className="text-right">Ours s</TableHead>
          <TableHead className="text-right">Phase speedup</TableHead>
          <TableHead className="text-right">Share of base run</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entry.phases.map((phase) => {
          const measured = phase.baseSeconds !== null && phase.oursSeconds !== null;
          return (
            <TableRow key={phase.label}>
              <TableCell className="min-w-[9rem]">
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ background: phaseColors[phase.label] ?? "var(--chart-2)" }}
                  />
                  {phase.label}
                </span>
              </TableCell>
              <TableCell className="num text-right">
                {measured ? formatSeconds(phase.baseSeconds as number) : "—"}
              </TableCell>
              <TableCell className="num text-right">
                {measured ? formatSeconds(phase.oursSeconds as number) : "—"}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right">
                {measured ? (
                  formatSpeedup(speedup(phase.baseSeconds as number, phase.oursSeconds as number))
                ) : (
                  <span className="text-muted-foreground">1.00x, not changed</span>
                )}
              </TableCell>
              <TableCell className="num text-right text-muted-foreground">
                {measured ? formatShare(phase.baseSeconds as number, base) : "—"}
              </TableCell>
            </TableRow>
          );
        })}
        <TableRow className="border-t-2 border-border font-medium">
          <TableCell>Total, one launch</TableCell>
          <TableCell className="num text-right">{formatSeconds(base)}</TableCell>
          <TableCell className="num text-right">{formatSeconds(ours)}</TableCell>
          <TableCell className="num text-right">{formatSpeedup(gain)}</TableCell>
          <TableCell className="num text-right text-muted-foreground">100%</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

export function PhaseNotes({ entry }: { entry: OptEntry }) {
  return (
    <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
      {entry.phases
        .filter((phase) => phase.note)
        .map((phase) => (
          <li key={phase.label}>
            <span className="font-medium text-foreground">{phase.label}:</span> {phase.note}
          </li>
        ))}
      <li>
        <Badge variant="outline" className="mr-1.5 align-middle">
          basis
        </Badge>
        {entry.phaseBasis}
      </li>
    </ul>
  );
}

/** Geometric mean over the points of base whole-launch seconds over ours. */
export function launchGain(entry: OptEntry): number | null {
  if (!entry.launches?.length) return null;
  return geometricMean(entry.launches.map((launch) => speedup(launch.wholeBase, launch.wholeOurs)));
}

export function LaunchTable({ entry }: { entry: OptEntry }) {
  const launches = entry.launches;
  if (!launches?.length) return null;
  const gain = launchGain(entry) as number;
  const startGain = geometricMean(launches.map((l) => speedup(l.startBase, l.startOurs)));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Point</TableHead>
          <TableHead className="text-right">Start-up s, base / ours</TableHead>
          <TableHead className="text-right">Start-up speedup</TableHead>
          <TableHead className="text-right">Start-up share of base</TableHead>
          <TableHead className="text-right">Whole launch s, base / ours</TableHead>
          <TableHead className="text-right">Whole-launch speedup</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {launches.map((launch) => (
          <TableRow key={launch.label}>
            <TableCell className="whitespace-nowrap font-medium">{launch.label}</TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {formatSeconds(launch.startBase)} / {formatSeconds(launch.startOurs)}
            </TableCell>
            <TableCell className="num text-right">
              {formatSpeedup(speedup(launch.startBase, launch.startOurs))}
            </TableCell>
            <TableCell className="num text-right text-muted-foreground">
              {formatShare(launch.startBase, launch.wholeBase)}
            </TableCell>
            <TableCell className="num whitespace-nowrap text-right">
              {formatSeconds(launch.wholeBase)} / {formatSeconds(launch.wholeOurs)}
            </TableCell>
            <TableCell className="num text-right font-medium">
              {formatSpeedup(speedup(launch.wholeBase, launch.wholeOurs))}
            </TableCell>
          </TableRow>
        ))}
        <TableRow className="border-t-2 border-border font-medium">
          <TableCell>Geometric mean</TableCell>
          <TableCell />
          <TableCell className="num text-right">{formatSpeedup(startGain)}</TableCell>
          <TableCell />
          <TableCell />
          <TableCell className="num text-right">{formatSpeedup(gain)}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
