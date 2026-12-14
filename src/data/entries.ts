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

/**
 * Ordered with strongest verified headline entries first:
 * Mistral Small 4 (79.01× CPU), Qwen3-4B GRPO (3.54× H200), Muse Glimmer 30B (1.93× H200 + 32k),
 * followed by the remaining CPU and GPU optimization tracks.
 */
export const optEntries: OptEntry[] = [
  optMistral,
  optHf,
  optMeta,
  optNemotron,
  optGptOss,
  optGemma,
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
  "opt-mistral": "Mistral Small 4",
  "opt-hf": "Qwen3-4B offline GRPO",
  "opt-meta": "Muse Glimmer 30B",
  "opt-nemotron": "Nemotron 3.5 Lightning",
  "opt-gpt-oss": "gpt-oss-20b",
  "opt-gemma": "Gemma 4 26B-A4B",
  "opt-inkling": "Inkling-2-Mini",
};

const optNotes: Record<string, string> = {
  "opt-mistral":
    "16-CPU data pipeline: single-pass fused C11+SIMD Parquet, BPE, BFD packing & direct Arrow IPC",
  "opt-hf":
    "1× H200 offline GRPO: packed & one-row CUDA step graphs, completion-only head, fused Qwen3 Triton kernels",
  "opt-meta":
    "1× H200 30B LoRA SFT: single-copy e4m3 base + planned uncheckpointing; fits 32k where base OOMs",
  "opt-nemotron":
    "16-CPU tokenization: forked byte-balanced spans, Rust bulk BPE, direct Arrow output",
  "opt-gpt-oss": "16-CPU data pipeline: forked span workers, Rust bulk BPE, in-worker BFD packing",
  "opt-gemma":
    "16-CPU data pipeline: forked span workers + overlapped load; exposes Gemma's 4.2 s load wall",
  "opt-inkling":
    "1× H200 MoE LoRA SFT: fused RMSNorm, Triton L2-clip, and softcapped SwiGLU cut 7.8k launches/step",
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

const ftHeadlines: Record<string, string> = {
  "ft-mistral": "9.1% → 70.7%",
  "ft-hf": "0.0% → 77.8%",
};

const ftNotes: Record<string, string> = {
  "ft-mistral":
    "CPython 3.12 bytecode → compiler-verified source (65.5% fresh, +6.7 pp general, no judge model)",
  "ft-hf":
    "Two-build game-patch regression witnesses, simulator-replayed against exact BFS (0 semantic drops)",
};

export const ftCards: EntryCard[] = ftEntries.map((entry) => ({
  slug: entry.slug,
  route: `/${entry.slug}`,
  track: entry.track,
  name: ftNames[entry.slug] ?? entry.title,
  headline: ftHeadlines[entry.slug] ?? `${entry.headline.before} → ${entry.headline.after}`,
  what: ftNotes[entry.slug] ?? "",
  row: entry.slug,
  category: "sft, LoRA",
}));

export const entryCards: EntryCard[] = [...ftCards, ...optCards];

export const overview = {
  title: "Halo writeups",
  standfirst:
    "Nine entries for White Circle's Halo competition: seven systems optimizations targeting real bottlenecks from bare-metal C11 to Hopper kernels (79.01× on 16-CPU data processing, 3.54× on H200 offline GRPO, and 1.93× on 30B LoRA SFT) and two post-trained small models graded by deterministic verifiers that cannot be gamed (Ministral-3-8B bytecode decompilation, 9.1% → 70.7%; Qwen3-4B game-patch regression testing, 0.0% → 77.8%). Every number below comes from paired base-vs.-branch runs or compiler and simulator checks, with full logs archived.",
  paragraphs: [
    "Every optimization entry pits our branch against the unchanged base commit inside the same job, scored by geometric mean across all fitted workload points with every Halo correctness check green (identical batch digests and in-band losses on GPU; bit-identical content hashes on CPU).",
    "Both post-training entries report program-verified accuracy across three seeds on held-out and fresh splits alongside general-capability retention checks. Where a stage regressed or stayed unrun (such as our offline GRPO experiment on ft-mistral), the writeup puts the failure on the page.",
  ],
};
