import { formatSpeedup, geometricMean } from "@/lib/format";
import { ftHf } from "./ft-hf";
import { ftMistral } from "./ft-mistral";
import { optGemma } from "./opt-gemma";
import { optGptOss } from "./opt-gpt-oss";
import { optHf } from "./opt-hf";
import { optInkling } from "./opt-inkling";
import { optMeta } from "./opt-meta";
import { optMistral } from "./opt-mistral";
import { optNemotron } from "./opt-nemotron";
import type { EntryCard, FtEntry, OptEntry } from "./types";

export const optEntries: OptEntry[] = [
  optNemotron,
  optMeta,
  optMistral,
  optGptOss,
  optGemma,
  optHf,
  optInkling,
];

export const ftEntries: FtEntry[] = [ftMistral, ftHf];

/**
 * The row's gain: the geometric mean of its point speedups, over the points both
 * sides fit. A point's rate goes up when the row gets faster, so the speedup is
 * ours over base here; a phase's speedup is base seconds over ours.
 */
export function rowGain(entry: OptEntry): number {
  return geometricMean(
    entry.points.filter((p) => p.fits !== false && p.base > 0).map((p) => p.ours / p.base),
  );
}

/** Row speedup at the point the phase breakdown uses. */
export function phasePointOf(entry: OptEntry) {
  const point = entry.points.find((p) => p.label === entry.phasePoint) ?? entry.points[0];
  if (!point) throw new Error(`${entry.slug} has no measured points`);
  return point;
}

const optNames: Record<string, string> = {
  "opt-nemotron": "Nemotron 3.5 Lightning",
  "opt-meta": "Muse Glimmer 30B",
  "opt-mistral": "Mistral Small 4",
  "opt-gpt-oss": "gpt-oss-20b",
  "opt-gemma": "Gemma 4 26B-A4B",
  "opt-hf": "Qwen3-4B offline GRPO",
  "opt-inkling": "Inkling-2-Mini",
};

const optNotes: Record<string, string> = {
  "opt-nemotron": "Tokenizing raw text on 16 CPUs",
  "opt-meta": "LoRA fine-tuning steps on one H200",
  "opt-mistral": "Building the training dataset on 16 CPUs",
  "opt-gpt-oss": "Building the training dataset on 16 CPUs",
  "opt-gemma": "Building the training dataset on 16 CPUs",
  "opt-hf": "Reinforcement-learning steps and start-up on one H200",
  "opt-inkling": "LoRA fine-tuning steps on one H200",
};

/** Plain names for the manifest's category keys. */
export const categoryLabel: Record<string, string> = {
  tokenization: "Tokenization",
  "data-processing": "Data processing",
  "sft-step-time": "Training step",
  other: "Training step and start-up",
  "sft, LoRA": "Fine-tune",
};

export const optCards: EntryCard[] = optEntries.map((entry) => ({
  slug: entry.slug,
  route: `/${entry.slug}`,
  track: entry.track,
  name: optNames[entry.slug] ?? entry.title,
  headline: formatSpeedup(rowGain(entry)),
  what: optNotes[entry.slug] ?? "",
  row: entry.row,
  category: entry.category,
}));

const ftNames: Record<string, string> = {
  "ft-mistral": "Ministral-3-8B",
  "ft-hf": "Qwen3-4B",
};

const ftNotes: Record<string, string> = {
  "ft-mistral": "Bytecode to source, exact match on packages it never saw",
  "ft-hf": "Regression tests for game patches, scored by replaying them",
};

export const ftCards: EntryCard[] = ftEntries.map((entry) => ({
  slug: entry.slug,
  route: `/${entry.slug}`,
  track: entry.track,
  name: ftNames[entry.slug] ?? entry.title,
  headline: entry.headline.after,
  what: ftNotes[entry.slug] ?? "",
  row: entry.slug,
  category: "sft, LoRA",
}));

export const entryCards: EntryCard[] = [...ftCards, ...optCards];

export const overview = {
  title: "Halo writeups",
  standfirst:
    "White Circle's Halo competition asked teams to train and measure models on Halo, a training toolkit. We entered seven optimization tracks, which make a training workload run faster, and two post-training tracks, which teach a small model a new task. Each page below is the writeup for one entry, with the numbers as the kit printed them.",
  paragraphs: [
    "An optimization entry takes one of the competition's reference workloads, a row, and makes Halo run it faster. Both versions run in the same job on the same machine, and the kit's checks must still pass: the same batches and losses inside the base's band on GPU rows, the same output on the CPU rows.",
    "A post-training entry teaches a small open model a task whose answers a program can check, then reports its score before and after on items it never saw in training.",
    "Every number on these pages comes from a kit run or an eval whose report we keep. Where something was not measured, the page says so instead of estimating it.",
  ],
  stats: [
    { label: "Tracks entered", value: "9" },
    { label: "Optimization entries", value: "7" },
    { label: "Post-training entries", value: "2" },
    { label: "Base commit", value: "f08583f6" },
  ],
};
