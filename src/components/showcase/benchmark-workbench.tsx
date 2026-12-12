import * as React from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, RotateCcw } from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { launchGain, phaseTotals } from "@/components/opt/phases";
import { categoryLabel, entryCards, ftEntries, optEntries, rowGain } from "@/data/entries";
import type { Command, FtEntry, OptEntry, OptPoint, Track } from "@/data/types";
import {
  formatNumber,
  formatSeconds,
  formatSpeedup,
  geometricMean,
  renderInlineCode,
  speedup,
} from "@/lib/format";
import { cn } from "@/lib/utils";

type GroupFilter = "all" | Track;
type HardwareFilter = "all" | "gpu" | "cpu";
type SortKey = "featured" | "gain" | "alpha";

interface ProofSplitRow {
  label: string;
  baseline: string;
  ours: string;
  delta: string;
  highlight?: boolean | undefined;
  detail?: string | undefined;
}

interface WorkbenchRow {
  slug: string;
  track: Track;
  featuredRank: number;
  name: string;
  summary: string;
  hardwareKind: "gpu" | "cpu";
  hardwareLabel: string;
  categoryName: string;
  headlineDisplay: string;
  secondaryHint: string;
  /** Sort score for "Highest gain": speedup ratio for opt, relative/pp lift for ft. */
  gainSortValue: number;
  /** Visual bar metrics: log-scaled for opt, 0-100% linear for ft. */
  barMode: "log-speedup" | "percent";
  barBasePct: number;
  barTotalPct: number;
  barScaleCaption: string;
  /** Quick-proof drawer fields derived directly from typed data. */
  proofBaselineOurs: string;
  proofHeadlineLabel: string;
  proofProvenance: string;
  proofChecks: string[];
  proofSplitsTitle: string;
  proofSplits: ProofSplitRow[];
  proofSplitsFootnote?: string | undefined;
  primaryCommand: Command | undefined;
  writeupCtaLabel: string;
}

const FEATURED_ORDER: Record<string, number> = {
  "opt-mistral": 0,
  "opt-hf": 1,
  "opt-meta": 2,
  "ft-mistral": 3,
  "ft-hf": 4,
  "opt-nemotron": 5,
  "opt-gpt-oss": 6,
  "opt-gemma": 7,
  "opt-inkling": 8,
};

const INTERACTIVE_CTA: Record<string, string> = {
  "ft-hf": "Open writeup & simulator",
  "ft-mistral": "Open writeup & verifier",
  "opt-hf": "Open writeup & command builder",
  "opt-meta": "Open writeup & ablation explorer",
  "opt-mistral": "Open writeup & phase explorer",
};

function fmtSpeedupX(value: number): string {
  return formatSpeedup(value).replace(/x$/, "×");
}

function fmtRate(value: number): string {
  if (value >= 100000) return formatNumber(value, 0);
  if (value >= 10) return formatNumber(value, 1);
  return formatNumber(value, 2);
}

function selectRepresentativePoints(points: OptPoint[]): {
  selected: OptPoint[];
  omittedFittedCount: number;
} {
  const fitted = points.filter((p) => p.fits !== false && p.base > 0);
  const oursOnly = points.filter((p) => p.fits === false && p.oursOnly);

  if (fitted.length <= 4) {
    return { selected: [...fitted, ...oursOnly], omittedFittedCount: 0 };
  }

  let bestSpeedupIdx = 0;
  let bestRatio = -1;
  fitted.forEach((p, idx) => {
    const r = p.ours / p.base;
    if (r > bestRatio) {
      bestRatio = r;
      bestSpeedupIdx = idx;
    }
  });

  const pickedIndices = new Set<number>([
    bestSpeedupIdx,
    Math.min(fitted.length - 1, Math.floor(fitted.length / 2)),
    fitted.length - 1,
  ]);
  if (pickedIndices.size < 3 && fitted.length > 0) {
    pickedIndices.add(0);
  }
  if (oursOnly.length === 0 && pickedIndices.size < 4) {
    for (const candidate of [0, 1, fitted.length - 2]) {
      if (candidate >= 0 && candidate < fitted.length) {
        pickedIndices.add(candidate);
      }
      if (pickedIndices.size >= 4) break;
    }
  }

  const orderedFitted = [...pickedIndices]
    .sort((a, b) => a - b)
    .map((idx) => fitted[idx])
    .filter((p): p is OptPoint => p !== undefined);

  return {
    selected: [...orderedFitted, ...oursOnly],
    omittedFittedCount: Math.max(0, fitted.length - orderedFitted.length),
  };
}

