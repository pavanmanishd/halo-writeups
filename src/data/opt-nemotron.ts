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
    "Unlike our full data-processing rows, this benchmark isolates raw-text tokenization — stopping right after `tokenize_dataset` with no sequence packing on the clock. It times 16 CPUs converting 100,000 web documents into 104.6 million integer token IDs with Nemotron 3.5 Lightning's 131k-vocab tokenizer.",
    "Stock Halo burned 43.45 s and 546 CPU-seconds pushing documents one by one across 16 map workers and sweeping the dataset a second time to filter rejects. Our shared `halo/data` span-worker and Rust bulk-encoder pipeline slices that clock 10.95x down to 3.97 s (14.5 CPU-seconds), emitting bit-identical token IDs and leaving 2.21 s of tokenizer and Parquet loads as over half of what remains.",
  ],
  abstract: [
    cpuBaseAbstract("tokenization"),
    "Because this row stops right after `tokenize_dataset` (packing is untimed), per-document tokenization owns almost the entire baseline clock. On Nemotron 3.5 Lightning's 131k-vocab tokenizer, stock Halo runs 43.45 s: 2.66 s loading, 32.87 s in the per-document map, 7.17 s in the filter pass, and 0.75 s in map cache setup — burning 546 CPU-seconds (~12.6 busy CPUs) on Python loop and serialization overhead.",
    "`opt-nemotron` runs the exact same modular `halo/data` span-worker + `gigatoken` implementation as `opt-gpt-oss` and `opt-gemma`, measured independently on Nemotron's tokenizer. Without packing in the denominator, the gain reaches 10.95x: clock time collapses from 43.45 s to 3.97 s (2,408,084.5 → 26,362,585.9 text-tokens/s), CPU work falls from 546 to 14.5 CPU-seconds, and whole launches finish 2.60x faster (63.8 → 24.5 s). All 104,641,092 tokens match bit-for-bit, leaving overlapped loads (2.21 s, 56% of the clock) as the new ceiling.",
  ],
  inShort: [
    "With no packing on this tokenization-only clock, stock Halo lost 40.79 of 43.45 s (94%) to a 16-worker per-document map, cache setup, and a separate filter pass (546 CPU-seconds).",
    "Built on our shared `halo/data` pipeline, forked workers encode 32 byte-balanced spans in 4,096-document `gigatoken` batches (fail-closed verified per batch against Hugging Face), drop rejects inline, write Arrow directly, and overlap loads.",
    "Tokenization accelerates 10.95x (43.45 → 3.97 s, 546 → 14.5 CPU-seconds, whole launch 2.60x) with bit-identical content hashes across all eight launches.",
  ],
  kpis: [
    {
      value: "10.95x",
      label: "Tokenization",
      detail: "2,408,084.5 → 26,362,585.9 text-tokens/s over 100,000 documents",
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
      label: "Head",
      value: "Measured code commit 23c76d8f on branch opt-nemotron-final (manifest HEAD 2b23afbf)",
    },
    {
      label: "Sample",
      value:
        "100,000 FineWeb-Edu documents, 104,641,092 tokens with Nemotron's tokenizer; this tokenization row stops after tokenize_dataset (packing is not timed)",
    },
    {
      label: "Tokenizer",
      value: "nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16 at revision a9904d24",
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
    "Stopping right after `tokenize_dataset` (no packing timed) puts pure tokenization overhead under a microscope: 94% of stock Halo's 43.45 s clock went to per-document maps and filtering. Our shared `halo/data` span-worker + `gigatoken` pipeline collapses tokenize + filter 23.2x (40.8 → 1.8 s), cutting the run to 3.97 s (10.95x) with bit-identical IDs across 104.6M tokens.",
  unit: "text-tokens/s",
  pointNoun: "sample",
  branch: "opt-nemotron-final",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side (base-2 at 43.454 s vs. head-3 at 3.969 s). The kit's clock runs from the tokenizer load to the end of tokenize_dataset; start-up is launch to exit minus the clock.",
  phases: cpuTokenizePhases({
    launchBase: 63.8,
    launchOurs: 24.5,
    windowBase: 43.454,
    windowOurs: 3.969,
    loadBase: 2.664,
    loadOurs: 2.211,
  }),
  cpuPhases: [
    {
      stage: "Loads (Parquet + tokenizer)",
      baseS: 2.664,
      headS: 2.211,
      note: "1.2x — direct Arrow Parquet read overlapped with tokenizer load; now 56% of the clock",
    },
    {
      stage: "Tokenize (map / span encode)",
      baseS: 32.874,
      headS: 1.591,
      note: "20.7x — 16-worker per-document map replaced by forked span workers + gigatoken",
    },
    {
      stage: "Filter pass",
      baseS: 7.165,
      headS: 0,
      note: "Eliminated — empty/rejected rows dropped inline during span encode",
    },
    {
      stage: "Setup & Arrow finalize",
      baseS: 0.751,
      headS: 0.167,
      note: "4.5x — map cache setup vs. byte-balanced span split and manifest assembly",
    },
  ],
  anatomy: [
    {
      point: "whole sample (100,000 documents)",
      base: [
        { label: "Start-up & hashing", seconds: 20.3 },
        { label: "Loads", seconds: 2.7 },
        { label: "Tokenize + filter", seconds: 40.8 },
      ],
      ours: [
        { label: "Start-up & hashing", seconds: 20.5 },
        { label: "Loads", seconds: 2.2 },
        { label: "Tokenize + filter", seconds: 1.8 },
      ],
    },
  ],
  anatomyTitle:
    "Tokenize + filter collapses 23.2x (40.8 → 1.8 s), leaving 2.2 s of loads as 56% of the 3.97 s clock",
  anatomyCaption:
    "Median launch per side (base: 63.8 s; head: 24.5 s). Start-up & hashing sits outside the kit's tokenization clock (Python/Halo imports, SHA-256 input/digest hashing, and teardown).",
  points,
  changes: [
    {
      ...spanWorkers("tokenization"),
      effect:
        "Together with batching, 4.31x on the old clock, before gigatoken. The 7.17 s filter pass is gone entirely.",
    },
    {
      ...bulkEncoder,
      effect:
        "The largest single step: 4.31x to 16.2x on the old clock. On the final run the span encode takes 1.59 s of the 3.97 s clock.",
    },
    {
      ...loads,
      effect:
        "Loads fell from 2.66 s to 2.21 s; with span encoding down to 1.59 s, loads now account for 56% of the 3.97 s clock.",
    },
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
    "Because the shared preparation config (preparation-fineweb-edu.yaml) enables packing — which drops attention_mask — tokenize_dataset skips building an all-ones attention_mask column. This tokenization row stops right after tokenize_dataset, and the kit's digest hashes input_ids bit-for-bit.",
    "This optimization speeds up offline CPU dataset preparation only; GPU training step time is unchanged.",
  ],
  runNotes: [
    "Clock per launch, base: 45.755, 43.454 and 40.019 s (warm-up 44.700 s); this branch: 4.332, 3.923 and 3.969 s (warm-up 4.085 s, warm-up/median ratio 1.03x vs. 4.0x limit). Launch to exit: 66.6, 63.8 and 60.1 s against 25.1, 24.5 and 24.1 s (warm-up 24.7 s).",
    "The kit's noise margin for this row was 26.8%; the +994.8% gain is far outside noise. The whole-launch check needed 19.6 s saved and got 39.3 s (against 39.5 s saved in the clock).",
  ],
  headroom: [
    "Of the 3.97 s clock, 2.21 s (56%) is now tokenizer and sample loading, 1.59 s is span encoding, and 0.17 s is span split and Arrow manifest assembly. Further gains inside the clock require faster tokenizer loading.",
    "The bake uses 14.5 CPU-seconds in 3.97 s, about 3.7 of the 16 CPUs on average (median process-tree share 0.78 → 0.23), so most cores sit idle while the loads run.",
    "About 20.5 s of each 24.5 s launch sits outside the clock: imports, hashing the sample and tokenizer files, the digest pass and teardown. The row does not score it, and this branch did not change it.",
  ],
  dropped: cpuDropped.slice(1),
  reproduce: [
    {
      label: "One launch",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  nemotron-3.5-lightning-tokenization-cpu16",
      note: "CPU only, 16 pinned CPUs, under 1 minute for one launch of the current checkout.",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run \\\n  nemotron-3.5-lightning-tokenization-cpu16 \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "CPU only, 16 pinned CPUs, ~6.7 minutes for 1 warm-up + 3 measured launches per side.",
    },
  ],
  reproduceNote:
    "Uses gigatoken 0.9.0 as pre-installed in the Halo competition image (or via Halo's optional gigatoken extra); without it, the fail-closed chunk-dictionary encoder runs instead, slower (3.72x on the old clock). Run compare.py measure in separate checkouts for a single-launch check, or compare.py run for the full interleaved A/B in one job.",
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
    "gigatoken is an optional extra (pre-installed in the Halo image). Without it the fail-closed chunk-dictionary path runs, which measured 3.72x on its own earlier.",
    "The same modular halo/data preparation code is entered on the CPU rows of opt-gpt-oss, opt-gemma, and opt-nemotron, each measured independently on its own row and tokenizer.",
  ],
};
