/**
 * Types for every writeup. Numbers live in the per-entry files in this folder and
 * nowhere else; components read them and derive speeds, shares and gains.
 */

export type Track = "optimization" | "post-training";

export interface KitCheck {
  /** Check name as the kit prints it. */
  name: string;
  ok: boolean;
}

/** One phase of a run, in seconds. `null` means the phase was not measured here. */
export interface Phase {
  label: string;
  baseSeconds: number | null;
  oursSeconds: number | null;
  /** Why a phase is missing, or what it covers. Shown under the table. */
  note?: string;
}

export interface OptPoint {
  /** Point label as the kit prints it, e.g. "seq 4k, batch 1". */
  label: string;
  /** Rate per side. Both are 0 when the point does not fit on either side. */
  base: number;
  ours: number;
  /** False when the base does not fit the point, so it is left out of the row gain. */
  fits?: boolean;
  /** With `fits: false`: this branch fits the point and `ours` holds its rate. */
  oursOnly?: boolean;
  /** Peak allocated GiB per side, when the row records it. */
  peakBase?: number;
  peakOurs?: number;
  /** Layers the checkpointing plan left out of a checkpoint on this branch, when the run logged it. */
  planLayers?: number;
  checks: KitCheck[];
}

/** One point's whole launch, medians per side in seconds. */
export interface Launch {
  label: string;
  /** Launch to the end of step 1. */
  startBase: number;
  startOurs: number;
  /** Launch to the end of the last step. */
  wholeBase: number;
  wholeOurs: number;
}

export interface Change {
  /** Mechanism name, shown as the bullet lead. */
  what: string;
  /** The switch that turns it on, if any. */
  flag?: string;
  /** What cost it removes, in one sentence. */
  why?: string;
  /** How it works. */
  how: string;
  /** Whether it changes numbers, and how. */
  numerics?: string;
  /** What it measured on its own, with the run it came from. */
  effect?: string;
}

/** One stage in the order the branch was built, measured as a full row. */
export interface Stage {
  label: string;
  /** What this stage adds over the previous one. */
  adds: string;
  /** Run, platform and base the row was measured on. */
  source: string;
  /** Row gain. */
  gain: number;
  /** Speedup per point, in `pointLabels` order. */
  points: number[];
}

export interface Ladder {
  caption: string;
  pointLabels: string[];
  stages: Stage[];
}

/** Loss per step at one point, the median over repeats per side. */
export interface LossCurve {
  point: string;
  base: number[];
  ours: number[];
}

export interface NumericsRow {
  point: string;
  step1Base: number;
  step1Ours: number;
  meanBase: number;
  meanOurs: number;
  /** Range of the base's own repeat means, to compare the gap against. */
  baseRange: [number, number];
}

export type DiagramKind = "glimmer-layer" | "grpo-step";

/** One launch split into phases, in seconds; the last phase is the training steps. */
export interface Anatomy {
  point: string;
  base: { label: string; seconds: number }[];
  ours: { label: string; seconds: number }[];
}

/** This branch's loss minus the base's at every step, and the band it is judged against. */
export interface LossGap {
  point: string;
  title: string;
  mode: "relative" | "absolute";
  gap: number[];
  lo: number[];
  hi: number[];
  bandLabel: string;
  domain?: [number, number];
  caption: string;
}

export interface Kpi {
  value: string;
  label: string;
  detail: string;
}

export interface Platform {
  name: string;
  use: string;
}

export interface Command {
  label: string;
  code: string;
  note?: string;
}

/** A real HALO_* environment switch exposed by a branch for interactive repro building. */
export interface OptSwitch {
  env: string;
  defaultVal: string;
  offVal: string;
  label: string;
  impact: string;
  /** True when the switch must be passed explicitly on the CLI (opt-in); false/omitted when default-on. */
  optIn?: boolean;
}

/** One inside-the-clock stage of a CPU preparation row, base against this branch. */
export interface CpuPhase {
  stage: string;
  baseS: number;
  headS: number;
  note?: string;
}