function buildOptRow(entry: OptEntry, maxOptGain: number): WorkbenchRow {
  const card = entryCards.find((c) => c.slug === entry.slug);
  const gain = rowGain(entry);
  const isCpu = entry.hardware.toLowerCase().includes("cpu");
  const fitted = entry.points.filter((p) => p.fits !== false && p.base > 0);
  const oursOnly = entry.points.filter((p) => p.fits === false && p.oursOnly);

  const geoBase = geometricMean(fitted.map((p) => p.base));
  const geoOurs = geometricMean(fitted.map((p) => p.ours));
  const wholeLaunchRatio = launchGain(entry) ?? phaseTotals(entry).gain;

  let secondaryHint = `${fmtSpeedupX(wholeLaunchRatio)} launch`;
  if (oursOnly.length > 0) {
    secondaryHint = `${fmtSpeedupX(wholeLaunchRatio)} launch · 32k fits`;
  } else if (entry.launches && entry.launches.length > 0) {
    const startSaves = entry.launches.map((l) => l.startBase - l.startOurs);
    const minSave = Math.min(...startSaves);
    const maxSave = Math.max(...startSaves);
    if (minSave >= 10) {
      secondaryHint = `${fmtSpeedupX(wholeLaunchRatio)} launch · −${Math.round(minSave)}–${Math.round(maxSave)} s`;
    }
  }

  const logDenom = Math.log10(Math.max(maxOptGain, 2));
  const logFrac = Math.min(1, Math.max(0, Math.log10(Math.max(gain, 1)) / logDenom));
  const barBasePct = 12;
  const barTotalPct = barBasePct + logFrac * (100 - barBasePct);

  const checkNames = Array.from(
    new Set(fitted.flatMap((p) => p.checks.filter((c) => c.ok).map((c) => c.name))),
  );

  let proofSplitsTitle = `Measured points (${fitted.length} fitted${oursOnly.length ? ` + ${oursOnly.length} unlocked` : ""})`;
  let proofSplits: ProofSplitRow[] = [];
  let proofSplitsFootnote: string | undefined;

  if (entry.points.length === 1 && entry.cpuPhases && entry.cpuPhases.length > 0) {
    proofSplitsTitle = "Inside-the-clock stages (median launch)";
    proofSplits = entry.cpuPhases.map((stage) => {
      const stageGain = stage.headS > 0 ? speedup(stage.baseS, stage.headS) : null;
      return {
        label: stage.stage,
        baseline: `${formatSeconds(stage.baseS)} s`,
        ours: `${formatSeconds(stage.headS)} s`,
        delta: stageGain !== null ? fmtSpeedupX(stageGain) : "eliminated",
        highlight: stageGain === null || stageGain >= 10,
      };
    });
    const totals = phaseTotals(entry);
    proofSplitsFootnote = `Whole launch (including start-up & hashing): ${formatSeconds(totals.base)} s → ${formatSeconds(totals.ours)} s (${fmtSpeedupX(totals.gain)}).`;
  } else {
    const { selected, omittedFittedCount } = selectRepresentativePoints(entry.points);
    proofSplits = selected.map((pt) => {
      if (pt.fits === false && pt.oursOnly) {
        return {
          label: pt.label,
          baseline: "OOM",
          ours: `${fmtRate(pt.ours)}`,
          delta: "unlocked",
          highlight: true,
          detail: pt.peakOurs !== undefined ? `${pt.peakOurs.toFixed(1)} GiB peak` : undefined,
        };
      }
      const ratio = pt.base > 0 ? pt.ours / pt.base : 1;
      const peakDetail =
        pt.peakBase !== undefined && pt.peakOurs !== undefined
          ? `${pt.peakBase.toFixed(1)} → ${pt.peakOurs.toFixed(1)} GiB`
          : undefined;
      return {
        label: pt.label,
        baseline: fmtRate(pt.base),
        ours: fmtRate(pt.ours),
        delta: fmtSpeedupX(ratio),
        highlight: ratio >= gain,
        detail: peakDetail,
      };
    });
    if (omittedFittedCount > 0) {
      proofSplitsFootnote = `Showing ${selected.length} representative points (${omittedFittedCount} additional fitted points in full writeup). Units: ${entry.unit}.`;
    } else {
      proofSplitsFootnote = `All ${fitted.length} row points shown. Units: ${entry.unit}.`;
    }
  }

  const primaryCommand =
    entry.reproduce.find((cmd) => cmd.code.includes("compare.py run")) ?? entry.reproduce[0];

  const categoryText =
    entry.category === "other"
      ? "RL steps & start-up"
      : (categoryLabel[entry.category] ?? entry.category);

  return {
    slug: entry.slug,
    track: entry.track,
    featuredRank: FEATURED_ORDER[entry.slug] ?? 99,
    name: card?.name ?? entry.title,
    summary: card?.what ?? entry.summary,
    hardwareKind: isCpu ? "cpu" : "gpu",
    hardwareLabel: isCpu ? "16 CPUs" : entry.hardware,
    categoryName: categoryText,
    headlineDisplay: fmtSpeedupX(gain),
    secondaryHint,
    gainSortValue: gain,
    barMode: "log-speedup",
    barBasePct,
    barTotalPct,
    barScaleCaption: `log 1–${Math.ceil(maxOptGain)}×`,
    proofBaselineOurs: `${fmtRate(geoBase)} → ${fmtRate(geoOurs)} ${entry.unit}`,
    proofHeadlineLabel:
      fitted.length > 1
        ? `Geometric mean across ${fitted.length} fitted points (${fmtSpeedupX(gain)})`
        : `Measured rate over whole sample (${fmtSpeedupX(gain)})`,
    proofProvenance: `3 interleaved repeats (+1 warm-up) · ${entry.hardware} · base ${entry.baseRef} · branch ${entry.branch}`,
    proofChecks: checkNames,
    proofSplitsTitle,
    proofSplits,
    proofSplitsFootnote,
    primaryCommand,
    writeupCtaLabel: INTERACTIVE_CTA[entry.slug] ?? "Open full writeup",
  };
}

