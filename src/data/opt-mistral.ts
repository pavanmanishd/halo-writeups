import { cpuBaseAbstract, cpuStagePhases } from "./cpu-bake";
import { cpuChecks } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 1410.9, ours: 111482.7, checks: cpuChecks },
];

export const optMistral: OptEntry = {
  slug: "opt-mistral",
  track: "optimization",
  plainWords: [
    "Before training touches a GPU, raw text has to be read from disk, converted into token IDs, packed into 4,096-token rows, and written back to disk. This benchmark times all four stages on 16 CPUs over 100,000 web documents using Mistral Small 4's tokenizer.",
    "Stock Halo treated that pipeline as a chain of Python glue: copying Parquet into a cache shard, parsing a 17 MB tokenizer in Python, shipping documents across 16 processes, running a second full pass to filter rejects, hashing hundreds of megabytes on one core, packing sequences in Python, and serializing Arrow on one thread. We fused the entire local-Parquet pipeline into one original single-pass C11+SIMD+pthreads engine compiled inside process TMPDIR — producing bit-identical packed rows 79.01 times faster.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "With Mistral Small 4's 17 MB tokenizer (1,000 special tokens), stock Halo burns 70.88 s and 660.6 CPU-seconds at 1,410.9 rows/s: 6.59 s loading, 48.40 s in the per-document map, 12.29 s in a separate filter pass, 3.10 s packing, and 0.47 s writing — punctuated by single-core IPC+xxhash fingerprinting stalls over 365–418 MB Arrow tables.",
    "We collapse all four stages into a single-pass overlapped stdlib/POSIX C11+SIMD+pthreads engine (`native_fused_bake.py`, `native_parquet.py`, `native_bpe.py`, `native_pack.py`), compiled in parallel per fresh process strictly inside `TMPDIR` (`-O3 -march=native`, zero `/tmp` cache, zero prebuilt `.so`, zero external crates). Mmap'd Parquet Snappy/PLAIN/RLE pages stream directly into AVX2/SIMD BPE with per-thread L2 `HotSlot[32768]` caches and per-1,000-row C11 BFD packing, then emit Hugging Face Arrow IPC straight to `dataset.arrow` via `writev()` in 12 ms. Total bake time collapses from 70.88 s to 0.897 s (111,482.7 rows/s, 79.013x), CPU work drops 104.8x (660.6 → 6.3 CPU-seconds), whole-launch wall time falls from 102.5 s to 32.3 s (3.17x, saving 70.2 s launch vs 70.0 s clock), warm-up ratio is 0.95x, and all 22,345 packed rows (91,192,682 tokens) match bit-for-bit.",
  ],
  inShort: [
    "Stock Halo burned 70.88 s (660.6 CPU-seconds) across `datasets` cache copies, 17 MB Python `AutoTokenizer` parsing, 16-process per-document IPC, a second filter pass, single-core table fingerprinting, Python BFD packing, and single-core Arrow writes.",
    "One original single-pass C11+SIMD+pthreads engine (`builds_on: []`, compiled inside process `TMPDIR`, zero `/tmp` caching) fuses mmap Snappy/PLAIN/RLE Parquet decoding, AVX2/SIMD BPE with L2 `HotSlot[32768]` caches, parallel BFD packing, and direct C11 FlatBuffers Arrow IPC `writev()` (12 ms write).",
    "Data processing accelerates 79.01x (70.88 → 0.897 s, 104.8x less CPU time, whole launch 102.5 → 32.3 s, warm-up ratio 0.95x) with 100% bit-identical `content_sha256` and `batch_digests` on every repeat.",
  ],
  kpis: [
    {
      value: "79.01x",
      label: "Data processing",
      detail: "1,410.9 → 111,482.7 rows/s over 100,000 documents",
    },
    {
      value: "3.17x",
      label: "Whole launch",
      detail: "102.5 s → 32.3 s (70.2 s saved, 0.95x warm-up)",
    },
    {
      value: "660.6 → 6.3",
      label: "CPU-seconds",
      detail: "104.8x less CPU work (~9.3 busy CPUs before, ~7.0 after)",
    },
  ],
  setup: [
    {
      label: "Machine",
      value:
        "Hugging Face Jobs cpu-xl: 16 pinned CPUs (CPUs 0–15), 16 workers, cold launch per repeat (Job 6b1f9915cc12545d6568d65c)",
    },
    {
      label: "Head",
      value: "Measured code commit f2f48ede on branch opt-mistral-stack (manifest HEAD 1fa02b29)",
    },
    {
      label: "Sample",
      value:
        "100,000 FineWeb-Edu documents, 91,192,682 tokens with Mistral Small 4's tokenizer, packed into 22,345 rows of up to 4,096 tokens",
    },
    {
      label: "Tokenizer",
      value: "mistralai/Mistral-Small-4-119B-2603 at revision a11f36be",
    },
    {
      label: "Software",
      value:
        "public.ecr.aws/whitecircle/halo:hopper-1.3.0 (Python 3.12, system gcc/cc -O3 -march=native, POSIX pthreads; zero external tokenizer crates)",
    },
  ],
  glossary: [
    {
      term: "Fused single-pass bake",
      meaning:
        "Streaming Parquet page decode, BPE encoding, BFD packing, and Arrow IPC emission inside one overlapped C11 thread pool so no intermediate Python or PyArrow tables are ever materialized.",
    },
    {
      term: "Work-stealing (64-block)",
      meaning:
        "Pulling fine document/unit blocks dynamically via an atomic counter so POSIX threads never stall behind an uneven shard.",
    },
    {
      term: "HotSlot L2 cache",
      meaning:
        "A per-thread 32,768-entry L2-resident table storing 12-byte inline pre-tokens and their BPE output IDs, skipping repeated merge loops for common words.",
    },
    {
      term: "Direct C11 Arrow IPC",
      meaning:
        "Writing valid FlatBuffers Arrow IPC stream buffers straight to dataset.arrow with POSIX writev() in 12 ms alongside deterministic dataset_info.json and state.json.",
    },
    {
      term: "Packing (BFD)",
      meaning:
        "Best-fit decreasing sequence packing: grouping tokenized documents into 4,096-token training rows per 1,000-row unit so training wastes no padding, with seq_lengths recording document boundaries.",
    },
    {
      term: "TMPDIR-only compile",
      meaning:
        "Compiling the C11 shared libraries in parallel strictly inside the process TMPDIR (with memfd_create fallback) and unlinking immediately — never caching in /tmp across cold launches.",
    },
    {
      term: "Content hash",
      meaning:
        "A sha256 over the output's token columns (input_ids and seq_lengths). Equal hashes confirm both sides wrote the exact same tokens in the same order.",
    },
    {
      term: "CPU-seconds",
      meaning:
        "Time summed over every CPU the bake used. Divided by wall time, it says how many of the 16 pinned CPUs were busy on average.",
    },
  ],
  title: "Mistral Small 4 data processing",
  model: "mistralai/Mistral-Small-4-119B-2603",
  row: "mistral-small-4-data-processing-cpu16",
  category: "data-processing",
  hardware: "16 pinned CPUs",
  summary:
    "Python, Arrow copies, 16-process IPC, and single-core xxhash stalls turned 100,000 FineWeb-Edu documents into a 70.88 s slog. One single-pass fused C11+SIMD+pthreads engine — mmap Parquet straight into AVX2 BPE, C11 BFD packing, and 12 ms FlatBuffers Arrow IPC writev() — cuts the bake to 0.897 s (79.01x, 104.8x less CPU-time), bit-identical.",
  unit: "rows/s",
  pointNoun: "sample",
  branch: "opt-mistral-stack",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side (base-2 at 70.875 s vs. head-2 at 0.897 s), split by the kit's stage clock. Tokenization + packing runs fused inside one C11 pass on head (0.740 s vs. base's 60.686 s map+filter and 3.104 s pack); start-up is launch to exit minus the bake.",
  phases: cpuStagePhases({
    launchBase: 102.5,
    launchOurs: 32.3,
    totalBase: 70.875,
    totalOurs: 0.897,
    tokenizeBase: 60.686,
    tokenizeOurs: 0.74,
    tokenizeNote:
      "Base: per-document map (48.397 s) and filter pass (12.289 s). This branch: single-pass fused C11+SIMD Parquet decode + BPE + BFD packing (0.740 s total).",
    restNote:
      "Loads 6.593 → 0.145 s (45.5x), base BFD packing (3.104 s) folded into the 0.740 s fused pass, final Arrow write 0.469 → 0.012 s (39.1x).",
  }),
  cpuPhases: [
    {
      stage: "Loads (tokenizer + Parquet mmap)",
      baseS: 6.593,
      headS: 0.145,
      note: "45.5x — FastTextTokenizerProxy mmap load + zero-copy Parquet Thrift header scan",
    },
    {
      stage: "Fused Parquet decode + BPE + BFD pack",
      baseS: 63.79,
      headS: 0.74,
      note: "86.2x — replaces base map (48.397 s) + filter (12.289 s) + pack (3.104 s) in one C11+SIMD pass",
    },
    {
      stage: "Direct C11 Arrow IPC write",
      baseS: 0.469,
      headS: 0.012,
      note: "39.1x — direct FlatBuffers Arrow IPC writev() straight to dataset.arrow (12 ms)",
    },
  ],
  anatomy: [
    {
      point: "whole sample (100,000 documents)",
      base: [
        { label: "Start-up & hashing", seconds: 31.6 },
        { label: "Loads", seconds: 6.6 },
        { label: "Tokenize + filter", seconds: 60.7 },
        { label: "Pack + write", seconds: 3.6 },
      ],
      ours: [
        { label: "Start-up & hashing", seconds: 31.4 },
        { label: "Loads", seconds: 0.1 },
        { label: "Fused bake", seconds: 0.7 },
        { label: "Arrow write", seconds: 0.01 },
      ],
    },
  ],
  anatomyTitle:
    "The scored bake collapses 79.01x (70.88 → 0.897 s) with zero start-up tax (whole launch 102.5 → 32.3 s, 70.2 s saved)",
  anatomyCaption:
    "Median launch per side (base-2: 102.5 s; head-2: 32.3 s). Start-up & hashing sits outside the kit's bake clock (31.4 s on head vs 31.6 s on base — parallel TMPDIR C11 compile overlaps cleanly with Python/Halo imports).",
  points,
  changes: [
    {
      what: "Single-pass fused C11+SIMD+pthreads bake (native_fused_bake.py)",
      why: "Even our earlier 35.43x C11 pipeline bounced through Python/PyArrow intermediate buffers between Parquet decode, BPE tokenization, BFD packing, and Arrow writing — leaving 63% of the 16 CPUs idle.",
      how: "`halo/data/pipeline/native_fused_bake.py` fuses mmap'd Snappy/PLAIN/RLE Parquet string page decoding, AVX2/SIMD BPE encoding, and per-1,000-row best-fit-decreasing packing inside a single overlapped pthreads worker pool so no intermediate Python or Arrow tables ever exist.",
      numerics:
        "None: bit-identical UTF-8 decode, token IDs, 1,000-row BFD unit boundaries, `input_ids`, `seq_lengths`, and `content_sha256`.",
      effect:
        "Collapses base's 63.79 s map+filter+pack chain down to 0.740 s (86.2x), cutting total bake time from 1.964 s (35.43x stage) to 0.897 s (79.01x).",
    },
    {
      what: "Zero-AutoTokenizer mmap proxy & parallel C11 BPE (fast_text_tokenizer.py, native_bpe.py)",
      why: "`AutoTokenizer.from_pretrained` parses Mistral Small 4's 17 MB `tokenizer.json` (1,000 special tokens) in Python, and per-document BPE spent 48.4 s across 16 forked Python processes.",
      how: "`fast_text_tokenizer.py` mmaps `tokenizer.json` directly into C11 vocab/merge tables, while `native_bpe.py` + `native_unicode_tables.py` run AVX2/SIMD ASCII pre-tokenization, sparse zero-copy NFC overrides, and per-thread L2 12-byte inline `HotSlot[32768]` caches.",
      numerics:
        "None: `tokenizer_sha256` and every token ID match Hugging Face bit-for-bit across Tekken, o200k, Qwen/cl100k+NFC, and Gemma SentencePiece BPE families.",
      effect:
        "Load stage drops 45.5x (6.593 → 0.145 s) and total CPU work falls 104.8x (660.6 → 6.3 CPU-s).",
    },
    {
      what: "Direct C11 FlatBuffers Arrow IPC writev() & parallel TMPDIR compile",
      why: "PyArrow `pa.ipc.new_stream` + `datasets` metadata serialization still cost 0.327 s in our 35.43x stage, and sequential `gcc` compilation added ~4 s to cold process start-up.",
      how: "`native_fused_bake.py` emits valid Hugging Face `datasets` Arrow IPC stream buffers straight to `dataset.arrow` via POSIX `writev()` alongside deterministic `state.json` / `dataset_info.json`. `native_compile.py` compiles C11 units in parallel strictly inside process `TMPDIR` (with Linux `memfd_create` fallback, zero `/tmp` cache).",
      numerics:
        "None: output loads identically through `datasets.load_from_disk` with matching `batch_digests`.",
      effect:
        "Write stage drops 39.1x vs base (0.469 → 0.012 s, 12 ms), while whole-launch savings (70.2 s) beat bake-clock savings (70.0 s) with a 0.95x warm-up ratio.",
    },
  ],
  extras: [
    "All four official kit checks pass on every repeat (`inputs`, `batch_digests`, `cold_launches` at 0.95x vs 4.0x limit, `whole_launch` at +27.72 s margin) with `kit_modified: false`.",
    "Earlier multi-stage C11 commit (c4a2c54a) also verified cross-model and cross-category portability on HF Jobs cpu-xl: 36.879x on Inkling-2-Small data-processing and 44.468x on Mistral Small 4 tokenization.",
    "Duplicate consolidated weight downloads for Mistral Small 4 are still skipped when the Hugging Face index sits beside them (121 GB instead of 242 GB on model fetches).",
  ],
  history: {
    lead: "Build progression on the competition's current clock (base f08583f6), from forked gigatoken workers to the single-pass fused C11+SIMD engine.",
    columns: ["Stage", "Commit", "Row", "Speedup"],
    rows: [
      ["Forked span workers + gigatoken (Modal)", "737458b5", "Mistral tokenization", "6.59x"],
      [
        "Overlapped sample prefetch + added-token handover (Modal)",
        "dc1cd7ea",
        "Mistral tokenization",
        "9.66x",
      ],
      [
        "Multi-stage C11+pthreads Parquet + mmap BPE + BFD + deterministic fingerprints (HF cpu-xl)",
        "c4a2c54a",
        "Mistral data-processing",
        "35.43x",
      ],
      [
        "Single-pass fused C11+SIMD Parquet→BPE→BFD + direct C11 Arrow IPC writev() (HF cpu-xl)",
        "f2f48ede",
        "Mistral data-processing (submitted)",
        "79.01x",
      ],
    ],
    caption:
      "Every stage ran on 16 pinned CPUs with 3 interleaved repeats against base f08583f6 (whose clock includes tokenizer and sample loads). Fusing all four stages in C11+SIMD with direct FlatBuffers Arrow IPC more than doubled our previous C11 stage (35.43x → 79.01x) while cutting whole-launch time from 37.3 s to 32.3 s.",
  },
  differences: [
    "The packed dataset's content hash, 89efddbd…e27fc6 over input_ids and seq_lengths, is identical in all eight launches (three measured repeats per side plus both warm-ups). inputs, batch_digests, cold_launches and whole_launch all pass on every repeat.",
    "Both sides read the same 100,000 FineWeb-Edu documents and write the exact same 22,345 packed rows holding 91,192,682 tokens in identical order.",
    "This optimization speeds up offline CPU dataset preparation only; GPU training step time is unchanged.",
  ],
  runNotes: [
    "Bake clock per launch, base: 77.740, 70.875 and 63.475 s (warm-up 73.959 s); this branch: 0.781, 0.897 and 1.007 s (warm-up 0.856 s, warm-up/median ratio 0.95x vs. 4.0x limit; peak repeat 128,041 rows/s).",
    "Whole launch to exit, base: 109.4, 102.5 and 94.4 s (median 102.5 s); this branch: 32.3, 32.3 and 31.9 s (median 32.3 s, warm-up 34.0 s). The whole-launch check needed 42.48 s saved and got 70.20 s (against 69.98 s saved in the bake clock).",
    "Total CPU-seconds drop 104.8x from 660.6 to 6.3 (median process-tree share 0.58 → 0.44 of 16 pinned CPUs).",
  ],
  headroom: [
    "Inside the 0.897 s median bake, 0.740 s goes to fused Parquet+BPE+BFD, 0.145 s to tokenizer mmap/header setup, and 0.012 s to direct C11 Arrow IPC writev().",
    "What bounds wall time now sits outside the scored bake clock: 31.4 s of each 32.3 s cold launch goes to Python/Halo imports, parallel TMPDIR compilation, SHA-256 input/digest hashing, and teardown — matching the base's 31.6 s overhead.",
  ],
  dropped: [
    "Persistent `/tmp` `.so` compilation caches: explicitly avoided so every cold launch compiles cleanly inside its isolated process `TMPDIR` (verified by the 0.95x warm-up ratio and 70.2 s whole-launch savings).",
    "External Rust crates, `gigatoken` dependencies, and prebuilt `.so` binaries: replaced outright with original stdlib/POSIX C11+SIMD source compiled on import.",
    "Intermediate PyArrow tables and single-core `Dataset(table)` xxhash fingerprinting: eliminated completely by fusing Parquet→BPE→BFD→Arrow IPC inside one C11 pass.",
  ],
  reproduce: [
    {
      label: "One launch",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  mistral-small-4-data-processing-cpu16",
      note: "CPU only, 16 pinned CPUs, ~32 seconds for one launch of this branch (~2 minutes for a base + head pair).",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run \\\n  mistral-small-4-data-processing-cpu16 \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "About 11 minutes on Hugging Face Jobs cpu-xl (8 cold launches: 1 warm-up + 3 measured per side).",
    },
  ],
  reproduceNote:
    "Use compare.py measure in separate checkouts for a single-launch check, or compare.py run to execute the full 3-repeat interleaved A/B against base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 in one job. No optional extras or environment variables are required.",
  platforms: [
    {
      name: "Modal",
      use: "Earlier 16-CPU A/B development iterations on this branch.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Final official 3-repeat interleaved A/B measurement on cpu-xl (16 pinned CPUs, Job 6b1f9915cc12545d6568d65c): 79.013x Mistral Small 4 data-processing on f2f48ede, plus earlier 35.434x/36.879x/44.468x stage runs.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in Halo results showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the cross-track benchmark comparison workbench, interactive CPU stage/point ablation & phase-waterfall explorer, Amdahl run-length calculator, and live compare.py command builder.",
    },
  ],
  buildsOn: [
    "None on the measured fast path: the fused C11+SIMD+pthreads Parquet decoder, mmap BPE engine, BFD sequence packer, and FlatBuffers Arrow IPC writer are 100% original stdlib/POSIX C11 with no third-party tokenizer or Rust crate dependencies.",
  ],
  limits: [
    "CPU-only offline raw-text data preparation (prepare_dataset.py --mode text); GPU training step time is unchanged.",
    "Requires a standard C11 compiler (gcc/cc) with POSIX pthreads for the native fast path; falls back cleanly to PyArrow and Hugging Face AutoTokenizer when no compiler is available, for non-BPE or custom auto_map tokenizers, for chat/VLM rendering, or for Parquet codecs/encodings outside Snappy/uncompressed PLAIN/RLE_DICTIONARY.",
    "Native C11 libraries compile once per fresh process import strictly inside TMPDIR with immediate unlink (zero persistent /tmp cache; warm-up/median ratio 0.95x, launch savings 70.2 s vs. 70.0 s clock savings).",
  ],
};
