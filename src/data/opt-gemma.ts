import {
  bulkEncoder,
  chunkDictionary,
  cpuBaseAbstract,
  cpuDropped,
  cpuGlossary,
  cpuHistoryCaption,
  cpuStagePhases,
  loads,
  packInWorkers,
  spanWorkers,
} from "./cpu-bake";
import { cpuChecks } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 2011.7, ours: 12453.3, checks: cpuChecks },
];

export const optGemma: OptEntry = {
  slug: "opt-gemma",
  track: "optimization",
  plainWords: [
    "Before a model trains, its text has to be prepared: read, turned into tokens, packed into training-length sequences and written to disk. This row times all of that on 16 CPUs over 100,000 web documents, using Gemma 4's tokenizer.",
    "It is the same code as the gpt-oss entry, measured on a different tokenizer. Worker processes encode the text in large batches with a faster Rust encoder, pack it and write it straight to disk. The dataset is identical, and the preparation runs 6.19 times faster. Gemma's tokenizer takes longer to load, and that load is now half of what is left.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "On Gemma 4's tokenizer the base's bake takes 49.7 s: 7.1 s of loads, 34.1 s in the per-document map, 6.7 s in the filter pass, 1.3 s packing and 0.4 s writing. Its 16 workers burn 475 CPU-seconds.",
    "This branch is the same span-worker bake as the gpt-oss entry: forked workers encode each 4,096-document batch in one call to gigatoken, checked against the Hugging Face tokenizer on every batch, write Arrow directly and pack in place, while the loads overlap. The bake falls to 8.03 s and 36.4 CPU-seconds, 6.19x faster, and writes the same 22,159 packed rows. The gain is smaller than on gpt-oss because Gemma's tokenizer load, 4.2 s even overlapped, is now 52% of the bake.",
  ],
  inShort: [
    "The base spent 40.8 of its 49.7 s in a per-document dataset map and a second filter pass, and 7.1 s loading Gemma's large tokenizer and the sample.",
    "Forked workers now encode 32 byte-balanced spans in 4,096-document batches through gigatoken's bulk encoder, write Arrow directly, and pack whole 1,000-row units in the same workers. The loads overlap.",
    "The bake runs 6.19x faster, 49.7 s to 8.03 s, on 36.4 CPU-seconds instead of 475. The packed dataset's content hash is the same in every launch of both sides.",
  ],
  kpis: [
    {
      value: "6.19x",
      label: "Data processing",
      detail: "2,011.7 → 12,453.3 documents/s over the sample",
    },
    {
      value: "2.49x",
      label: "Whole launch",
      detail: "71.7 s → 28.8 s, process start to exit",
    },
    {
      value: "52%",
      label: "Left in the loads",
      detail: "4.2 s of the 8.03 s bake is loading the tokenizer and the sample",
    },
  ],
  setup: [
    {
      label: "Machine",
      value:
        "Hugging Face Jobs cpu-xl: 16 of the host's 64 CPUs pinned, 16 workers. The host's load average was about 29 during the run.",
    },
    {
      label: "Sample",
      value:
        "100,000 FineWeb-Edu documents, 90,458,604 tokens with Gemma 4's tokenizer, packed into 22,159 rows of up to 4,096 tokens",
    },
    {
      label: "Tokenizer",
      value: "google/gemma-4-26B-A4B-it at revision 4d7ae498",
    },
    {
      label: "Software",
      value:
        "Python 3.12.3, transformers 5.24.1, datasets 5.0.1, tokenizers 0.23.1, pyarrow 24.0.0, gigatoken 0.9.0",
    },
  ],
  glossary: [
    ...cpuGlossary,
    {
      term: "Packing",
      meaning:
        "Concatenating short tokenized documents into rows of up to 4,096 tokens so training wastes no padding. A seq_lengths column records where each document starts and ends.",
    },
  ],
  title: "Gemma 4 26B-A4B data processing",
  model: "google/gemma-4-26B-A4B-it",
  row: "gemma4-26b-a4b-data-processing-cpu16",
  category: "data-processing",
  hardware: "16 pinned CPUs",
  summary:
    "The same span-worker bake as the gpt-oss entry, on Gemma 4's tokenizer: 49.7 s to 8.03 s with the same packed rows. The tokenizer load is now half of what remains.",
  unit: "rows/s",
  pointNoun: "sample",
  branch: "opt-gemma-final",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side, split by the kit's stage clock. Tokenization is the map and filter on the base and the span encode on this branch; data processing is the loads, packing and the write. Start-up is the rest of the launch.",
  phases: cpuStagePhases({
    launchBase: 71.7,
    launchOurs: 28.8,
    totalBase: 49.708,
    totalOurs: 8.03,
    tokenizeBase: 40.832,
    tokenizeOurs: 2.386,
    tokenizeNote:
      "Base: the per-document map (34.1 s) and the filter pass (6.7 s). This branch: the span workers' encode and Arrow write, with rejects dropped on the way.",
    restNote: "Loads 7.10 → 4.20 s, packing 1.31 → 1.16 s, the final write 0.45 → 0.29 s.",
  }),
  points,
  changes: [
    {
      ...spanWorkers("data-processing"),
      effect:
        "Together with packing in the workers, 3.64x on the old clock, before gigatoken. The 6.7 s filter pass is gone entirely.",
    },
    {
      ...bulkEncoder,
      effect:
        "3.64x to 4.66x on the old clock, a smaller step than on gpt-oss. Gemma's encode is also slower per token on the final run: 2.39 s for 90.5 million tokens, against 1.48 s for 88.4 million on gpt-oss.",
    },
    {
      ...packInWorkers,
      effect: "Packing went from 1.31 s to 1.16 s; the write after it from 0.45 s to 0.29 s.",
    },
    {
      ...loads,
      effect:
        "The loads went from 7.10 s to 4.20 s. Gemma's tokenizer is the slowest of the four CPU rows to load, so even overlapped it is now 52% of the bake.",
    },
    chunkDictionary,
  ],
  history: {
    lead: "Each row is a full kit measurement of the branch as it grew. Read the speedups within a clock, not across the change.",
    columns: ["Stage", "Commit", "Clock", "Speedup"],
    rows: [
      ["Span workers replace the map and pack in place", "d3804217", "old", "3.64x"],
      ["gigatoken's bulk encoder and the review fixes", "ea396f4e", "old", "4.66x"],
      ["Moved to the new kit and base f08583f6", "703de7c6", "new", "5.50x on Modal"],
      ["Loads on two threads; final, as on this page", "23c76d8f", "new", "6.19x"],
    ],
    caption: cpuHistoryCaption,
  },
  differences: [
    "The packed dataset's content hash, b0ebb908…bcd2a1 over the input_ids and seq_lengths columns, is the same in all eight launches: three per side and both warm-ups. The inputs and batch_digests checks pass on every repeat.",
    "Both sides read 100,000 documents and write 22,159 packed rows holding 90,458,604 tokens, in the same order.",
    "The intermediate token rows no longer carry an all-ones attention mask, since packing drops the column anyway.",
    "The speedup is the bake's: the training step that later reads this dataset does not change.",
  ],
  runNotes: [
    "Bake per launch, base: 52.385, 49.520 and 49.708 s; this branch: 8.030, 8.545 and 7.972 s. Launch to exit: 74.7, 71.6 and 71.7 s against 29.0, 28.6 and 28.8 s.",
    "The kit's noise margin for this row was 11.7%; the gain is far outside it. The whole-launch check needed 21.3 s saved and got 42.9 s.",
  ],
  headroom: [
    "Of the 8.03 s bake, 4.20 s is now the tokenizer load and the sample read, 2.39 s encoding and 1.16 s packing. Loading Gemma's tokenizer faster is the one large gain left inside the clock.",
    "The bake uses 36.4 CPU-seconds in 8.03 s, about 4.5 of the 16 CPUs on average, so most of the machine waits while the tokenizer loads.",
    "About 21 s of each 28.8 s launch is outside the bake: imports, hashing the sample and tokenizer files, the digest pass and teardown. The row does not score it, and this branch did not change it.",
  ],
  dropped: cpuDropped,
  reproduce: [
    {
      label: "The row",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  gemma4-26b-a4b-data-processing-cpu16",
      note: "CPU only, 16 CPUs, about 7 minutes for three launches per side and the warm-ups.",
    },
  ],
  reproduceNote:
    "Run it in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, a cold launch per repeat. Install Halo with the gigatoken extra; without it the chunk dictionary runs instead, slower.",
  platforms: [
    { name: "Modal", use: "Intermediate 16-CPU A/B launches while the change was built." },
    {
      name: "Hugging Face Jobs",
      use: "Most intermediate rows and the final measurement, on a cpu-xl node with 16 CPUs pinned.",
    },
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  buildsOn: [
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra: span batches are encoded through its bulk encoder, behind a per-batch check against Hugging Face's tokenizer.",
  ],
  limits: [
    "Measured on 16 pinned CPUs of a shared host, with a cold launch per repeat. Ratios between hosts moved by up to 2x during development; the final number is one job.",
    "gigatoken is an optional extra. Without it the chunk-dictionary path runs, slower.",
    "The same preparation code is entered on the CPU rows of several tracks, and each is measured on its own row with its own tokenizer.",
  ],
};
