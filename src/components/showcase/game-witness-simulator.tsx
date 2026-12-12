import * as React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Gamepad2,
  KeyRound,
  Keyboard,
  Lock,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Skull,
  Snowflake,
  Sparkles,
  Undo2,
  Unlock,
  XCircle,
} from "lucide-react";

import { ftHfSamples, type FtHfSample } from "@/data/ft-hf-samples";
import {
  compileLevel,
  describeRuleVariant,
  diffStates,
  gradeAnswer,
  MECHANIC_LABELS,
  MECHANICS,
  parseAnswer,
  replayPair,
  type Action,
  type BuildFrame,
  type CellView,
  type CompiledLevel,
  type DiffField,
  type GradeResult,
  type Mechanic,
  type PairFrame,
  type PairReplay,
  type RuleSet,
  type SimStatus,
} from "@/lib/game-sim";
import { cn } from "@/lib/utils";

type SimMode = "tuned" | "base" | "reference" | "playtest";

const ACTION_SYMBOLS: Record<string, string> = {
  U: "↑",
  D: "↓",
  L: "←",
  R: "→",
  W: "·",
};

const ACTION_NAMES: Record<string, string> = {
  U: "Up",
  D: "Down",
  L: "Left",
  R: "Right",
  W: "Wait",
};

function cellsDiffer(a: CellView, b: CellView, statusDiff: boolean): boolean {
  if (statusDiff && (a.hasPlayer || b.hasPlayer)) return true;
  return (
    a.hasPlayer !== b.hasPlayer ||
    a.hasBlock !== b.hasBlock ||
    a.keyLabel !== b.keyLabel ||
    a.doorOpen !== b.doorOpen ||
    a.bridgeUp !== b.bridgeUp ||
    a.goalVisited !== b.goalVisited
  );
}

function formatBridgeSummary(level: CompiledLevel, bridges: ReadonlySet<number>): string {
  if (level.bridgeSymbols.length === 0) return "none";
  return level.bridgeSymbols
    .map((sym) => {
      const lbl = level.bridgeLabels.get(sym) ?? "b";
      return `${lbl}:${bridges.has(sym) ? "UP" : "DOWN"}`;
    })
    .join(" ");
}

function formatKeySummary(level: CompiledLevel, keys: readonly number[]): string {
  if (level.keySymbols.length === 0) return "none";
  return level.keySymbols
    .map((sym, idx) => {
      const lbl = level.keyLabels.get(sym) ?? "k";
      return `${lbl}=${keys[idx] ?? 0}`;
    })
    .join(" ");
}

function describeDiffField(
  field: DiffField,
  level: CompiledLevel,
  frameA: BuildFrame,
  frameB: BuildFrame,
): string {
  switch (field) {
    case "status":
      return `Status: A ${frameA.status.toUpperCase()} vs B ${frameB.status.toUpperCase()}`;
    case "pos":
      return `Player: A (${frameA.state.pos[0]},${frameA.state.pos[1]}) vs B (${frameB.state.pos[0]},${frameB.state.pos[1]})`;
    case "keys":
      return `Keys: A (${formatKeySummary(level, frameA.state.keys)}) vs B (${formatKeySummary(level, frameB.state.keys)})`;
    case "doors":
      return `Doors open: A ${frameA.state.doors.size} vs B ${frameB.state.doors.size}`;
    case "bridges":
      return `Bridges: A (${formatBridgeSummary(level, frameA.state.bridges)}) vs B (${formatBridgeSummary(level, frameB.state.bridges)})`;
    case "blocks":
      return "Blocks shifted differently";
    case "taken":
      return `Keys picked: A ${frameA.state.taken.size} vs B ${frameB.state.taken.size}`;
    case "goalsDone":
      return `Goals visited: A ${frameA.state.goalsDone.size}/${level.goals.size} vs B ${frameB.state.goalsDone.size}/${level.goals.size}`;
  }
}

function StatusBadge({ status }: { status: SimStatus }) {
  if (status === "won") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-green/35 bg-green-dim px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-green shadow-[0_0_12px_-4px_var(--green)]">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        WIN
      </span>
    );
  }
  if (status === "lost") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red/35 bg-red-dim px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-red">
        <Skull className="h-3 w-3" aria-hidden="true" />
        LOST
      </span>
    );
  }
  if (status === "invalid") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red/35 bg-red-dim px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-red">
        INVALID
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-raised px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide text-ink-2">
      <CircleDot className="h-2.5 w-2.5" aria-hidden="true" />
      PLAYING
    </span>
  );
}

type TileKind =
  | "floor"
  | "wall"
  | "ice"
  | "goal"
  | "goal-done"
  | "spike"
  | "spike-soft"
  | "bridge-up"
  | "bridge-down";

