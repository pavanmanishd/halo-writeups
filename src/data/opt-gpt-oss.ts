import { cpuChecks, cpuLaunchPhases } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 2002.9, ours: 17424.6, checks: cpuChecks },
];

export const optGptOss: OptEntry = {
  slug: "opt-gpt-oss",
  track: "optimization",
  plainWords: [
    "Data processing is the whole preparation of a training set: reading raw text, turning it into tokens, packing those into training-length sequences and writing the result. This row times it on 16 CPUs over a fixed sample of web text, using gpt-oss-20b's tokenizer.",
    "We moved tokenizing, packing and writing into worker processes that run in parallel, and gave them a faster encoder that reuses repeated pieces. The dataset that comes out is identical, and the preparation runs 8.70 times faster.",
  ],
  title: "gpt-oss-20b data processing",
  model: "openai/gpt-oss-20b",
  row: "gpt-oss-20b-data-processing-cpu16",
  category: "data-processing",
  hardware: "16 pinned CPUs",
  summary:
    "Tokenizing, packing and writing happen inside forked span workers, so the whole bake over the pinned sample gets faster, not only its tokenize stage.",
  unit: "rows/s",
  pointNoun: "sample",
  branch: "opt-gptoss-final",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "Both numbers come from the kit's launches: the work window is the median time the bake spends on the sample, start-up is launch-to-exit minus that window. A cold launch per repeat.",
  phases: cpuLaunchPhases({
    workLabel: "Data processing",
    workBase: 49.928,
    workOurs: 5.739,
    launchBase: 70.7,
    launchOurs: 26.7,
    workNote:
      "The whole bake over the pinned sample: tokenize, pack and write, median of three interleaved repeats a side.",
    otherNote: "This row measures the whole bake, so tokenizing is not timed on its own.",
  }),
  points,
  changes: [
    {
      what: "Span workers carry the packing",
      how: "Forked workers encode spans and pack text units inside the worker, so the packing stage reads the spans the tokenizer produced instead of walking the dataset again.",
    },
    {
      what: "A chunk dictionary and gigatoken's bulk encoder",
      how: "Each worker batch reuses repeated pieces through a chunk dictionary and encodes through gigatoken's numpy bulk encoder behind the existing hf backend, with a fail-closed probe that checks the bulk ids against the tokenizer on every batch.",
    },
    {
      what: "Tokenizer and input loaded once",
      how: "The bake loads its tokenizer once per process and at the same time as its input.",
    },
    {
      what: "Arrow in place of a Python copy",
      how: "A local parquet is read straight into Arrow, which removes the copy the base made through Python objects.",
    },
  ],
  differences: [
    "Ids, batch digests and the packed output are unchanged; the inputs and batch_digests checks pass on every repeat.",
    "The speedup is the bake's, so nothing in the training step changes.",
  ],
  runNotes: [
    "Rows per second over the whole pinned sample: 2,002.9 to 17,424.6.",
    "Per launch, this branch spends 5.74 s on the sample against 49.93 s, and 26.7 s from launch to exit against 70.7 s.",
  ],
  reproduce: [
    {
      label: "The row",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  gpt-oss-20b-data-processing-cpu16",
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
