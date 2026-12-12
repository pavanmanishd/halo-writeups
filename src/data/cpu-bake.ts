import type { Change, Phase } from "./types";

/**
 * What the three shared-pipeline CPU entries (opt-gpt-oss, opt-gemma, opt-nemotron) share:
 * the base's bake, the forked span-worker + gigatoken branch, and its fail-closed checks.
 * opt-mistral imports only the base description and stage-phase helper because its fast path
 * is an original C11+pthreads engine.
 */

export const cpuSample =
  "the first 100,000 documents of FineWeb-Edu's sample/10BT/000_00000.parquet, pinned by revision";

export function cpuBaseAbstract(kind: "tokenization" | "data-processing"): string {
  const pack =
    kind === "data-processing"
      ? " It then packs token rows into 4,096-token sequences with best-fit decreasing (1,000 rows per unit) and saves the dataset."
      : "";
  return `This row times Halo's offline dataset bake on 16 pinned CPUs over ${cpuSample}. Stock Halo loads the tokenizer, copies the Parquet sample into and out of a \`datasets\` cache shard, maps a Python callback across 16 worker processes one document at a time, and sweeps the entire table a second time to drop rejected rows.${pack} The kit's clock covers everything from tokenizer load to the final write.`;
}

export const cpuInShortCorrectness =
  "Output is byte-identical: the exact same content hash across every launch on both sides.";

export const spanWorkers = (kind: "tokenization" | "data-processing"): Change => ({
  what: "Span workers write Arrow instead of a dataset map",
  why:
    kind === "data-processing"
      ? "Stock Halo burns roughly three-quarters of the bake in the per-document map and another eighth in the filter pass. All 16 workers unpickle the tokenizer, invoke it one document at a time, and flush separate cache shards that `datasets` later reads back and concatenates."
      : "Stock Halo burns roughly three-quarters of the clock in the per-document map and another sixth in the filter pass. All 16 workers unpickle the tokenizer, invoke it one document at a time, and flush separate cache shards that `datasets` later reads back and concatenates.",
  how: "We read the text column once as Arrow and slice it into 32 byte-balanced UTF-8 spans (twice the worker count), so fast workers pull extra spans instead of idling at a straggler barrier. Forked workers inherit the loaded tokenizer without unpickling, encode 4,096 documents per call, drop rejected documents inline, and stream each span to its own Arrow file. The parent memory-maps spans back in deterministic order via a trailing manifest — keeping output and cache keys invariant to worker count — and surfaces dead workers immediately instead of hanging.",
  numerics:
    "None. Rows preserve original order and follow identical rejection rules, leaving the separate filter pass with nothing to do.",
});

export const bulkEncoder: Change = {
  what: "gigatoken's bulk encoder behind the hf backend",
  why: "Even when batched, Hugging Face's tokenizer materializes Python lists of `int`s only to copy them into Arrow — paying a per-token Python tax across the 88 to 105 million tokens a row produces.",
  how: "Each 4,096-document batch encodes in one call to `gigatoken`, a Rust batch tokenizer built from the same `tokenizer.json`, running single-threaded inside each worker and writing token IDs straight into NumPy arrays behind Halo's pinned `hf` backend. A background thread constructs the Rust handle in parallel with Hugging Face tokenizer and Parquet loading to hide startup latency.",
  numerics:
    "Fails closed at load and on every batch. At startup, `gigatoken` must match Hugging Face IDs on an adversarial probe set plus every special token or it stays disabled. During encoding, 8 evenly spaced documents plus the first and last of every batch are cross-checked against Hugging Face; a single mismatch disables `gigatoken` for the rest of the run.",
};

export const chunkDictionary: Change = {
  what: "A chunk dictionary as the fallback encoder",
  how: "When `gigatoken` is unavailable or rejected by probes, each document splits at guaranteed pre-token boundaries (after a space following a printable character, and at an alphanumeric after a newline, unless a vocab entry spans that boundary). Distinct chunks — roughly 8% of all chunks in a batch — encode once in a single call and scatter back per document. Tokenizers outside an allow-listed pre-tokenizer family, or failing load-time probes, skip the dictionary automatically.",
  numerics:
    "Bit-identical IDs to the plain encoder: verified by load-time probes and unit tests across every track's tokenizer.",
  effect:
    "Not triggered in the final measured runs because `gigatoken` was installed and passed every check. Measured standalone earlier, it lifted Nemotron's tokenization row to 3.72x.",
};

export const loads: Change = {
  what: "Loads overlapped and done once",
  why: "The kit's clock includes tokenizer loading and Parquet reading, which stock Halo executes serially while copying the sample through `datasets`' cache.",
  how: "A lone local Parquet reads straight into Arrow with zero cache-shard round-trip, overlapping on two threads with tokenizer loading. Process-level memoization makes the kit's post-clock second tokenizer load free.",
  numerics: "None: identical table and identical tokenizer.",
};

export const packInWorkers: Change = {
  what: "Packing in the same forked workers",
  why: "Stock Halo packs via a second `dataset.map` (one 1,000-row unit per call) and writes through `datasets`.",
  how: "Tokenized rows divide into whole 1,000-row units; forked workers run the exact same best-fit-decreasing packer per unit and stream straight to Arrow. Because units never split across workers, packed output matches a single-process pack at any worker count.",
  numerics:
    "None: identical packed dataset content hash on both sides — 100,000 documents in, identical packed rows out.",
};