function TileCell({
  cell,
  otherCell,
  status,
  statusDiff,
  rules,
  compact,
}: {
  cell: CellView;
  otherCell: CellView;
  status: SimStatus;
  statusDiff: boolean;
  rules: RuleSet;
  compact: boolean;
}) {
  const isDiff = cellsDiffer(cell, otherCell, statusDiff);
  const isWall = cell.terrain === "#";
  const isIce = cell.terrain === "*";
  const isGoal = cell.terrain === "G";
  const isSpike = cell.terrain === "^";
  const isBridgeDown = cell.bridgeLabel !== null && !cell.bridgeUp;
  const isBridgeUp = cell.bridgeLabel !== null && cell.bridgeUp;
  const isDoorClosed = cell.doorLabel !== null && !cell.doorOpen;
  const isDoorOpen = cell.doorLabel !== null && cell.doorOpen;
  const occupied = cell.hasPlayer || cell.hasBlock;

  let kind: TileKind = "floor";
  if (isWall) kind = "wall";
  else if (isBridgeDown) kind = "bridge-down";
  else if (isBridgeUp) kind = "bridge-up";
  else if (isIce) kind = "ice";
  else if (isGoal) kind = cell.goalVisited ? "goal-done" : "goal";
  else if (isSpike) kind = rules.hazards === "lethal" ? "spike" : "spike-soft";

  const glyph = compact ? "h-3 w-3" : "h-3.5 w-3.5";

  return (
    <div
      className="gw-tile"
      data-kind={kind}
      data-diff={isDiff ? "true" : undefined}
      title={`(${cell.row}, ${cell.col})`}
    >
      {/* Ice crystal */}
      {isIce && !occupied && !cell.switchLabel ? (
        <Snowflake
          aria-hidden="true"
          className={cn("relative text-blue opacity-80", compact ? "h-2.5 w-2.5" : "h-3 w-3")}
        />
      ) : null}

      {/* Spikes geometric triangles */}
      {isSpike && !occupied ? (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={cn(
            "gw-glyph-glow",
            compact ? "h-3.5 w-3.5" : "h-4 w-4",
            rules.hazards === "lethal" ? "text-red" : "text-red/50",
          )}
        >
          <path
            d="M3 19L7.5 7L12 19M12 19L16.5 7L21 19"
            fill="currentColor"
            fillOpacity={rules.hazards === "lethal" ? 0.4 : 0.14}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}

      {/* Goal emblem */}
      {isGoal && !occupied ? (
        <span
          className={cn(
            "gw-glyph-glow font-mono font-bold leading-none",
            compact ? "text-[11px]" : "text-xs",
            cell.goalVisited ? "text-green" : "text-yellow",
          )}
        >
          {cell.goalVisited ? "✓" : "G"}
        </span>
      ) : null}

      {/* Switch pressure plate */}
      {cell.switchLabel && !occupied ? (
        <span className={cn("gw-switch", compact ? "text-[9px]" : "text-[10px]")}>
          {cell.switchLabel}
        </span>
      ) : null}

      {/* Bridge deck / void */}
      {cell.bridgeLabel && !occupied ? (
        <span
          className={cn(
            "flex flex-col items-center justify-center font-mono font-semibold leading-none",
            compact ? "text-[9px]" : "text-[10px]",
            isBridgeUp ? "text-green" : "text-ink-2",
          )}
        >
          <span>{isBridgeUp ? "=" : "×"}</span>
          <span className="text-[8px] opacity-80">{cell.bridgeLabel}</span>
        </span>
      ) : null}

      {/* Key item */}
      {cell.keyLabel && !occupied ? (
        <span className="gw-glyph-glow inline-flex flex-col items-center justify-center leading-none text-yellow">
          <KeyRound className={glyph} aria-hidden="true" />
          <span className="font-mono text-[8px] font-bold">{cell.keyLabel}</span>
        </span>
      ) : null}

      {/* Door closed / open */}
      {isDoorClosed && !occupied ? (
        <span className="inline-flex flex-col items-center justify-center rounded-[3px] border border-yellow/45 bg-yellow/15 px-1 py-0.5 leading-none text-yellow">
          <Lock className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} aria-hidden="true" />
          <span className="font-mono text-[8px] font-bold uppercase">{cell.doorLabel}</span>
        </span>
      ) : null}
      {isDoorOpen && !occupied ? (
        <span className="inline-flex items-center justify-center text-ink-2">
          <Unlock className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} aria-hidden="true" />
        </span>
      ) : null}

      {/* Empty floor center dot */}
      {kind === "floor" &&
      !occupied &&
      !cell.keyLabel &&
      !cell.doorLabel &&
      !cell.switchLabel &&
      !cell.bridgeLabel ? (
        <span aria-hidden="true" className="gw-floor-dot" />
      ) : null}

      {/* Pushable block */}
      {cell.hasBlock ? (
        <span className={cn("gw-block", compact ? "text-[9px]" : "text-[10px]")}>B</span>
      ) : null}

      {/* Player beacon */}
      {cell.hasPlayer ? (
        <span className={cn("gw-player", compact ? "text-[10px]" : "text-xs")} data-status={status}>
          {status === "lost" ? "×" : "@"}
        </span>
      ) : null}
    </div>
  );
}

