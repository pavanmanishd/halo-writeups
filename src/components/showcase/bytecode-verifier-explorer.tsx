import * as React from "react";
import {
  AlertTriangle,
  Binary,
  CheckCircle2,
  Code2,
  Layers,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import {
  ftMistralFailureKinds,
  ftMistralModels,
  ftMistralVerifierChecks,
  ftMistralWorkedExample,
  type DecompileModelMatrixRow,
  type DecompileSplit,
  type LengthBucketKey,
  type VerifiedSourceVariant,
  type VerifierCheckDef,
  type VerifierFaultDemo,
} from "@/data/ft-mistral-explorer";
import { cn } from "@/lib/utils";

type ExplorerTab = "models" | "verifier";
type BucketFilter = "all" | LengthBucketKey;

const BUCKET_OPTIONS: readonly { id: BucketFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "<100", label: "< 100 instr" },
  { id: "100-400", label: "100–400 instr" },
  { id: ">400", label: "> 400 instr" },
];

const FAULT_LINE_NUMBER: Record<string, number> = {
  "off-by-one": 3,
  "kwonly-sig": 1,
  "extra-docstring": 2,
};

const FAULT_HEADER_PREFIX: Record<string, string> = {
  "kwonly-sig": "args:",
  "extra-docstring": "consts:",
};

function formatIndexRanges(indices: readonly number[]): string {
  if (indices.length === 0) return "";
  const sorted = [...indices].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0]!;
  let prev = start;
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i]!;
    if (cur === prev + 1) {
      prev = cur;
    } else {
      ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
      start = cur;
      prev = cur;
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
  return ranges.join(", ");
}

function getBucketScore(
  model: DecompileModelMatrixRow,
  split: DecompileSplit,
  bucket: BucketFilter,
): { exactPct: number; solved: number; attempts: number } | null {
  const splitData = model[split];
  if (!splitData) return null;
  if (bucket === "all") {
    return {
      exactPct: splitData.exactPct,
      solved: splitData.totalSolved,
      attempts: splitData.totalAttempts,
    };
  }
  const b = splitData.buckets[bucket];
  return {
    exactPct: b.exactPct,
    solved: b.solved,
    attempts: b.totalAttempts,
  };
}

const PY_TOKEN_RE =
  /("""[\s\S]*?"""|'[^']*'|"[^"]*"|\b(?:def|for|in|if|not|continue|return)\b|\b\d+\b)/g;

function renderPythonSyntax(line: string): React.ReactNode {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let idx = 0;
  PY_TOKEN_RE.lastIndex = 0;
  while ((match = PY_TOKEN_RE.exec(line)) !== null) {
    if (match.index > last) {
      nodes.push(line.slice(last, match.index));
    }
    const raw = match[0];
    const cls =
      raw.startsWith('"') || raw.startsWith("'")
        ? "text-green"
        : /^\d/.test(raw)
          ? "text-yellow font-medium"
          : "text-blue font-medium";
    nodes.push(
      <span key={`py-${idx++}`} className={cls}>
        {raw}
      </span>,
    );
    last = match.index + raw.length;
  }
  if (last < line.length) nodes.push(line.slice(last));
  return nodes.length ? nodes : line;
}

