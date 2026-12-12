import * as React from "react";

import { Swatches } from "@/components/opt/charts";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { OptEntry, Phase } from "@/data/types";
import {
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

/**
 * Semantic phase colors.
 * Amber marks the primary scored work (Training steps on GPU rows, Tokenization on CPU rows),
 * blue marks structural data processing, neutral grey marks start-up. Red is NEVER used here
 * — it is strictly reserved for measured failures / OOM states.
 */
function colorForPhase(label: string, hasTrainingSteps: boolean): string {
  if (label === "Start-up") return "var(--phase-1)";
  if (label === "Data processing") return "var(--blue)";
  if (label === "Training steps") return "var(--yellow)";
  if (label === "Tokenization") return hasTrainingSteps ? "var(--phase-2)" : "var(--yellow)";
  return "var(--phase-3)";
}

function measuredPhases(entry: OptEntry): Phase[] {
  return entry.phases.filter((phase) => phase.baseSeconds !== null && phase.oursSeconds !== null);
}

export function phaseTotals(entry: OptEntry) {
  const base = measuredPhases(entry).reduce((sum, phase) => sum + (phase.baseSeconds ?? 0), 0);
  const ours = measuredPhases(entry).reduce((sum, phase) => sum + (phase.oursSeconds ?? 0), 0);
  return { base, ours, gain: speedup(base, ours) };
}

/**
 * Clean proportional stacked horizontal bar chart comparing Base vs. Ours across all measured
 * phases of a launch. Works cleanly on both CPU (Start-up + Tokenization + Data processing)
 * and GPU (Start-up + Training steps) entries.
 */
export function PhaseBarChart({
  entry,
  compact = false,
}: {
  entry: OptEntry;
  compact?: boolean | undefined;
}) {
  const measured = measuredPhases(entry);
  const [hoveredPhase, setHoveredPhase] = React.useState<string | null>(null);

  if (!measured.length) return null;

  const hasTrainingSteps = measured.some((p) => p.label === "Training steps");
  const totals = phaseTotals(entry);
  const maxVal = Math.max(totals.base, totals.ours, 1);
  const step = niceStep(0, maxVal, 6);
  const top = niceCeil(maxVal, step);
  const grid = makeTicks(0, top, step);

  const active = hoveredPhase ? measured.find((p) => p.label === hoveredPhase) : undefined;

  const rows = [
    {
      key: "base",
      label: "Base",
      total: totals.base,
      segments: measured.map((p) => ({
        label: p.label,
        seconds: p.baseSeconds ?? 0,
        fill: colorForPhase(p.label, hasTrainingSteps),
      })),
    },
    {
      key: "ours",
      label: "Ours",
      total: totals.ours,
      segments: measured.map((p) => ({
        label: p.label,
        seconds: p.oursSeconds ?? 0,
        fill: colorForPhase(p.label, hasTrainingSteps),
      })),
    },
  ];

  return (
    <div
      role="img"
      aria-label={`Stacked horizontal bars of phase times in one launch for ${entry.row}: base ${formatSeconds(totals.base)} s vs ours ${formatSeconds(totals.ours)} s (${formatSpeedup(totals.gain)}).`}
      className={cn(
        "min-w-0 space-y-3",
        compact ? "mb-4 rounded-lg border border-border bg-card/50 p-3.5" : "",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Swatches
          items={measured.map((phase) => ({
            label: phase.label,
            color: colorForPhase(phase.label, hasTrainingSteps),
          }))}
        />
        <span className="num inline-flex items-center rounded-full bg-yellow-dim px-2 py-0.5 font-mono text-2xs font-semibold text-yellow">
          {formatSpeedup(totals.gain)} end to end
        </span>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.75rem] items-end gap-2 sm:grid-cols-[3rem_minmax(0,1fr)_4.75rem] sm:gap-3">
          <span />
          <div className={cn("report-axis relative h-4", grid.length >= 4 && "is-multi")}>
            {grid.map((v, i) => {
              const midIndex = Math.floor((grid.length - 1) / 2);
              const keepMobile =
                grid.length < 4 || i === 0 || i === grid.length - 1 || (!compact && i === midIndex);
              return (
                <span
                  key={v}
                  data-mobile-keep={keepMobile ? "true" : undefined}
                  className={cn(
                    "num absolute whitespace-nowrap font-mono text-2xs text-ink-2",
                    i === grid.length - 1 ? "-translate-x-full" : i === 0 ? "" : "-translate-x-1/2",
                  )}
                  style={{ left: `${(v / Math.max(1e-9, top)) * 100}%` }}
                >
                  {v} s
                </span>
              );
            })}
          </div>
          <span />
        </div>

        {rows.map((row) => (
          <div
            key={row.key}
            className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.75rem] items-center gap-2 sm:grid-cols-[3rem_minmax(0,1fr)_4.75rem] sm:gap-3"
          >
            <span
              className={cn(
                "text-xs",
                row.key === "ours" ? "font-semibold text-ink" : "font-medium text-ink-2",
              )}
            >
              {row.label}
            </span>
            <div className="relative h-8">
              {grid.map((v) => (
                <span
                  key={v}
                  aria-hidden="true"
                  className="absolute inset-y-0 w-px"
                  style={{
                    left: `${(v / Math.max(1e-9, top)) * 100}%`,
                    background: "var(--track-grid)",
                  }}
                />
              ))}
              <div
                className="absolute inset-y-0 left-0 flex overflow-hidden rounded-[5px]"
                style={{ width: `${(row.total / Math.max(1e-9, top)) * 100}%`, gap: 2 }}
              >
                {row.segments.map((seg) => {
                  const share = row.total > 0 ? (seg.seconds / row.total) * 100 : 0;
                  const scalePct = (seg.seconds / Math.max(1e-9, top)) * 100;
                  const darkFill = seg.fill === "var(--yellow)" || seg.fill === "var(--blue)";
                  const isDimmed = hoveredPhase !== null && hoveredPhase !== seg.label;
                  return (
                    <div
                      key={seg.label}
                      className="flex h-full cursor-default items-center justify-center overflow-hidden transition-opacity"
                      style={{
                        width: `${share}%`,
                        minWidth: seg.seconds > 0 ? 3 : 0,
                        background: seg.fill,
                        opacity: isDimmed ? 0.45 : 1,
                      }}
                      onMouseEnter={() => setHoveredPhase(seg.label)}
                      onMouseLeave={() => setHoveredPhase(null)}
                    >
                      {scalePct > 8.5 ? (
                        <span
                          className={cn(
                            "num whitespace-nowrap px-1 font-mono text-2xs font-semibold",
                            scalePct < 15 && "hidden sm:inline",
                          )}
                          style={{
                            color: darkFill ? "var(--on-ours)" : "var(--ink)",
                          }}
                        >
                          {formatSeconds(seg.seconds)}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <span className="num text-right font-mono text-xs font-semibold text-ink">
              {formatSeconds(row.total)} s
            </span>
          </div>
        ))}
      </div>

      <div
        className="flex min-h-[1.2rem] items-center justify-between gap-2 font-mono text-[11px] text-ink-2"
        aria-live="polite"
      >
        {active && active.baseSeconds !== null && active.oursSeconds !== null ? (
          <>
            <span className="truncate font-medium text-ink">{active.label}</span>
            <span className="num shrink-0">
              {formatSeconds(active.baseSeconds)} s →{" "}
              <strong className="text-ink">{formatSeconds(active.oursSeconds)} s</strong> ·{" "}
              <strong className="text-yellow">
                {formatSpeedup(speedup(active.baseSeconds, active.oursSeconds))}
              </strong>{" "}
              ({formatShare(active.baseSeconds, totals.base)} of base)
            </span>
          </>
        ) : (
          <span>Hover a phase bar to compare base vs. branch seconds.</span>
        )}
      </div>
    </div>
  );
}

/** Backwards-compatible alias for `PhaseBarChart`. */
export function PhaseChart({ entry }: { entry: OptEntry }) {
  return <PhaseBarChart entry={entry} />;
}

export function PhaseTable({
  entry,
  showChart = true,
}: {
  entry: OptEntry;
  showChart?: boolean | undefined;
}) {
  const { base, ours, gain } = phaseTotals(entry);
  const measured = measuredPhases(entry);
  const hasTrainingSteps = measured.some((p) => p.label === "Training steps");

  return (
    <div>
      {showChart && measured.length > 0 ? <PhaseBarChart entry={entry} compact /> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Phase</TableHead>
            <TableHead className="text-right">Base (s)</TableHead>
            <TableHead className="text-right">Ours (s)</TableHead>
            <TableHead className="text-right">Phase gain</TableHead>
            <TableHead className="text-right">Share of base</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entry.phases.map((phase) => {
            const isMeasured = phase.baseSeconds !== null && phase.oursSeconds !== null;
            const phaseGain = isMeasured
              ? speedup(phase.baseSeconds as number, phase.oursSeconds as number)
              : null;
            const chipColor = colorForPhase(phase.label, hasTrainingSteps);
            return (
              <TableRow key={phase.label}>
                <TableCell className="min-w-[9rem] font-medium text-foreground">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0"
                      style={{
                        borderRadius: "var(--radius-swatch, 2px)",
                        background: isMeasured ? chipColor : "var(--track-grid)",
                      }}
                    />
                    {phase.label}
                  </span>
                </TableCell>
                <TableCell className="num text-right">
                  {isMeasured ? formatSeconds(phase.baseSeconds as number) : "—"}
                </TableCell>
                <TableCell className="num text-right font-medium text-foreground">
                  {isMeasured ? formatSeconds(phase.oursSeconds as number) : "—"}
                </TableCell>
                <TableCell className="num whitespace-nowrap text-right">
                  {phaseGain !== null ? (
                    <span className={cn(phaseGain >= 2 && "font-semibold text-yellow")}>
                      {formatSpeedup(phaseGain)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">not timed</span>
                  )}
                </TableCell>
                <TableCell className="num text-right text-muted-foreground">
                  {isMeasured ? formatShare(phase.baseSeconds as number, base) : "—"}
                </TableCell>
              </TableRow>
            );
          })}
          <TableRow className="border-t-2 border-border font-medium text-foreground">
            <TableCell>Total, one launch</TableCell>
            <TableCell className="num text-right">{formatSeconds(base)}</TableCell>
            <TableCell className="num text-right font-semibold">{formatSeconds(ours)}</TableCell>
            <TableCell className="num text-right font-semibold text-yellow">
              {formatSpeedup(gain)}
            </TableCell>
            <TableCell className="num text-right text-muted-foreground">100%</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

export function PhaseNotes({ entry }: { entry: OptEntry }) {
  return (
    <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
      {entry.phases
        .filter((phase) => phase.note)
        .map((phase) => (
          <li key={phase.label}>
            <span className="font-medium text-foreground">{phase.label}:</span>{" "}
            {renderInlineCode(phase.note ?? "")}
          </li>
        ))}
      <li>
        <Badge variant="outline" className="mr-1.5 align-middle">
          basis
        </Badge>
        {renderInlineCode(entry.phaseBasis)}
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
    <div className="mt-5">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Point</TableHead>
            <TableHead className="text-right">
              Start-up (s)
              <span className="block text-[11px] font-normal">base / ours</span>
            </TableHead>
            <TableHead className="text-right">Start-up gain</TableHead>
            <TableHead className="text-right">Start-up share</TableHead>
            <TableHead className="text-right">
              Whole launch (s)
              <span className="block text-[11px] font-normal">base / ours</span>
            </TableHead>
            <TableHead className="text-right">Launch gain</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {launches.map((launch) => (
            <TableRow key={launch.label}>
              <TableCell className="whitespace-nowrap font-medium text-foreground">
                {launch.label}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right">
                {formatSeconds(launch.startBase)} / {formatSeconds(launch.startOurs)}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right">
                {formatSpeedup(speedup(launch.startBase, launch.startOurs))}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right text-muted-foreground">
                {formatShare(launch.startBase, launch.wholeBase)}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right">
                {formatSeconds(launch.wholeBase)} / {formatSeconds(launch.wholeOurs)}
              </TableCell>
              <TableCell className="num whitespace-nowrap text-right font-semibold text-foreground">
                {formatSpeedup(speedup(launch.wholeBase, launch.wholeOurs))}
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="border-t-2 border-border font-medium text-foreground">
            <TableCell>Geometric mean</TableCell>
            <TableCell />
            <TableCell className="num text-right">{formatSpeedup(startGain)}</TableCell>
            <TableCell />
            <TableCell />
            <TableCell className="num text-right font-semibold text-yellow">
              {formatSpeedup(gain)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
