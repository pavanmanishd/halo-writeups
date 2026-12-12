import * as React from "react";
import { Clock, Layers, RotateCcw, SlidersHorizontal, Terminal, Zap } from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { Swatches } from "@/components/opt/charts";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import type { CpuPhase, Launch, OptEntry, OptPoint, OptSwitch } from "@/data/types";
import {
  formatInteger,
  formatNumber,
  formatSeconds,
  formatShare,
  formatSpeedup,
  renderInlineCode,
  speedup,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const LOG_MIN_STEPS = 25;
const LOG_MAX_STEPS = 10_000;
const LOG_SPAN = Math.log(LOG_MAX_STEPS / LOG_MIN_STEPS);
const SLIDER_TICKS = [25, 100, 500, 2000, 10_000] as const;

function shortPointLabel(label: string): string {
  return label.replace(/^seq\s+/i, "").replace(/,\s*batch\s+/i, " × ");
}

/** Convert a display point label like "seq 6k, batch 8" to Halo CLI format "6144x8". */
function toCliPoint(label: string): string | null {
  const seqMatch = label.match(/seq\s+(\d+(?:\.\d+)?)k/i);
  const batchMatch = label.match(/batch\s+(\d+)/i);
  if (!seqMatch?.[1] || !batchMatch?.[1]) return null;
  const seqTokens = Math.round(Number(seqMatch[1]) * 1024);
  const batch = Number(batchMatch[1]);
  if (!Number.isFinite(seqTokens) || !Number.isFinite(batch) || seqTokens <= 0 || batch <= 0) {
    return null;
  }
  return `${seqTokens}x${batch}`;
}

/** Derive steady-state units processed per training step (samples or tokens) from point label & entry unit. */
function unitsPerStepForPoint(
  point: OptPoint,
  entry: OptEntry,
): { perStep: number; unitNoun: string } | null {
  const seqMatch = point.label.match(/seq\s+(\d+(?:\.\d+)?)k/i);
  const batchMatch = point.label.match(/batch\s+(\d+)/i);
  if (!seqMatch?.[1] || !batchMatch?.[1]) return null;
  const seqTokens = Math.round(Number(seqMatch[1]) * 1024);
  const batch = Number(batchMatch[1]);
  if (!Number.isFinite(seqTokens) || !Number.isFinite(batch) || seqTokens <= 0 || batch <= 0) {
    return null;
  }
  if (entry.unit.toLowerCase().includes("sample")) {
    return { perStep: batch, unitNoun: "samples" };
  }
  return { perStep: seqTokens * batch, unitNoun: "tokens" };
}

/** Determine the reference row's measured step count (e.g., 100 on GRPO, 25 on SFT LoRA). */
function referenceStepCount(entry: OptEntry): number {
  if (entry.runShape?.steps && entry.runShape.steps > 0) {
    return entry.runShape.steps;
  }
  const sources = [entry.phaseBasis, ...entry.phases.map((p) => p.note ?? "")];
  for (const text of sources) {
    const match = text.match(/steps?\s+\d+\s*(?:to|[-–])\s*(\d+)/i);
    if (match?.[1]) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed > 1) return parsed;
    }
  }
  return 25;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 60) return `${formatSeconds(seconds)} s`;
  const rounded = Math.round(seconds);
  if (rounded < 3600) {
    const mins = Math.floor(rounded / 60);
    const secs = rounded % 60;
    return `${mins}m ${secs}s`;
  }
  const totalMins = Math.round(rounded / 60);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hours}h ${mins}m`;
}

function formatCompactCount(count: number): string {
  if (count >= 1_000_000_000) return `${(count / 1_000_000_000).toFixed(2)}B`;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 10_000) return `${(count / 1_000).toFixed(1)}k`;
  return formatInteger(count);
}

function stepsToSlider(steps: number): number {
  const clamped = Math.min(LOG_MAX_STEPS, Math.max(LOG_MIN_STEPS, steps));
  return Math.round((Math.log(clamped / LOG_MIN_STEPS) / LOG_SPAN) * 1000);
}

function sliderToSteps(sliderVal: number): number {
  const raw = LOG_MIN_STEPS * Math.exp((sliderVal / 1000) * LOG_SPAN);
  if (raw < 50) return Math.max(LOG_MIN_STEPS, Math.round(raw));
  if (raw < 200) return Math.round(raw / 5) * 5;
  if (raw < 1000) return Math.round(raw / 10) * 10;
  if (raw < 5000) return Math.round(raw / 50) * 50;
  return Math.min(LOG_MAX_STEPS, Math.round(raw / 100) * 100);
}

function extractFullBaseSha(entry: OptEntry): string {
  for (const cmd of entry.reproduce) {
    const match = cmd.code.match(/--base\s+([0-9a-f]{7,40})/i);
    if (match?.[1]) return match[1];
  }
  return entry.baseRef;
}

function extractDefaultMeasurePoint(entry: OptEntry): string | null {
  for (const cmd of entry.reproduce) {
    const match = cmd.code.match(/--point\s+(\d+x\d+)/i);
    if (match?.[1]) return match[1];
  }
  return null;
}

function formatEnvLines(assignments: string[]): string[] {
  if (!assignments.length) return [];
  const lines: string[] = [];
  const perLine = assignments.length <= 2 ? assignments.length : 3;
  for (let i = 0; i < assignments.length; i += perLine) {
    lines.push(`${assignments.slice(i, i + perLine).join(" ")} \\`);
  }
  return lines;
}

interface AmdahlCandidate {
  point: OptPoint;
  launch: Launch;
  perStep: number;
  unitNoun: string;
}

/**
 * Interactive Amdahl wall-clock projection calculator for GPU optimization tracks.
 * Combines measured median start-up (TTFS) with verified steady-state throughput to project
 * end-to-end training wall time across run lengths from 25 to 10,000 steps.
 */
export function AmdahlRunCalculator({ entry }: { entry: OptEntry }) {
  const candidates = React.useMemo<AmdahlCandidate[]>(() => {
    const launches = entry.launches ?? [];
    if (!launches.length) return [];
    const byLabel = new Map(launches.map((l) => [l.label, l]));
    const out: AmdahlCandidate[] = [];
    for (const point of entry.points) {
      if (point.fits === false || point.base <= 0 || point.ours <= 0) continue;
      const launch = byLabel.get(point.label);
      if (!launch) continue;
      const shape = unitsPerStepForPoint(point, entry);
      if (!shape) continue;
      out.push({ point, launch, perStep: shape.perStep, unitNoun: shape.unitNoun });
    }
    return out;
  }, [entry]);

  const refSteps = React.useMemo(() => referenceStepCount(entry), [entry]);

  const defaultLabel = React.useMemo(() => {
    const preferred = candidates.find((c) => c.point.label === entry.phasePoint);
    return preferred?.point.label ?? candidates[0]?.point.label ?? "";
  }, [candidates, entry.phasePoint]);

  const [selectedLabel, setSelectedLabel] = React.useState(defaultLabel);
  const [steps, setSteps] = React.useState(refSteps);

  React.useEffect(() => {
    setSelectedLabel(defaultLabel);
    setSteps(refSteps);
  }, [entry.slug, defaultLabel, refSteps]);

  const active = candidates.find((c) => c.point.label === selectedLabel) ?? candidates[0];
  if (!active) return null;

  const { point, launch, perStep, unitNoun } = active;
  const steadySteps = Math.max(0, steps - 1);
  const secPerStepBase = perStep / point.base;
  const secPerStepOurs = perStep / point.ours;

  const baseStepsSec = steadySteps * secPerStepBase;
  const oursStepsSec = steadySteps * secPerStepOurs;
  const baseTotalSec = launch.startBase + baseStepsSec;
  const oursTotalSec = launch.startOurs + oursStepsSec;
  const savedSec = baseTotalSec - oursTotalSec;
  const effectiveSpeedup = speedup(baseTotalSec, oursTotalSec);
  const steadySpeedup = point.ours / point.base;
  const measuredRefSpeedup = speedup(launch.wholeBase, launch.wholeOurs);

  const maxTotal = Math.max(baseTotalSec, oursTotalSec, 1);
  const baseBarPct = (baseTotalSec / maxTotal) * 100;
  const oursBarPct = (oursTotalSec / maxTotal) * 100;
  const baseStartShare = (launch.startBase / Math.max(1e-9, baseTotalSec)) * 100;
  const oursStartShare = (launch.startOurs / Math.max(1e-9, oursTotalSec)) * 100;

  const presets = [
    { label: `Ref row (${refSteps})`, value: refSteps },
    { label: "500 steps", value: 500 },
    { label: "2,000 steps", value: 2000 },
    { label: "10,000 steps", value: 10_000 },
  ];

  const totalUnits = steps * perStep;

  return (
    <div className="min-w-0 space-y-5">
      {/* Controls: Point selector + Run-length slider */}
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-2xs font-medium uppercase tracking-wider text-ink-2">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Measured point
            </span>
            <span className="num font-mono text-2xs text-ink-2">
              {formatNumber(point.base, point.base < 100 ? 2 : 1)} →{" "}
              <strong className="text-ink">
                {formatNumber(point.ours, point.ours < 100 ? 2 : 1)}
              </strong>{" "}
              {entry.unit} ({formatSpeedup(steadySpeedup)} steady)
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select measured point">
            {candidates.map((c) => {
              const isSelected = c.point.label === active.point.label;
              return (
                <button
                  key={c.point.label}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedLabel(c.point.label)}
                  className={cn(
                    "num cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                    isSelected
                      ? "border-yellow/55 bg-yellow-dim font-semibold text-yellow"
                      : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
                  )}
                >
                  {shortPointLabel(c.point.label)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 rounded-[10px] border border-border bg-card shadow-[var(--hl)] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor={`amdahl-slider-${entry.slug}`} className="text-xs font-medium text-ink">
              Training run length
            </label>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="num font-mono text-sm font-semibold text-ink">
                {formatInteger(steps)} steps
              </span>
              <span className="num font-mono text-2xs text-ink-2">
                ({formatCompactCount(totalUnits)} {unitNoun})
              </span>
            </div>
          </div>

          <Slider
            id={`amdahl-slider-${entry.slug}`}
            aria-label="Training run length in steps"
            min={0}
            max={1000}
            step={10}
            value={[stepsToSlider(steps)]}
            onValueChange={(vals) => {
              const first = vals[0];
              if (first !== undefined) setSteps(sliderToSteps(first));
            }}
            className="py-1"
          />

          <div className="relative h-4" aria-hidden="true">
            {SLIDER_TICKS.map((tick, idx) => {
              const pct = (stepsToSlider(tick) / 1000) * 100;
              return (
                <span
                  key={tick}
                  className={cn(
                    "num absolute whitespace-nowrap font-mono text-[10.5px] text-ink-2",
                    idx === 0
                      ? ""
                      : idx === SLIDER_TICKS.length - 1
                        ? "-translate-x-full"
                        : "-translate-x-1/2",
                  )}
                  style={{ left: `${pct}%` }}
                >
                  {tick >= 1000 ? `${tick / 1000}k` : tick}
                </span>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {presets.map((preset) => {
              const isSelected = steps === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSteps(preset.value)}
                  className={cn(
                    "num cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[11.5px] transition-colors",
                    isSelected
                      ? "border-yellow/55 bg-yellow-dim font-semibold text-yellow"
                      : "border-border bg-surface text-ink-2 hover:border-edge hover:text-ink",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Output KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-live="polite">
        <div className="min-w-0 rounded-[10px] border border-yellow/45 bg-yellow-dim/60 p-3 shadow-[var(--hl),0_0_24px_-12px_var(--yellow)]">
          <div className="font-mono text-2xs text-ink-2">Effective speedup</div>
          <div className="num mt-1 font-mono text-lg font-bold tracking-tight text-yellow">
            {formatSpeedup(effectiveSpeedup)}
          </div>
          <div className="num mt-0.5 font-mono text-[10.5px] text-ink-2">
            ∞-step limit {formatSpeedup(steadySpeedup)}
          </div>
        </div>

        <div className="min-w-0 rounded-[10px] border border-border bg-card shadow-[var(--hl)] p-3">
          <div className="font-mono text-2xs text-ink-2">Wall-clock saved</div>
          <div className="num mt-1 font-mono text-lg font-semibold tracking-tight text-ink">
            {savedSec >= 0 ? `−${formatDuration(savedSec)}` : `+${formatDuration(-savedSec)}`}
          </div>
          <div className="num mt-0.5 font-mono text-[10.5px] text-ink-2">
            {Math.round(((baseTotalSec - oursTotalSec) / Math.max(1e-9, baseTotalSec)) * 100)}%
            shorter
          </div>
        </div>

        <div className="min-w-0 rounded-[10px] border border-border bg-card shadow-[var(--hl)] p-3">
          <div className="font-mono text-2xs text-ink-2">Base total time</div>
          <div className="num mt-1 font-mono text-lg font-semibold tracking-tight text-ink-2">
            {formatDuration(baseTotalSec)}
          </div>
          <div className="num mt-0.5 font-mono text-[10.5px] text-ink-2">
            {formatSeconds(launch.startBase)} s start-up
          </div>
        </div>

        <div className="min-w-0 rounded-[10px] border border-border bg-card shadow-[var(--hl)] p-3">
          <div className="font-mono text-2xs text-ink-2">Ours total time</div>
          <div className="num mt-1 font-mono text-lg font-semibold tracking-tight text-ink">
            {formatDuration(oursTotalSec)}
          </div>
          <div className="num mt-0.5 font-mono text-[10.5px] text-ink-2">
            {formatSeconds(launch.startOurs)} s start-up
          </div>
        </div>
      </div>

      {/* 2-Segment Proportional Bar: Start-up vs Steady Training Steps */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Swatches
            items={[
              { label: "Start-up (to step 1)", color: "var(--phase-1)" },
              { label: "Base steady steps", color: "var(--chart-2)" },
              { label: "Ours steady steps", color: "var(--chart-1)" },
            ]}
          />
          {steps === refSteps ? (
            <span className="num inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[10.5px] text-ink-2">
              Measured {refSteps}-step launch: {formatSeconds(launch.wholeBase)} →{" "}
              <strong className="text-ink">{formatSeconds(launch.wholeOurs)} s</strong> (
              {formatSpeedup(measuredRefSpeedup)})
            </span>
          ) : null}
        </div>

        <div className="space-y-2">
          {/* Base bar */}
          <div className="grid grid-cols-[3rem_minmax(0,1fr)_4.75rem] items-center gap-2.5 sm:grid-cols-[3.5rem_minmax(0,1fr)_5.5rem]">
            <span className="text-xs font-medium text-ink-2">Base</span>
            <div className="relative h-8 rounded-[5px] bg-hover/70">
              <div
                className="absolute inset-y-0 left-0 flex overflow-hidden rounded-[5px]"
                style={{ width: `${baseBarPct}%`, gap: 2 }}
              >
                <div
                  className="flex h-full items-center justify-center overflow-hidden"
                  style={{
                    width: `${baseStartShare}%`,
                    minWidth: 3,
                    background: "var(--phase-1)",
                  }}
                  title={`Base start-up: ${formatDuration(launch.startBase)} (${Math.round(baseStartShare)}%)`}
                >
                  {baseStartShare * (baseBarPct / 100) > 16 ? (
                    <span className="num whitespace-nowrap px-1 font-mono text-2xs font-semibold text-ink">
                      {Math.round(baseStartShare)}%
                    </span>
                  ) : null}
                </div>
                <div
                  className="flex h-full items-center justify-center overflow-hidden"
                  style={{
                    width: `${Math.max(0, 100 - baseStartShare)}%`,
                    minWidth: steadySteps > 0 ? 3 : 0,
                    background: "var(--chart-2)",
                  }}
                  title={`Base steps: ${formatDuration(baseStepsSec)} (${Math.round(100 - baseStartShare)}%)`}
                >
                  {(100 - baseStartShare) * (baseBarPct / 100) > 16 ? (
                    <span className="num whitespace-nowrap px-1 font-mono text-2xs font-semibold text-ink">
                      {Math.round(100 - baseStartShare)}%
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <span className="num text-right font-mono text-xs text-ink-2">
              {formatDuration(baseTotalSec)}
            </span>
          </div>

          {/* Ours bar */}
          <div className="grid grid-cols-[3rem_minmax(0,1fr)_4.75rem] items-center gap-2.5 sm:grid-cols-[3.5rem_minmax(0,1fr)_5.5rem]">
            <span className="text-xs font-semibold text-ink">Ours</span>
            <div className="relative h-8 rounded-[5px] bg-hover/70">
              <div
                className="absolute inset-y-0 left-0 flex overflow-hidden rounded-[5px]"
                style={{ width: `${oursBarPct}%`, gap: 2 }}
              >
                <div
                  className="flex h-full items-center justify-center overflow-hidden"
                  style={{
                    width: `${oursStartShare}%`,
                    minWidth: 3,
                    background: "var(--phase-1)",
                  }}
                  title={`Ours start-up: ${formatDuration(launch.startOurs)} (${Math.round(oursStartShare)}%)`}
                >
                  {oursStartShare * (oursBarPct / 100) > 16 ? (
                    <span className="num whitespace-nowrap px-1 font-mono text-2xs font-semibold text-ink">
                      {Math.round(oursStartShare)}%
                    </span>
                  ) : null}
                </div>
                <div
                  className="flex h-full items-center justify-center overflow-hidden"
                  style={{
                    width: `${Math.max(0, 100 - oursStartShare)}%`,
                    minWidth: steadySteps > 0 ? 3 : 0,
                    background: "var(--chart-1)",
                  }}
                  title={`Ours steps: ${formatDuration(oursStepsSec)} (${Math.round(100 - oursStartShare)}%)`}
                >
                  {(100 - oursStartShare) * (oursBarPct / 100) > 16 ? (
                    <span
                      className="num whitespace-nowrap px-1 font-mono text-2xs font-semibold"
                      style={{ color: "var(--on-ours)" }}
                    >
                      {Math.round(100 - oursStartShare)}%
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <span className="num text-right font-mono text-xs font-semibold text-ink">
              {formatDuration(oursTotalSec)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 font-mono text-[11px] text-ink-2">
          <span>
            Start-up share: Base {Math.round(baseStartShare)}% · Ours {Math.round(oursStartShare)}%
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            Projected from measured start-up + steady step rates
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive stage-by-stage breakdown for CPU data-processing & tokenization tracks.
 * Clicking any stage inspects exact Base vs. Head seconds, per-stage speedup,
 * percentage of total time saved, and the exact engineering mechanism.
 */
export function CpuStageExplorer({ entry }: { entry: OptEntry }) {
  const phases = React.useMemo(() => entry.cpuPhases ?? [], [entry.cpuPhases]);

  const defaultIndex = React.useMemo(() => {
    if (!phases.length) return 0;
    let bestIdx = 0;
    let bestSaved = -Infinity;
    phases.forEach((p, idx) => {
      const saved = p.baseS - p.headS;
      if (saved > bestSaved) {
        bestSaved = saved;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [phases]);

  const [selectedIdx, setSelectedIdx] = React.useState(defaultIndex);

  React.useEffect(() => {
    setSelectedIdx(defaultIndex);
  }, [entry.slug, defaultIndex]);

  if (!phases.length) return null;

  const active: CpuPhase = phases[selectedIdx] ?? phases[0]!;
  const totalBase = phases.reduce((sum, p) => sum + p.baseS, 0);
  const totalHead = phases.reduce((sum, p) => sum + p.headS, 0);
  const totalSaved = Math.max(1e-9, totalBase - totalHead);
  const maxStageBase = Math.max(...phases.map((p) => Math.max(p.baseS, p.headS)), 0.1);

  const activeSaved = active.baseS - active.headS;
  const activeSavedShare = (activeSaved / totalSaved) * 100;
  const activeEliminated = active.headS <= 0;
  const activeGain = activeEliminated ? null : active.baseS / active.headS;

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Swatches
          items={[
            { label: "Base stage time", color: "var(--chart-2)" },
            { label: "This branch", color: "var(--chart-1)" },
          ]}
        />
        <span className="num inline-flex items-center gap-1.5 rounded-full bg-yellow-dim px-2.5 py-0.5 font-mono text-2xs font-semibold text-yellow">
          {formatSeconds(totalBase)} s → {formatSeconds(totalHead)} s (−
          {formatSeconds(totalBase - totalHead)} s)
        </span>
      </div>

      {/* Clickable stage rows with proportional Base vs Ours bars */}
      <div className="space-y-2" role="group" aria-label="Select CPU bake stage to inspect">
        {phases.map((phase, idx) => {
          const isSelected = idx === selectedIdx;
          const eliminated = phase.headS <= 0;
          const stageGain = eliminated ? null : phase.baseS / phase.headS;
          const saved = phase.baseS - phase.headS;
          const savedShare = Math.round((saved / totalSaved) * 100);
          const basePct = (phase.baseS / maxStageBase) * 100;
          const headPct = (phase.headS / maxStageBase) * 100;

          return (
            <button
              key={phase.stage}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedIdx(idx)}
              className={cn(
                "w-full cursor-pointer rounded-lg border p-3 text-left transition-colors",
                isSelected
                  ? "border-yellow/55 bg-card shadow-2xs"
                  : "border-border bg-card/55 hover:border-edge hover:bg-card",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-ink sm:text-[13px]">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-block h-2 w-2 shrink-0 rounded-full",
                      isSelected ? "bg-yellow" : "bg-edge",
                    )}
                  />
                  <span className="truncate">{phase.stage}</span>
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="num hidden font-mono text-2xs text-ink-2 sm:inline">
                    {savedShare}% of savings
                  </span>
                  <span
                    className={cn(
                      "num rounded-full px-2 py-0.5 font-mono text-2xs font-semibold",
                      eliminated
                        ? "bg-blue-dim text-blue"
                        : stageGain !== null && stageGain >= 5
                          ? "bg-yellow-dim text-yellow"
                          : "bg-hover text-ink",
                    )}
                  >
                    {eliminated ? "eliminated" : formatSpeedup(stageGain ?? 1)}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 space-y-1.5">
                <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_4.25rem] items-center gap-2">
                  <span className="font-mono text-[10.5px] text-ink-2">Base</span>
                  <div className="h-2.5 w-full overflow-hidden rounded-[3px] bg-hover">
                    <div
                      className="h-full rounded-[3px]"
                      style={{
                        width: `${basePct}%`,
                        minWidth: phase.baseS > 0 ? 4 : 0,
                        background: "var(--chart-2)",
                      }}
                    />
                  </div>
                  <span className="num text-right font-mono text-[11px] text-ink-2">
                    {formatSeconds(phase.baseS)} s
                  </span>
                </div>

                <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_4.25rem] items-center gap-2">
                  <span className="font-mono text-[10.5px] font-medium text-ink">Ours</span>
                  <div className="h-2.5 w-full overflow-hidden rounded-[3px] bg-hover">
                    <div
                      className="h-full rounded-[3px]"
                      style={{
                        width: `${headPct}%`,
                        minWidth: phase.headS > 0 ? 4 : 0,
                        background: "var(--chart-1)",
                      }}
                    />
                  </div>
                  <span className="num text-right font-mono text-[11px] font-semibold text-ink">
                    {phase.headS <= 0 ? "0.00 s" : `${formatSeconds(phase.headS)} s`}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Stage Mechanism Inspector */}
      <div
        className="rounded-[10px] border border-border bg-card shadow-[var(--hl)] p-3.5 sm:p-4"
        style={{ boxShadow: "inset 3px 0 0 var(--yellow)" }}
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ink sm:text-sm">
            <Layers className="h-3.5 w-3.5 text-yellow" aria-hidden="true" />
            <span>{active.stage}</span>
          </div>
          <span className="num font-mono text-2xs font-medium text-ink-2">
            −{formatSeconds(activeSaved)} s saved ({activeSavedShare.toFixed(1)}% of total savings)
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-md border border-border bg-surface px-2.5 py-2">
            <div className="font-mono text-[10.5px] text-ink-2">Base time</div>
            <div className="num mt-0.5 font-mono text-sm font-semibold text-ink-2">
              {formatSeconds(active.baseS)} s
            </div>
            <div className="num font-mono text-[10px] text-ink-2">
              {formatShare(active.baseS, totalBase)} of base
            </div>
          </div>

          <div className="rounded-md border border-border bg-surface px-2.5 py-2">
            <div className="font-mono text-[10.5px] text-ink-2">Ours time</div>
            <div className="num mt-0.5 font-mono text-sm font-semibold text-ink">
              {active.headS <= 0 ? "0.00 s" : `${formatSeconds(active.headS)} s`}
            </div>
            <div className="num font-mono text-[10px] text-ink-2">
              {formatShare(active.headS, totalHead)} of ours
            </div>
          </div>

          <div className="rounded-md border border-border bg-surface px-2.5 py-2">
            <div className="font-mono text-[10.5px] text-ink-2">Stage speedup</div>
            <div className="num mt-0.5 font-mono text-sm font-bold text-yellow">
              {activeEliminated ? "Eliminated" : formatSpeedup(activeGain ?? 1)}
            </div>
            <div className="font-mono text-[10px] text-ink-2">
              {activeEliminated ? "removed inline" : "within kit clock"}
            </div>
          </div>

          <div className="rounded-md border border-border bg-surface px-2.5 py-2">
            <div className="font-mono text-[10.5px] text-ink-2">Share of savings</div>
            <div className="num mt-0.5 font-mono text-sm font-semibold text-ink">
              {activeSavedShare.toFixed(1)}%
            </div>
            <div className="num font-mono text-[10px] text-ink-2">
              −{formatSeconds(activeSaved)} s cut
            </div>
          </div>
        </div>

        {active.note ? (
          <p className="mt-3 mb-0 text-xs leading-relaxed text-ink-2">
            <strong className="font-medium text-ink">Mechanism: </strong>
            {renderInlineCode(active.note)}
          </p>
        ) : null}
      </div>
    </div>
  );
}

interface CliPointOption {
  cli: string;
  label: string;
  short: string;
  oursOnly: boolean;
}

/**
 * Interactive Halo `compare.py` command and `HALO_*` feature-flag builder.
 * Dynamically updates copy-ready shell commands across `run` vs `measure` modes,
 * workload points, and branch-specific `HALO_*` switches.
 */
export function HaloCommandBuilder({ entry }: { entry: OptEntry }) {
  const switches: OptSwitch[] = React.useMemo(() => entry.switches ?? [], [entry.switches]);
  const fullBaseSha = React.useMemo(() => extractFullBaseSha(entry), [entry]);

  const pointOptions = React.useMemo<CliPointOption[]>(() => {
    const out: CliPointOption[] = [];
    for (const point of entry.points) {
      // Skip points that fit neither side (e.g., 32k on opt-inkling)
      if (point.fits === false && !point.oursOnly) continue;
      const cli = toCliPoint(point.label);
      if (!cli) continue;
      out.push({
        cli,
        label: point.label,
        short: shortPointLabel(point.label),
        oursOnly: Boolean(point.oursOnly),
      });
    }
    return out;
  }, [entry.points]);

  const hasPoints = pointOptions.length > 0;
  const defaultMeasureCli = React.useMemo(() => {
    const fromCmd = extractDefaultMeasurePoint(entry);
    if (fromCmd && pointOptions.some((p) => p.cli === fromCmd)) return fromCmd;
    return pointOptions[0]?.cli ?? "";
  }, [entry, pointOptions]);

  const [mode, setMode] = React.useState<"run" | "measure">("run");
  const [selectedPoint, setSelectedPoint] = React.useState<string>("all");
  const [switchState, setSwitchState] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(switches.map((s) => [s.env, true])),
  );

  React.useEffect(() => {
    setMode("run");
    setSelectedPoint("all");
    setSwitchState(Object.fromEntries(switches.map((s) => [s.env, true])));
  }, [entry.slug, switches]);

  const handleModeChange = (nextMode: "run" | "measure") => {
    setMode(nextMode);
    if (nextMode === "measure") {
      if (selectedPoint === "all" || !pointOptions.some((p) => p.cli === selectedPoint)) {
        setSelectedPoint(defaultMeasureCli);
      }
    } else if (selectedPoint !== "all") {
      const opt = pointOptions.find((p) => p.cli === selectedPoint);
      if (!opt || opt.oursOnly) {
        setSelectedPoint("all");
      }
    }
  };

  const toggleSwitch = (env: string, checked: boolean) => {
    setSwitchState((prev) => ({ ...prev, [env]: checked }));
  };

  const setAllSwitches = (enabled: boolean) => {
    setSwitchState(Object.fromEntries(switches.map((s) => [s.env, enabled])));
  };

  const allEnabled = switches.every((s) => switchState[s.env] !== false);
  const allDisabled = switches.every((s) => switchState[s.env] === false);

  const envAssignments = React.useMemo(() => {
    const out: string[] = [];
    for (const sw of switches) {
      const isOn = switchState[sw.env] !== false;
      if (sw.optIn) {
        if (isOn) out.push(`${sw.env}=${sw.defaultVal}`);
      } else {
        if (!isOn) out.push(`${sw.env}=${sw.offVal}`);
      }
    }
    return out;
  }, [switches, switchState]);

  const activeMeasurePoint =
    pointOptions.find((p) => p.cli === selectedPoint)?.cli ?? defaultMeasureCli;

  const command = React.useMemo(() => {
    const envLines = formatEnvLines(envAssignments);
    const indent = envLines.length > 0 ? "  " : "";

    if (mode === "run") {
      const parts: string[] = [
        ...envLines,
        `${indent}python scripts/benchmarks/reference/compare.py run ${entry.row} \\`,
      ];
      if (hasPoints && selectedPoint !== "all") {
        parts.push(`${indent}  --points ${selectedPoint} \\`);
      }
      parts.push(`${indent}  --base ${fullBaseSha} --repeats 3`);
      return parts.join("\n");
    }

    if (hasPoints && activeMeasurePoint) {
      return [
        ...envLines,
        `${indent}python scripts/benchmarks/reference/compare.py measure ${entry.row} \\`,
        `${indent}  --point ${activeMeasurePoint}`,
      ].join("\n");
    }

    return [
      ...envLines,
      `${indent}python scripts/benchmarks/reference/compare.py measure ${entry.row}`,
    ].join("\n");
  }, [envAssignments, mode, entry.row, hasPoints, selectedPoint, fullBaseSha, activeMeasurePoint]);

  const matchingNote = React.useMemo(() => {
    const target = mode === "run" ? "compare.py run" : "compare.py measure";
    return entry.reproduce.find((c) => c.code.includes(target))?.note;
  }, [entry.reproduce, mode]);

  const activePointObj = pointOptions.find((p) => p.cli === selectedPoint);

  return (
    <div className="panel my-5 min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink sm:text-sm">
          <Terminal className="h-4 w-4 text-yellow" aria-hidden="true" />
          <span>Interactive Halo command builder</span>
        </div>
        <span className="font-mono text-2xs text-ink-2">
          branch <code className="text-ink">{entry.branch}</code>
        </span>
      </div>

      {/* Mode toggle */}
      <div className="mt-4 space-y-2">
        <span className="block font-mono text-2xs font-medium uppercase tracking-wider text-ink-2">
          Benchmark mode
        </span>
        <div
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          role="group"
          aria-label="Benchmark command mode"
        >
          <button
            type="button"
            aria-pressed={mode === "run"}
            onClick={() => handleModeChange("run")}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors",
              mode === "run"
                ? "border-yellow/55 bg-yellow-dim/70 text-ink"
                : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
            )}
          >
            <span className="block text-xs font-semibold text-ink">
              Official 3-repeat paired run
            </span>
            <span className="mt-0.5 block font-mono text-2xs text-ink-2">
              compare.py run · interleaved A/B
            </span>
          </button>

          <button
            type="button"
            aria-pressed={mode === "measure"}
            onClick={() => handleModeChange("measure")}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors",
              mode === "measure"
                ? "border-yellow/55 bg-yellow-dim/70 text-ink"
                : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
            )}
          >
            <span className="block text-xs font-semibold text-ink">
              {hasPoints ? "Single-point quick check" : "Single-launch quick check"}
            </span>
            <span className="mt-0.5 block font-mono text-2xs text-ink-2">
              compare.py measure · current checkout
            </span>
          </button>
        </div>
      </div>

      {/* Point selector (GPU tracks with multiple seq×batch points) */}
      {hasPoints ? (
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-2xs font-medium uppercase tracking-wider text-ink-2">
              {mode === "run" ? "Row points (--points)" : "Workload point (--point)"}
            </span>
            {mode === "run" && selectedPoint !== "all" ? (
              <span className="font-mono text-[10.5px] text-blue">
                Diagnostic subset — use All points for official score
              </span>
            ) : null}
            {mode === "measure" && activePointObj?.oursOnly ? (
              <span className="font-mono text-[10.5px] text-yellow">
                Fits this branch only (base OOMs)
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select workload point">
            {mode === "run" ? (
              <button
                type="button"
                aria-pressed={selectedPoint === "all"}
                onClick={() => setSelectedPoint("all")}
                className={cn(
                  "cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                  selectedPoint === "all"
                    ? "border-yellow/55 bg-yellow-dim font-semibold text-yellow"
                    : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
                )}
              >
                All points (official)
              </button>
            ) : null}

            {pointOptions
              .filter((opt) => mode === "measure" || !opt.oursOnly)
              .map((opt) => {
                const isSelected =
                  mode === "measure" ? activeMeasurePoint === opt.cli : selectedPoint === opt.cli;
                return (
                  <button
                    key={opt.cli}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedPoint(opt.cli)}
                    className={cn(
                      "num cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                      isSelected
                        ? "border-yellow/55 bg-yellow-dim font-semibold text-yellow"
                        : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
                    )}
                  >
                    {opt.cli}
                    {opt.oursOnly ? " · head" : ""}
                  </button>
                );
              })}
          </div>
        </div>
      ) : null}

      {/* HALO_* feature-flag toggles (populated on GPU branches exposing env switches) */}
      {switches.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-2xs font-medium uppercase tracking-wider text-ink-2">
              <Zap className="h-3.5 w-3.5 text-yellow" aria-hidden="true" />
              HALO_* feature flags ({switches.filter((s) => switchState[s.env] !== false).length}/
              {switches.length} enabled)
            </span>
            <div className="flex items-center gap-2">
              {!allEnabled ? (
                <button
                  type="button"
                  onClick={() => setAllSwitches(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-ink-2 transition-colors hover:border-edge hover:text-ink"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Submitted config
                </button>
              ) : null}
              {switches.length > 1 && !allDisabled ? (
                <button
                  type="button"
                  onClick={() => setAllSwitches(false)}
                  className="cursor-pointer rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-ink-2 transition-colors hover:border-edge hover:text-ink"
                >
                  All off (ablation)
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {switches.map((sw) => {
              const isOn = switchState[sw.env] !== false;
              const switchId = `flag-${entry.slug}-${sw.env}`;
              const cliBadge = sw.optIn
                ? isOn
                  ? `${sw.env}=${sw.defaultVal}`
                  : "omitted (off)"
                : isOn
                  ? "default on"
                  : `${sw.env}=${sw.offVal}`;

              return (
                <div
                  key={sw.env}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                    isOn ? "border-border bg-card" : "border-border bg-card/45 opacity-85",
                  )}
                >
                  <label htmlFor={switchId} className="min-w-0 flex-1 cursor-pointer">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <code className="break-all font-mono text-[11.5px] font-semibold text-ink">
                        {sw.env}
                      </code>
                      <span
                        className={cn(
                          "rounded px-1.5 py-px font-mono text-[10.5px] font-medium",
                          sw.optIn
                            ? isOn
                              ? "bg-yellow-dim text-yellow"
                              : "bg-hover text-ink-2"
                            : isOn
                              ? "bg-yellow-dim text-yellow"
                              : "bg-blue-dim text-blue",
                        )}
                      >
                        {cliBadge}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-ink">{sw.label}</div>
                    <p className="mt-0.5 mb-0 text-[11.5px] leading-snug text-ink-2">
                      {renderInlineCode(sw.impact)}
                    </p>
                  </label>
                  <Switch
                    id={switchId}
                    checked={isOn}
                    onCheckedChange={(checked) => toggleSwitch(sw.env, checked)}
                    aria-label={`${sw.label} (${sw.env})`}
                    className="mt-0.5 shrink-0"
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Live generated shell command */}
      <div className="mt-4">
        <CodeBlock
          code={command}
          label={mode === "run" ? "shell · compare.py run" : "shell · compare.py measure"}
          className="mb-2"
        />
        {matchingNote ? (
          <p className="m-0 text-xs leading-relaxed text-ink-2">{renderInlineCode(matchingNote)}</p>
        ) : null}
      </div>
    </div>
  );
}