function formatBucketValue(value: number, unit: string): string {
  if (unit === "%") return `${value.toFixed(1)}%`;
  return value.toFixed(3);
}

function buildFtRow(entry: FtEntry): WorkbenchRow {
  const card = entryCards.find((c) => c.slug === entry.slug);
  const isFraction = entry.headline.afterValue <= 1;
  const beforePct = isFraction ? entry.headline.beforeValue * 100 : entry.headline.beforeValue;
  const afterPct = isFraction ? entry.headline.afterValue * 100 : entry.headline.afterValue;
  const ppGain = afterPct - beforePct;

  const headlineDisplay = `${beforePct.toFixed(1)}% → ${afterPct.toFixed(1)}%`;

  const usesH200 =
    entry.reproduce.some((r) => r.note?.includes("H200")) ||
    entry.platforms.some((p) => p.use.includes("H200"));
  const hardwareLabel = usesH200 ? "1× H200 · RTX 6000" : "1× H100 · RTX 6000";

  const firstSecondary = entry.secondary[0];
  const secondaryHint = firstSecondary
    ? entry.slug === "ft-mistral"
      ? `${firstSecondary.ours} fresh`
      : `${firstSecondary.ours} witness`
    : "3 seeds · verified";

  const verifierCheck =
    entry.slug === "ft-mistral" ? "CPython 3.12 compile() exact" : "Two-build replay + exact BFS";

  const proofChecks: string[] = ["3 seeds · greedy", verifierCheck, "No judge model"];
  if (entry.generalCheck) {
    proofChecks.push(
      `General check ${entry.generalCheck.before.toFixed(3)} → ${entry.generalCheck.after.toFixed(3)}`,
    );
  }

  const proofSplits: ProofSplitRow[] = entry.buckets.rows.map((row) => {
    const deltaVal = row.ours - row.base;
    const deltaStr =
      entry.buckets.unit === "%" ? `+${deltaVal.toFixed(1)} pp` : `+${deltaVal.toFixed(3)}`;
    return {
      label: row.label,
      baseline: formatBucketValue(row.base, entry.buckets.unit),
      ours: formatBucketValue(row.ours, entry.buckets.unit),
      delta: deltaStr,
      highlight:
        (entry.buckets.unit === "%" && row.ours >= 70) ||
        (entry.buckets.unit !== "%" && row.ours >= 0.65),
    };
  });

  const secondaryNote = entry.secondary
    .map((m) => `${m.label.split(",")[0]}: ${m.base} → ${m.ours}`)
    .join(" · ");

  const gainSortValue = beforePct > 0 ? afterPct / beforePct : ppGain / 10;

  return {
    slug: entry.slug,
    track: entry.track,
    featuredRank: FEATURED_ORDER[entry.slug] ?? 99,
    name: card?.name ?? entry.title,
    summary: card?.what ?? entry.summary,
    hardwareKind: "gpu",
    hardwareLabel,
    categoryName: "Post-training · LoRA",
    headlineDisplay,
    secondaryHint,
    gainSortValue,
    barMode: "percent",
    barBasePct: Math.max(0, Math.min(100, beforePct)),
    barTotalPct: Math.max(0, Math.min(100, afterPct)),
    barScaleCaption: `+${ppGain.toFixed(1)} pp`,
    proofBaselineOurs: isFraction
      ? `${entry.headline.before} → ${entry.headline.after} (${headlineDisplay})`
      : `${entry.headline.before} → ${entry.headline.after} (+${ppGain.toFixed(1)} pp)`,
    proofHeadlineLabel: entry.headline.metric,
    proofProvenance: `3 seeds · ${hardwareLabel} · base ${entry.baseModel}`,
    proofChecks,
    proofSplitsTitle: entry.buckets.title,
    proofSplits,
    proofSplitsFootnote: secondaryNote || undefined,
    primaryCommand: entry.reproduce[0],
    writeupCtaLabel: INTERACTIVE_CTA[entry.slug] ?? "Open full writeup",
  };
}

