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
  { label: "whole sample", base: 2002.9, ours: 17424.6, checks: cpuChecks },
];

export const optGptOss: OptEntry = {
  slug: "opt-gpt-oss",
  track: "optimization",
  plainWords: [
    "Training a 20B model starts long before the first GPU kernel: raw text has to be read from disk, tokenized into integer IDs, packed into 4,096-token training rows, and saved back out. This row times that complete four-stage pipeline on 16 CPUs over 100,000 web documents using gpt-oss-20b's tokenizer.",
    "Stock Halo was not short on parallelism — it kept almost 12 of 16 CPUs busy — yet still burned 49.93 s because every worker chewed through documents one by one in Python, then repeated full passes to filter and pack them. Slicing the corpus into 32 byte-balanced spans for 16 forked workers backed by a fail-closed Rust batch encoder cuts the bake 8.70x to 5.74 s, drops CPU work from 592 to 22.4 CPU-seconds, and writes the exact same packed rows.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "On `gpt-oss-20b`'s tokenizer, stock Halo burns 49.93 s and 592 CPU-seconds (~11.9 busy CPUs on average): 4.73 s loading, 36.59 s in the per-document map, 6.72 s filtering, 1.48 s packing, and 0.40 s writing. Keeping 12 cores hot just to produce 2,002.9 rows/s proves the culprit is per-document Python dispatch and cache-shard churn, not idle cores.",
    "`opt-gpt-oss`, `opt-gemma`, and `opt-nemotron` share one modular `halo/data` span-worker + `gigatoken` codebase, benchmarked independently per tokenizer. On `gpt-oss-20b`, full read-tokenize-pack-write preparation drops from 49.93 s to 5.74 s and from 592 to 22.4 CPU-seconds (8.70x faster; whole launch 70.7 → 26.7 s, 2.65x), emitting the exact same 21,652 packed rows (88,351,955 tokens). With tokenize + filter crushed 29.3x (43.31 → 1.48 s), overlapped loads (2.79 s, 49% of the bake) and pure-Python BFD packing (1.22 s) now define the floor.",
  ],
  inShort: [
    "Stock Halo kept ~11.9 of 16 CPUs saturated yet still burned 43.3 of 49.9 s (87%) in a per-document Python map and separate filter pass before packing through another map.",
    "Built on our shared `halo/data` pipeline, 16 forked workers pull 32 byte-balanced spans, encode 4,096-document batches in `gigatoken` (fail-closed checked per batch against Hugging Face), pack whole 1,000-row units in place, and stream Arrow straight to disk while overlapping loads.",
    "Data processing runs 8.70x faster (49.93 → 5.74 s, 592 → 22.4 CPU-seconds, 2.65x whole launch) with bit-identical packed digests on every repeat.",
  ],
  kpis: [
    {
      value: "8.70x",
      label: "Data processing",
      detail: "2,002.9 → 17,424.6 rows/s over 100,000 documents",
    },
    {
      value: "2.65x",
      label: "Whole launch",
      detail: "70.7 s → 26.7 s, process start to exit",
    },
    {
      value: "592 → 22.4",
      label: "CPU-seconds",
      detail: "About 11.9 busy CPUs before, 3.9 after",
    },
  ],
  setup: [
    {
      label: "Machine",
      value:
        "Hugging Face Jobs cpu-xl: 16 of the host's 64 CPUs pinned, 16 workers. The host's load average was about 29 during the run.",
    },
    {
      label: "Head",
      value: "Measured code commit 23c76d8f on branch opt-gptoss-final (manifest HEAD 7b255956)",
    },
    {
      label: "Sample",
      value:
        "100,000 FineWeb-Edu documents, 88,351,955 tokens with gpt-oss-20b's tokenizer, packed into 21,652 rows of up to 4,096 tokens",
    },
    {
      label: "Tokenizer",
      value: "openai/gpt-oss-20b at revision 6cee5e81",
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
  title: "gpt-oss-20b data processing",
  model: "openai/gpt-oss-20b",
  row: "gpt-oss-20b-data-processing-cpu16",
  category: "data-processing",
  hardware: "16 pinned CPUs",
  summary:
    "Stock Halo burned 592 CPU-seconds (~11.9 busy cores) to push 100,000 documents through gpt-oss-20b's tokenizer and packer. Our shared `halo/data` span-worker + `gigatoken` pipeline crushes tokenize + filter 29.3x (43.31 → 1.48 s), cutting the full bake from 49.93 s to 5.74 s (8.70x) with bit-identical packed rows.",
  unit: "rows/s",
  pointNoun: "sample",
  branch: "opt-gptoss-final",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side, split by the kit's stage clock. Tokenization is the map and filter on the base and the span encode on this branch; data processing is the loads, packing and the write. Start-up is the rest of the launch.",
  phases: cpuStagePhases({
    launchBase: 70.7,
    launchOurs: 26.7,
    totalBase: 49.928,
    totalOurs: 5.739,
    tokenizeBase: 43.307,
    tokenizeOurs: 1.479,
    tokenizeNote:
      "Base: the per-document map (36.59 s) and the filter pass (6.72 s). This branch: the span workers' encode and Arrow write (1.48 s, 29.3x faster), dropping rejects inline.",
    restNote: "Loads 4.73 → 2.79 s, packing 1.48 → 1.22 s, the final write 0.40 → 0.25 s.",
  }),
  cpuPhases: [
    {
      stage: "Loads (Parquet + tokenizer)",
      baseS: 4.726,
      headS: 2.785,
      note: "1.7x — direct Arrow Parquet read overlapped with tokenizer load; now 49% of the bake",
    },
    {
      stage: "Tokenize + filter",
      baseS: 43.307,
      headS: 1.479,
      note: "29.3x — base map (36.588 s) + filter (6.719 s) replaced by 16 forked span workers + gigatoken",
    },
    {
      stage: "BFD packing",
      baseS: 1.481,
      headS: 1.221,
      note: "1.2x — whole 1,000-row units packed in forked workers straight to Arrow",
    },
    {
      stage: "Arrow write",
      baseS: 0.398,
      headS: 0.252,
      note: "1.6x — direct Arrow output instead of datasets save_to_disk",
    },
  ],
  anatomy: [
    {
      point: "whole sample (100,000 documents)",
      base: [
        { label: "Start-up & hashing", seconds: 20.8 },
        { label: "Loads", seconds: 4.7 },
        { label: "Tokenize + filter", seconds: 43.3 },
        { label: "Pack + write", seconds: 1.9 },
      ],
      ours: [
        { label: "Start-up & hashing", seconds: 20.9 },
        { label: "Loads", seconds: 2.8 },
        { label: "Tokenize + filter", seconds: 1.5 },
        { label: "Pack + write", seconds: 1.5 },
      ],
    },
  ],
  anatomyTitle:
    "Tokenize + filter drops 29.3x (43.3 → 1.5 s); overlapped loads now make up nearly half of the 5.74 s bake",
  anatomyCaption:
    "Median launch per side (base: 70.7 s; head: 26.7 s). Start-up & hashing sits outside the kit's bake clock (Python/Halo imports, SHA-256 input/digest hashing, and teardown).",
  points,
  changes: [
    {
      ...spanWorkers("data-processing"),
      effect:
        "Together with packing in the workers, 3.03x on the old clock, before gigatoken. The 6.72 s filter pass is gone entirely.",
    },
    {
      ...bulkEncoder,
      effect:
        "3.03x to 6.33x on the old clock. On the final run the encode takes 1.48 s of the 5.74 s bake, against 43.3 s for the base's map and filter.",
    },
    {
      ...packInWorkers,
      effect: "Packing went from 1.48 s to 1.22 s; the write after it from 0.40 s to 0.25 s.",
    },
    {
      ...loads,
      effect:
        "The loads went from 4.73 s to 2.79 s. With the bake this short they are now the largest stage, about half of it.",
    },
    chunkDictionary,
  ],
  history: {
    lead: "Each row is a full kit measurement of the branch as it grew. Read the speedups within a clock, not across the change.",
    columns: ["Stage", "Commit", "Clock", "Speedup"],
    rows: [
      [
        "A batch's ids built in one conversion; the filter skipped on a clean split",
        "4a883531",
        "old",
        "1.40x",
      ],
      ["Span workers replace the map and pack in place", "d3804217", "old", "3.03x"],
      ["gigatoken's bulk encoder and the review fixes", "ea396f4e", "old", "6.33x"],
      [
        "Moved to the new kit and base f08583f6",
        "703de7c6",
        "new",
        "5.04x on Modal, 5.50x on Hugging Face",
      ],
      ["Loads on two threads; final, as on this page", "23c76d8f", "new", "8.70x"],
    ],
    caption: cpuHistoryCaption,
  },
  differences: [
    "The packed dataset's content hash, 9382032f…17982f over the input_ids and seq_lengths columns, is the same in all eight launches: three per side and both warm-ups. The inputs and batch_digests checks pass on every repeat.",
    "Both sides read 100,000 documents and write 21,652 packed rows holding 88,351,955 tokens, in the same order.",
    "The intermediate token rows no longer carry an all-ones attention mask, since packing drops the column anyway.",
    "This optimization speeds up offline CPU dataset preparation only; GPU training step time is unchanged.",
  ],
  runNotes: [
    "Bake per launch, base: 49.928, 53.412 and 48.771 s; this branch: 5.739, 5.477 and 6.044 s (warm-up 6.791 s, warm-up/median ratio 1.18x vs. 4.0x limit). Launch to exit: 70.7, 73.7 and 69.0 s against 27.0, 26.5 and 26.7 s.",
    "The kit's noise margin for this row was 19.7%; the +770.0% gain is far outside it. The whole-launch check needed 23.1 s saved and got 44.0 s.",
  ],
  headroom: [
    "Of the 5.74 s bake, 2.79 s (49%) is now the tokenizer load and the sample read, 1.48 s encoding, 1.22 s packing, and 0.25 s writing. The next large gain is in the loads.",
    "The bake uses 22.4 CPU-seconds in 5.74 s, about 3.9 of the 16 CPUs on average. Packing runs in parallel units but each unit is still pure Python.",
    "About 21 s of each 26.7 s launch is outside the bake: imports, hashing the sample and tokenizer files, the digest pass and teardown. The row does not score it, and this branch did not change it.",
  ],
  dropped: cpuDropped,
  reproduce: [
    {
      label: "One launch",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  gpt-oss-20b-data-processing-cpu16",
      note: "CPU only, 16 pinned CPUs, under 1 minute for one launch of the current checkout.",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run \\\n  gpt-oss-20b-data-processing-cpu16 \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "CPU only, 16 pinned CPUs, ~7.5 minutes for 1 warm-up + 3 measured launches per side.",
    },
  ],
  reproduceNote:
    "Uses gigatoken 0.9.0 as pre-installed in the Halo competition image (or via Halo's optional gigatoken extra); without it, the fail-closed chunk-dictionary encoder runs instead, slower. Run compare.py measure in separate checkouts for a single-launch check, or compare.py run for the full interleaved A/B in one job.",
  platforms: [
    { name: "Modal", use: "Intermediate 16-CPU A/B launches while the change was built." },
    {
      name: "Hugging Face Jobs",
      use: "Most intermediate rows and the final 3-repeat official measurement on a cpu-xl node with 16 CPUs pinned.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in Halo results showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the cross-track benchmark comparison workbench, interactive CPU stage/point ablation & phase-waterfall explorer, Amdahl run-length calculator, and live compare.py command builder.",
    },
  ],
  buildsOn: [
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra: span batches are encoded through its bulk encoder, behind a per-batch check against Hugging Face's tokenizer.",
  ],
  limits: [
    "Measured on 16 pinned CPUs of a shared host, with a cold launch per repeat. Ratios between hosts moved by up to 2x during development; the final number is one job.",
    "gigatoken is an optional extra (pre-installed in the Halo image). Without it the fail-closed chunk-dictionary path runs, slower.",
    "The same modular halo/data preparation code is entered on the CPU rows of opt-gpt-oss, opt-gemma, and opt-nemotron, each measured independently on its own row and tokenizer.",
  ],
};