function ModelsExplorerPanel() {
  const [split, setSplit] = React.useState<DecompileSplit>("eval");
  const [bucket, setBucket] = React.useState<BucketFilter>("all");
  const [selectedModelId, setSelectedModelId] = React.useState<string>("ministral-lora");

  const rankedModels = React.useMemo(() => {
    return ftMistralModels
      .flatMap((model) => {
        const metrics = getBucketScore(model, split, bucket);
        return metrics ? [{ model, metrics }] : [];
      })
      .sort((a, b) => {
        if (b.metrics.exactPct !== a.metrics.exactPct) {
          return b.metrics.exactPct - a.metrics.exactPct;
        }
        if (a.model.isOurs !== b.model.isOurs) return a.model.isOurs ? -1 : 1;
        return 0;
      });
  }, [split, bucket]);

  const baseModel = ftMistralModels.find((m) => m.isBase) ?? ftMistralModels[0]!;
  const oursModel = ftMistralModels.find((m) => m.isOurs) ?? ftMistralModels[1]!;
  const candidateModel = ftMistralModels.find((m) => m.id === selectedModelId) ?? oursModel;
  const selectedModel = candidateModel[split] ? candidateModel : oursModel;

  const selectedSplit = selectedModel[split]!;
  const baseSplit = baseModel[split]!;
  const oursSplit = oursModel[split]!;

  return (
    <div className="space-y-4">
      {/* Split & Length-Bucket Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-[8px] border border-border bg-background p-1"
          role="group"
          aria-label="Evaluation split"
        >
          {(
            [
              { id: "eval", label: "Held-out PyPI (99 fns)" },
              { id: "fresh", label: "Unseen Fresh Repos (88 fns)" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSplit(opt.id)}
              className={cn(
                "cursor-pointer rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors",
                split === opt.id
                  ? "border-edge bg-hover text-ink"
                  : "border-transparent text-ink-2 hover:bg-hover/60 hover:text-ink",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-[8px] border border-border bg-background p-1"
          role="group"
          aria-label="Instruction length bucket filter"
        >
          {BUCKET_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBucket(opt.id)}
              className={cn(
                "cursor-pointer rounded-[5px] border px-2 py-1 font-mono text-[11px] font-medium transition-colors",
                bucket === opt.id
                  ? "border-edge bg-hover text-ink"
                  : "border-transparent text-ink-2 hover:bg-hover/60 hover:text-ink",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 9-Model Horizontal Bar Comparison */}
      <div className="rounded-[8px] border border-border bg-background p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-ink">
              First-attempt compiler-verified exact@1 —{" "}
              {split === "eval" ? "Held-out PyPI (99 fns)" : "Fresh post-2026-09-01 (88 fns)"}
              {bucket === "all" ? "" : ` · ${bucket} instructions`}
            </p>
            <p className="mt-0.5 text-[11.5px] text-ink-2">
              Click any model row to inspect its 8-category CPython verifier failure breakdown
              below.
            </p>
          </div>
          <span className="font-mono text-[11px] text-ink-2">exact@1 (%)</span>
        </div>

        <div className="space-y-1.5">
          {rankedModels.map(({ model, metrics }) => {
            const isSelected = model.id === selectedModel.id;
            const barWidth = Math.max(metrics.exactPct, metrics.exactPct > 0 ? 1.5 : 0);
            const barColor = model.isOurs
              ? "var(--chart-1)"
              : model.isBase
                ? "var(--chart-2)"
                : "var(--blue)";

            return (
              <button
                key={model.id}
                type="button"
                onClick={() => setSelectedModelId(model.id)}
                className={cn(
                  "grid w-full cursor-pointer grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)_5.5rem] items-center gap-2.5 rounded-[7px] border px-2.5 py-2 text-left transition-colors sm:grid-cols-[14rem_minmax(0,1fr)_7rem] sm:gap-3",
                  isSelected
                    ? model.isOurs
                      ? "border-yellow/55 bg-yellow-dim/55"
                      : "border-edge bg-hover"
                    : model.isOurs
                      ? "border-border bg-yellow-dim/25 hover:border-yellow/45"
                      : "border-transparent bg-surface/65 hover:border-border hover:bg-hover/70",
                )}
                aria-pressed={isSelected}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "truncate text-xs",
                        model.isOurs || isSelected
                          ? "font-semibold text-ink"
                          : "font-medium text-ink",
                      )}
                    >
                      {model.name}
                    </span>
                    {model.isOurs ? (
                      <span className="shrink-0 rounded bg-yellow-dim px-1 py-px font-mono text-[9.5px] font-semibold text-yellow">
                        OURS
                      </span>
                    ) : null}
                  </div>
                  <span className="block truncate font-mono text-[10px] text-ink-2">
                    {model.provider}
                  </span>
                </div>

                {/* Flat Horizontal Bar */}
                <div className="relative h-4 w-full overflow-hidden rounded-[4px] bg-raised">
                  <div
                    className="h-full rounded-[4px] transition-all duration-300"
                    style={{
                      width: `${barWidth}%`,
                      background: barColor,
                      opacity: model.isOurs ? 1 : model.isBase ? 0.9 : 0.72,
                    }}
                  />
                </div>

                {/* Tabular % and fraction */}
                <div className="num text-right font-mono">
                  <span
                    className={cn(
                      "block text-xs font-semibold leading-tight",
                      model.isOurs ? "text-yellow" : "text-ink",
                    )}
                  >
                    {metrics.exactPct.toFixed(1)}%
                  </span>
                  <span className="block text-[10px] text-ink-2">
                    {metrics.solved}/{metrics.attempts}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Model 8-Failure-Kind Breakdown */}
      <div className="rounded-[8px] border border-border bg-background p-3.5 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-border pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-ink">{selectedModel.name}</span>
              <span className="rounded bg-raised px-2 py-0.5 font-mono text-[10.5px] text-ink-2">
                {selectedModel.provider}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-ink-2">
              <strong className="num text-ink">{selectedSplit.exactPct.toFixed(1)}%</strong> exact@1
              ({selectedSplit.totalSolved} solved / {selectedSplit.totalFailed} failed across{" "}
              {selectedSplit.totalAttempts} attempts
              {selectedSplit.seeds > 1 ? `, std ${selectedSplit.stdPp.toFixed(2)} pp` : ""})
            </p>
          </div>

          {/* Per-seed consistency strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedSplit.perSeed.map((s) => (
              <span
                key={s.seed}
                className="num rounded-[6px] border border-border bg-surface px-2 py-1 font-mono text-[10.5px] text-ink-2"
              >
                {selectedSplit.seeds > 1 ? `Seed ${s.seed}: ` : "Run: "}
                <strong className="text-ink">
                  {s.solved}/{s.items}
                </strong>{" "}
                ({s.exactPct.toFixed(1)}%)
              </span>
            ))}
          </div>
        </div>

        {/* 8 Failure Kinds Grid */}
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-medium text-ink-2">
              8 CPython verifier failure kinds ({selectedSplit.totalFailed} total misses on{" "}
              {split === "eval" ? "held-out" : "fresh"})
            </span>
            {bucket !== "all" ? (
              <span className="font-mono text-[10.5px] text-ink-2">
                Failure counts reflect full split totals
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ftMistralFailureKinds.map((fk) => {
              const count = selectedSplit.failureKinds[fk.id];
              const share =
                selectedSplit.totalFailed > 0 ? (count / selectedSplit.totalFailed) * 100 : 0;
              const isZero = count === 0;

              return (
                <div
                  key={fk.id}
                  className={cn(
                    "rounded-[7px] border px-2.5 py-2",
                    isZero ? "border-border/70 bg-surface/50" : "border-border bg-surface",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-medium text-ink">{fk.label}</span>
                      <span className="ml-1.5 font-mono text-[10px] text-ink-2">{fk.id}</span>
                    </div>
                    {isZero ? (
                      <span className="num rounded bg-green-dim px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-green">
                        0
                      </span>
                    ) : (
                      <span className="num font-mono text-xs font-semibold text-ink">
                        {count}{" "}
                        <span className="font-normal text-ink-2">({share.toFixed(0)}%)</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-raised">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: isZero ? "0%" : `${Math.max(share, 3)}%`,
                        background:
                          fk.id === "missing_function" || fk.id === "syntax"
                            ? "var(--red)"
                            : selectedModel.isOurs
                              ? "var(--chart-1)"
                              : "var(--blue)",
                      }}
                    />
                  </div>

                  <p className="mt-1 text-[11px] leading-snug text-ink-2">{fk.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dynamic Factual Comparison Note */}
        <div className="mt-3 rounded-[7px] border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-ink-2">
          {selectedModel.isOurs || selectedModel.isBase ? (
            <span>
              <strong className="text-ink">
                Base → LoRA shift ({split === "eval" ? "held-out" : "fresh"}, 3 seeds):
              </strong>{" "}
              Total misses drop{" "}
              <strong className="num text-ink">
                {baseSplit.totalFailed} → {oursSplit.totalFailed}
              </strong>
              , cutting <code>cellvars</code> ({baseSplit.failureKinds.cellvars}→
              {oursSplit.failureKinds.cellvars}), <code>consts</code> (
              {baseSplit.failureKinds.consts}→{oursSplit.failureKinds.consts}), and{" "}
              <code>varnames</code> ({baseSplit.failureKinds.varnames}→
              {oursSplit.failureKinds.varnames}) to zero while maintaining{" "}
              <code>missing_function = 0</code>.
            </span>
          ) : selectedSplit.failureKinds.missing_function >= 10 ? (
            <span>
              <strong className="text-ink">
                Why {selectedModel.shortName} trails our 8B LoRA:
              </strong>{" "}
              {selectedSplit.failureKinds.missing_function} of {selectedSplit.totalFailed} misses (
              {(
                (selectedSplit.failureKinds.missing_function / selectedSplit.totalFailed) *
                100
              ).toFixed(0)}
              %) fail before bytecode comparison via <code>missing_function</code> (omitting or
              renaming the target <code>def</code>), whereas our LoRA hits{" "}
              <code>missing_function = 0</code> on every seed.
            </span>
          ) : selectedSplit.exactPct < oursSplit.exactPct ? (
            <span>
              <strong className="text-ink">
                Why {selectedModel.shortName} trails our 8B LoRA:
              </strong>{" "}
              Unlike mid-tier OpenRouter models, {selectedModel.shortName} emits valid target-named
              Python (<code>missing_function = {selectedSplit.failureKinds.missing_function}</code>
              ), yet misses CPython 3.12 lowering on {
                selectedSplit.failureKinds.instructions
              } of {selectedSplit.totalFailed} failures (
              {(
                (selectedSplit.failureKinds.instructions / selectedSplit.totalFailed) *
                100
              ).toFixed(0)}
              %), landing at {selectedSplit.exactPct.toFixed(1)}% vs. our 8B LoRA&apos;s{" "}
              {oursSplit.exactPct.toFixed(1)}%.
            </span>
          ) : (
            <span>
              <strong className="text-ink">Comparison vs. our 8B LoRA:</strong> {selectedModel.name}{" "}
              matches our LoRA on short functions (
              {selectedSplit.buckets["<100"].exactPct.toFixed(1)}% vs{" "}
              {oursSplit.buckets["<100"].exactPct.toFixed(1)}%) and holds its remaining edge on{" "}
              <code>&gt;400</code>-instruction functions (
              {selectedSplit.buckets[">400"].exactPct.toFixed(1)}% vs{" "}
              {oursSplit.buckets[">400"].exactPct.toFixed(1)}%).
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function VerifierInspectorPanel() {
  const [variantId, setVariantId] = React.useState<string>("source-a");
  const [hoveredLine, setHoveredLine] = React.useState<number | null>(null);
  const [pinnedLine, setPinnedLine] = React.useState<number | null>(null);
  const [hoveredInstr, setHoveredInstr] = React.useState<number | null>(null);
  const [pinnedInstr, setPinnedInstr] = React.useState<number | null>(null);
  const [selectedCheckId, setSelectedCheckId] = React.useState<string | null>(null);

  const verifiedVariant: VerifiedSourceVariant | undefined =
    ftMistralWorkedExample.verifiedSources.find((v) => v.id === variantId);
  const faultVariant: VerifierFaultDemo | undefined = ftMistralWorkedExample.faultExamples.find(
    (f) => f.id === variantId,
  );

  const instrToLine = React.useMemo(() => {
    const map = new Map<number, number>();
    if (!verifiedVariant) return map;
    for (const line of verifiedVariant.lines) {
      for (const idx of line.instrIndices) {
        map.set(idx, line.lineNumber);
      }
    }
    return map;
  }, [verifiedVariant]);

  const selectVariant = (nextId: string) => {
    setVariantId(nextId);
    setHoveredLine(null);
    setPinnedLine(null);
    setHoveredInstr(null);
    setPinnedInstr(null);
    const maybeFault = ftMistralWorkedExample.faultExamples.find((f) => f.id === nextId);
    setSelectedCheckId(maybeFault ? maybeFault.failedCheck : null);
  };

  const activeFocusInstr = hoveredInstr ?? (hoveredLine === null ? pinnedInstr : null);
  const activeLineNumber =
    hoveredLine ??
    (hoveredInstr !== null ? (instrToLine.get(hoveredInstr) ?? null) : null) ??
    pinnedLine ??
    (pinnedInstr !== null ? (instrToLine.get(pinnedInstr) ?? null) : null);

  const activeLineObj = verifiedVariant?.lines.find((l) => l.lineNumber === activeLineNumber);
  const highlightedInstrSet = React.useMemo(() => {
    if (faultVariant) {
      return new Set<number>(faultVariant.highlightInstrs);
    }
    return new Set<number>(activeLineObj?.instrIndices ?? []);
  }, [faultVariant, activeLineObj]);

  const activeCheckDef: VerifierCheckDef | undefined = ftMistralVerifierChecks.find(
    (c) => c.id === (selectedCheckId ?? faultVariant?.failedCheck ?? null),
  );

  const faultLines = faultVariant ? faultVariant.code.split("\n") : [];
  const faultLineNum = faultVariant ? (FAULT_LINE_NUMBER[faultVariant.id] ?? null) : null;
  const faultHeaderPrefix = faultVariant ? (FAULT_HEADER_PREFIX[faultVariant.id] ?? null) : null;

  return (
    <div className="space-y-4">
      {/* Variant Selector — Verified Sources vs Synthetic Fault Demos */}
      <div className="space-y-2.5 rounded-[8px] border border-border bg-background p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-medium text-ink-2">
            Verified passing sources
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ftMistralWorkedExample.verifiedSources.map((variant, idx) => {
              const active = variantId === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => selectVariant(variant.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-edge bg-hover text-ink"
                      : "border-border bg-surface text-ink-2 hover:border-edge hover:text-ink",
                  )}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-green" aria-hidden="true" />
                  <span>{idx === 0 ? "Source A (Canonical)" : "Source B (Equivalent → PASS)"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
          <span className="inline-flex items-center gap-1 rounded bg-red-dim px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-red">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            Synthetic fault demo (not model output)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ftMistralWorkedExample.faultExamples.map((fault) => {
              const active = variantId === fault.id;
              return (
                <button
                  key={fault.id}
                  type="button"
                  onClick={() => selectVariant(fault.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-red/55 bg-red-dim text-red"
                      : "border-border bg-surface text-ink-2 hover:border-edge hover:text-ink",
                  )}
                >
                  <XCircle className="h-3.5 w-3.5 text-red" aria-hidden="true" />
                  <span>
                    <code>{fault.failedCheck}</code> mismatch
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Verdict & Diagnostic Banner */}
      {verifiedVariant ? (
        <div className="flex flex-wrap items-start gap-2.5 rounded-[8px] border border-border border-l-2 border-l-green bg-background px-3 py-2.5 text-xs">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-green" />
          <div className="space-y-0.5">
            <p className="font-medium text-ink">
              <span className="font-mono font-semibold text-green">PASS</span> —{" "}
              {verifiedVariant.label} ({ftMistralWorkedExample.pythonVersion})
            </p>
            <p className="text-ink-2">{verifiedVariant.note}</p>
          </div>
        </div>
      ) : faultVariant ? (
        <div className="space-y-1.5 rounded-[8px] border border-red/40 border-l-2 border-l-red bg-red-dim/65 px-3 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-red" />
            <span className="font-semibold text-red">FAIL — {faultVariant.title}</span>
            <span className="rounded border border-red/30 bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium text-red">
              {faultVariant.badge}
            </span>
          </div>
          <p className="text-ink">{faultVariant.explanation}</p>
          <p className="rounded border border-border bg-background px-2 py-1 font-mono text-[11.5px] font-medium text-red">
            verifier.py → {faultVariant.verifierFeedback}
          </p>
        </div>
      ) : null}

      {/* 8 CPython verifier.py Check Pills */}
      <div className="space-y-2 rounded-[8px] border border-border bg-background p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium text-ink-2">
            8 CPython 3.12 verifier.py code-object checks (zero execution)
          </span>
          <span className="font-mono text-[11px] text-ink-2">
            {faultVariant ? "7/8 PASS · 1 FAIL" : "8/8 PASS"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {ftMistralVerifierChecks.map((check) => {
            const failed = faultVariant?.failedCheck === check.id;
            const inspected = activeCheckDef?.id === check.id;
            return (
              <button
                key={check.id}
                type="button"
                onClick={() => setSelectedCheckId((prev) => (prev === check.id ? null : check.id))}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors",
                  failed
                    ? "border-red/50 bg-red-dim font-medium text-red"
                    : "border-border bg-surface text-ink hover:border-edge hover:bg-hover",
                  inspected && "border-foreground",
                )}
              >
                <span className="truncate">{check.label}</span>
                <span
                  className={cn(
                    "shrink-0 rounded px-1.5 py-px text-[9.5px] font-semibold",
                    failed ? "bg-red text-white" : "bg-green-dim text-green",
                  )}
                >
                  {failed ? "FAIL" : "PASS"}
                </span>
              </button>
            );
          })}
        </div>

        {activeCheckDef ? (
          <div className="rounded-[6px] border border-border bg-surface px-2.5 py-2 text-xs text-ink-2">
            <span className="font-mono font-semibold text-ink">{activeCheckDef.field}</span> —{" "}
            {activeCheckDef.description}
          </div>
        ) : null}
      </div>

      {/* Linked 2-Column Code ↔ Bytecode View (clean native light/dark matte frame) */}
      <div className="overflow-hidden rounded-[8px] border border-border bg-background">
        {/* Interactive Cross-Highlight Status Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2 font-mono text-[11px] text-ink-2"
          aria-live="polite"
        >
          {verifiedVariant ? (
            activeLineObj ? (
              <>
                <span className="text-ink">
                  <strong>Line {activeLineObj.lineNumber}</strong>
                  {activeFocusInstr !== null ? ` (instr #${activeFocusInstr})` : ""} ↔{" "}
                  <strong className="text-yellow">
                    {activeLineObj.instrIndices.length} instructions
                  </strong>{" "}
                  [{formatIndexRanges(activeLineObj.instrIndices)}]
                </span>
                {pinnedLine !== null || pinnedInstr !== null ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPinnedLine(null);
                      setPinnedInstr(null);
                    }}
                    className="cursor-pointer rounded border border-border bg-background px-1.5 py-0.5 text-[10.5px] text-ink hover:border-edge hover:bg-hover"
                  >
                    Unpin
                  </button>
                ) : (
                  <span>Click any line or opcode to pin highlight</span>
                )}
              </>
            ) : (
              <span>
                Hover or click any Python line on the left — or any CPython 3.12 opcode on the right
                — to cross-highlight the exact compilation mapping.
              </span>
            )
          ) : (
            <span className="text-red">
              Highlighting synthetic fault location vs. canonical CPython 3.12 target code object.
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Left Column: Python Source */}
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between border-b border-border bg-surface/55 px-3 py-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <Code2 className="h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
                Python source ({ftMistralWorkedExample.qualname})
              </span>
              <span className="text-ink-2">
                {verifiedVariant
                  ? `${verifiedVariant.lines.length} lines`
                  : `${faultLines.length} lines`}
              </span>
            </div>

            <div className="overflow-x-auto p-2 font-mono text-[12px] leading-relaxed">
              {verifiedVariant
                ? verifiedVariant.lines.map((line) => {
                    const isActive = activeLineNumber === line.lineNumber;
                    const isPinned = pinnedLine === line.lineNumber;
                    return (
                      <button
                        key={line.lineNumber}
                        type="button"
                        onMouseEnter={() => setHoveredLine(line.lineNumber)}
                        onMouseLeave={() =>
                          setHoveredLine((cur) => (cur === line.lineNumber ? null : cur))
                        }
                        onFocus={() => setHoveredLine(line.lineNumber)}
                        onBlur={() =>
                          setHoveredLine((cur) => (cur === line.lineNumber ? null : cur))
                        }
                        onClick={() => {
                          setPinnedInstr(null);
                          setPinnedLine((cur) =>
                            cur === line.lineNumber ? null : line.lineNumber,
                          );
                        }}
                        className={cn(
                          "flex w-full cursor-pointer items-baseline gap-2.5 rounded-[4px] px-2 py-1 text-left transition-colors",
                          isActive
                            ? "bg-yellow-dim text-ink shadow-[inset_2px_0_0_var(--yellow)]"
                            : "text-ink hover:bg-hover",
                        )}
                      >
                        <span className="num w-5 shrink-0 select-none border-r border-border pr-2 text-right text-[10.5px] text-ink-2">
                          {line.lineNumber}
                        </span>
                        <span className="min-w-0 flex-1 whitespace-pre">
                          {renderPythonSyntax(line.code)}
                        </span>
                        <span
                          className={cn(
                            "num shrink-0 rounded px-1.5 py-px text-[10px]",
                            isActive
                              ? "bg-yellow text-[var(--on-ours)] font-semibold"
                              : "bg-raised text-ink-2",
                          )}
                        >
                          {isPinned ? "pinned · " : ""}
                          {line.instrIndices.length} op{line.instrIndices.length === 1 ? "" : "s"}
                        </span>
                      </button>
                    );
                  })
                : faultLines.map((codeLine, idx) => {
                    const lineNo = idx + 1;
                    const isFault = faultLineNum === lineNo;
                    return (
                      <div
                        key={lineNo}
                        className={cn(
                          "flex items-baseline gap-2.5 rounded-[4px] px-2 py-1",
                          isFault ? "bg-red-dim shadow-[inset_2px_0_0_var(--red)]" : "text-ink",
                        )}
                      >
                        <span className="num w-5 shrink-0 select-none border-r border-border pr-2 text-right text-[10.5px] text-ink-2">
                          {lineNo}
                        </span>
                        <span className="min-w-0 flex-1 whitespace-pre">
                          {renderPythonSyntax(codeLine)}
                        </span>
                        {isFault ? (
                          <span className="shrink-0 rounded bg-red px-1.5 py-px text-[10px] font-semibold text-white">
                            fault
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
            </div>
          </div>

          {/* Right Column: Normalized CPython 3.12 Bytecode */}
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between border-b border-border bg-surface/55 px-3 py-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <Binary className="h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
                Normalized CPython 3.12 bytecode
              </span>
              <span className="num text-ink-2">
                {ftMistralWorkedExample.instructionCount} instructions
              </span>
            </div>

            {/* Code-Object Header */}
            <div className="border-b border-border bg-surface/35 px-3 py-2 font-mono text-[11px] leading-snug">
              {ftMistralWorkedExample.headerLines.map((header) => {
                const colonIdx = header.indexOf(":");
                const keyPart = colonIdx >= 0 ? header.slice(0, colonIdx + 1) : "";
                const valPart = colonIdx >= 0 ? header.slice(colonIdx + 1) : header;
                const isFaultHeader =
                  faultHeaderPrefix !== null && header.startsWith(faultHeaderPrefix);
                return (
                  <div
                    key={header}
                    className={cn(
                      "flex items-baseline justify-between gap-2 rounded px-1.5 py-0.5",
                      isFaultHeader && "bg-red-dim text-red shadow-[inset_2px_0_0_var(--red)]",
                    )}
                  >
                    <span className="truncate">
                      <span
                        className={cn("font-semibold", isFaultHeader ? "text-red" : "text-blue")}
                      >
                        {keyPart}
                      </span>
                      <span className={isFaultHeader ? "text-red" : "text-ink-2"}>{valPart}</span>
                    </span>
                    {isFaultHeader ? (
                      <span className="shrink-0 rounded bg-red px-1 py-px text-[9.5px] font-semibold text-white">
                        mismatch
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* 38 Instruction Rows */}
            <div className="max-h-[340px] overflow-y-auto p-2 font-mono text-[11.5px] leading-snug">
              {ftMistralWorkedExample.instructions.map((instr) => {
                const isHighlighted = highlightedInstrSet.has(instr.index);
                const isDirectFocus = activeFocusInstr === instr.index;
                const ownerLine = instrToLine.get(instr.index);

                if (!verifiedVariant) {
                  return (
                    <div
                      key={instr.index}
                      className={cn(
                        "flex items-baseline gap-2.5 rounded-[4px] px-2 py-0.5",
                        isHighlighted
                          ? "bg-red-dim text-red shadow-[inset_2px_0_0_var(--red)]"
                          : "text-ink",
                      )}
                    >
                      <span className="num w-5 shrink-0 text-right text-[10.5px] text-ink-2">
                        {instr.index}
                      </span>
                      <span
                        className={cn(
                          "w-[11rem] shrink-0 font-semibold",
                          isHighlighted ? "text-red" : "text-blue",
                        )}
                      >
                        {instr.opname}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-ink-2">{instr.arg}</span>
                      {isHighlighted ? (
                        <span className="shrink-0 rounded bg-red px-1 py-px text-[9.5px] font-semibold text-white">
                          mismatch
                        </span>
                      ) : null}
                    </div>
                  );
                }

                return (
                  <button
                    key={instr.index}
                    type="button"
                    onMouseEnter={() => setHoveredInstr(instr.index)}
                    onMouseLeave={() =>
                      setHoveredInstr((cur) => (cur === instr.index ? null : cur))
                    }
                    onFocus={() => setHoveredInstr(instr.index)}
                    onBlur={() => setHoveredInstr((cur) => (cur === instr.index ? null : cur))}
                    onClick={() => {
                      setPinnedLine(null);
                      setPinnedInstr((cur) => (cur === instr.index ? null : instr.index));
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-baseline gap-2.5 rounded-[4px] px-2 py-0.5 text-left transition-colors",
                      isDirectFocus
                        ? "bg-yellow text-[var(--on-ours)] font-semibold"
                        : isHighlighted
                          ? "bg-yellow-dim text-ink shadow-[inset_2px_0_0_var(--yellow)]"
                          : "text-ink hover:bg-hover",
                    )}
                  >
                    <span
                      className={cn(
                        "num w-5 shrink-0 text-right text-[10.5px]",
                        isDirectFocus ? "opacity-80" : "text-ink-2",
                      )}
                    >
                      {instr.index}
                    </span>
                    <span
                      className={cn(
                        "w-[10.5rem] shrink-0 font-semibold",
                        isDirectFocus ? "" : "text-blue",
                      )}
                    >
                      {instr.opname}
                    </span>
                    <span
                      className={cn("min-w-0 flex-1 truncate", isDirectFocus ? "" : "text-ink-2")}
                    >
                      {instr.arg}
                    </span>
                    {ownerLine !== undefined ? (
                      <span
                        className={cn(
                          "num shrink-0 text-[10px]",
                          isDirectFocus ? "opacity-85" : "text-ink-2/75",
                        )}
                      >
                        L{ownerLine}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BytecodeVerifierExplorer() {
  const [tab, setTab] = React.useState<ExplorerTab>("models");

  return (
    <div className="space-y-4">
      {/* Top Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-[8px] border border-border bg-background p-1"
          role="tablist"
          aria-label="Bytecode verifier explorer tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "models"}
            onClick={() => setTab("models")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors",
              tab === "models"
                ? "border-edge bg-hover text-ink"
                : "border-transparent text-ink-2 hover:bg-hover/60 hover:text-ink",
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>9-Model Failure-Mode Explorer</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "verifier"}
            onClick={() => setTab("verifier")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors",
              tab === "verifier"
                ? "border-edge bg-hover text-ink"
                : "border-transparent text-ink-2 hover:bg-hover/60 hover:text-ink",
            )}
          >
            <Binary className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CPython 3.12 Verifier &amp; Cross-Highlighter</span>
          </button>
        </div>

        <span className="font-mono text-[11px] text-ink-2">
          {tab === "models"
            ? "Verified vLLM 0.32.0 + OpenRouter eval JSONs"
            : "CPython 3.12.13 · verifier.py exact code-object proof"}
        </span>
      </div>

      {tab === "models" ? <ModelsExplorerPanel /> : <VerifierInspectorPanel />}
    </div>
  );
}
