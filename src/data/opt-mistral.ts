import { cpuChecks, cpuLaunchPhases } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 4419151.9, ours: 42699120.3, checks: cpuChecks },
];

export const optMistral: OptEntry = {
  slug: "opt-mistral",
  track: "optimization",
  plainWords: [
    "Before a model trains, its text has to be turned into tokens, the numbers the model reads. This row times that step on 16 CPUs over a fixed sample of web text, using Mistral Small 4's tokenizer.",
    "The base tokenized one document at a time in Python and spent much of its time loading the tokenizer. We split the text into pieces that worker processes encode in parallel, reuse pieces that repeat, use a faster bulk encoder, and pass in a table the tokenizer already carries so it is not rebuilt. The tokens are identical, and the step runs 9.66 times faster.",
  ],
  title: "Mistral Small 4 raw-text tokenization",
  model: "mistralai/Mistral-Small-4-119B-2603",
  row: "mistral-small-4-tokenization-cpu16",
  category: "tokenization",
  hardware: "16 pinned CPUs",
  summary:
    "Span workers, a chunk dictionary and gigatoken's bulk encoder do the tokenizing, and the bake hands transformers the added-token table its tokenizer already carries, so transformers does not rebuild that table when the tokenizer loads.",
  unit: "text-tokens/s",
  pointNoun: "sample",
  branch: "opt-mistral-stack",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "Both numbers come from the kit's launches: the work window is the median tokenize time, start-up is launch-to-exit minus that window. A cold launch per repeat.",
  phases: cpuLaunchPhases({
    workLabel: "Tokenization",
    workBase: 23.679,
    workOurs: 2.451,
    launchBase: 43.1,
    launchOurs: 21.8,
    workNote: "The pinned sample tokenized and packed, median of three interleaved repeats a side.",
    otherNote:
      "The tokenization row measures the bake as one window and does not split packing out.",
  }),
  points,
  changes: [
    {
      what: "Span workers instead of one row at a time",
      how: "halo/data splits the pinned text into spans that forked workers encode, so the per-row Python loop leaves the hot path.",
    },
    {
      what: "A chunk dictionary and gigatoken's bulk encoder",
      how: "Each worker batch reuses repeated pieces through a chunk dictionary and encodes through gigatoken's numpy bulk encoder behind the existing hf backend, with a fail-closed probe that checks the bulk ids against the tokenizer on every batch.",
    },
    {
      what: "Tokenizer and input on two threads",
      how: "The bake loads its tokenizer and reads its input at the same time, and reads a local parquet straight into Arrow.",
    },
    {
      what: "Added-token table passed through",
      how: "The bake hands transformers the added-token table the tokenizer already carries, so transformers does not rebuild that table when the tokenizer loads. Start-up as a whole stays at about 19.4 s on both sides; the gain is in the work window.",
    },
  ],
  differences: [
    "Ids, batch digests and the packed output are unchanged; the inputs and batch_digests checks pass on every repeat.",
    "The speedup is the bake's, so nothing in the training step changes.",
  ],
  runNotes: [
    "Text-tokens per second over the whole pinned sample: 4,419,151.9 to 42,699,120.3.",
    "Per launch, this branch spends 2.45 s in the work window against 23.68 s, and 21.8 s from launch to exit against 43.1 s.",
  ],
  reproduce: [
    {
      label: "The row",
      code: "python scripts/benchmarks/reference/compare.py measure mistral-small-4-tokenization-cpu16",
      note: "CPU only, 16 CPUs, about 3 minutes for the pair of launches.",
    },
  ],
  reproduceNote:
    "Run it in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, a cold launch per repeat.",
  platforms: [
    {
      name: "Modal",
      use: "The A/B launches of this 16-CPU row and every intermediate CPU measurement.",
    },
  ],
  buildsOn: [
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra: span batches are encoded through its bulk encoder.",
  ],
  limits: [
    "Measured on 16 pinned CPUs with a cold launch per repeat. The speedup is the bake's: the GPU training step that later reads this dataset does not change.",
    "The duplicate-consolidated-weights skip saves download and disk on a Mistral fetch and does not move this row.",
    "gigatoken is an optional extra: without it the chunk-dictionary path still runs, slower.",
  ],
};