/** Start-up, tokenization and the rest of a data-processing bake, from the kit's stage clock. */
export function cpuStagePhases(input: {
  launchBase: number;
  launchOurs: number;
  totalBase: number;
  totalOurs: number;
  tokenizeBase: number;
  tokenizeOurs: number;
  tokenizeNote: string;
  restNote: string;
}): Phase[] {
  const r = (x: number) => Number(x.toFixed(3));
  return [
    {
      label: "Start-up",
      baseSeconds: r(input.launchBase - input.totalBase),
      oursSeconds: r(input.launchOurs - input.totalOurs),
      note: "Outside the clock: interpreter start, imports, hashing the sample and tokenizer files, the digest pass and teardown. Launch to exit minus the bake.",
    },
    {
      label: "Tokenization",
      baseSeconds: r(input.tokenizeBase),
      oursSeconds: r(input.tokenizeOurs),
      note: input.tokenizeNote,
    },
    {
      label: "Data processing",
      baseSeconds: r(input.totalBase - input.tokenizeBase),
      oursSeconds: r(input.totalOurs - input.tokenizeOurs),
      note: input.restNote,
    },
    {
      label: "Training steps",
      baseSeconds: null,
      oursSeconds: null,
      note: "This row is CPU only and runs no training step.",
    },
  ];
}

/** Start-up, loads and encoding of a tokenization bake. */
export function cpuTokenizePhases(input: {
  launchBase: number;
  launchOurs: number;
  windowBase: number;
  windowOurs: number;
  loadBase: number;
  loadOurs: number;
}): Phase[] {
  const r = (x: number) => Number(x.toFixed(3));
  return [
    {
      label: "Start-up",
      baseSeconds: r(input.launchBase - input.windowBase),
      oursSeconds: r(input.launchOurs - input.windowOurs),
      note: "Outside the clock: interpreter start, imports, hashing the sample and tokenizer files, the digest pass and teardown. Launch to exit minus the clock.",
    },
    {
      label: "Tokenization",
      baseSeconds: r(input.windowBase - input.loadBase),
      oursSeconds: r(input.windowOurs - input.loadOurs),
      note: "Encoding the sample, plus the base's filter pass. The clock minus the loads.",
    },
    {
      label: "Data processing",
      baseSeconds: r(input.loadBase),
      oursSeconds: r(input.loadOurs),
      note: "Loading the tokenizer and reading the sample, inside the clock. On this branch the two overlap with each other.",
    },
    {
      label: "Training steps",
      baseSeconds: null,
      oursSeconds: null,
      note: "This row is CPU only and runs no training step.",
    },
  ];
}

export const cpuGlossary = [
  {
    term: "Bake",
    meaning:
      "Halo's dataset preparation: read raw text, tokenize it, optionally pack it, and write a dataset training can load.",
  },
  {
    term: "Span",
    meaning:
      "A contiguous run of documents given to one worker. Spans are cut so each holds about the same number of UTF-8 bytes.",
  },
  {
    term: "Forked worker",
    meaning:
      "A process started with fork, which inherits the parent's memory, including the loaded tokenizer, instead of rebuilding it.",
  },
  {
    term: "gigatoken",
    meaning:
      "A Rust batch tokenizer that reads the same tokenizer.json as Hugging Face's and returns ids as arrays. Halo takes it as an optional extra.",
  },
  {
    term: "Content hash",
    meaning:
      "A sha256 over the output's token columns. Equal hashes mean the two sides wrote the same tokens in the same order.",
  },
  {
    term: "CPU-seconds",
    meaning:
      "Time summed over every CPU the bake used. Divided by the clock, it says how many of the 16 CPUs were busy on average.",
  },
];

export const cpuDropped = [
  "Fusing tokenization and packing into a single span-worker pass: faster locally (4.92 s → 3.96 s), yet measured 2.03x on Mistral's data-processing row vs. 2.08x for separate passes on the same base, so the stages stay decoupled.",
  "Leaving the Rust tokenizer's internal thread pool active inside forked workers: `fork()` inherits pool state without its threads, deadlocking batched encodes permanently. Workers now force `TOKENIZERS_PARALLELISM=false` and run single-threaded.",
  "`multiprocessing.Pool` for span workers: a crashed worker hung the parent indefinitely; `ProcessPoolExecutor` surfaces broken pools immediately and fails the bake loudly.",
  "A non-gating first draft of the bulk-encoder check: a span starting with a blank batch mistakenly marked `gigatoken` verified, and only 16 documents plus 8 special tokens were checked. Code review caught both bugs before any official run; verification now fails closed as described above.",
];

export const cpuHistoryCaption =
  "Measured on 16 pinned CPUs with three repeats per side. On December 2 the kit expanded its clock to include tokenizer and sample loads and moved the base from `e4048dd7` to `f08583f6`. Earlier rows excluded loads, so their speedups sit on a different clock and are not comparable with the final ratio. Host hardware also shifts between rows, moving ratios by up to 2x.";
