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
  { label: "whole sample", base: 4419151.9, ours: 42699120.3, checks: cpuChecks },
];

export const optMistral: OptEntry = {
  slug: "opt-mistral",
  track: "optimization",
  plainWords: [
    "Before a model trains, its text has to be turned into tokens, the numbers the model reads. This row times that step on 16 CPUs over 100,000 web documents, using Mistral Small 4's tokenizer.",
    "The base handed documents to the tokenizer one at a time inside a general-purpose dataset map, then made a second pass to filter them. We cut the text into 32 slices that worker processes encode in batches with a faster Rust encoder, and we made the tokenizer and the sample load at the same time and faster. The tokens are identical, and the step runs 9.66 times faster.",
  ],
  abstract: [
    cpuBaseAbstract("tokenization"),
    "On Mistral Small 4 the base's clock is 23.7 s: 2.5 s of loads and about 21 s in the per-document map and the filter pass, using 270 CPU-seconds. Mistral's tokenizer.json is 17 MB with 1,000 special tokens, and transformers parses all of it in Python to place those tokens before the Rust backend parses it again.",
    "This branch carries the span-worker bake of the other tokenization entries and adds two Mistral levers: the sample read starts on a thread before the tokenizer load, and transformers is handed the added-token table the file already carries. The clock falls to 2.45 s, 9.66x faster, with the same 104,641,091 tokens. The loads alone go from 2.49 s to 1.22 s.",
  ],
  inShort: [
    "The base spent about 21 of its 23.7 s in a per-document dataset map and a second filter pass, and 2.5 s loading.",
    "Forked workers encode 32 byte-balanced spans through gigatoken's bulk encoder and write Arrow directly. The sample read overlaps the tokenizer load, and the tokenizer skips a 17 MB Python parse.",
    "Tokenization runs 9.66x faster, 23.7 s to 2.45 s. The two Mistral levers took the same branch from 6.59x to 9.66x on the same platform. The content hash is the same in every launch.",
  ],
  kpis: [
    {
      value: "9.66x",
      label: "Tokenization",
      detail: "4,419,151.9 → 42,699,120.3 text tokens/s over the sample",
    },
    { value: "1.98x", label: "Whole launch", detail: "43.1 s → 21.8 s, process start to exit" },
    {
      value: "2.49 → 1.22 s",
      label: "Loads in the clock",
      detail: "Tokenizer load and sample read",
    },
  ],
  setup: [
    {
      label: "Machine",
      value: "A Modal node with 32 CPUs, 16 of them pinned, 16 workers",
    },
    {
      label: "Sample",
      value:
        "100,000 FineWeb-Edu documents, 104,641,091 tokens with Mistral Small 4's tokenizer, no packing on this row",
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
      term: "Added-token table",
      meaning:
        "The list of special and added tokens a tokenizer carries, with their ids and flags. transformers rebuilds it at load unless it is handed over.",
    },
  ],
  title: "Mistral Small 4 raw-text tokenization",
  model: "mistralai/Mistral-Small-4-119B-2603",
  row: "mistral-small-4-tokenization-cpu16",
  category: "tokenization",
  hardware: "16 pinned CPUs",
  summary:
    "Forked span workers encode through gigatoken's bulk encoder, the sample read overlaps the tokenizer load, and transformers is handed the added-token table instead of re-parsing a 17 MB file: 23.7 s to 2.45 s, the same tokens.",
  unit: "text-tokens/s",
  pointNoun: "sample",
  branch: "opt-mistral-stack",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side. The kit's clock runs from the tokenizer load to the end of tokenizing; start-up is the rest of the launch.",
  phases: cpuTokenizePhases({
    launchBase: 43.1,
    launchOurs: 21.8,
    windowBase: 23.679,
    windowOurs: 2.451,
    loadBase: 2.486,
    loadOurs: 1.221,
  }),
  points,
  changes: [
    spanWorkers("tokenization"),
    bulkEncoder,
    loads,
    {
      what: "The sample read starts before the tokenizer load",
      why: "The kit's clock covers the tokenizer load and the sample read. Even on two threads, the read only begins once the arguments reach the input loader.",
      how: "sample_prefetch.py arms the read when the bake's arguments are parsed, and the tokenizer load starts it on a thread as its first act. The input loader then adopts the table that thread read, if the file's size and modification time have not changed; otherwise it reads the file itself. Only a lone local parquet arms it.",
      numerics: "None: the same Arrow table.",
      effect:
        "Locally the read disappears into the tokenizer load. With the next change, the loads in the clock go from 2.49 s to 1.22 s on the measured run.",
    },
    {
      what: "The added-token table handed to transformers",
      why: "Without added_tokens_decoder in tokenizer_config.json, transformers' loader parses the whole tokenizer.json in Python to place the added tokens, 17 MB for Mistral Small 4's 1,000 specials, and the Rust backend then parses it again.",
      how: "tokenizer_added_tokens.py reads the added-token array from the start of tokenizer.json and passes it as added_tokens_decoder. It applies only to transformers 5, only to a local directory, and only where no special_tokens_map.json or added_tokens.json would add entries of their own.",
      numerics:
        "None: a test pins the loaded backend's serialized form to the one the base load produces.",
      effect:
        "Locally the tokenizer load went from 0.233 s to 0.172 s. Together, the two Mistral levers took the branch from 6.59x to 9.66x on the same Modal setup.",
    },
    {
      what: "Duplicate consolidated weights skipped on download",
      how: "Mistral Small 4's repository holds its weights twice: 121 GB of Hugging Face-layout shards and 121 GB of consolidated files. Both fetch paths now skip the consolidated copy when the Hugging Face index sits beside it, so a fetch downloads 121 GB instead of 242 GB.",
      numerics: "None: the loader only ever read the Hugging Face layout.",
      effect: "Saves download and disk; it does not move this row.",
    },
    chunkDictionary,
  ],
  history: {
    lead: "Each row is a full kit measurement of the branch as it grew. Read the speedups within a clock, not across the change.",
    columns: ["Stage", "Commit", "Clock", "Speedup"],
    rows: [
      ["Span workers and gigatoken's bulk encoder", "93f83cf6", "old", "14.34x"],
      ["Review fixes: fail-closed checks, dead workers raise", "ea396f4e", "old", "12.89x"],
      ["Rust handle on a thread, two spans per worker", "20d9f254", "old", "24.10x"],
      ["New kit and base f08583f6, loads on two threads", "737458b5", "new", "6.59x"],
      ["Sample read before the tokenizer load, added-token table", "dc1cd7ea", "new", "9.66x"],
    ],
    caption: `${cpuHistoryCaption} The last two rows ran on the same Modal setup, so the step between them is the two Mistral levers.`,
  },
  differences: [
    "The output's content hash, 2302182d…154a82 over the token ids, is the same in all eight launches: three per side and both warm-ups. The inputs and batch_digests checks pass on every repeat.",
    "Both sides produce 104,641,091 tokens from 100,000 documents, in the same order.",
    "The intermediate token rows no longer carry an all-ones attention mask, since this config packs and packing drops the column. The kit's digest covers the ids only.",
    "The speedup is the bake's: the training step that later reads this dataset does not change.",
  ],
  runNotes: [
    "Clock per launch, base: 24.113, 23.679 and 23.573 s; this branch: 2.451, 3.011 and 2.395 s. Launch to exit: 44.0, 42.8 and 43.1 s against 21.8, 23.1 and 21.3 s.",
  ],
  headroom: [
    "Of the 2.45 s clock, 1.22 s is the overlapped loads and about 1.2 s is encoding.",
    "The bake uses 13.6 CPU-seconds in 2.45 s, about 5.6 of the 16 CPUs on average.",
    "About 19.3 s of each 21.8 s launch is outside the clock and unchanged: imports, file hashing, the digest pass and teardown. The row does not score it.",
  ],
  dropped: [
    ...cpuDropped,
    "Sizing Arrow's thread pool for the 285 MB sample read. Locally it made no difference from 1 to 128 threads, so it is not in the branch.",
    "The Mistral levers on other rows. On gpt-oss-20b's data-processing row this branch measured 4.84x against 5.04x without them, so they stay on this track only.",
  ],
  reproduce: [
    {
      label: "The row",
      code: "python scripts/benchmarks/reference/compare.py measure mistral-small-4-tokenization-cpu16",
      note: "CPU only, 16 CPUs, about 4 minutes for three launches per side and the warm-ups.",
    },
  ],
  reproduceNote:
    "Run it in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, a cold launch per repeat. Install Halo with the gigatoken extra.",
  platforms: [
    {
      name: "Modal",
      use: "The final measurement and the new-kit rows while the Mistral levers were built.",
    },
    {
      name: "Hugging Face Jobs",
      use: "The old-kit rows on cpu-xl nodes with 16 CPUs pinned.",
    },
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  buildsOn: [
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra: span batches are encoded through its bulk encoder, behind a per-batch check against Hugging Face's tokenizer.",
  ],
  limits: [
    "Measured on 16 pinned CPUs with a cold launch per repeat. The speedup is the bake's: the training step that later reads this dataset does not change.",
    "The added-token handover mirrors transformers 5's loader and switches itself off on any other major version or when extra token files are present.",
    "gigatoken is an optional extra: without it the chunk-dictionary path runs, slower.",
  ],
};
