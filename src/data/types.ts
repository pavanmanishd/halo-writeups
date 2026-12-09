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
  /** One or two sentences on how it works. */
  how: string;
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

export interface OptEntry {
  slug: string;
  track: Track;
  /** Page title. */
  title: string;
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
    note?: string;
  };
  data: { label: string; value: string }[];
  /** One worked example of the task, shown as two code blocks. */
  example?: { title: string; inputLabel: string; input: string; outputLabel: string; output: string }; 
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