function BuildBoard({
  buildLabel,
  accent,
  variantName,
  variantDescription,
  frame,
  otherFrame,
  level,
  rules,
  limit,
  isWinningBuild,
}: {
  buildLabel: "Build A" | "Build B";
  accent: "yellow" | "blue";
  variantName: string;
  variantDescription: string;
  frame: BuildFrame;
  otherFrame: BuildFrame;
  level: CompiledLevel;
  rules: RuleSet;
  limit: number;
  isWinningBuild: boolean;
}) {
  const compact = level.width >= 8 || level.height >= 8;
  const statusDiff = frame.status !== otherFrame.status;

  return (
    <div
      className="gw-console"
      data-state={
        frame.status === "won"
          ? "won"
          : frame.status === "lost"
            ? "lost"
            : isWinningBuild
              ? "winning"
              : undefined
      }
    >
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "font-mono text-xs font-semibold",
                accent === "yellow" ? "text-yellow" : "text-blue",
              )}
            >
              {buildLabel}
            </span>
            <span
              className={cn(
                "rounded-[4px] px-1.5 py-0.5 font-mono text-[10.5px] font-medium",
                accent === "yellow" ? "bg-yellow-dim text-yellow" : "bg-blue-dim text-blue",
              )}
            >
              {variantName}
            </span>
          </div>
          <p className="mt-1 text-[11.5px] leading-snug text-ink-2">{variantDescription}</p>
        </div>
        <div className="shrink-0">
          <StatusBadge status={frame.status} />
        </div>
      </div>

      {/* Visual tile grid on the console screen */}
      <div className="gw-screen my-auto">
        <div
          className="grid w-full max-w-[310px] gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${level.width}, minmax(0, 1fr))` }}
          role="grid"
          aria-label={`${buildLabel} level grid at step ${frame.step}`}
        >
          {frame.grid.map((row, r) =>
            row.map((cell, c) => {
              const otherCell = otherFrame.grid[r]?.[c] ?? cell;
              return (
                <TileCell
                  key={`${r}-${c}`}
                  cell={cell}
                  otherCell={otherCell}
                  status={frame.status}
                  statusDiff={statusDiff}
                  rules={rules}
                  compact={compact}
                />
              );
            }),
          )}
        </div>
      </div>

      {/* Telemetry bar */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[8px] border border-border bg-surface px-2.5 py-1.5 font-mono text-[10.5px] tracking-wide text-ink-2 shadow-[inset_0_1px_2px_rgb(0_0_0/0.15)]">
        <span className="num">
          STEP{" "}
          <strong className="text-ink">
            {frame.step}/{limit}
          </strong>
        </span>
        <span className="num">
          POS{" "}
          <strong className="text-ink">
            ({frame.state.pos[0]},{frame.state.pos[1]})
          </strong>
        </span>
        {level.keySymbols.length > 0 ? (
          <span className="num">
            KEYS <strong className="text-ink">{formatKeySummary(level, frame.state.keys)}</strong>
          </span>
        ) : null}
        {level.bridgeSymbols.length > 0 ? (
          <span className="num">
            BRIDGES{" "}
            <strong className="text-ink">{formatBridgeSummary(level, frame.state.bridges)}</strong>
          </span>
        ) : null}
        <span className="num">
          GOALS{" "}
          <strong className="text-ink">
            {frame.state.goalsDone.size}/{level.goals.size}
          </strong>
        </span>
      </div>
    </div>
  );
}

