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
      ? " It then packs the token rows into 4,096-token sequences with best-fit decreasing, 1,000 rows per unit, and saves the dataset."
      : "";
  return `This row times Halo's dataset bake on 16 pinned CPUs over ${cpuSample}. On the base, Halo loads the tokenizer, reads the sample through datasets (copying to and from a cache shard), maps a Python function over 16 worker processes with one tokenizer call per document, and runs a second full pass to drop rejected rows.${pack} The kit's clock covers everything from the tokenizer load to the last write.`;
}

export const cpuInShortCorrectness =
  "The output is byte-identical: the same content hash in every launch of both sides.";

export const spanWorkers = (kind: "tokenization" | "data-processing"): Change => ({
  what: "Span workers write Arrow instead of a dataset map",
  why:
    kind === "data-processing"
      ? "On the base, the per-document map is about three quarters of the bake and the filter pass another eighth. Each of the 16 map workers unpickles the tokenizer, calls it once per document, and writes a cache shard that datasets then reads back and concatenates."
      : "On the base, the per-document map is about three quarters of the clock and the filter pass another sixth. Each of the 16 map workers unpickles the tokenizer, calls it once per document, and writes a cache shard that datasets then reads back and concatenates.",
  how: "The text column is read once as Arrow and cut into 32 spans of about equal UTF-8 bytes, twice the worker count, so a worker that finishes an easier span picks up another rather than idling at a barrier. Forked workers inherit the tokenizer instead of unpickling it, encode 4,096 documents per call, drop rejected documents inline, and stream each span to its own Arrow file. The parent memory-maps the files back in deterministic order via a trailing manifest, keeping output and cache keys independent of worker count; a worker that dies raises instead of hanging.",
  numerics:
    "None. Rows return in their original order and rejected documents follow the same rule, so the separate filter pass has nothing left to do and is skipped.",
});

export const bulkEncoder: Change = {
  what: "gigatoken's bulk encoder behind the hf backend",
  why: "Even batched, the Hugging Face tokenizer returns Python lists of ints that are then converted to Arrow, a per-token cost across the 88 to 105 million tokens a row produces.",
  how: "Each 4,096-document batch is encoded in one call to gigatoken, a Rust batch tokenizer built from the same tokenizer.json, single-threaded inside each worker, writing token IDs straight into numpy arrays behind Halo's pinned hf backend. A background thread initializes the Rust handle in parallel with Hugging Face tokenizer and Parquet loading, hiding handle-construction latency.",
  numerics:
    "Fails closed. At load, gigatoken must reproduce the Hugging Face IDs on a probe set of awkward strings and every special token, or it is not used. On every batch, 8 evenly spaced documents plus the first and last are re-encoded by the Hugging Face tokenizer; one mismatch turns gigatoken off for the rest of the run.",
};

export const chunkDictionary: Change = {
  what: "A chunk dictionary as the fallback encoder",
  how: "When gigatoken is missing or refused, each document is cut at points where the tokenizer provably starts a new pre-token: after a space that follows a printable character, and at a letter or digit after a newline, unless some vocabulary token spans that boundary. Each distinct chunk in a batch, about 8% of all chunks, is encoded once in a single call, and the ids are gathered back per document. A tokenizer whose pre-tokenizer is not on an allow-list, or that fails a probe set, does not get the dictionary.",
  numerics:
    "The same ids as the plain encoder: checked by a probe set when the tokenizer loads, and in tests on every track's tokenizer.",
  effect:
    "Not used in the measured runs, because gigatoken was installed and passed its checks. Measured on its own earlier, it took Nemotron's tokenization row to 3.72x.",
};

export const loads: Change = {
  what: "Loads overlapped and done once",
  why: "The kit's clock includes the tokenizer load and the sample read, and the base runs them one after the other, with the sample going through datasets' cache.",
  how: "A lone local parquet is read straight into Arrow, with no cache file written and read back. The tokenizer and the input load on two threads at once. The tokenizer is memoized per process, so the kit's second load after the clock costs nothing.",
  numerics: "None: the same table and the same tokenizer.",
};

export const packInWorkers: Change = {
  what: "Packing in the same forked workers",
  why: "The base packs through another dataset map, one 1,000-row unit per call, and saves through datasets.",
  how: "The token rows are cut into whole 1,000-row units, and forked workers pack each unit with the same best-fit-decreasing code and write it straight to Arrow. Because units never split across workers, the packed rows match a single-process pack at any worker count.",
  numerics:
    "None: the packed dataset's content hash is the same on both sides, 100,000 documents in, the same packed rows out.",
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
  "Tokenizing and packing fused into one pass inside the span workers. It was faster locally (4.92 s to 3.96 s) but measured 2.03x on Mistral's data-processing row against 2.08x for the separate passes on the same base, so the passes stay separate.",
  "Letting the Rust tokenizer use its own thread pool inside forked workers. A forked child inherits the pool without its threads, and a batched encode on it never returns; workers now set TOKENIZERS_PARALLELISM=false and encode on their own thread.",
  "multiprocessing.Pool for the span workers. A killed worker left the parent waiting forever; ProcessPoolExecutor reports a broken pool, and the bake raises.",
  "The first version of the bulk-encoder check was not a gate: a span whose first batch was blank marked gigatoken as verified, and only 16 documents and 8 special tokens were ever compared. Review caught it before any official run; the check now fails closed as described above.",
];

export const cpuHistoryCaption =
  "Measured on 16 pinned CPUs with three repeats per side. The kit changed on December 2: its clock now includes the tokenizer load and the sample read, and the base moved from e4048dd7 to f08583f6. Rows before that change ran against the old clock, which left the loads out, so their speedups are higher and not comparable with the final one. Hosts also differ between rows, which moves the ratio by up to 2x.";
