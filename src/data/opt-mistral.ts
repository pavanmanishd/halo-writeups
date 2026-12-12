import { cpuBaseAbstract, cpuGlossary, cpuHistoryCaption, cpuStagePhases } from "./cpu-bake";
import { cpuChecks } from "./shared";
import type { OptEntry, OptPoint } from "./types";

const points: OptPoint[] = [
  { label: "whole sample", base: 1436.9, ours: 50916.5, checks: cpuChecks },
];

export const optMistral: OptEntry = {
  slug: "opt-mistral",
  track: "optimization",
  plainWords: [
    "Before a model trains, its text has to be prepared: read from Parquet, turned into tokens, packed into 4,096-token training sequences and written to disk. This row times all four steps on 16 CPUs over 100,000 web documents using Mistral Small 4's tokenizer.",
    "The base paid for single-threaded Parquet and cache copies, Python AutoTokenizer setup, 16-process per-document tokenization and filtering, single-core dataset fingerprinting, and Python packing. We replaced the entire raw-text path with an original C11+pthreads pipeline compiled once at import with zero external tokenizer crates: parallel Parquet decoding, mmap tokenizer loading, work-stealing BPE encoding, parallel best-fit packing and direct Arrow streaming. The output is bit-identical, and the preparation runs 35.43 times faster.",
  ],
  abstract: [
    cpuBaseAbstract("data-processing"),
    "On Mistral Small 4's tokenizer the base bake takes 69.59 s (1,436.9 rows/s, 654.1 CPU-seconds): 6.03 s loading, 43.77 s in the per-document map, 14.30 s in the filter pass, 4.85 s packing and 0.61 s writing. Mistral's tokenizer.json is 17 MB with 1,000 special tokens, and datasets also spends seconds serializing 365–418 MB Arrow tables through single-threaded IPC+xxhash fingerprinting.",
    "This branch replaces the raw-text path end to end with an original stdlib/POSIX C11+pthreads engine compiled once at import (no third-party tokenizer or Rust crates): an overlapped 64-block Snappy/PLAIN/RLE Parquet decoder, a zero-AutoTokenizer mmap loader, a parallel C11 BPE encoder with L2-resident inline hot caches and zero-copy Arrow list<int32> output, parallel C11 best-fit-decreasing packing, deterministic Dataset(..., fingerprint=...) wrapping, and direct pa.ipc.new_stream writes. The bake drops from 69.59 s to 1.96 s (50,916.5 rows/s, 35.434x faster), whole-launch wall time drops from 100.5 s to 37.3 s (2.69x), and all 22,345 packed rows (91,192,682 tokens) are 100% bit-identical.",
  ],
  inShort: [
    "The base spent 69.59 s (654.1 CPU-seconds) across single-threaded Parquet/datasets copies, Python AutoTokenizer setup, 16-way fork/disk IPC tokenization, a second filter pass, single-core xxhash fingerprinting and Python BFD packing.",
    "An original stdlib/POSIX C11+pthreads pipeline (zero external tokenizer crates) decodes Parquet straight into Arrow, mmaps tokenizer.json without blocking on AutoTokenizer, encodes BPE with 64-block work-stealing and L2 hot caches, packs BFD in parallel, passes deterministic Dataset fingerprints and streams Arrow directly.",
    "Data processing runs 35.434x faster (1,436.9 to 50,916.5 rows/s, 69.59 s to 1.96 s), whole-launch time falls from 100.5 s to 37.3 s, and the exact same commit also hits 36.879x on Inkling-2-Small data-processing and 44.468x on Mistral Small 4 tokenization with bit-identical digests.",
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
      detail: "55.6x less CPU work (~9.4 busy CPUs before, ~6.0 after)",
    },
  ],
  setup: [
    {
      label: "Machine",
      value:
        "Hugging Face Jobs cpu-xl: 16 pinned CPUs (CPUs 0–15), 16 workers, cold launch per repeat",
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
    ...cpuGlossary.filter((entry) => entry.term !== "gigatoken"),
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
  ],
  title: "Mistral Small 4 data processing",
  model: "mistralai/Mistral-Small-4-119B-2603",
  row: "mistral-small-4-data-processing-cpu16",
  category: "data-processing",
  hardware: "16 pinned CPUs",
  summary:
    "An original stdlib/POSIX C11+pthreads Parquet, mmap BPE and BFD packing pipeline with zero-copy Arrow buffers and deterministic Dataset fingerprints cuts Mistral Small 4 data processing from 69.59 s to 1.96 s (35.434x), with bit-identical packed output.",
  unit: "rows/s",
  pointNoun: "sample",
  branch: "opt-mistral-stack",
  baseRef: "f08583f6",
  phasePoint: "whole sample",
  phaseBasis:
    "The median launch of three per side (base-2 at 69.592 s vs head-1 at 1.964 s), split by the kit's stage clock. Tokenization covers the base's map and filter passes (58.075 s) vs our C11 BPE encode (1.129 s); data processing covers loads, packing and the final write; start-up is launch to exit minus the bake.",
  phases: cpuStagePhases({
    launchBase: 100.5,
    launchOurs: 37.3,
    totalBase: 69.592,
    totalOurs: 1.964,
    tokenizeBase: 58.075,
    tokenizeOurs: 1.129,
    tokenizeNote:
      "Base: per-document map (43.772 s) and filter pass (14.303 s). This branch: parallel C11 BPE over zero-copy Arrow UTF-8 buffers (1.129 s, 51.4x faster), dropping rejects in place.",
    restNote:
      "Loads 6.030 → 0.354 s (17.0x), BFD packing 4.852 → 0.153 s (31.7x), final Arrow write 0.612 → 0.327 s (1.9x).",
  }),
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
      how: "halo/data/pipeline/native_bpe.py compiles a single stdlib/POSIX C11 shared library once at import (native_compile.py) with zero external crates. Threads process multi-chunk Arrow UTF-8 buffers with 64-block dynamic work-stealing, per-thread L2-resident 12-byte inline HotSlot[32768] caches, expanded ASCII pre-tokenizer fast paths, sparse zero-copy NFC overrides, and direct zero-copy list<int32> Arrow output while dropping empty/rejected rows inline.",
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
    lead: "Progression from the earlier forked-worker tokenization branch to the end-to-end C11+pthreads data-processing pipeline. Read ratios within the same row and clock.",
    columns: ["Stage", "Commit", "Row / clock", "Speedup"],
    rows: [
      [
        "Forked span workers + gigatoken (new kit, Modal)",
        "737458b5",
        "tokenization (new)",
        "6.59x",
      ],
      [
        "Overlapped sample prefetch + added-token handover (Modal)",
        "dc1cd7ea",
        "tokenization (new)",
        "9.66x",
      ],
      [
        "Original C11+pthreads Parquet + mmap BPE + BFD + deterministic fingerprints (HF cpu-xl)",
        "c4a2c54a",
        "data-processing (new)",
        "35.43x",
      ],
      [
        "Same commit cross-check: Mistral Small 4 tokenization (HF cpu-xl)",
        "c4a2c54a",
        "tokenization (new)",
        "44.47x",
      ],
      [
        "Same commit cross-check: Inkling-2-Small data-processing (HF cpu-xl)",
        "c4a2c54a",
        "data-processing (new)",
        "36.88x",
      ],
    ],
    caption: `${cpuHistoryCaption} Moving from Python/forked gigatoken workers (9.66x) to our original zero-dependency C11+pthreads pipeline pushed tokenization to 44.47x and end-to-end data processing to 35.43x on Hugging Face Jobs cpu-xl.`,
  },
  differences: [
    "The packed dataset's content hash, 89efddbd…e27fc6 over input_ids and seq_lengths, is identical in all eight launches (three measured repeats per side plus both warm-ups). inputs, batch_digests, cold_launches and whole_launch all pass on every repeat.",
    "Both sides read the same 100,000 FineWeb-Edu documents and write the exact same 22,345 packed rows holding 91,192,682 tokens in identical order.",
    "The speedup is purely in offline CPU data preparation: the GPU training step that later reads this dataset does not change.",
  ],
  runNotes: [
    "Bake clock per launch, base: 73.966, 69.592 and 68.880 s (warm-up 70.596 s); this branch: 1.964, 1.919 and 2.271 s (warm-up 2.059 s, warm-up/median ratio 1.05x vs 4.0x limit).",
    "Whole launch to exit, base: 105.5, 100.5 and 100.3 s (median 100.5 s); this branch: 37.3, 37.3 and 37.7 s (median 37.3 s, warm-up 39.2 s). The whole-launch check needed 40.72 s saved and got 63.20 s (against 67.63 s saved in the bake clock).",
    "The kit's noise margin on this row was 16.5%; the +3443.4% gain is far outside noise.",
  ],
  headroom: [
    "Of the 1.964 s bake, 1.129 s is C11 BPE encoding, 0.354 s is overlapped Parquet+tokenizer load, 0.327 s is Arrow IPC writing and 0.153 s is parallel BFD packing.",
    "The bake uses 11.8 CPU-seconds in 1.964 s (median share 0.37 of 16 CPUs, ~6.0 busy CPUs on average) versus 654.1 CPU-seconds on the base (55.6x less total CPU work).",
    "About 35.3 s of each 37.3 s cold launch is outside the scored bake clock: Python/Halo imports, one-time native C11 compile in a fresh TMPDIR, SHA-256 input/digest hashing and teardown.",
  ],
  dropped: [
    "Dependence on gigatoken or external Rust tokenizer crates: replaced completely with an original stdlib/POSIX C11+pthreads BPE engine compiled at import, removing extra package requirements while jumping from 9.66x to 44.47x on tokenization and 35.43x on data-processing.",
    "Forked Python worker pools (ProcessPoolExecutor / multiprocessing.Pool) and shard IPC: replaced by single-process POSIX threads operating directly on mmap and zero-copy Arrow buffers.",
    "Single-threaded datasets.Dataset(table) default xxhash fingerprinting: replaced with deterministic fingerprint= keys after profiling showed 365–418 MB single-core IPC serialization dominating sub-2-second bakes.",
  ],
  reproduce: [
    {
      label: "The row (single measure)",
      code: "python scripts/benchmarks/reference/compare.py measure \\\n  mistral-small-4-data-processing-cpu16",
      note: "CPU only, 16 pinned CPUs, about 2 minutes for one base/head pair.",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run \\\n  mistral-small-4-data-processing-cpu16 --repeats 3",
      note: "About 10.8 minutes on Hugging Face Jobs cpu-xl (8 cold launches: 1 warm-up + 3 measured per side).",
    },
  ],
  reproduceNote:
    "Run against base commit f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and this branch (c4a2c54a) with a cold launch per repeat. No optional extras are required: the native C11 library compiles automatically with standard gcc/cc and POSIX pthreads.",
  platforms: [
    {
      name: "Modal",
      use: "Earlier 16-CPU A/B development iterations on this branch.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Final official 3-repeat interleaved A/B measurements on cpu-xl (16 pinned CPUs): 35.434x Mistral Small 4 data-processing, 36.879x Inkling-2-Small data-processing and 44.468x Mistral Small 4 tokenization.",
    },
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  buildsOn: [
    "None on the measured fast path: the C11+pthreads Parquet decoder, mmap BPE engine and BFD sequence packer are 100% original stdlib/POSIX C11 with no third-party tokenizer or Rust crate dependencies.",
  ],
  limits: [
    "CPU-only offline raw-text data preparation (prepare_dataset.py --mode text); GPU training step time is unchanged.",
    "Requires a standard C11 compiler (gcc/cc) with POSIX pthreads for the native fast path; falls back cleanly to PyArrow and Hugging Face AutoTokenizer when no compiler is available, for non-BPE or custom auto_map tokenizers, for chat/VLM rendering, or for Parquet codecs/encodings outside Snappy/uncompressed PLAIN/RLE_DICTIONARY.",
    "The native shared library compiles once per fresh process import when TMPDIR is clean (kept well inside the cold_launches and whole_launch budgets: warm-up ratio 1.05x, launch savings 63.2 s vs 67.6 s clock savings).",
  ],
};
