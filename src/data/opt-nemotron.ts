import { cpuChecks, cpuLaunchPhases } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 2408084.5, ours: 26362585.9, checks: cpuChecks },
];

export const optNemotron: OptEntry = {
  slug: "opt-nemotron",
  track: "optimization",
  plainWords: [
    "Before a model trains, its text has to be turned into tokens, the numbers the model reads. This row times that step on 16 CPUs over a fixed sample of web text, using Nemotron 3.5 Lightning's tokenizer.",
    "The base tokenized one document at a time in Python. We split the text into pieces that worker processes encode in parallel, reuse pieces that repeat, and hand the bulk of the work to a faster encoder. The tokens that come out are identical, and the step runs 10.95 times faster.",
  ],
  title: "Nemotron 3.5 Lightning raw-text tokenization",
  model: "nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16",
  row: "nemotron-3.5-lightning-tokenization-cpu16",
  category: "tokenization",
  hardware: "16 pinned CPUs",
  summary:
    "The bake tokenized a document per dataset-map row. It now splits the text into spans, encodes them in forked workers through a chunk dictionary and gigatoken's bulk encoder, and packs inside the workers.",
  unit: "text-tokens/s",
  pointNoun: "sample",
  branch: "opt-nemotron-final",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "Both numbers come from the kit's launches: the work window is the median tokenize time, start-up is launch-to-exit minus that window. A cold launch per repeat.",
  phases: cpuLaunchPhases({
    workLabel: "Tokenization",
    workBase: 43.454,
    workOurs: 3.969,
    launchBase: 63.8,
    launchOurs: 24.5,
    workNote: "The pinned sample tokenized and packed, median of three interleaved repeats a side.",
    otherNote:
      "The tokenization row measures the bake as one window and does not split packing out.",
  }),
  points,
  changes: [
    {
      what: "Span workers instead of one row at a time",
      how: "halo/data splits the pinned text into spans that forked workers encode in parallel, so the per-row Python loop leaves the hot path.",
    },
    {
      what: "A chunk dictionary and gigatoken's bulk encoder",
      how: "Each worker batch goes through a chunk dictionary that reuses repeated pieces and through gigatoken's numpy bulk encoder behind the existing hf tokenizer backend. A fail-closed probe checks the bulk ids against the tokenizer on every batch.",
    },
    {
      what: "Tokenizer and input loaded once",
      how: "The bake loads its tokenizer once per process and at the same time as its input, instead of per worker.",
    },
    {
      what: "Arrow in place of a Python copy",
      how: "A local parquet is read straight into Arrow, and text units are packed inside the span workers.",
    },
  ],
  differences: [
    "Ids, batch digests and the packed output are unchanged; the inputs and batch_digests checks pass on every repeat.",
    "The speedup is the bake's, so nothing in the training step changes.",
  ],
  runNotes: [
    "Text-tokens per second over the whole pinned sample: 2,408,084.5 to 26,362,585.9.",
    "Per launch, this branch spends 3.97 s in the work window against 43.45 s, and 24.5 s from launch to exit against 63.8 s.",
  ],
  reproduce: [
    {
      label: "The row",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  nemotron-3.5-lightning-tokenization-cpu16",
      note: "CPU only, 16 CPUs, about 3 minutes for the pair of launches.",
    },
  ],
  reproduceNote:
    "Run it in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, a cold launch per repeat.",
  platforms: [
    { name: "Modal", use: "The intermediate 16-CPU A/B launches while the change was built." },
    {
      name: "Hugging Face Jobs",
      use: "The official measurement, on a cpu-xl node with 16 CPUs.",
    },
  ],
  buildsOn: [
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra: span batches are encoded through its bulk encoder.",
  ],
  limits: [
    "Measured on 16 pinned CPUs with a cold launch per repeat. The speedup is the bake's: the GPU training step that later reads this dataset does not change.",
    "gigatoken is an optional extra: without it the chunk-dictionary path still runs, slower.",
    "Absolute rates depend on the CPU. The same preparation code is entered on the CPU rows of several tracks, and each is measured on its own row.",
  ],
};
