import {
  bulkEncoder,
  chunkDictionary,
  cpuBaseAbstract,
  cpuDropped,
  cpuGlossary,
  cpuHistoryCaption,
  cpuTokenizePhases,
  loads,
  spanWorkers,
} from "./cpu-bake";
import { cpuChecks } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 2408084.5, ours: 26362585.9, checks: cpuChecks },
];

export const optNemotron: OptEntry = {
  slug: "opt-nemotron",
  track: "optimization",
  plainWords: [
    "Before a model trains, its text has to be turned into tokens, the numbers the model reads. This row times that step on 16 CPUs over 100,000 web documents, using Nemotron 3.5 Lightning's tokenizer.",
    "The base handed documents to the tokenizer one at a time inside a general-purpose dataset map, then made a second pass to filter them. We cut the text into 32 slices that worker processes encode in batches of 4,096 with a faster Rust encoder, and write straight to disk. The tokens are identical, and the step runs 10.95 times faster.",
  ],
  abstract: [
    cpuBaseAbstract("tokenization"),
    "On Nemotron's tokenizer the base's clock is 43.5 s: 2.7 s of loads, 32.9 s in the per-document map and 7.2 s in the filter pass. Its 16 workers burn 546 CPU-seconds, so the bake is busy on all 16 CPUs and the cost is the per-document Python path, not a lack of parallelism.",
    "This branch replaces the map with forked span workers that write Arrow directly, encodes each 4,096-document batch in one call to gigatoken with a per-batch check against the Hugging Face tokenizer, and overlaps the loads. The clock falls to 3.97 s and 14.5 CPU-seconds, 10.95x faster, with the same 104,641,092 tokens.",
  ],
  inShort: [
    "The base spent 40 of its 43.5 s in a per-document dataset map and a second filter pass.",
    "Forked workers now encode 32 byte-balanced spans in 4,096-document batches through gigatoken's bulk encoder and write Arrow directly, with no filter pass. The loads overlap.",
    "Tokenization runs 10.95x faster, 43.5 s to 3.97 s, and uses 14.5 CPU-seconds instead of 546. The output's content hash is the same in every launch of both sides.",
  ],
  kpis: [
    {
      value: "10.95x",
      label: "Tokenization",
      detail: "2,408,084.5 → 26,362,585.9 text tokens/s over the sample",
    },
    {
      value: "2.60x",
      label: "Whole launch",
      detail: "63.8 s → 24.5 s, process start to exit",
    },
    {
      value: "546 → 14.5",
      label: "CPU-seconds",
      detail: "About 12.6 busy CPUs before, 3.7 after",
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
        "100,000 FineWeb-Edu documents, 104,641,092 tokens with Nemotron's tokenizer, no packing on this row",
    },
    {
      label: "Software",
      value:
        "Python 3.12.3, transformers 5.24.1, datasets 5.0.1, tokenizers 0.23.1, pyarrow 24.0.0, gigatoken 0.9.0",
    },
  ],
  glossary: cpuGlossary,
  title: "Nemotron 3.5 Lightning raw-text tokenization",
  model: "nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16",
  row: "nemotron-3.5-lightning-tokenization-cpu16",
  category: "tokenization",
  hardware: "16 pinned CPUs",
  summary:
    "The bake tokenized one document per dataset-map call and then filtered in a second pass. Forked span workers now encode 4,096-document batches through gigatoken's bulk encoder and write Arrow directly: 43.5 s to 3.97 s, the same tokens.",
  unit: "text-tokens/s",
  pointNoun: "sample",
  branch: "opt-nemotron-final",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side. The kit's clock runs from the tokenizer load to the end of tokenizing; start-up is the rest of the launch.",
  phases: cpuTokenizePhases({
    launchBase: 63.8,
    launchOurs: 24.5,
    windowBase: 43.454,
    windowOurs: 3.969,
    loadBase: 2.664,
    loadOurs: 2.211,
  }),
  points,
  changes: [
    {
      ...spanWorkers("tokenization"),
      effect:
        "Together with batching, 4.31x on the old clock, before gigatoken. The 7.2 s filter pass is gone entirely.",
    },
    {
      ...bulkEncoder,
      effect:
        "The largest single step: 4.31x to 16.2x on the old clock. On the final run the encode itself takes about 1.6 s of the 3.97 s clock.",
    },
    loads,
    chunkDictionary,
  ],
  history: {
    lead: "Each row is a full kit measurement of the branch as it grew. Read the speedups within a clock, not across the change.",
    columns: ["Stage", "Commit", "Clock", "Speedup"],
    rows: [
      ["Chunk dictionary, batched encoding", "ac535ae0", "old", "3.72x"],
      ["Span workers replace the dataset map", "d3804217", "old", "4.31x"],
      ["gigatoken's bulk encoder", "93f83cf6", "old", "16.20x"],
      ["Review fixes: fail-closed checks, dead workers raise", "ea396f4e", "old", "17.11x"],
      ["Moved to the new kit and base f08583f6", "703de7c6", "new", "6.94x"],
      ["Tokenizer and input on two threads, Rust built at load", "737458b5", "new", "8.05x"],
      ["Final, as on this page", "23c76d8f", "new", "10.95x"],
    ],
    caption: cpuHistoryCaption,
  },
  differences: [
    "The output's content hash, f6aa7807…bce804 over the token ids, is the same in all eight launches: three per side and both warm-ups. The inputs and batch_digests checks pass on every repeat.",
    "Both sides produce 104,641,092 tokens from 100,000 documents, in the same order.",
    "The intermediate token rows no longer carry an all-ones attention mask, since this config packs and packing drops the column. The kit's digest covers the ids only.",
    "The speedup is the bake's: the training step that later reads this dataset does not change.",
  ],
  runNotes: [
    "Clock per launch, base: 45.755, 43.454 and 40.019 s; this branch: 4.332, 3.923 and 3.969 s. Launch to exit: 66.6, 63.8 and 60.1 s against 25.1, 24.5 and 24.1 s.",
  ],
  headroom: [
    "Of the 3.97 s clock, 2.2 s is now the tokenizer load and the sample read, and about 1.6 s is encoding. The next gain inside the clock is in the loads.",
    "The bake uses 14.5 CPU-seconds in 3.97 s, about 3.7 of the 16 CPUs on average, so most of the machine sits idle while the loads run.",
    "About 20.5 s of each 24.5 s launch is outside the clock: imports, hashing the sample and tokenizer files, the digest pass and teardown. The row does not score it, and this branch did not change it.",
  ],
  dropped: cpuDropped,
  reproduce: [
    {
      label: "The row",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  nemotron-3.5-lightning-tokenization-cpu16",
      note: "CPU only, 16 CPUs, about 6 minutes for three launches per side and the warm-ups.",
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
    "gigatoken is an optional extra. Without it the chunk-dictionary path runs, which measured 3.72x on its own earlier.",
    "The same preparation code is entered on the CPU rows of several tracks, and each is measured on its own row with its own tokenizer.",
  ],
};