function buildAllRows(): WorkbenchRow[] {
  const maxOptGain = Math.max(...optEntries.map(rowGain), 2);
  return [
    ...optEntries.map((entry) => buildOptRow(entry, maxOptGain)),
    ...ftEntries.map(buildFtRow),
  ];
}

export function BenchmarkWorkbench() {
  const allRows = React.useMemo(() => buildAllRows(), []);
  const locationHash = useRouterState({ select: (s) => s.location.hash });

  const [group, setGroup] = React.useState<GroupFilter>("all");
  const [hardware, setHardware] = React.useState<HardwareFilter>("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("featured");
  const [expandedSlug, setExpandedSlug] = React.useState<string | null>(null);

  React.useEffect(() => {
    const clean = locationHash.replace(/^#/, "");
    if (clean === "optimization") {
      setGroup("optimization");
      setHardware("all");
    } else if (clean === "post-training") {
      setGroup("post-training");
      setHardware("all");
    }
  }, [locationHash]);

  const counts = React.useMemo(() => {
    const optCount = allRows.filter((r) => r.track === "optimization").length;
    const ftCount = allRows.filter((r) => r.track === "post-training").length;
    const gpuCount = allRows.filter((r) => r.hardwareKind === "gpu").length;
    const cpuCount = allRows.filter((r) => r.hardwareKind === "cpu").length;
    return { total: allRows.length, optCount, ftCount, gpuCount, cpuCount };
  }, [allRows]);

  const filteredRows = React.useMemo(() => {
    const list = allRows.filter((row) => {
      if (group !== "all" && row.track !== group) return false;
      if (hardware !== "all" && row.hardwareKind !== hardware) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "alpha") return a.slug.localeCompare(b.slug);
      if (sortBy === "gain") return b.gainSortValue - a.gainSortValue;
      return a.featuredRank - b.featuredRank;
    });
  }, [allRows, group, hardware, sortBy]);

  const toggleProof = (slug: string) => {
    setExpandedSlug((current) => (current === slug ? null : slug));
  };

  const resetFilters = () => {
    setGroup("all");
    setHardware("all");
    setSortBy("featured");
  };

  const groupTabs: { id: GroupFilter; label: string; anchorId?: string | undefined }[] = [
    { id: "all", label: `All (${counts.total})` },
    { id: "optimization", label: `Optimization (${counts.optCount})`, anchorId: "optimization" },
    { id: "post-training", label: `Post-training (${counts.ftCount})`, anchorId: "post-training" },
  ];

  const hardwareOptions: { id: HardwareFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "gpu", label: `GPU (${counts.gpuCount})` },
    { id: "cpu", label: `CPU (${counts.cpuCount})` },
  ];

  const sortOptions: { id: SortKey; label: string }[] = [
    { id: "featured", label: "Featured" },
    { id: "gain", label: "Gain" },
    { id: "alpha", label: "A–Z" },
  ];

  return (
    <div className="overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--bg)]">
      {/* Integrated Matte Filter & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--line)] bg-[var(--slab)] px-3.5 py-2.5 sm:px-4">
        {/* Track Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter by competition track"
          className="inline-flex flex-wrap items-center gap-1"
        >
          {groupTabs.map((tab) => {
            const active = group === tab.id;
            return (
              <button
                key={tab.id}
                id={tab.anchorId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setGroup(tab.id)}
                className={cn(
                  "scroll-mt-24 cursor-pointer rounded-[6px] border px-2.5 py-1 text-[12.5px] font-medium transition-colors",
                  active
                    ? "border-[var(--edge)] bg-[var(--bg)] text-[var(--fg)]"
                    : "border-transparent bg-transparent text-[var(--muted-text)] hover:bg-[var(--hover)] hover:text-[var(--fg)]",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Hardware & Sort Controls */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px]">
          <div className="inline-flex items-center gap-1" role="group" aria-label="Filter hardware">
            <span className="mr-0.5 text-[11.5px] text-[var(--muted-text)]">Hardware</span>
            {hardwareOptions.map((opt) => {
              const active = hardware === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setHardware(opt.id)}
                  className={cn(
                    "cursor-pointer rounded-[5px] border px-2 py-0.5 font-mono text-[11.5px] transition-colors",
                    active
                      ? "border-[var(--edge)] bg-[var(--bg)] font-medium text-[var(--fg)]"
                      : "border-transparent text-[var(--muted-text)] hover:text-[var(--fg)]",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span aria-hidden="true" className="hidden h-3.5 w-px bg-[var(--line)] sm:inline-block" />

          <div className="inline-flex items-center gap-1" role="group" aria-label="Sort tracks">
            <span className="mr-0.5 text-[11.5px] text-[var(--muted-text)]">Sort</span>
            {sortOptions.map((opt) => {
              const active = sortBy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSortBy(opt.id)}
                  className={cn(
                    "cursor-pointer rounded-[5px] border px-2 py-0.5 text-[11.5px] transition-colors",
                    active
                      ? "border-[var(--edge)] bg-[var(--bg)] font-medium text-[var(--fg)]"
                      : "border-transparent text-[var(--muted-text)] hover:text-[var(--fg)]",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Column Headers */}
      <div
        aria-hidden="true"
        className="hidden border-b border-[var(--line)] px-4 py-2 text-[12px] font-medium text-[var(--muted-text)] lg:grid lg:grid-cols-[minmax(0,2fr)_9.25rem_12.75rem_11rem] lg:items-center lg:gap-4"
      >
        <span>Track</span>
        <span>Hardware</span>
        <span className="text-right">Verified result</span>
        <span className="text-right">Proof &amp; writeup</span>
      </div>

      {filteredRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <p className="text-[14px] text-[var(--muted-text)]">
            No tracks match this filter (both post-training entries ran on GPUs).
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--edge)] bg-[var(--slab)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--hover)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset filters
          </button>
        </div>
      ) : (
        <ul className="m-0 list-none divide-y divide-[var(--line)] p-0">
          {filteredRows.map((row) => {
            const isExpanded = expandedSlug === row.slug;
            const drawerId = `quick-proof-${row.slug}`;

            return (
              <li key={row.slug}>
                {/* Summary Row */}
                <div
                  className={cn(
                    "px-3.5 py-3.5 transition-colors sm:px-4",
                    "grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,2fr)_9.25rem_12.75rem_11rem] lg:items-center lg:gap-4",
                    isExpanded
                      ? "border-l-2 border-l-[var(--yellow)] bg-[var(--slab)]/60 pl-3 sm:pl-3.5"
                      : "hover:bg-[var(--hover)]/65",
                  )}
                >
                  {/* Col 1: Title, Slug & 1-line Summary */}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2 lg:justify-start">
                      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <Link
                          to="/$slug"
                          params={{ slug: row.slug }}
                          className="truncate text-[14.5px] font-medium tracking-[-0.01em] text-[var(--fg)] no-underline hover:underline hover:decoration-[var(--edge)] hover:underline-offset-4"
                        >
                          {row.name}
                        </Link>
                        <span className="font-mono text-[11.5px] text-[var(--muted-text)]">
                          {row.slug}
                        </span>
                      </div>

                      {/* Mobile-only Headline Metric */}
                      <span className="num shrink-0 font-mono text-[14px] font-semibold text-[var(--yellow)] lg:hidden">
                        {row.headlineDisplay}
                      </span>
                    </div>
                    <p className="text-[13px] leading-[1.45] text-[var(--text)]">
                      {renderInlineCode(row.summary)}
                    </p>
                  </div>

                  {/* Col 2: Hardware & Category (plain clean text) */}
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12px] lg:flex-col lg:gap-0.5">
                    <span className="font-mono text-[12px] text-[var(--fg)]">
                      {row.hardwareLabel}
                    </span>
                    <span className="text-[12px] text-[var(--muted-text)]">{row.categoryName}</span>
                  </div>

                  {/* Col 3: Tabular Headline Metric & Restrained Flat Progress Bar */}
                  <div className="min-w-0 space-y-1.5">
                    <div className="hidden items-baseline justify-end lg:flex">
                      <span className="num font-mono text-[14px] font-semibold tracking-[-0.02em] text-[var(--yellow)]">
                        {row.headlineDisplay}
                      </span>
                    </div>

                    <div
                      className="relative h-[3px] w-full overflow-hidden rounded-full bg-[var(--line)]"
                      role="img"
                      aria-label={`${row.name}: ${row.headlineDisplay} (${row.barScaleCaption})`}
                    >
                      {row.barBasePct > 0 ? (
                        <div
                          className="absolute inset-y-0 left-0 bg-[var(--edge)]"
                          style={{ width: `${row.barBasePct}%` }}
                        />
                      ) : null}
                      <div
                        className="absolute inset-y-0 rounded-r-full bg-[var(--fg)]/75 transition-all duration-300"
                        style={{
                          left: `${row.barBasePct}%`,
                          width: `${Math.max(2.5, row.barTotalPct - row.barBasePct)}%`,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted-text)]">
                      <span className="truncate">{row.secondaryHint}</span>
                      {row.barMode === "percent" ? (
                        <span className="shrink-0">{row.barScaleCaption}</span>
                      ) : null}
                    </div>
                  </div>

                  {/* Col 4: Quick Proof Toggle + Quiet Writeup Link */}
                  <div className="flex items-center justify-between gap-2.5 pt-0.5 lg:justify-end lg:pt-0">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={drawerId}
                      onClick={() => toggleProof(row.slug)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1 rounded-[6px] border px-2.5 py-1 text-[12px] font-medium transition-colors",
                        isExpanded
                          ? "border-[var(--edge)] bg-[var(--hover)] text-[var(--fg)]"
                          : "border-[var(--line)] bg-transparent text-[var(--text)] hover:border-[var(--edge)] hover:bg-[var(--hover)] hover:text-[var(--fg)]",
                      )}
                    >
                      <span>Quick proof</span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 text-[var(--muted-text)] transition-transform duration-200",
                          isExpanded && "rotate-180 text-[var(--fg)]",
                        )}
                        aria-hidden="true"
                      />
                    </button>

                    <Link
                      to="/$slug"
                      params={{ slug: row.slug }}
                      className="group/read inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--muted-text)] no-underline transition-colors hover:text-[var(--fg)]"
                    >
                      <span>Read</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover/read:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>

                {/* Expandable Inline Quick-Proof Drawer */}
                {isExpanded ? (
                  <div
                    id={drawerId}
                    role="region"
                    aria-label={`Quick proof for ${row.name}`}
                    className="border-t border-[var(--line)] border-l-2 border-l-[var(--yellow)] bg-[var(--slab)] px-3.5 py-4 sm:px-5"
                  >
                    {/* Top Verified Summary & Provenance */}
                    <div className="flex flex-col gap-3 border-b border-[var(--line)] pb-3.5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="font-mono text-[11px] text-[var(--muted-text)]">
                          {row.proofHeadlineLabel}
                        </div>
                        <div className="num font-mono text-[15px] font-semibold text-[var(--fg)]">
                          {row.proofBaselineOurs}
                        </div>
                        <div className="font-mono text-[11.5px] text-[var(--muted-text)]">
                          {row.proofProvenance}
                        </div>
                      </div>

                      <Link
                        to="/$slug"
                        params={{ slug: row.slug }}
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[6px] bg-[var(--fg)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--bg)] no-underline transition-opacity hover:opacity-88"
                      >
                        <span>{row.writeupCtaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>

                    {/* Passing Checks */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 font-mono text-[11px] text-[var(--muted-text)]">
                        Checks:
                      </span>
                      {row.proofChecks.map((check) => (
                        <span
                          key={check}
                          className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--fg)]"
                        >
                          <Check
                            className="h-3 w-3 shrink-0 text-[var(--green)]"
                            aria-hidden="true"
                          />
                          <span>{check}</span>
                        </span>
                      ))}
                    </div>

                    {/* Two-Column Proof Content: Measured Splits + Copyable Command */}
                    <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                      {/* Left: Top Measured Points / Splits */}
                      <div className="min-w-0 rounded-[8px] border border-[var(--line)] bg-[var(--bg)] p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-medium text-[var(--muted-text)]">
                            {row.proofSplitsTitle}
                          </span>
                          <span className="font-mono text-[10.5px] text-[var(--muted-text)]">
                            base → ours
                          </span>
                        </div>

                        <div className="divide-y divide-[var(--line)]">
                          {row.proofSplits.map((split) => (
                            <div
                              key={split.label}
                              className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1.5 text-[12.5px]"
                            >
                              <div className="min-w-0">
                                <span className="font-medium text-[var(--fg)]">{split.label}</span>
                                {split.detail ? (
                                  <span className="num ml-2 font-mono text-[11px] text-[var(--muted-text)]">
                                    ({split.detail})
                                  </span>
                                ) : null}
                              </div>
                              <div className="num flex shrink-0 items-baseline gap-2 font-mono text-[12px]">
                                <span className="text-[var(--muted-text)]">
                                  {split.baseline} →{" "}
                                  <strong className="font-semibold text-[var(--fg)]">
                                    {split.ours}
                                  </strong>
                                </span>
                                <span
                                  className={cn(
                                    "rounded px-1.5 py-0.5 text-[11px] font-medium",
                                    split.highlight
                                      ? "bg-[var(--yellow-dim)] text-[var(--yellow)]"
                                      : "bg-[var(--slab)] text-[var(--muted-text)]",
                                  )}
                                >
                                  {split.delta}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        {row.proofSplitsFootnote ? (
                          <p className="mt-2.5 border-t border-[var(--line)] pt-2 text-[11.5px] leading-[1.45] text-[var(--muted-text)]">
                            {renderInlineCode(row.proofSplitsFootnote)}
                          </p>
                        ) : null}
                      </div>

                      {/* Right: Primary Reproduce Command */}
                      <div className="min-w-0 space-y-1.5">
                        {row.primaryCommand ? (
                          <>
                            <div className="font-mono text-[11px] font-medium text-[var(--muted-text)]">
                              Reproduce · {row.primaryCommand.label}
                            </div>
                            <CodeBlock
                              code={row.primaryCommand.code}
                              label="shell"
                              maxLines={6}
                              className="my-0"
                            />
                            {row.primaryCommand.note ? (
                              <p className="text-[11.5px] leading-[1.45] text-[var(--muted-text)]">
                                {renderInlineCode(row.primaryCommand.note)}
                              </p>
                            ) : null}
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
