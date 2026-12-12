import * as React from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Filter, Sparkles, XCircle } from "lucide-react";

import { ftHfGeneralCheckDiff, ftHfGeneralCheckSummary } from "@/data/ft-hf-samples";
import {
  ftMistralGeneralCheckDiff,
  ftMistralGeneralCheckSummary,
} from "@/data/ft-mistral-explorer";
import { renderInlineCode } from "@/lib/format";
import { cn } from "@/lib/utils";

type AreaKey = "code" | "instruction" | "knowledge" | "math" | "tool";
type FilterKey = "diff" | "all" | AreaKey;

interface NormalizedPromptRow {
  readonly id: string;
  readonly area: AreaKey;
  readonly kind: "exact" | "contains" | "words" | "regex";
  readonly prompt: string;
  readonly baseAnswer: string;
  readonly baseCorrect: boolean;
  readonly tunedAnswer: string;
  readonly tunedCorrect: boolean;
  readonly statusChange: "improved" | "changed" | "same";
  readonly note?: string | undefined;
}

const AREA_LABELS: Record<AreaKey, string> = {
  code: "Code",
  instruction: "Instruction",
  knowledge: "Knowledge",
  math: "Math",
  tool: "Tool",
};

const AREA_ORDER: readonly AreaKey[] = ["code", "instruction", "knowledge", "math", "tool"];

function buildRows(slug: string): {
  rows: readonly NormalizedPromptRow[];
  title: string;
  subtitle: string;
  diffLabel: string;
  footerNote: string;
} | null {
  if (slug === "ft-hf") {
    const rows: NormalizedPromptRow[] = ftHfGeneralCheckDiff.map((item) => ({
      id: item.id,
      area: item.area,
      kind: item.kind,
      prompt: item.prompt,
      baseAnswer: item.baseAnswer,
      baseCorrect: item.baseCorrect,
      tunedAnswer: item.tunedAnswer,
      tunedCorrect: item.tunedCorrect,
      statusChange: item.changed ? "changed" : "same",
      note:
        item.id === "tol-4"
          ? 'Valid shell command (`find . -type f -name "*.py" | sort`) rejected only by a strict `ls` regex — zero semantic forgetting.'
          : undefined,
    }));
    const { set40, shared30, seconds } = ftHfGeneralCheckSummary;
    return {
      rows,
      title: "Verbatim 40-prompt general-check transcripts",
      subtitle: `${set40.basePassed}/${set40.count} → ${set40.tunedPassed}/${set40.count} (${set40.baseScore.toFixed(3)} → ${set40.tunedScore.toFixed(3)}) · Shared 30-prompt suite: ${shared30.basePassed}/${shared30.count} → ${shared30.tunedPassed}/${shared30.count}`,
      diffLabel: "Changed",
      footerNote: `Greedy decoding on 1× RTX 6000 PRO (${seconds} s total) · Base vs. Qwen3-4B LoRA verbatim responses.`,
    };
  }

  if (slug === "ft-mistral") {
    const rows: NormalizedPromptRow[] = ftMistralGeneralCheckDiff.map((item) => {
      let note: string | undefined;
      if (item.id === "float-compare") {
        note =
          "Improved: Base gave 0.3 in prose; Tuned answered 0.1 + 0.2 cleanly and passed exact match.";
      } else if (item.id === "tool-ok") {
        note =
          "Improved: Base wrapped JSON in markdown fences; Tuned emitted bare JSON and passed strict regex.";
      } else if (item.id === "multiply" || item.id === "power") {
        note =
          "Both Base and Tuned compute the exact right number in prose (391 / 1,024), missing only the bare-number exact string matcher.";
      }
      return {
        id: item.id,
        area: item.area,
        kind: item.kind,
        prompt: item.prompt,
        baseAnswer: item.baseAnswer,
        baseCorrect: item.baseCorrect,
        tunedAnswer: item.tunedAnswer,
        tunedCorrect: item.tunedCorrect,
        statusChange:
          item.delta === "improved" ? "improved" : item.delta === "regressed" ? "changed" : "same",
        note,
      };
    });
    const { count, basePassed, tunedPassed, baseScore, tunedScore, improvedIds, regressedIds } =
      ftMistralGeneralCheckSummary;
    return {
      rows,
      title: "Verbatim 30-prompt general-check transcripts",
      subtitle: `${basePassed}/${count} → ${tunedPassed}/${count} (${baseScore.toFixed(3)} → ${tunedScore.toFixed(3)}, +6.7 pp) · ${improvedIds.length} improved, ${regressedIds.length} regressed`,
      diffLabel: "Improved",
      footerNote:
        "Greedy decoding via vLLM 0.32.0 on 1× RTX 6000 PRO · Base vs. Ministral-3-8B LoRA verbatim responses.",
    };
  }

  return null;
}

function PassBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold",
        ok
          ? "border-emerald-600/30 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-300"
          : "border-red/35 bg-red-dim text-red",
      )}
    >
      {ok ? (
        <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
      ) : (
        <XCircle className="h-2.5 w-2.5" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

export function GeneralCheckDrawer({ slug }: { slug: string }) {
  const dataset = React.useMemo(() => buildRows(slug), [slug]);
  const [filter, setFilter] = React.useState<FilterKey>("diff");
  const [expandedIds, setExpandedIds] = React.useState<ReadonlySet<string>>(() => {
    if (!dataset) return new Set();
    return new Set(dataset.rows.filter((r) => r.statusChange !== "same").map((r) => r.id));
  });

  // Reset filter & pre-expand diff rows if route slug changes
  React.useEffect(() => {
    if (!dataset) return;
    setFilter("diff");
    setExpandedIds(new Set(dataset.rows.filter((r) => r.statusChange !== "same").map((r) => r.id)));
  }, [dataset]);

  if (!dataset) return null;

  const { rows, title, subtitle, diffLabel, footerNote } = dataset;

  const diffRows = rows.filter((r) => r.statusChange !== "same");
  const areaCounts: Record<AreaKey, number> = {
    code: rows.filter((r) => r.area === "code").length,
    instruction: rows.filter((r) => r.area === "instruction").length,
    knowledge: rows.filter((r) => r.area === "knowledge").length,
    math: rows.filter((r) => r.area === "math").length,
    tool: rows.filter((r) => r.area === "tool").length,
  };

  const visibleRows =
    filter === "diff" ? diffRows : filter === "all" ? rows : rows.filter((r) => r.area === filter);

  const handleFilterChange = (nextFilter: FilterKey) => {
    setFilter(nextFilter);
    const nextVisible =
      nextFilter === "diff"
        ? diffRows
        : nextFilter === "all"
          ? rows
          : rows.filter((r) => r.area === nextFilter);
    // Auto-expand small focused views (Changed, Improved, or Math (2)) for immediate inspection
    if (nextVisible.length <= 3) {
      setExpandedIds(new Set(nextVisible.map((r) => r.id)));
    } else {
      setExpandedIds(new Set(diffRows.map((r) => r.id)));
    }
  };

  const toggleRow = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleExpanded =
    visibleRows.length > 0 && visibleRows.every((r) => expandedIds.has(r.id));

  const toggleAllVisible = () => {
    if (allVisibleExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(visibleRows.map((r) => r.id)));
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-[10px] border border-border bg-surface">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border bg-card px-4 py-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <Filter className="h-3.5 w-3.5 text-yellow" aria-hidden="true" />
            <span>{title}</span>
          </div>
          <div className="num font-mono text-[11.5px] text-ink-2">{subtitle}</div>
        </div>
        <button
          type="button"
          onClick={toggleAllVisible}
          className="rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-ink-2 transition-colors hover:border-edge hover:bg-hover hover:text-ink"
        >
          {allVisibleExpanded ? "Collapse all" : `Expand all (${visibleRows.length})`}
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-2.5">
        <button
          type="button"
          onClick={() => handleFilterChange("diff")}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors",
            filter === "diff"
              ? "border-yellow bg-yellow-dim text-yellow"
              : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
          )}
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>
            {diffLabel} ({diffRows.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleFilterChange("all")}
          className={cn(
            "rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
            filter === "all"
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
          )}
        >
          All ({rows.length})
        </button>

        <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />

        {AREA_ORDER.map((area) => (
          <button
            key={area}
            type="button"
            onClick={() => handleFilterChange(area)}
            className={cn(
              "rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
              filter === area
                ? "border-blue/60 bg-blue-dim text-blue font-semibold"
                : "border-border bg-card text-ink-2 hover:border-edge hover:text-ink",
            )}
          >
            {AREA_LABELS[area]} ({areaCounts[area]})
          </button>
        ))}
      </div>

      {/* Collapsible Prompt Rows */}
      <div className="max-h-[480px] divide-y divide-border overflow-y-auto">
        {visibleRows.map((row) => {
          const isOpen = expandedIds.has(row.id);
          return (
            <div
              key={row.id}
              className={cn(
                "transition-colors",
                row.statusChange === "improved"
                  ? "bg-emerald-500/[0.04]"
                  : row.statusChange === "changed"
                    ? "bg-yellow-dim/25"
                    : "bg-surface",
              )}
            >
              <button
                type="button"
                onClick={() => toggleRow(row.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-hover/70"
              >
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-2" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-2" aria-hidden="true" />
                )}

                <span className="w-[6.75rem] shrink-0 truncate font-mono text-[11px] font-semibold text-ink">
                  {row.id}
                </span>

                <span className="hidden shrink-0 rounded bg-raised px-1.5 py-0.5 font-mono text-[10px] text-ink-2 sm:inline-block">
                  {AREA_LABELS[row.area]} · {row.kind}
                </span>

                <span className="min-w-0 flex-1 truncate text-xs text-prose">{row.prompt}</span>

                <div className="flex shrink-0 items-center gap-1.5">
                  {row.statusChange === "improved" ? (
                    <span className="rounded-full border border-emerald-600/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/35 dark:text-emerald-300">
                      FAIL → PASS
                    </span>
                  ) : row.statusChange === "changed" ? (
                    <span className="rounded-full border border-yellow/45 bg-yellow-dim px-2 py-0.5 font-mono text-[10px] font-semibold text-yellow">
                      PASS → FAIL
                    </span>
                  ) : (
                    <PassBadge
                      ok={row.tunedCorrect}
                      label={row.tunedCorrect ? "BOTH PASS" : "BOTH FAIL"}
                    />
                  )}
                </div>
              </button>

              {isOpen ? (
                <div className="space-y-2.5 border-t border-border/70 bg-card/65 px-4 py-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-ink-2">
                      <span>Prompt ({row.id})</span>
                      <span>·</span>
                      <span>Area: {AREA_LABELS[row.area]}</span>
                      <span>·</span>
                      <span>Grader: {row.kind}</span>
                    </div>
                    <div className="text-xs font-medium leading-relaxed text-ink">{row.prompt}</div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    <div className="space-y-1.5 rounded-[7px] border border-border bg-surface p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-ink-2">
                          Base model
                        </span>
                        <PassBadge ok={row.baseCorrect} label={row.baseCorrect ? "PASS" : "FAIL"} />
                      </div>
                      <pre className="m-0 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-card p-2 font-mono text-[11.5px] leading-relaxed text-ink">
                        {row.baseAnswer}
                      </pre>
                    </div>

                    <div className="space-y-1.5 rounded-[7px] border border-border bg-surface p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-yellow">
                          Tuned LoRA
                        </span>
                        <PassBadge
                          ok={row.tunedCorrect}
                          label={row.tunedCorrect ? "PASS" : "FAIL"}
                        />
                      </div>
                      <pre className="m-0 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-card p-2 font-mono text-[11.5px] leading-relaxed text-ink">
                        {row.tunedAnswer}
                      </pre>
                    </div>
                  </div>

                  {row.note ? (
                    <div className="rounded-md border border-yellow/35 bg-yellow-dim/45 px-2.5 py-1.5 text-[11.5px] leading-snug text-ink">
                      {renderInlineCode(row.note)}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Footer provenance */}
      <div className="border-t border-border bg-card/80 px-4 py-2 font-mono text-[11px] text-ink-2">
        {footerNote}
      </div>
    </div>
  );
}
