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
    "Before training touches a GPU, raw text has to be read from disk, converted into token IDs, packed into 4,096-token rows, and written back to disk. This benchmark times all four stages on 16 CPUs over 100,000 web documents using Mistral Small 4's tokenizer.",
    "Stock Halo treated that pipeline as a chain of Python glue: copying Parquet into a cache shard, parsing a 17 MB tokenizer in Python, shipping documents one at a time across 16 processes, running a second full pass to filter rejects, hashing hundreds of megabytes on a single core, and packing sequences in Python. We replaced the entire chain with one zero-dependency C11+pthreads engine compiled on import. Every stage now executes in parallel directly over memory-mapped buffers, producing bit-identical packed rows 35.43 times faster.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "With Mistral Small 4's 17 MB tokenizer (1,000 special tokens), stock Halo burns 69.59 s and 654.1 CPU-seconds at 1,436.9 rows/s: 6.03 s loading, 43.77 s in the per-document map, 14.30 s in a separate filter pass, 4.85 s packing, and 0.61 s writing — punctuated by single-core IPC+xxhash fingerprinting stalls over 365–418 MB Arrow tables.",
    "We tear out every Python/Arrow serialization boundary and replace all four stages with one stdlib/POSIX C11+pthreads shared library (`parquet.c`, `bpe.c`, `pack.c`), compiled once per import with `gcc -O2` and zero external tokenizer or Rust crates. Overlapped mmap Parquet + tokenizer load drops 17.0x (6.030 → 0.354 s), work-stealing C11 BPE with L2 `HotSlot` caches collapses tokenize + filter 51.4x (58.075 → 1.129 s), parallel BFD packing drops 31.7x (4.852 → 0.153 s), and direct Arrow streaming cuts writes 1.9x (0.612 → 0.327 s). Total bake time falls from 69.59 s to 1.96 s (50,916.5 rows/s, 35.434x), CPU work drops 55.4x (654.1 → 11.8 CPU-seconds), whole-launch wall time drops from 100.5 s to 37.3 s (2.69x), and all 22,345 packed rows (91,192,682 tokens) match bit-for-bit.",
  ],
  inShort: [
    "Stock Halo burned 69.59 s (654.1 CPU-seconds) across `datasets` cache copies, 17 MB Python `AutoTokenizer` parsing, 16-process per-document IPC, a second filter pass, single-core table fingerprinting, and Python BFD packing.",
    "One original stdlib/POSIX C11+pthreads engine (zero external crates) handles parallel Snappy/PLAIN/RLE Parquet mmap, zero-`AutoTokenizer` mmap vocab loading, 64-block work-stealing BPE with per-thread L2 `HotSlot[32768]` caches, and parallel BFD packing straight into zero-copy Arrow buffers.",
    "Data processing accelerates 35.43x (69.59 → 1.96 s, 55.4x less CPU time, whole launch 100.5 → 37.3 s) with bit-identical digests — and the exact same commit reaches 36.88x on Inkling-2-Small data processing and 44.47x on Mistral Small 4 tokenization.",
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
    "Python, Arrow copies, 16-process IPC, and single-core xxhash stalls turned 100,000 FineWeb-Edu documents into a 69.59 s slog. One zero-dependency C11+pthreads engine — mmap Parquet, mmap BPE with L2 `HotSlot` caches, and parallel BFD packing — cuts the bake to 1.96 s (35.43x, 55.4x less CPU-time), bit-identical.",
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
      why: "Loading the 285 MB Parquet sample through `datasets` and PyArrow cost 6.03 s on the base because `datasets` copied bytes into a cache shard and decoded string pages with limited parallelism.",
      how: "`halo/data/pipeline/native_parquet.py` and `halo/data/sources/sample_prefetch.py` mmap the Parquet file directly, scan Thrift page headers once, and decode Snappy/uncompressed PLAIN and RLE_DICTIONARY string pages across POSIX threads with 64-block dynamic work-stealing straight into zero-copy Arrow `StringArray` / `LargeStringArray` buffers while the tokenizer loads concurrently.",
      numerics:
        "None: bit-identical UTF-8 strings; unsupported codecs or schemas fail closed to PyArrow.",
      effect: "Combined load stage drops 17.0x: 6.030 → 0.354 s.",
    },
    {
      what: "Zero-AutoTokenizer mmap proxy (FastTextTokenizerProxy)",
      why: "`AutoTokenizer.from_pretrained` parses Mistral Small 4's 17 MB `tokenizer.json` (1,000 special tokens) in Python before the backend parses it all over again — dominating sub-2-second bakes.",
      how: "`halo/data/preprocessed/fast_text_tokenizer.py` mmaps `tokenizer.json` directly into our C11 vocabulary and merge tables without touching `AutoTokenizer`, lazily instantiating the Hugging Face object only if a caller accesses HF-only attributes such as `backend_tokenizer`.",
      numerics:
        "None: `tokenizer_sha256`, special-token boundaries, and token IDs match Hugging Face bit-for-bit; custom `auto_map` or non-BPE tokenizers fall back cleanly.",
      effect:
        "Kills the multi-second Python tokenizer startup stall and brings the entire load stage down to 0.354 s.",
    },
    {
      what: "Original parallel C11+pthreads BPE engine (native_bpe.py)",
      why: "Base tokenization spent 43.77 s in a 16-process Python `dataset.map` and 14.30 s in a second filter pass, paying per-document IPC, Python list allocation, and Arrow conversion across 91.2M tokens.",
      how: "`halo/data/pipeline/native_bpe.py` compiles one stdlib/POSIX C11 shared library on process import (`native_compile.py`: `mkdtemp` + `gcc -O2` + `dlopen` + immediate `unlink`) with zero external crates. Worker threads consume multi-chunk Arrow UTF-8 buffers via 64-block dynamic work-stealing, look up frequent words in per-thread L2-resident 12-byte inline `HotSlot[32768]` tables, run expanded ASCII pre-tokenizer fast paths with sparse zero-copy NFC overrides, drop empty/rejected rows inline, and emit zero-copy `list<int32>` Arrow arrays.",
      numerics:
        "None: bit-identical token IDs across Tekken (Mistral), o200k (gpt-oss), Qwen/cl100k+NFC (Inkling), and Gemma SentencePiece BPE families; fails closed on unsupported configs.",
      effect: "Tokenize + filter collapses 51.4x: 58.075 → 1.129 s.",
    },
    {
      what: "Parallel C11 BFD packer, deterministic Dataset fingerprints and direct Arrow IPC write",
      why: "Base packing burned 4.85 s in Python per-1,000-row maps, `Dataset(table)` serialized 365–418 MB Arrow tables on a single CPU core just to compute an xxhash fingerprint, and `save_to_disk` added sharding overhead.",
      how: "`halo/data/pipeline/native_pack.py` ports TRL's `_pack_bfd` per 1,000-row unit straight into parallel C11. Upstream in `coordinated_map.py`, `tokenization.py`, and `preparation.py`, deterministic `fingerprint=` keys bypass single-core IPC+xxhash serialization, and unsharded plain Arrow splits stream directly to disk via `pyarrow.ipc.new_stream`.",
      numerics:
        "None: preserves exact 1,000-row unit boundaries, packed `input_ids`, `seq_lengths`, and `content_sha256`.",
      effect:
        "Packing drops 31.7x (4.852 → 0.153 s) and final Arrow write drops 1.9x (0.612 → 0.327 s).",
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
    "Inside the 1.964 s bake, 1.129 s goes to C11 BPE encoding, 0.354 s to overlapped Parquet + tokenizer loading, 0.327 s to Arrow IPC writing, and 0.153 s to parallel BFD packing.",
    "Across the three measured repeats, median CPU-seconds collapse 55.4x from 654.1 to 11.8 (median process-tree share 0.58 → 0.37 of 16 CPUs, ~9.4 → ~6.0 busy cores on average).",
    "What bounds wall time now sits outside the scored bake clock: 35.3 s of each 37.3 s cold launch goes to Python/Halo imports, per-process `gcc -O2` compilation (immediately unlinked after `dlopen`), SHA-256 input/digest hashing, and teardown.",
  ],
  dropped: [
    "External Rust crates and `gigatoken` dependencies: replaced outright with an original stdlib/POSIX C11+pthreads BPE engine compiled on import — dropping extra package requirements while jumping from 9.66x to 44.47x on tokenization and 35.43x on data processing.",
    "Forked Python worker pools (`ProcessPoolExecutor` / `multiprocessing.Pool`) and shard IPC: replaced by single-process POSIX threads operating straight over mmap and zero-copy Arrow memory.",
    "Default single-threaded `datasets.Dataset(table)` xxhash fingerprinting: replaced with deterministic `fingerprint=` keys once profiles revealed 365–418 MB single-core IPC serialization dominating sub-2-second bakes.",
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
