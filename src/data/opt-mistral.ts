import { cpuBaseAbstract, cpuStagePhases } from "./cpu-bake";
import { cpuChecks } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 1436.9, ours: 50916.5, checks: cpuChecks },
];

export const optMistral: OptEntry = {
  slug: "opt-mistral",
  track: "optimization",
  plainWords: [
    "Before a model trains, its raw text has to be read from disk, turned into token numbers, packed into 4,096-token training rows, and saved back to disk. This row times all four steps on 16 CPUs over 100,000 web documents using Mistral Small 4's tokenizer.",
    "The base code copied the file to a cache, ran Python setup for a 17 MB tokenizer, passed documents one at a time across 16 separate processes, made a second pass to filter them, hashed the whole dataset on a single CPU core, and packed sequences in Python. We replaced that whole chain with one multi-threaded C engine compiled on import with no external tokenizer libraries. Every stage runs in parallel directly in memory, producing bit-identical output 35.43 times faster.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "On Mistral Small 4's 17 MB tokenizer (1,000 special tokens), the base bake takes 69.59 s (1,436.9 rows/s, 654.1 CPU-seconds): 6.03 s loading, 43.77 s in the per-document map, 14.30 s in the filter pass, 4.85 s packing, and 0.61 s writing, plus single-threaded IPC+xxhash fingerprinting stalls over 365–418 MB Arrow tables.",
    "We replace all four stages with a single stdlib/POSIX C11+pthreads shared library (parquet.c, bpe.c, pack.c) compiled once per process import with gcc -O2 and zero external tokenizer or Rust crates. Loads drop 17.0x (6.030 → 0.354 s), tokenize + filter drops 51.4x (58.075 → 1.129 s), BFD packing drops 31.7x (4.852 → 0.153 s), and Arrow streaming drops 1.9x (0.612 → 0.327 s). Total bake time falls from 69.59 s to 1.96 s (50,916.5 rows/s, 35.434x), whole-launch wall time falls from 100.5 s to 37.3 s (2.69x), and all 22,345 packed rows (91,192,682 tokens) match bit-for-bit.",
  ],
  inShort: [
    "The base burned 69.59 s (654.1 CPU-seconds) across datasets cache copies, Python AutoTokenizer setup, 16-process per-document map + filter passes, single-core table fingerprinting, and Python packing.",
    "One original stdlib/POSIX C11+pthreads engine (zero external tokenizer crates) handles parallel Parquet decode, mmap tokenizer load, work-stealing BPE encoding with per-thread L2 hot caches, and parallel BFD packing over zero-copy Arrow buffers, with deterministic Dataset fingerprints eliminating single-core hashing stalls.",
    "Data processing runs 35.43x faster (69.59 → 1.96 s; whole launch 100.5 → 37.3 s) with bit-identical digests; the exact same commit also hits 36.88x on Inkling-2-Small data-processing and 44.47x on Mistral Small 4 tokenization.",
  ],
  kpis: [
    {
      value: "35.43x",
      label: "Data processing",
      detail: "1,436.9 → 50,916.5 rows/s over 100,000 documents",
    },
    { value: "2.69x", label: "Whole launch", detail: "100.5 s → 37.3 s, process start to exit" },
    {
      value: "654.1 → 11.8",
      label: "CPU-seconds",
      detail: "55.4x less CPU work (~9.4 busy CPUs before, ~6.0 after)",
    },
  ],
  setup: [
    {
      label: "Machine",
      value:
        "Hugging Face Jobs cpu-xl: 16 pinned CPUs (CPUs 0–15), 16 workers, cold launch per repeat",
    },
    {
      label: "Head",
      value: "Measured code commit c4a2c54a on branch opt-mistral-stack (manifest HEAD 62a069f6)",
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
        "Python 3.12.3, transformers 5.24.1, datasets 5.0.1, tokenizers 0.23.1, pyarrow 24.0.0, system gcc/cc (C11 + pthreads; zero external tokenizer crates)",
    },
  ],
  glossary: [
    {
      term: "Bake",
      meaning:
        "Halo's offline dataset preparation: read raw text, tokenize it, optionally pack it, and write a dataset training can load.",
    },
    {
      term: "Work-stealing (64-block)",
      meaning:
        "Splitting a 100,000-document table into fine 64-document blocks pulled dynamically via an atomic counter so POSIX threads never stall behind an uneven shard.",
    },
    {
      term: "HotSlot L2 cache",
      meaning:
        "A per-thread 32,768-entry L2-resident table storing 12-byte inline pre-tokens and their BPE output IDs, skipping repeated merge loops for common words.",
    },
    {
      term: "mmap zero-copy Arrow",
      meaning:
        "Mapping Parquet and tokenizer.json straight into process address space and wrapping C-allocated int32/UTF-8 buffers as Arrow arrays via pa.foreign_buffer with no Python copy.",
    },
    {
      term: "Packing (BFD)",
      meaning:
        "Best-fit decreasing sequence packing: grouping tokenized documents into 4,096-token training rows per 1,000-row unit so training wastes no padding, with seq_lengths recording document boundaries.",
    },
    {
      term: "Deterministic fingerprint",
      meaning:
        "A cache key passed directly to Hugging Face Dataset(...) so datasets skips serializing and xxhash-ing 365–418 MB Arrow tables on one CPU core.",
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
    "One original stdlib/POSIX C11+pthreads engine replaces every stage of offline raw-text preparation — Parquet decode, mmap BPE, BFD packing, and Arrow streaming — cutting Mistral Small 4 data processing from 69.59 s to 1.96 s (35.43x) with bit-identical output.",
  unit: "rows/s",
  pointNoun: "sample",
  branch: "opt-mistral-stack",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side (base-2 at 69.592 s vs. head-1 at 1.964 s), split by the kit's stage clock. Tokenization covers the base's map and filter passes (58.075 s) vs. our C11 BPE encode (1.129 s); data processing covers loads, packing, and the final write; start-up is launch to exit minus the bake.",
  phases: cpuStagePhases({
    launchBase: 100.5,
    launchOurs: 37.3,
    totalBase: 69.592,
    totalOurs: 1.964,
    tokenizeBase: 58.075,
    tokenizeOurs: 1.129,
    tokenizeNote:
      "Base: per-document map (43.772 s) and filter pass (14.303 s). This branch: parallel C11 BPE over zero-copy Arrow UTF-8 buffers (1.129 s, 51.4x faster), dropping rejects inline.",
    restNote:
      "Loads 6.030 → 0.354 s (17.0x), BFD packing 4.852 → 0.153 s (31.7x), final Arrow write 0.612 → 0.327 s (1.9x).",
  }),
  cpuPhases: [
    {
      stage: "Loads (Parquet + tokenizer)",
      baseS: 6.03,
      headS: 0.354,
      note: "17.0x — parallel C11 Snappy/PLAIN/RLE Parquet mmap + FastTextTokenizerProxy",
    },
    {
      stage: "Tokenize + filter",
      baseS: 58.075,
      headS: 1.129,
      note: "51.4x — base map (43.772 s) + filter (14.303 s) replaced by C11 BPE with L2 HotSlot cache",
    },
    {
      stage: "BFD packing",
      baseS: 4.852,
      headS: 0.153,
      note: "31.7x — parallel C11 best-fit-decreasing packing per 1,000-row unit",
    },
    {
      stage: "Arrow write",
      baseS: 0.612,
      headS: 0.327,
      note: "1.9x — deterministic Dataset fingerprint + direct pa.ipc.new_stream",
    },
  ],
  anatomy: [
    {
      point: "whole sample (100,000 documents)",
      base: [
        { label: "Start-up & hashing", seconds: 30.9 },
        { label: "Loads", seconds: 6.0 },
        { label: "Tokenize + filter", seconds: 58.1 },
        { label: "Pack + write", seconds: 5.5 },
      ],
      ours: [
        { label: "Start-up & hashing", seconds: 35.3 },
        { label: "Loads", seconds: 0.4 },
        { label: "Tokenize + filter", seconds: 1.1 },
        { label: "Pack + write", seconds: 0.5 },
      ],
    },
  ],
  anatomyTitle:
    "The scored bake collapses 35.43x (69.59 → 1.96 s); 35.3 s of cold-launch overhead bounds whole-launch gain at 2.69x",
  anatomyCaption:
    "Median launch per side (base-2: 100.5 s; head-1: 37.3 s). Start-up & hashing sits outside the kit's bake clock (Python/Halo imports, per-process gcc -O2 compile of the C11 shared library on head, SHA-256 input and digest hashing, and teardown).",
  points,
  changes: [
    {
      what: "Parallel C11 Snappy/PLAIN/RLE Parquet reader overlapped with tokenizer load",
      why: "Loading the 285 MB sample through datasets and PyArrow cost 6.03 s on the base because datasets copied into a cache file and decoded string pages with limited parallelism.",
      how: "halo/data/pipeline/native_parquet.py and halo/data/sources/sample_prefetch.py mmap the Parquet file, scan Thrift page headers once, and decode Snappy/uncompressed PLAIN and RLE_DICTIONARY string pages across POSIX threads with 64-block dynamic work-stealing straight into zero-copy Arrow StringArray / LargeStringArray buffers while the tokenizer loads.",
      numerics:
        "None: bit-identical UTF-8 strings; unsupported codecs or schemas fail closed to PyArrow.",
      effect: "Combined load stage drops from 6.030 s to 0.354 s (17.0x faster).",
    },
    {
      what: "Zero-AutoTokenizer mmap proxy (FastTextTokenizerProxy)",
      why: "AutoTokenizer.from_pretrained parses Mistral Small 4's 17 MB tokenizer.json (with 1,000 special tokens) in Python before the backend parses it again, dominating short bakes.",
      how: "halo/data/preprocessed/fast_text_tokenizer.py mmaps tokenizer.json directly into our C11 vocabulary and merge structures without blocking on AutoTokenizer, lazily materializing the Hugging Face object only if a caller requests HF-only attributes such as backend_tokenizer.",
      numerics:
        "None: tokenizer_sha256, special-token handling and token IDs match Hugging Face exactly; custom auto_map or non-BPE tokenizers fall back cleanly.",
      effect:
        "Eliminates the multi-second Python tokenizer startup stall and brings total load time down to 0.354 s.",
    },
    {
      what: "Original parallel C11+pthreads BPE engine (native_bpe.py)",
      why: "Base tokenization spent 43.77 s in a 16-process Python dataset map and 14.30 s in a second filter pass, paying per-document IPC, Python list allocation and Arrow conversion over 91.2M tokens.",
      how: "halo/data/pipeline/native_bpe.py compiles a single stdlib/POSIX C11 shared library once per process import (native_compile.py, via mkdtemp + gcc -O2 + dlopen + immediate unlink) with zero external crates. Threads process multi-chunk Arrow UTF-8 buffers with 64-block dynamic work-stealing, per-thread L2-resident 12-byte inline HotSlot[32768] caches, expanded ASCII pre-tokenizer fast paths, sparse zero-copy NFC overrides, and direct zero-copy list<int32> Arrow output while dropping empty/rejected rows inline.",
      numerics:
        "None: bit-identical token IDs across Tekken (Mistral), o200k (gpt-oss), Qwen/cl100k+NFC (Inkling) and Gemma SentencePiece BPE families; fails closed on unsupported tokenizer configs.",
      effect: "Tokenize + filter drops from 58.075 s to 1.129 s (51.4x faster).",
    },
    {
      what: "Parallel C11 BFD packer, deterministic Dataset fingerprints and direct Arrow IPC write",
      why: "Base packing took 4.85 s in Python per-1,000-row maps, Dataset(table) serialized 365–418 MB Arrow tables on a single CPU core for xxhash fingerprinting, and save_to_disk added sharding overhead.",
      how: "halo/data/pipeline/native_pack.py implements bit-identical TRL _pack_bfd packing per 1,000-row unit in parallel C11; coordinated_map.py, tokenization.py and preparation.py pass deterministic fingerprint= values to Dataset(...) to eliminate single-core IPC+xxhash stalls and stream unsharded plain Arrow splits directly via pyarrow.ipc.new_stream.",
      numerics:
        "None: produces identical 1,000-row unit boundaries, packed input_ids, seq_lengths and content_sha256.",
      effect:
        "Packing drops from 4.852 s to 0.153 s (31.7x faster) and final write drops from 0.612 s to 0.327 s (1.9x faster).",
    },
  ],
  extras: [
    "Cross-model portability verified on the exact same commit (c4a2c54a) with 3 interleaved repeats on Hugging Face Jobs cpu-xl: inkling2-small-data-processing-cpu16 reaches 36.879x (1,393.4 → 51,387.5 rows/s, whole launch 103.5 s → 37.7 s, all four kit checks ok).",
    "Cross-category portability verified on the exact same commit: mistral-small-4-tokenization-cpu16 reaches 44.468x (1,680,992.5 → 74,750,622.7 text-tokens/s, whole launch 94.8 s → 37.2 s, all four kit checks ok).",
    "Duplicate consolidated weight downloads for Mistral Small 4 are still skipped when the Hugging Face index sits beside them (121 GB instead of 242 GB on model fetches).",
  ],
  history: {
    lead: "Build progression on the competition's current clock (base f08583f6), from forked gigatoken workers to the original C11+pthreads engine.",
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
        "Original C11+pthreads Parquet + mmap BPE + BFD + deterministic fingerprints (HF cpu-xl)",
        "c4a2c54a",
        "Mistral data-processing (submitted)",
        "35.43x",
      ],
    ],
    caption:
      "All three rows ran on 16 pinned CPUs with 3 interleaved repeats against base f08583f6 (whose clock includes tokenizer and sample loads). Moving from forked Python/gigatoken workers (9.66x tokenization) to the original zero-dependency C11+pthreads engine lifted Mistral tokenization to 44.47x and end-to-end data processing to 35.43x (plus 36.88x on Inkling-2-Small data-processing on the same commit; see Also on this branch above).",
  },
  differences: [
    "The packed dataset's content hash, 89efddbd…e27fc6 over input_ids and seq_lengths, is identical in all eight launches (three measured repeats per side plus both warm-ups). inputs, batch_digests, cold_launches and whole_launch all pass on every repeat.",
    "Both sides read the same 100,000 FineWeb-Edu documents and write the exact same 22,345 packed rows holding 91,192,682 tokens in identical order.",
    "This optimization speeds up offline CPU dataset preparation only; GPU training step time is unchanged.",
  ],
  runNotes: [
    "Bake clock per launch, base: 73.966, 69.592 and 68.880 s (warm-up 70.596 s); this branch: 1.964, 1.919 and 2.271 s (warm-up 2.059 s, warm-up/median ratio 1.05x vs. 4.0x limit).",
    "Whole launch to exit, base: 105.5, 100.5 and 100.3 s (median 100.5 s); this branch: 37.3, 37.3 and 37.7 s (median 37.3 s, warm-up 39.2 s). The whole-launch check needed 40.72 s saved and got 63.20 s (against 67.63 s saved in the bake clock).",
    "The kit's noise margin on this row was 16.5%; the +3443.4% gain is far outside noise.",
  ],
  headroom: [
    "Of the 1.964 s bake, 1.129 s is C11 BPE encoding, 0.354 s is overlapped Parquet + tokenizer load, 0.327 s is Arrow IPC writing, and 0.153 s is parallel BFD packing.",
    "Across the three measured repeats, median CPU-seconds drop from 654.1 to 11.8 (55.4x less CPU work; median process-tree share 0.58 → 0.37 of 16 CPUs, ~9.4 → ~6.0 busy CPUs on average).",
    "About 35.3 s of each 37.3 s cold launch sits outside the scored bake clock: Python/Halo imports, per-process C11 compile (gcc -O2, unlinked immediately after dlopen), SHA-256 input/digest hashing, and teardown.",
  ],
  dropped: [
    "Dependence on gigatoken or external Rust tokenizer crates: replaced completely with an original stdlib/POSIX C11+pthreads BPE engine compiled at import, removing extra package requirements while jumping from 9.66x to 44.47x on tokenization and 35.43x on data-processing.",
    "Forked Python worker pools (ProcessPoolExecutor / multiprocessing.Pool) and shard IPC: replaced by single-process POSIX threads operating directly on mmap and zero-copy Arrow buffers.",
    "Single-threaded datasets.Dataset(table) default xxhash fingerprinting: replaced with deterministic fingerprint= keys after profiling showed 365–418 MB single-core IPC serialization dominating sub-2-second bakes.",
  ],
  reproduce: [
    {
      label: "One launch",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  mistral-small-4-data-processing-cpu16",
      note: "CPU only, 16 pinned CPUs, ~1 minute for one launch of the current checkout (~2 minutes for a base + head pair).",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run \\\n  mistral-small-4-data-processing-cpu16 \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "About 10.8 minutes on Hugging Face Jobs cpu-xl (8 cold launches: 1 warm-up + 3 measured per side).",
    },
  ],
  reproduceNote:
    "Use compare.py measure in separate checkouts for a single-launch check, or compare.py run to execute the full 3-repeat interleaved A/B against base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 in one job. No optional extras are required: the unified C11 library compiles automatically with standard gcc/cc and POSIX pthreads.",
  platforms: [
    {
      name: "Modal",
      use: "Earlier 16-CPU A/B development iterations on this branch.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Final official 3-repeat interleaved A/B measurements on cpu-xl (16 pinned CPUs): 35.434x Mistral Small 4 data-processing, 36.879x Inkling-2-Small data-processing, and 44.468x Mistral Small 4 tokenization.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in Halo results showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the cross-track benchmark comparison workbench, interactive CPU stage/point ablation & phase-waterfall explorer, Amdahl run-length calculator, and live compare.py command builder.",
    },
  ],
  buildsOn: [
    "None on the measured fast path: the C11+pthreads Parquet decoder, mmap BPE engine, and BFD sequence packer are 100% original stdlib/POSIX C11 with no third-party tokenizer or Rust crate dependencies.",
  ],
  limits: [
    "CPU-only offline raw-text data preparation (prepare_dataset.py --mode text); GPU training step time is unchanged.",
    "Requires a standard C11 compiler (gcc/cc) with POSIX pthreads for the native fast path; falls back cleanly to PyArrow and Hugging Face AutoTokenizer when no compiler is available, for non-BPE or custom auto_map tokenizers, for chat/VLM rendering, or for Parquet codecs/encodings outside Snappy/uncompressed PLAIN/RLE_DICTIONARY.",
    "The unified C11 library compiles once per process import into a temporary directory that is immediately deleted after dlopen (no persistent disk cache; warm-up/median ratio 1.05x, launch savings 63.2 s vs. 67.6 s clock savings).",
  ],
};