function VerdictPill({ correct, label }: { correct: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold",
        correct ? "border-green/35 bg-green-dim text-green" : "border-red/35 bg-red-dim text-red",
      )}
    >
      {correct ? (
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      ) : (
        <XCircle className="h-3 w-3" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

export function GameWitnessSimulator() {
  const [sampleIndex, setSampleIndex] = React.useState(0);
  const [mode, setMode] = React.useState<SimMode>("tuned");
  const [stepIndex, setStepIndex] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [showSharedRules, setShowSharedRules] = React.useState(false);
  const [showRawDrawer, setShowRawDrawer] = React.useState(false);

  // Playtest state
  const [playtestActions, setPlaytestActions] = React.useState<Action[]>([]);
  const [playtestStepIndex, setPlaytestStepIndex] = React.useState(0);
  const [playtestClaimNone, setPlaytestClaimNone] = React.useState(false);
  const playtestRef = React.useRef<HTMLDivElement>(null);

  const sample: FtHfSample = ftHfSamples[sampleIndex] ?? ftHfSamples[0]!;
  const level = React.useMemo(() => compileLevel(sample.map), [sample.map]);

  // Precompute real grades for Tuned, Base, and Reference on this sample
  const tunedGrade = React.useMemo(
    () =>
      gradeAnswer({
        level,
        rulesA: sample.rulesA,
        rulesB: sample.rulesB,
        limit: sample.limit,
        expectedWinner: sample.expectedWinner,
        optimalLength: sample.optimal,
        text: sample.tunedOutput.raw,
      }),
    [level, sample],
  );

  const baseGrade = React.useMemo(
    () =>
      gradeAnswer({
        level,
        rulesA: sample.rulesA,
        rulesB: sample.rulesB,
        limit: sample.limit,
        expectedWinner: sample.expectedWinner,
        optimalLength: sample.optimal,
        text: sample.baseOutput.raw,
      }),
    [level, sample],
  );

  const refGrade = React.useMemo(
    () =>
      gradeAnswer({
        level,
        rulesA: sample.rulesA,
        rulesB: sample.rulesB,
        limit: sample.limit,
        expectedWinner: sample.expectedWinner,
        optimalLength: sample.optimal,
        text: sample.referenceAnswer,
      }),
    [level, sample],
  );

  const emptyReplay = React.useMemo(
    () => replayPair(level, sample.rulesA, sample.rulesB, []),
    [level, sample.rulesA, sample.rulesB],
  );

  const playtestReplay = React.useMemo(
    () => replayPair(level, sample.rulesA, sample.rulesB, playtestActions),
    [level, sample.rulesA, sample.rulesB, playtestActions],
  );

  const playtestGrade: GradeResult | null = React.useMemo(() => {
    if (playtestClaimNone) {
      return gradeAnswer({
        level,
        rulesA: sample.rulesA,
        rulesB: sample.rulesB,
        limit: sample.limit,
        expectedWinner: sample.expectedWinner,
        optimalLength: sample.optimal,
        text: "none",
      });
    }
    if (playtestActions.length > 0 && playtestReplay.separatingWinner) {
      return gradeAnswer({
        level,
        rulesA: sample.rulesA,
        rulesB: sample.rulesB,
        limit: sample.limit,
        expectedWinner: sample.expectedWinner,
        optimalLength: sample.optimal,
        text: `${playtestReplay.separatingWinner}: ${playtestActions.join(" ")}`,
      });
    }
    return null;
  }, [level, playtestActions, playtestClaimNone, playtestReplay.separatingWinner, sample]);

  // Active replay and grade for current mode
  let activeReplay: PairReplay = emptyReplay;
  let activeGrade: GradeResult | null = tunedGrade;
  if (mode === "tuned") {
    activeReplay = tunedGrade.replay ?? emptyReplay;
    activeGrade = tunedGrade;
  } else if (mode === "base") {
    activeReplay = baseGrade.replay ?? emptyReplay;
    activeGrade = baseGrade;
  } else if (mode === "reference") {
    activeReplay = refGrade.replay ?? emptyReplay;
    activeGrade = refGrade;
  } else {
    activeReplay = playtestReplay;
    activeGrade = playtestGrade;
  }

  const maxStep = Math.max(0, activeReplay.frames.length - 1);
  const currentStep =
    mode === "playtest" ? Math.min(playtestStepIndex, maxStep) : Math.min(stepIndex, maxStep);

  const currentFrame: PairFrame = activeReplay.frames[currentStep] ?? activeReplay.frames[0]!;

  const selectSample = (index: number) => {
    setSampleIndex(index);
    setStepIndex(0);
    setIsPlaying(false);
    setPlaytestActions([]);
    setPlaytestStepIndex(0);
    setPlaytestClaimNone(false);
    setShowSharedRules(false);
  };

  const selectMode = (nextMode: SimMode) => {
    setMode(nextMode);
    setIsPlaying(false);
    if (nextMode !== "playtest") {
      setStepIndex(0);
    }
  };

  // Auto-play timer (450ms interval, auto-stops at end)
  React.useEffect(() => {
    if (!isPlaying || mode === "playtest" || maxStep === 0) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= maxStep) {
          setIsPlaying(false);
          return maxStep;
        }
        const next = prev + 1;
        if (next >= maxStep) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 450);
    return () => window.clearInterval(timer);
  }, [isPlaying, mode, maxStep]);

  const togglePlay = () => {
    if (maxStep === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentStep >= maxStep) {
      setStepIndex(0);
    }
    setIsPlaying(true);
  };

  // Playtest actions
  const pushPlaytestAction = React.useCallback(
    (action: Action) => {
      setPlaytestClaimNone(false);
      setPlaytestActions((prev) => {
        const sliced = prev.slice(0, playtestStepIndex);
        if (sliced.length >= sample.limit) return prev;
        const next = [...sliced, action];
        setPlaytestStepIndex(next.length);
        return next;
      });
    },
    [playtestStepIndex, sample.limit],
  );

  const undoPlaytestAction = React.useCallback(() => {
    setPlaytestClaimNone(false);
    setPlaytestActions((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.slice(0, -1);
      setPlaytestStepIndex(next.length);
      return next;
    });
  }, []);

  const resetPlaytest = React.useCallback(() => {
    setPlaytestActions([]);
    setPlaytestStepIndex(0);
    setPlaytestClaimNone(false);
  }, []);

  const handlePlaytestKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (mode !== "playtest") return;
    const key = event.key;
    if (key === "ArrowUp" || key === "w" || key === "W") {
      event.preventDefault();
      pushPlaytestAction("U");
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
      event.preventDefault();
      pushPlaytestAction("D");
    } else if (key === "ArrowLeft" || key === "a" || key === "A") {
      event.preventDefault();
      pushPlaytestAction("L");
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      event.preventDefault();
      pushPlaytestAction("R");
    } else if (key === " " || key === ".") {
      event.preventDefault();
      pushPlaytestAction("W");
    } else if (key === "Backspace" || key === "z" || key === "Z") {
      event.preventDefault();
      undoPlaytestAction();
    } else if (key === "r" || key === "R") {
      event.preventDefault();
      resetPlaytest();
    }
  };

  const sharedMechanics: Mechanic[] = MECHANICS.filter((m) => m !== sample.changed);
  const currentDiffs = diffStates(
    currentFrame.buildA.state,
    currentFrame.buildA.status,
    currentFrame.buildB.state,
    currentFrame.buildB.status,
  );
  const parsedTuned = parseAnswer(sample.tunedOutput.raw);
  const parsedBase = parseAnswer(sample.baseOutput.raw);

  const buildAVariantDesc = describeRuleVariant(sample.changed, sample.ruleDiff.buildA);
  const buildBVariantDesc = describeRuleVariant(sample.changed, sample.ruleDiff.buildB);

  return (
    <div className="space-y-4">
      {/* Sample Selector Strip — 8 real held-out items */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-2">
            8 real held-out eval_0 items · client-side deterministic replay
          </span>
          <span className="num font-mono text-[11px] text-ink-2">
            eval_0 #{sample.evalIndex} · <span className="text-ink">{sample.id}</span> · budget{" "}
            {sample.limit} presses
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {ftHfSamples.map((item, idx) => {
            const active = idx === sampleIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSample(idx)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-[10px] border px-2.5 py-2 text-left shadow-[var(--hl)] transition-all",
                  active
                    ? "border-yellow bg-yellow-dim/75 shadow-[0_0_0_1px_var(--yellow),0_0_18px_-6px_var(--yellow)]"
                    : "border-border bg-card hover:-translate-y-px hover:border-edge hover:bg-hover",
                )}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span
                    className={cn(
                      "truncate text-xs font-semibold",
                      active ? "text-ink" : "text-ink",
                    )}
                  >
                    {item.label}
                  </span>
                  <span
                    aria-label={item.tunedOutput.correct ? "Tuned passed" : "Tuned missed"}
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      item.tunedOutput.correct
                        ? "bg-green shadow-[0_0_6px_var(--green)]"
                        : "bg-red shadow-[0_0_6px_var(--red)]",
                    )}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1 font-mono text-[10px] text-ink-2">
                  <span>#{item.evalIndex}</span>
                  <span>·</span>
                  <span>{item.limit}p</span>
                  {item.unseenTopology ? (
                    <span className="rounded bg-blue-dim px-1 py-px text-[9.5px] font-medium text-blue">
                      unseen
                    </span>
                  ) : null}
                  {item.tag === "none" ? (
                    <span className="rounded bg-raised px-1 py-px text-[9.5px] font-medium text-ink-2">
                      no witness
                    </span>
                  ) : null}
                  {item.tag === "miss" ? (
                    <span className="rounded bg-red-dim px-1 py-px text-[9.5px] font-medium text-red">
                      miss
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Changed-Rule Banner */}
      <div className="panel p-3 sm:p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-yellow-dim px-2 py-0.5 font-mono text-[11px] font-semibold text-yellow">
              Changed mechanic: {MECHANIC_LABELS[sample.changed]} ({sample.changed})
            </span>
            <span className="rounded-full bg-raised px-2 py-0.5 font-mono text-[11px] text-ink-2">
              Budget: {sample.limit} {sample.limit === 1 ? "press" : "presses"}
            </span>
            <span className="rounded-full bg-raised px-2 py-0.5 font-mono text-[11px] text-ink-2">
              {sample.expectedWinner
                ? `BFS ground truth: Build ${sample.expectedWinner} wins in ${sample.optimal}`
                : `BFS ground truth: none (${sample.noneKind})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSharedRules((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] text-ink-2 transition-colors hover:bg-hover hover:text-ink"
          >
            {showSharedRules ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            5 shared rules
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-[7px] border border-yellow/30 bg-yellow-dim/45 px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-semibold text-yellow">Build A</span>
              <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[10.5px] text-ink">
                {sample.ruleDiff.buildA}
              </code>
            </div>
            <p className="mt-1 text-xs leading-snug text-prose">{buildAVariantDesc}</p>
          </div>
          <div className="rounded-[7px] border border-blue/30 bg-blue-dim/45 px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-semibold text-blue">Build B</span>
              <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[10.5px] text-ink">
                {sample.ruleDiff.buildB}
              </code>
            </div>
            <p className="mt-1 text-xs leading-snug text-prose">{buildBVariantDesc}</p>
          </div>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-ink-2">{sample.summary}</p>

        {showSharedRules ? (
          <div className="mt-2.5 grid grid-cols-1 gap-1.5 border-t border-border pt-2.5 sm:grid-cols-2">
            {sharedMechanics.map((mech) => (
              <div
                key={mech}
                className="flex items-baseline gap-1.5 text-[11.5px] leading-snug text-ink-2"
              >
                <span className="shrink-0 font-mono text-[10.5px] font-semibold text-ink">
                  {mech}:
                </span>
                <span>{describeRuleVariant(mech, sample.rulesA[mech])}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="seg" role="tablist" aria-label="Replay source mode">
          {(
            [
              {
                id: "tuned",
                label: "Tuned LoRA",
                badge: tunedGrade.correct ? "PASS" : "MISS",
                ok: tunedGrade.correct,
              },
              {
                id: "base",
                label: "Base Qwen3-4B",
                badge: baseGrade.correct ? "PASS" : "FAIL",
                ok: baseGrade.correct,
              },
              {
                id: "reference",
                label: "Reference Witness",
                badge: sample.referenceWitness ? `${sample.referenceWitness.length}p` : "none",
                ok: true,
              },
              {
                id: "playtest",
                label: "Playtest Yourself",
                badge: "LIVE",
                ok: null,
              },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectMode(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-card text-ink shadow-[var(--hl),0_1px_3px_rgb(0_0_0/0.25)] ring-1 ring-edge"
                    : "text-ink-2 hover:bg-hover hover:text-ink",
                )}
              >
                {tab.id === "playtest" ? (
                  <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded px-1 py-px font-mono text-[10px] font-semibold",
                    tab.ok === true
                      ? "bg-green-dim text-green"
                      : tab.ok === false
                        ? "bg-red-dim text-red"
                        : "bg-blue-dim text-blue",
                  )}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Answer & Grade Summary Pill */}
        {mode !== "playtest" && activeGrade ? (
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-md border border-border bg-card px-2 py-1 font-mono text-xs font-medium text-ink">
              {mode === "tuned"
                ? sample.tunedOutput.raw
                : mode === "base"
                  ? sample.baseOutput.raw
                  : sample.referenceAnswer}
            </code>
            <VerdictPill
              correct={activeGrade.correct}
              label={
                activeGrade.correct
                  ? activeGrade.parsed.kind === "none"
                    ? "VERIFIED NONE"
                    : activeGrade.excess === 0
                      ? "VERIFIED OPTIMAL"
                      : `VERIFIED (+${activeGrade.excess ?? 0})`
                  : activeGrade.formatError
                    ? "FORMAT ERROR"
                    : "FAILED VERIFIER"
              }
            />
          </div>
        ) : null}
      </div>

      {/* Main Interactive Arena (captures keyboard when in Playtest mode) */}
      <div
        ref={playtestRef}
        tabIndex={mode === "playtest" ? 0 : -1}
        onKeyDown={handlePlaytestKeyDown}
        className={cn(
          "space-y-3 rounded-[10px] outline-none",
          mode === "playtest" && "focus-visible:ring-2 focus-visible:ring-yellow",
        )}
      >
        {/* Special banner when model or reference answered "none" */}
        {mode !== "playtest" && activeGrade?.parsed.kind === "none" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-green/35 bg-green-dim px-3 py-2.5 text-xs text-green">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>Verified none:</strong> Exact BFS proved no sequence within {sample.limit}{" "}
                presses can make one build win while the other loses or stalls. Switch to{" "}
                <strong>Base Qwen3-4B</strong> to see Base hallucinate{" "}
                <code>{sample.baseOutput.raw}</code>, or try <strong>Playtest Yourself</strong>.
              </span>
            </div>
          </div>
        ) : null}

        {/* Playtest Controls Bar */}
        {mode === "playtest" ? (
          <div className="panel border-blue/40 p-3 shadow-[var(--hl),0_0_30px_-16px_var(--blue)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-blue">
                    <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                    Playtest Yourself
                  </span>
                  <span className="num rounded bg-raised px-1.5 py-0.5 font-mono text-[11px] text-ink-2">
                    {playtestActions.length} / {sample.limit} presses
                  </span>
                </div>
                <p className="text-xs text-ink-2">
                  Move both builds simultaneously until <strong>exactly one build wins</strong> — or
                  declare <code>none</code> if no witness exists. Click here to use Arrow keys /
                  WASD, Space to wait, Backspace to undo.
                </p>
              </div>

              {/* D-pad + Wait + Undo + Reset + Declare None */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="dpad" role="group" aria-label="Directional controls">
                  <span />
                  <button
                    type="button"
                    onClick={() => pushPlaytestAction("U")}
                    disabled={playtestStepIndex >= sample.limit}
                    className="keycap"
                    title="Move Up (U / ↑ / W)"
                    aria-label="Move Up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <span />
                  <button
                    type="button"
                    onClick={() => pushPlaytestAction("L")}
                    disabled={playtestStepIndex >= sample.limit}
                    className="keycap"
                    title="Move Left (L / ← / A)"
                    aria-label="Move Left"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => pushPlaytestAction("W")}
                    disabled={playtestStepIndex >= sample.limit}
                    className="keycap font-mono text-[10px] font-semibold text-ink-2"
                    title="Wait (W / Space)"
                    aria-label="Wait one turn"
                  >
                    W
                  </button>
                  <button
                    type="button"
                    onClick={() => pushPlaytestAction("R")}
                    disabled={playtestStepIndex >= sample.limit}
                    className="keycap"
                    title="Move Right (R / → / D)"
                    aria-label="Move Right"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <span />
                  <button
                    type="button"
                    onClick={() => pushPlaytestAction("D")}
                    disabled={playtestStepIndex >= sample.limit}
                    className="keycap"
                    title="Move Down (D / ↓ / S)"
                    aria-label="Move Down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <span />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={undoPlaytestAction}
                      disabled={playtestActions.length === 0}
                      className="keycap h-8 px-2.5 font-mono text-[11px] font-medium"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Undo
                    </button>
                    <button
                      type="button"
                      onClick={resetPlaytest}
                      disabled={playtestActions.length === 0 && !playtestClaimNone}
                      className="keycap h-8 px-2.5 font-mono text-[11px] font-medium"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlaytestClaimNone(true)}
                    className={cn(
                      "keycap h-8 px-2.5 font-mono text-[11px] font-semibold",
                      playtestClaimNone ? "is-active" : "text-ink-2",
                    )}
                  >
                    <Ban className="h-3 w-3" aria-hidden="true" />
                    Declare &ldquo;none&rdquo;
                  </button>
                </div>
              </div>
            </div>

            {/* Live Playtest Verifier Result */}
            <div className="mt-3 border-t border-border pt-2.5">
              {playtestGrade ? (
                playtestGrade.correct ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-[8px] border border-green/40 bg-green-dim px-2.5 py-2 text-xs text-green shadow-[0_0_20px_-8px_var(--green)]">
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {playtestClaimNone ? (
                      <span>
                        <strong>Verified none!</strong> Exact BFS certifies no separating play
                        exists within {sample.limit} presses.
                      </span>
                    ) : (
                      <span>
                        <strong>Valid regression witness!</strong>{" "}
                        <code>
                          {playtestReplay.separatingWinner}: {playtestActions.join(" ")}
                        </code>{" "}
                        wins under Build {playtestReplay.separatingWinner} only (
                        {playtestActions.length}/{sample.limit} presses
                        {playtestGrade.excess === 0
                          ? ", matching BFS optimal"
                          : `, +${playtestGrade.excess} vs optimal`}
                        ).
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-md border border-red/35 bg-red-dim px-2.5 py-2 text-xs text-red">
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {playtestClaimNone ? (
                      <span>
                        <strong>Not none:</strong> a {sample.optimal}-press witness exists for Build{" "}
                        {sample.expectedWinner}. Keep exploring or inspect Reference Witness!
                      </span>
                    ) : (
                      <span>
                        <strong>Not a valid witness</strong> within the {sample.limit}-press budget.
                      </span>
                    )}
                  </div>
                )
              ) : playtestReplay.finalA.status === "won" &&
                playtestReplay.finalB.status === "won" ? (
                <div className="rounded-md border border-yellow/40 bg-yellow-dim/60 px-2.5 py-2 text-xs text-ink">
                  <strong>Both builds won simultaneously</strong> — a regression witness must win
                  under exactly one build. Undo or Reset to find a diverging path.
                </div>
              ) : playtestActions.length >= sample.limit ? (
                <div className="rounded-md border border-red/35 bg-red-dim px-2.5 py-2 text-xs text-red">
                  <strong>
                    Move budget reached ({sample.limit}/{sample.limit})
                  </strong>{" "}
                  without separating Build A and Build B. Try Undo, Reset, or Declare
                  &ldquo;none&rdquo;.
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px] text-ink-2">
                  <span>
                    {playtestActions.length === 0
                      ? "Press arrows or click the D-pad to start playtesting."
                      : `Candidate so far: ${playtestActions.join(" ")}`}
                  </span>
                  <span>{sample.limit - playtestActions.length} presses remaining</span>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Side-by-Side Visual Tile Grids */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <BuildBoard
            buildLabel="Build A"
            accent="yellow"
            variantName={sample.ruleDiff.buildA}
            variantDescription={buildAVariantDesc}
            frame={currentFrame.buildA}
            otherFrame={currentFrame.buildB}
            level={level}
            rules={sample.rulesA}
            limit={sample.limit}
            isWinningBuild={activeReplay.separatingWinner === "A"}
          />
          <BuildBoard
            buildLabel="Build B"
            accent="blue"
            variantName={sample.ruleDiff.buildB}
            variantDescription={buildBVariantDesc}
            frame={currentFrame.buildB}
            otherFrame={currentFrame.buildA}
            level={level}
            rules={sample.rulesB}
            limit={sample.limit}
            isWinningBuild={activeReplay.separatingWinner === "B"}
          />
        </div>

        {/* Live Divergence Banner */}
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-xs transition-colors",
            currentDiffs.length > 0 ? "gw-diverge text-ink" : "border-border bg-card text-ink-2",
          )}
          aria-live="polite"
        >
          {currentDiffs.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="gw-diverge-tag">
                <span className="live-dot is-amber" aria-hidden="true" />
                Divergence detected · step {activeReplay.firstDivergenceStep ?? currentStep}
              </span>
              <span className="font-mono text-[11.5px] text-ink">
                {currentDiffs
                  .map((field) =>
                    describeDiffField(field, level, currentFrame.buildA, currentFrame.buildB),
                  )
                  .join(" · ")}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <span>
                Step <strong className="num text-ink">{currentStep}</strong>: Build A and Build B
                have identical state.
              </span>
              {activeReplay.firstDivergenceStep !== null ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    if (mode === "playtest") {
                      setPlaytestStepIndex(activeReplay.firstDivergenceStep!);
                    } else {
                      setStepIndex(activeReplay.firstDivergenceStep!);
                    }
                  }}
                  className="rounded-md border border-yellow/45 bg-yellow-dim px-2 py-0.5 font-mono text-[11px] font-semibold text-yellow transition-colors hover:bg-yellow/20"
                >
                  Jump to divergence (step {activeReplay.firstDivergenceStep}) →
                </button>
              ) : null}
            </div>
          )}
        </div>

        {/* Playback Controls + Clickable Move Tape */}
        {activeReplay.actions.length > 0 ? (
          <div className="panel space-y-3 p-3">
            {mode !== "playtest" ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="keycap is-amber h-8 px-3.5 text-xs font-semibold"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      {currentStep >= maxStep ? "Replay" : "Play"}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((s) => Math.max(0, s - 1));
                  }}
                  disabled={currentStep <= 0}
                  className="keycap h-8 w-8"
                  aria-label="Previous step"
                  title="Previous step"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((s) => Math.min(maxStep, s + 1));
                  }}
                  disabled={currentStep >= maxStep}
                  className="keycap h-8 w-8"
                  aria-label="Next step"
                  title="Next step"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex(0);
                  }}
                  disabled={currentStep === 0}
                  className="keycap h-8 w-8"
                  aria-label="Reset to step 0"
                  title="Reset"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>

                <div className="flex min-w-[9rem] flex-1 items-center gap-2.5 pl-1">
                  <input
                    type="range"
                    min={0}
                    max={maxStep}
                    value={currentStep}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setStepIndex(Number(e.target.value));
                    }}
                    aria-label="Scrub replay step"
                    className="gw-range"
                  />
                  <span className="num shrink-0 font-mono text-xs font-medium text-ink">
                    {currentStep} / {maxStep}
                  </span>
                </div>
              </div>
            ) : null}

            {/* Clickable Move Tape */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  if (mode === "playtest") setPlaytestStepIndex(0);
                  else setStepIndex(0);
                }}
                className="gw-tape-btn"
                data-state={currentStep === 0 ? "current" : undefined}
              >
                Start
              </button>
              {activeReplay.actions.map((action, idx) => {
                const moveStep = idx + 1;
                const isCurrent = currentStep === moveStep;
                const isPast = moveStep < currentStep;
                const isFirstDiv = activeReplay.firstDivergenceStep === moveStep;
                return (
                  <button
                    key={`${moveStep}-${action}`}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      if (mode === "playtest") setPlaytestStepIndex(moveStep);
                      else setStepIndex(moveStep);
                    }}
                    title={`Step ${moveStep}: ${ACTION_NAMES[action] ?? action}${isFirstDiv ? " (first divergence)" : ""}`}
                    className="gw-tape-btn"
                    data-state={
                      isCurrent ? "current" : isFirstDiv ? "div" : isPast ? "past" : undefined
                    }
                  >
                    <span className="opacity-65">{moveStep}</span>
                    <span>{action}</span>
                    <span aria-hidden="true" className="opacity-75">
                      {ACTION_SYMBOLS[action] ?? ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Tile Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[10px] border border-border bg-surface px-3 py-2.5 font-mono text-[11px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini">
              <span className="gw-player h-full w-full text-[8px]">@</span>
            </span>
            Player
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini text-yellow" data-kind="goal">
              G
            </span>
            Goal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini" data-kind="wall" />
            Wall
          </span>
          <span className="inline-flex items-center gap-1.5">
            <KeyRound className="gw-glyph-glow h-3.5 w-3.5 text-yellow" aria-hidden="true" />
            Key (k)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-yellow" aria-hidden="true" />
            Door (d)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini">
              <span className="gw-switch h-full w-full text-[8px]">S</span>
            </span>
            Switch
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini text-green" data-kind="bridge-up">
              =
            </span>
            Bridge up/down
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini" data-kind="ice">
              <Snowflake className="relative h-2.5 w-2.5 text-blue" aria-hidden="true" />
            </span>
            Ice
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini">
              <span className="gw-block h-full w-full text-[8px]">B</span>
            </span>
            Block
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="gw-tile is-mini text-red" data-kind="spike">
              ^
            </span>
            Spikes
          </span>
        </div>

        {/* Verbatim Model Output & Verifier Inspection Panel */}
        <div className="panel">
          <button
            type="button"
            onClick={() => setShowRawDrawer((v) => !v)}
            className="flex w-full flex-wrap items-center justify-between gap-2 rounded-[14px] px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:bg-hover/60"
            aria-expanded={showRawDrawer}
          >
            <span className="inline-flex items-center gap-1.5">
              {showRawDrawer ? (
                <ChevronDown className="h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
              )}
              <span>Verbatim model outputs &amp; live verifier trace</span>
            </span>
            <span className="font-mono text-[11px] text-ink-2">
              Tuned: <strong className="text-ink">{sample.tunedOutput.raw}</strong> · Base:{" "}
              <strong className="text-ink">{sample.baseOutput.raw}</strong>
            </span>
          </button>

          {showRawDrawer ? (
            <div className="grid grid-cols-1 gap-2.5 border-t border-border p-3 md:grid-cols-3">
              {/* Tuned */}
              <div className="space-y-1.5 rounded-[7px] border border-border bg-surface p-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] font-semibold text-yellow">
                    Tuned LoRA (tuned_dump3)
                  </span>
                  <VerdictPill
                    correct={tunedGrade.correct}
                    label={tunedGrade.correct ? "PASS" : "MISS"}
                  />
                </div>
                <pre className="m-0 overflow-x-auto rounded bg-card px-2 py-1.5 font-mono text-xs text-ink">
                  {sample.tunedOutput.raw}
                </pre>
                <p className="font-mono text-[10.5px] leading-snug text-ink-2">
                  parseAnswer: kind={parsedTuned.kind}
                  {parsedTuned.build ? `, build=${parsedTuned.build}` : ""}
                  {parsedTuned.actions.length ? `, len=${parsedTuned.actions.length}` : ""}
                  {tunedGrade.excess !== null ? `, excess=+${tunedGrade.excess}` : ""}
                  {parsedTuned.reason ? ` (${parsedTuned.reason})` : ""}
                </p>
              </div>

              {/* Base */}
              <div className="space-y-1.5 rounded-[7px] border border-border bg-surface p-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] font-semibold text-ink-2">
                    Base Qwen3-4B (base_dump3)
                  </span>
                  <VerdictPill
                    correct={baseGrade.correct}
                    label={baseGrade.correct ? "PASS" : "FAIL"}
                  />
                </div>
                <pre className="m-0 overflow-x-auto rounded bg-card px-2 py-1.5 font-mono text-xs text-ink">
                  {sample.baseOutput.raw}
                </pre>
                <p className="font-mono text-[10.5px] leading-snug text-ink-2">
                  parseAnswer: kind={parsedBase.kind}
                  {parsedBase.build ? `, build=${parsedBase.build}` : ""}
                  {parsedBase.actions.length ? `, len=${parsedBase.actions.length}` : ""}
                  {baseGrade.replay
                    ? ` · end A=${baseGrade.replay.finalA.status}, B=${baseGrade.replay.finalB.status}`
                    : ""}
                </p>
              </div>

              {/* Reference */}
              <div className="space-y-1.5 rounded-[7px] border border-border bg-surface p-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] font-semibold text-blue">
                    Exact BFS Ground Truth
                  </span>
                  <VerdictPill correct={true} label="CERTIFIED" />
                </div>
                <pre className="m-0 overflow-x-auto rounded bg-card px-2 py-1.5 font-mono text-xs text-ink">
                  {sample.referenceAnswer}
                </pre>
                <p className="font-mono text-[10.5px] leading-snug text-ink-2">
                  eval_0 #{sample.evalIndex} ({sample.id}) · limit={sample.limit}
                  {sample.optimal !== null ? `, optimal=${sample.optimal}` : `, ${sample.noneKind}`}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