export interface OptEntry {
  slug: string;
  track: Track;
  /** Page title. */
  title: string;
  /** Opening paragraphs: the problem, the approach and the result. */
  abstract?: string[];
  /** Three sentences a reader takes away if they read nothing else. */
  inShort?: string[];
  /** The entry explained without jargon, for a reader new to training. */
  plainWords?: string[];
  /** Headline numbers, the first one largest. */
  kpis?: Kpi[];
  /** Plain-language meanings of the terms the page uses. */
  glossary?: { term: string; meaning: string }[];
  /** How and where it was measured, as label/value rows. */
  setup?: { label: string; value: string }[];
  /** Model id from the row. */
  model: string;
  /** Reference row the kit measures. */
  row: string;
  /** Optimization category, as the manifest names it. */
  category: string;
  /** Hardware, spelled out. */
  hardware: string;
  /** One sentence under the title. */
  summary: string;
  /** Unit of the rate column, e.g. "tokens/s/GPU". */
  unit: string;
  /** What a point of this row is, for the axis and the table. */
  pointNoun: string;
  /** The branch of the public fork holding the final code. */
  branch: string;
  /** Base commit every measurement is taken against. */
  baseRef: string;
  /** Steps and tokens per step the kit runs in one measured launch. */
  runShape?: {
    steps: number;
    /** Units per step: tokens, or samples for the GRPO row. */
    perStep: number;
    perStepLabel: string;
  };
  /** The point the phase breakdown is taken at. */
  phasePoint?: string;
  /** Why the phase seconds are what they are. */
  phaseBasis: string;
  phases: Phase[];
  /** Start-up and whole launch per point, when the run recorded every point's launches. */
  launches?: Launch[];
  points: OptPoint[];
  changes: Change[];
  /** A drawing of where the changes act. */
  diagram?: DiagramKind;
  diagramCaption?: string;
  /** Full rows measured as the branch was built. */
  ladder?: Ladder;
  /** Text above the memory chart. */
  memoryNote?: string;
  lossCurve?: LossCurve;
  numerics?: NumericsRow[];
  numericsNote?: string;
  /** What is still on the table, from the profile. */
  headroom?: string[];
  /** Ideas built or measured and left out, with the reason. */
  dropped?: string[];
  /** The build order as a table, for entries whose stages are not comparable full rows. */
  history?: {
    lead: string;
    columns: string[];
    rows: string[][];
    caption?: string;
  };
  /** One launch phase by phase, at one or more points. */
  anatomy?: Anatomy[];
  anatomyTitle?: string;
  anatomyCaption?: string;
  lossGap?: LossGap;
  memoryTitle?: string;
  /** The checkpointing plan's memory budget, drawn on the memory chart. */
  memoryBudget?: number;
  /** Total decoder layers of the model, so checkpoint-plan captions avoid hardcoding a count. */
  totalLayers?: number;
  /** Per-stage CPU bake breakdown inside the kit's clock, for CPU phase visualizations. */
  cpuPhases?: CpuPhase[];
  /** Verified HALO_* environment switches for the interactive compare.py command builder. */
  switches?: OptSwitch[];
  /** What the branch adds on top, beyond the headline change. */
  extras?: string[];
  differences: string[];
  /** Extra sentences about the measurement itself, below the result line. */
  runNotes?: string[];
  reproduce: Command[];
  reproduceNote?: string;
  platforms: Platform[];
  buildsOn: string[];
  limits: string[];
}

export interface Metric {
  label: string;
  base: string | number;
  ours: string | number;
  /** e.g. "%", "score". */
  unit?: string;
}

export interface Bucket {
  label: string;
  base: number;
  ours: number;
}

export interface TableRow {
  cells: (string | number)[];
  /** Highlight this row as ours. */
  ours?: boolean;
}

export interface FtEntry {
  slug: string;
  track: Track;
  title: string;
  /** One line under the title. */
  summary: string;
  /** The entry explained without jargon, for a reader new to training. */
  plainWords?: string[];
  baseModel: string;
  baseModelRevision?: string;
  model: { label: string; href: string };
  dataset: { label: string; href: string };
  code: string;
  /** The headline before/after. */
  headline: {
    metric: string;
    before: string;
    after: string;
    beforeValue: number;
    afterValue: number;
  };
  /** Extra headline numbers, e.g. the fresh split. */
  secondary: Metric[];
  /** Accuracy by difficulty bucket. */
  buckets: {
    title: string;
    caption: string;
    unit: string;
    rows: Bucket[];
  };
  /** Other models on the same items, when the entry has them. */
  comparison?: {
    title: string;
    caption: string;
    columns: string[];
    rows: TableRow[];
  };
  generalCheck?: {
    title: string;
    caption: string;
    before: number;
    after: number;
    items: string[];
    /** Per-area results, when the check reports them. */
    areas?: { label: string; prompts: number; before: number; after: number }[];
    note?: string;
  };
  data: { label: string; value: string }[];
  /** One worked example of the task, shown as two code blocks. */
  example?: {
    title: string;
    inputLabel: string;
    input: string;
    outputLabel: string;
    output: string;
  };
  method: string[];
  results: string[];
  extraSections: {
    title: string;
    paragraphs: string[];
    table?: { columns: string[]; rows: TableRow[]; caption?: string };
  }[];
  reproduce: Command[];
  reproduceNote?: string;
  platforms: Platform[];
  thirdParty: string[];
  limits: string[];
}

export interface EntryCard {
  slug: string;
  route: string;
  track: Track;
  name: string;
  /** Headline number on the card. */
  headline: string;
  /** What the entry is, one line. */
  what: string;
  row?: string;
  category?: string;
}
