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
    "Before a model trains, its text has to be prepared: read, turned into tokens, packed into training-length sequences and written to disk. This row times all of that on 16 CPUs over 100,000 web documents, using gpt-oss-20b's tokenizer.",
    "The base handed documents to the tokenizer one at a time inside a general-purpose dataset map, filtered them in a second pass and packed them in a third. We cut the text into 32 slices that worker processes encode in batches of 4,096 with a faster Rust encoder, pack and write straight to disk. The dataset is identical, and the preparation runs 8.70 times faster.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "On gpt-oss-20b's tokenizer the base's bake takes 49.9 s: 4.7 s of loads, 36.6 s in the per-document map, 6.7 s in the filter pass, 1.5 s packing and 0.4 s writing. Its 16 workers burn 592 CPU-seconds, so the CPUs are busy and the cost is the per-document Python path.",
    "This branch replaces the map with forked span workers that encode each 4,096-document batch in one call to gigatoken, checked against the Hugging Face tokenizer on every batch, write Arrow directly and then pack in the same workers. The loads overlap. The bake falls to 5.74 s and 22.4 CPU-seconds, 8.70x faster, and writes the same 21,652 packed rows.",
  ],
  inShort: [
    "The base spent 43.3 of its 49.9 s in a per-document dataset map and a second filter pass, and packed through another map.",
    "Forked workers now encode 32 byte-balanced spans in 4,096-document batches through gigatoken's bulk encoder, write Arrow directly, and pack whole 1,000-row units in the same workers. The loads overlap.",
    "The bake runs 8.70x faster, 49.9 s to 5.74 s, on 22.4 CPU-seconds instead of 592. The packed dataset's content hash is the same in every launch of both sides.",
  ],
  kpis: [
    {
      value: "8.70x",
      label: "Data processing",
      detail: "2,002.9 → 17,424.6 documents/s over the sample",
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
    "The bake tokenized one document per dataset-map call, filtered in a second pass and packed in a third. Forked span workers now encode 4,096-document batches through gigatoken, write Arrow and pack in place: 49.9 s to 5.74 s, the same packed rows.",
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
      "Base: the per-document map (36.6 s) and the filter pass (6.7 s). This branch: the span workers' encode and Arrow write, with rejects dropped on the way.",
    restNote: "Loads 4.73 → 2.79 s, packing 1.48 → 1.22 s, the final write 0.40 → 0.25 s.",
  }),
  points,
  changes: [
    {
      ...spanWorkers("data-processing"),
      effect:
        "Together with packing in the workers, 3.03x on the old clock, before gigatoken. The 6.7 s filter pass is gone entirely.",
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
    "The speedup is the bake's: the training step that later reads this dataset does not change.",
  ],
  runNotes: [
    "Bake per launch, base: 49.928, 53.412 and 48.771 s; this branch: 5.739, 5.477 and 6.044 s. Launch to exit: 70.7, 73.7 and 69.0 s against 27.0, 26.5 and 26.7 s.",
    "The kit's noise margin for this row was 19.7%; the gain is far outside it. The whole-launch check needed 23.1 s saved and got 44.0 s.",
  ],
  headroom: [
    "Of the 5.74 s bake, 2.79 s is now the tokenizer load and the sample read, 1.48 s encoding and 1.22 s packing. The next gain is in the loads.",
    "The bake uses 22.4 CPU-seconds in 5.74 s, about 3.9 of the 16 CPUs on average. Packing runs in parallel units but each unit is still pure Python.",
    "About 21 s of each 26.7 s launch is outside the bake: imports, hashing the sample and tokenizer files, the digest pass and teardown. The row does not score it, and this branch did not change it.",
  ],
  dropped: cpuDropped,
  reproduce: [
    {
      label: "The row",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  gpt-oss-20b-data-processing-cpu16",
      note: "CPU only, 16 CPUs, about 7 minutes for three launches per side and the warm-ups.",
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
    "gigatoken is an optional extra. Without it the chunk-dictionary path runs, slower.",
    "The same preparation code is entered on the CPU rows of several tracks, and each is measured on its own row with its own tokenizer.",
  ],
};
