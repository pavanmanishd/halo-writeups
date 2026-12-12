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
    "Running the exact same optimized data pipeline across different tokenizers reveals where architecture, not glue code, sets the ceiling. This row times full four-stage dataset preparation — read, tokenize, pack to 4,096 tokens, and save — on 16 CPUs over 100,000 web documents using Gemma 4's tokenizer.",
    "Gemma 4 runs the exact same shared `halo/data` span-worker and Rust bulk-encoder pipeline as our gpt-oss entry, cutting total bake time 6.19x (49.71 s down to 8.03 s) with byte-identical packed output. Once tokenization collapses 17.1x, a sharp new wall appears: Gemma 4's massive tokenizer alone takes 4.20 s to load in Python — over half the entire remaining run while most CPU cores sit idle.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "On Gemma 4's large-vocabulary tokenizer, stock Halo burns 49.71 s (475 CPU-seconds on the median launch): 7.10 s loading the tokenizer and Parquet file, 34.14 s in the per-document map, 6.69 s filtering, 1.31 s packing, and 0.45 s writing.",
    "This track runs the exact same modular `halo/data` span-worker + `gigatoken` codebase as `opt-gpt-oss` and `opt-nemotron`, turning Gemma 4 into a clean comparative experiment. The bake drops to 8.03 s and 36.4 CPU-seconds (6.19x faster; whole launch 71.7 → 28.8 s, 2.49x), writing the exact same 22,159 packed rows (90,458,604 tokens). The ratio trails `opt-gpt-oss`'s 8.70x for two concrete tokenizer reasons: Gemma 4's Python `AutoTokenizer` load (4.20 s even overlapped) now owns 52% of the entire bake, and its per-token Rust encode takes 2.39 s vs. 1.48 s on `gpt-oss`.",
  ],
  inShort: [
    "Stock Halo spent 40.83 of 49.71 s in a per-document map + filter pass on top of 7.10 s loading Gemma 4's heavy tokenizer and Parquet sample.",
    "Running our shared `halo/data` span-worker + `gigatoken` pipeline collapses tokenize + filter 17.1x (40.83 → 2.39 s), packs 1,000-row units in forked workers, and overlaps loads (7.10 → 4.20 s).",
    "Data processing speeds up 6.19x (49.71 → 8.03 s; whole launch 2.49x) with byte-identical packed digests — pinpointing Gemma's 4.20 s Python tokenizer load (52% of the remaining clock) as the exact wall our C11 mmap proxy eliminates on `opt-mistral`.",
  ],
  kpis: [
    {
      value: "6.19x",
      label: "Data processing",
      detail: "2,011.7 → 12,453.3 rows/s over 100,000 documents",
    },
    {
      value: "2.49x",
      label: "Whole launch",
      detail: "71.7 s → 28.8 s, process start to exit",
    },
    {
      value: "52%",
      label: "Left in the loads",
      detail: "4.20 s of the 8.03 s bake is loading the tokenizer and sample",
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
      value: "Measured code commit 23c76d8f on branch opt-gemma-final (manifest HEAD d04c43d4)",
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
    "Running our shared `halo/data` span-worker + `gigatoken` pipeline on Gemma 4's large vocabulary cuts tokenize + filter 17.1x (40.83 → 2.39 s) and drops full data processing from 49.71 s to 8.03 s (6.19x, bit-identical) — leaving Gemma's 4.20 s Python tokenizer load as 52% of the remaining clock.",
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
      "Base: the per-document map (34.14 s) and the filter pass (6.69 s). This branch: the span workers' encode and Arrow write (2.39 s, 17.1x faster), dropping rejects inline.",
    restNote: "Loads 7.10 → 4.20 s, packing 1.31 → 1.16 s, the final write 0.45 → 0.29 s.",
  }),
  cpuPhases: [
    {
      stage: "Loads (Parquet + tokenizer)",
      baseS: 7.1,
      headS: 4.196,
      note: "1.7x — Gemma 4's large tokenizer load stays 52% of the remaining 8.03 s bake",
    },
    {
      stage: "Tokenize + filter",
      baseS: 40.832,
      headS: 2.386,
      note: "17.1x — base map (34.143 s) + filter (6.689 s) replaced by forked span workers + gigatoken",
    },
    {
      stage: "BFD packing",
      baseS: 1.308,
      headS: 1.155,
      note: "1.1x — whole 1,000-row units packed in forked workers straight to Arrow",
    },
    {
      stage: "Arrow write",
      baseS: 0.445,
      headS: 0.29,
      note: "1.5x — direct Arrow output instead of datasets save_to_disk",
    },
  ],
  anatomy: [
    {
      point: "whole sample (100,000 documents)",
      base: [
        { label: "Start-up & hashing", seconds: 22.0 },
        { label: "Loads", seconds: 7.1 },
        { label: "Tokenize + filter", seconds: 40.8 },
        { label: "Pack + write", seconds: 1.8 },
      ],
      ours: [
        { label: "Start-up & hashing", seconds: 20.8 },
        { label: "Loads", seconds: 4.2 },
        { label: "Tokenize + filter", seconds: 2.4 },
        { label: "Pack + write", seconds: 1.4 },
      ],
    },
  ],
  anatomyTitle:
    "Tokenize + filter drops 17.1x (40.8 → 2.4 s), leaving Gemma 4's 4.2 s tokenizer load as half the bake",
  anatomyCaption:
    "Median launch per side (base: 71.7 s; head: 28.8 s). Start-up & hashing sits outside the kit's bake clock (Python/Halo imports, SHA-256 input/digest hashing, and teardown).",
  points,
  changes: [
    {
      ...spanWorkers("data-processing"),
      effect:
        "Together with packing in the workers, 3.64x on the old clock, before gigatoken. The 6.69 s filter pass is gone entirely.",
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
        "The loads went from 7.10 s to 4.20 s. Gemma's tokenizer is the slowest of these CPU rows to load, so even overlapped it is now 52% of the bake.",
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
    "This optimization speeds up offline CPU dataset preparation only; GPU training step time is unchanged.",
  ],
  runNotes: [
    "Bake per launch, base: 52.385, 49.520 and 49.708 s; this branch: 8.030, 8.545 and 7.972 s (warm-up 8.393 s, warm-up/median ratio 1.05x vs. 4.0x limit). Launch to exit: 74.7, 71.6 and 71.7 s against 29.0, 28.6 and 28.8 s.",
    "The kit's noise margin for this row was 11.7%; the +519.0% gain is far outside it. The whole-launch check needed 21.3 s saved and got 42.9 s.",
  ],
  headroom: [
    "Bypassing Python AutoTokenizer load for Gemma 4's large vocabulary (4.20 s, 52% of the 8.03 s bake; encoding is 2.39 s and packing 1.16 s) is the single dominant remaining bottleneck — the exact bottleneck our C11 mmap proxy eliminates on opt-mistral.",
    "On the median launch, the bake uses 36.4 CPU-seconds in 8.03 s versus 475 CPU-seconds on the base (~9.6 → 4.5 busy CPUs on the median launch; median process-tree share 0.61 → 0.27), so most cores idle while the tokenizer loads.",
    "About 21 s of each 28.8 s launch is outside the bake: imports, hashing the sample and tokenizer files, the digest pass and teardown. The row does not score it, and this branch did not change it.",
  ],
  dropped: cpuDropped,
  reproduce: [
    {
      label: "One launch",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  gemma4-26b-a4b-data-processing-cpu16",
      note: "CPU only, 16 pinned CPUs, under 1 minute for one launch of the current checkout.",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run \\\n  gemma4-26b-a4b-data-processing-cpu16 \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "CPU only, 16 pinned CPUs, ~7.6 minutes for 1 warm-up + 3 measured launches per side.",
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
