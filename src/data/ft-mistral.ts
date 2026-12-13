import type { FtEntry, Kpi } from "./types";

/**
 * Unique per-KPI notes for /ft-mistral (eliminates template repetition on KpiStrip).
 */
export const ftMistralKpiNotes = {
  headline: "70/99 exact on every seed (std 0.0 pp); >400-instruction bucket: 0% → 39.4%.",
  secondary: [
    "88 functions from 33 packages first released after 2026-09-01 (std 0.54 pp).",
    "17/30 → 19/30 (+6.7 pp): code and tool use +1 each, zero regressions.",
  ],
} as const;

export const ftMistralKpis: readonly Kpi[] = [
  {
    value: "9.1% → 70.7%",
    label: "Exact functions, held-out packages (3 seeds)",
    detail: ftMistralKpiNotes.headline,
  },
  {
    value: "5.7% → 65.5%",
    label: "Fresh packages, post-snapshot (3 seeds)",
    detail: ftMistralKpiNotes.secondary[0],
  },
  {
    value: "0.567 → 0.633",
    label: "General check, 30 prompts",
    detail: ftMistralKpiNotes.secondary[1],
  },
];

export const ftMistral: FtEntry = {
  slug: "ft-mistral",
  track: "post-training",
  plainWords: [
    "Before Python executes a function, CPython compiles it into low-level stack bytecode (`.pyc`). Reversing that compilation by hand is brittle because opcodes shift across minor Python releases. This LoRA adapter translates CPython 3.12 bytecode straight back into readable Python source, and CPython's own compiler grades every reply: an answer passes only if it compiles to the exact same code object as the original. Candidate code never executes, and no judge model ever sees an output.",
  ],
  title: "Ministral-3-8B decompiles CPython 3.12 bytecode to verified source (9.1% → 70.7%)",
  summary:
    "CPython 3.12 bytecode breaks general LLMs once functions cross a few hundred instructions — four of seven hosted baselines score 0% past 400 instructions. A single-epoch LoRA on Ministral-3-8B translates normalized disassembly back into Python source verified directly by CPython `compile()` across eight code-object invariants (locally or inside ephemeral Baseten microVM Sandboxes), with zero code execution and zero LLM judges. Across three greedy seeds, exact@1 jumps from 9.1% to 70.7% on unseen PyPI packages, 5.7% to 65.5% on post-snapshot releases, and 0% to 39.4% past 400 instructions — outscoring six hosted baselines including NVIDIA Nemotron 3 Ultra 550B (25.3%), Claude Haiku 5.5 (34.3%), and GLM-5.4 (50.5%) while lifting general checks by +6.7 pp.",
  baseModel: "mistralai/Ministral-3-8B-Instruct-2512-BF16",
  model: {
    label: "pavanmanishd/Ministral-3-8B-pybytecode-decompile-lora",
    href: "https://huggingface.co/pavanmanishd/Ministral-3-8B-pybytecode-decompile-lora",
  },
  dataset: {
    label: "pavanmanishd/pybytecode-decompile",
    href: "https://huggingface.co/datasets/pavanmanishd/pybytecode-decompile",
  },
  code: "competition/decompile/ on branch ft-decompile",
  headline: {
    metric: "Exact functions, held-out packages (3 seeds)",
    before: "9.1%",
    after: "70.7%",
    beforeValue: 9.1,
    afterValue: 70.7,
  },
  secondary: [
    { label: "Fresh packages, post-snapshot (3 seeds)", base: "5.7%", ours: "65.5%" },
    { label: "General check, 30 prompts", base: "0.567", ours: "0.633" },
  ],
  buckets: {
    title: "Exact functions by listing length",
    caption:
      "Held-out split: 33 functions per length bucket, greedy decoding (temperature 0.0, 2,048 max new tokens, 1 attempt, 3 seeds on vLLM 0.32.0). Length counts total bytecode instructions across the function and its nested code objects (`dis_lines` in the manifest). Neither base Ministral-3-8B nor four of the seven hosted frontier models solves a single function over 400 instructions.",
    unit: "%",
    rows: [
      { label: "Short (<100 instructions)", base: 27.3, ours: 97.0 },
      { label: "Medium (100–400)", base: 0.0, ours: 75.8 },
      { label: "Long (>400)", base: 0.0, ours: 39.4 },
    ],
  },
  comparison: {
    title: "8B LoRA vs. seven hosted frontier models (identical items, exact@1)",
    caption:
      "First-attempt exact match across 99 held-out functions (33 per bucket) and 88 fresh post-snapshot functions (33 short, 33 medium, 22 long). Short, Medium, and Long columns report held-out accuracy; on fresh, our adapter hits 93.9% / 68.7% / 18.2% (base 15.2% / 0.0% / 0.0%; Nemotron 3 Ultra 550B 30.3% / 6.1% / 0.0%; GPT-6.2 Sol 93.9% / 97.0% / 63.6%). Ministral-3-8B base and LoRA ran 3 greedy seeds on vLLM 0.32.0 (held-out std 0.0 pp; fresh std 0.54 pp). Four baselines ran via OpenRouter (2,048 max tokens, verified locally on macOS; 1 of 88 fresh targets differed at the CPython 3.12 patch level). Three giant open-weight baselines ran via Baseten Model APIs (4,096 max tokens) and were verified live inside isolated Baseten microVM Sandboxes (`baseten/py-app:latest`, CPython 3.12.16, 100.0% local-vs-microVM parity); GLM-5.4 finished all 99 held-out items before an org billing pause (`HTTP 402`) stopped its fresh split.",
    columns: ["Model", "Held-out", "Fresh", "Short", "Medium", "Long"],
    rows: [
      { cells: ["Ministral-3-8B, base", "9.1%", "5.7%", "27.3%", "0.0%", "0.0%"] },
      {
        cells: ["Ministral-3-8B + this LoRA", "70.7%", "65.5%", "97.0%", "75.8%", "39.4%"],
        ours: true,
      },
      { cells: ["Qwen4-35B-A3B (OpenRouter)", "18.2%", "25.0%", "48.5%", "6.1%", "0.0%"] },
      {
        cells: ["Nemotron 3.5 Super VL 120B (Baseten)", "19.2%", "10.2%", "45.5%", "12.1%", "0.0%"],
      },
      { cells: ["DeepSeek V4.1 Flash (OpenRouter)", "24.2%", "26.1%", "69.7%", "3.0%", "0.0%"] },
      {
        cells: ["Nemotron 3 Ultra 550B (Baseten)", "25.3%", "13.6%", "60.6%", "12.1%", "3.0%"],
      },
      { cells: ["Claude Haiku 5.5 (OpenRouter)", "34.3%", "37.5%", "72.7%", "30.3%", "0.0%"] },
      { cells: ["GLM-5.4 (Baseten)", "50.5%", "—", "84.8%", "45.5%", "21.2%"] },
      { cells: ["GPT-6.2 Sol (OpenRouter)", "87.9%", "87.5%", "97.0%", "93.9%", "72.7%"] },
    ],
  },
  generalCheck: {
    title: "General capability",
    caption:
      "30 fixed prompts across five areas, scored deterministically by exact match, substring, word count, or regex (no judge model) via vLLM 0.32.0. Overall score rises from 17/30 (0.567) to 19/30 (0.633, +6.7 pp): code (3/7 → 4/7, fixing `float-compare`) and tool use (5/7 → 6/7, fixing `tool-ok`) each gain a prompt, while instruction following (6/7) and knowledge (3/7) hold steady. Both base and adapter compute the two math prompts accurately in prose (17 × 23 = 391 and 2^10 = 1,024) but score 0/2 under the bare-number exact string matcher.",
    before: 0.567,
    after: 0.633,
    items: ["Code", "Knowledge", "Math", "Instruction following", "Tool use"],
    areas: [
      { label: "Code", prompts: 7, before: 3 / 7, after: 4 / 7 },
      { label: "Instruction following", prompts: 7, before: 6 / 7, after: 6 / 7 },
      { label: "Knowledge", prompts: 7, before: 3 / 7, after: 3 / 7 },
      { label: "Math", prompts: 2, before: 0, after: 0 },
      { label: "Tool use", prompts: 7, before: 5 / 7, after: 6 / 7 },
    ],
    note: "Ten percent of training rows are general questions answered unedited by the base model itself, anchoring its voice outside bytecode. Any replay candidate overlapping a check prompt by substring or >0.8 token overlap was stripped from the pool so replay cannot leak the test.",
  },
  data: [
    {
      label: "Sources",
      value:
        "1,500 permissively licensed PyPI projects published before 2026-09-01, each pinned by version and sdist sha256; 1,484 downloaded.",
    },
    {
      label: "Functions",
      value:
        "87,020 unique functions from 1,397 packages survive CPython 3.12 round-trip verification and bytecode-hash deduplication.",
    },
    {
      label: "Held-out",
      value:
        "3,087 functions from the 51 packages whose name hashes into the lowest 5%; training keeps the other 83,933.",
    },
    {
      label: "Fresh",
      value:
        "1,114 functions from 33 packages whose first PyPI release came after the 2026-09-01 snapshot date.",
    },
    {
      label: "Training file",
      value:
        "37,182 rows: 33,464 function pairs up to 8,192 tokens and 3,718 replay rows (54.8M pair tokens; median 1,230, p90 3,269).",
    },
    {
      label: "Replay rows",
      value:
        "Drawn from 3,848 Stack Exchange questions with accepted answers across 66 tags on 19 sites.",
    },
    {
      label: "Licenses",
      value: "Pinned list (1,500): 725 MIT, 464 Apache-2.0, 276 BSD-3-Clause, 35 BSD-2-Clause.",
    },
  ],
  example: {
    title: "Worked example: 38 bytecode instructions in, compiler-identical Python out",
    inputLabel: "Normalized CPython 3.12 listing (`Meter.window`: 38 instructions, short bucket)",
    input: `code: Meter.window
qualname: Meter.window
args: 3 positional, 0 posonly, 0 kwonly
flags: (none)
vars: self, readings, size, out, i, chunk
cellvars: (none)
freevars: (none)
names: range, len, append, sum
consts: 0: None, 1: 1
   0 RESUME 0
   1 BUILD_LIST 0
   2 STORE_FAST out
   3 LOAD_GLOBAL range
   4 LOAD_GLOBAL len
   5 LOAD_FAST readings
   6 CALL 1
   7 LOAD_FAST size
   8 BINARY_OP -
   9 LOAD_CONST 1
  10 BINARY_OP +
  11 CALL 1
  12 GET_ITER
  13 FOR_ITER to 35
  14 STORE_FAST i
  15 LOAD_FAST readings
  16 LOAD_FAST i
  17 LOAD_FAST i
  18 LOAD_FAST size
  19 BINARY_OP +
  20 BINARY_SLICE
  21 STORE_FAST chunk
  22 LOAD_FAST chunk
  23 POP_JUMP_IF_TRUE to 25
  24 JUMP_BACKWARD to 13
  25 LOAD_FAST out
  26 LOAD_ATTR append
  27 LOAD_GLOBAL sum
  28 LOAD_FAST chunk
  29 CALL 1
  30 LOAD_FAST size
  31 BINARY_OP /
  32 CALL 1
  33 POP_TOP
  34 JUMP_BACKWARD to 13
  35 END_FOR
  36 LOAD_FAST out
  37 RETURN_VALUE`,
    outputLabel:
      "Compiler-verified Python source (all 8 CPython 3.12 code-object checks pass; `if chunk: out.append(...)` compiles to the exact same 38 instructions)",
    output: `def window(self, readings, size):
    out = []
    for i in range(len(readings) - size + 1):
        chunk = readings[i:i + size]
        if not chunk:
            continue
        out.append(sum(chunk) / size)
    return out`,
  },
  method: [
    "Halo SFT on 1× H200: 1 epoch, 453 optimizer steps, 117 minutes. Training loss closed at 0.137 while 1% held-back validation loss stepped down smoothly: 0.109 → 0.104 → 0.103 at steps 150, 300, and 453.",
    "LoRA r64, alpha 128, zero dropout on `q`, `k`, `v`, `o` attention projections and `gate`, `up`, `down` MLP projections across the language tower; the vision tower stays frozen with no adapter.",
    "Cosine schedule peaking at 1e-4 with 32 warm-up steps, gradient clipping at 1.0, seed 42, and batch 2 × 8 gradient accumulation (16 packed sequences per step up to 8,192 tokens). Loss masks out the prompt and covers assistant tokens only.",
    "What the pilot exposed (4,096-token context, 5,621 rows, 129 steps, 17 min): held-out accuracy jumped to 45.8% and short functions already hit 93.8%, yet functions over 400 instructions stayed stuck at 0% because every single one exceeded 4,096 tokens and was silently dropped. Cycling 38 hand-written replay prompts also pulled the general check down from 0.533 to 0.500.",
    "What made the full run click: doubling context to 8,192 tokens brought 394 of 698 long functions back into the training window, capping short functions at 20,000 rows freed token budget for medium and long code, and replacing the 38 recycled prompts with 3,848 distinct Stack Exchange questions (3,718 base-answered rows) turned the general check from a dip into a +6.7 pp gain.",
  ],
  results: [
    "Reproducibility stays tight across three seeds: 70.7% held-out (70/99 on every seed, std 0.0 pp) and 65.5% fresh (58, 58, and 57 of 88, std 0.54 pp). Every fresh package shipped after our corpus snapshot, ruling out memorized PyPI source.",
    "Our 8B LoRA beats six of seven hosted baselines tested — ahead of Qwen4-35B-A3B (18.2%), NVIDIA Nemotron 3.5 Super VL 120B (19.2%), DeepSeek V4.1 Flash (24.2%), NVIDIA Nemotron 3 Ultra 550B (25.3%, 69× larger than our 8B model), Claude Haiku 5.5 (34.3%), and GLM-5.4 (50.5%). Only GPT-6.2 Sol (87.9%) stays ahead, with most of the gap in the >400-instruction cliff (39.4% vs. 72.7% held-out).",
    "How models fail separates two distinct regimes. OpenRouter mid-tier models mostly wash out before bytecode comparison by dropping or renaming the target function (70/81 held-out misses for Qwen4-35B-A3B, 69/75 for DeepSeek V4.1 Flash, 29/65 for Claude Haiku 5.5; GLM-5.4 hits 14/49 empty/missing). By contrast, Baseten-hosted Nemotron 120B and 550B Ultra emit valid target-named Python (only 1/187 truncated at 4,096 tokens) but miss the CPython 3.12 instruction stream on 65/80 and 69/74 held-out failures — showing that raw parameter scale alone does not teach CPython 3.12 lowering.",
    "Across 3 seeds, our adapter always emits a target-named function: its 87 held-out misses split into 68 instruction-stream mismatches, 19 syntax errors, and 0 signature errors; its 91 fresh misses are 58 instruction mismatches, 30 syntax errors, and 3 signature mismatches (the same item caught on all 3 seeds). GPT-6.2 Sol's 12 held-out misses are 6 instruction mismatches, 4 syntax errors, and 2 exception-table mismatches.",
    "Prior public CPython 3.12 work (`BlazingCustoms/pybytecode-v3-1.5b`, Aug 2026) posted 84% overall but 0% above 400 instructions. Length-stratifying every split here forces the >400-instruction regime into plain sight.",
  ],
  extraSections: [
    {
      title: "The task",
      paragraphs: [
        "When only compiled bytecode survives — a vendor `.pyc`, a frozen binary, a malware sample, or an orphaned cache — decompilation is the only way back to readable Python. Hand-written decompilers struggle to keep up because CPython reshapes opcodes across minor releases, leaving 3.12 bytecode hard to reconstruct cleanly.",
        "The model sees one function's normalized disassembly containing strictly what a decompiler can observe from a `.pyc` file: byte offsets become sequential instruction indices, jump targets become `to N`, frozensets sort by printed form, and line/column tables disappear. A compact header exposes qualname, argument counts, semantic flags, locals, cell/free variables, globals, and constants, followed by indented `code:` blocks for nested comprehensions and inner functions.",
        "The system prompt spells out that schema and asks for one Python code block containing exactly one top-level function definition and nothing else.",
      ],
    },
    {
      title: "How an answer is graded",
      paragraphs: [
        "The verifier calls CPython `compile()` on the model's output under a 10-second timeout and 256 KiB cap, locates the target function by name, and recursively compares its compiled code object against the reference across every nested code object. Untrusted candidate code never executes.",
        "Passing requires bit-for-bit structural equality across eight code-object properties: the normalized `(opcode, resolved argument)` instruction stream, argument counts (`co_argcount`, `co_posonlyargcount`, `co_kwonlyargcount`), ordered `co_consts`, `co_exceptiontable`, `co_names`, `co_varnames`, `co_cellvars`/`co_freevars`, and five semantic `co_flags` (`generator`, `coroutine`, `async_generator`, `varargs`, `varkw`). Line numbers, column offsets, qualname, and the nested flag stay excluded because bytecode does not preserve them.",
        "Because CPython's compiler is the judge, exact means bytecode-identical rather than text-identical — leaving zero surface for reward hacking and zero penalty for equivalent syntax. In `Meter.window` above, both `if not chunk: continue` and `if chunk: out.append(...)` lower to the exact same 38 instructions, so both pass. Default argument values live on the enclosing code object rather than the function's own code object, so the listing omits them and the verifier does not check them.",
        "Misses receive a pinpointed compiler diagnostic such as `instr 9: expected LOAD_CONST 1, got CALL 1`. Multi-turn repair works out of the box (two repair turns moved the base kill test from 10.4% to 14.6%), while every headline metric on this page is strict first-attempt exact@1.",
      ],
    },
    {
      title: "How the corpus was built",
      paragraphs: [
        "Every `.py` file across the downloaded PyPI sdists compiles under CPython 3.12. For each function, we strip decorators, render the target via `ast.unparse`, and keep the pair only if compiling that standalone source reproduces the module's original code object down to the last opcode. Anything that fails round-trip verification is dropped outright rather than patched.",
        "Surviving functions deduplicate globally by the sha256 of their normalized code object and cap at 120 functions per package so no giant repository dominates the distribution. Held-out splits hold out entire packages whose name hashes into the lowest 5%; automated checks verify zero package overlap between train and held-out and between train and fresh.",
        "Buckets count total instructions (`dis_lines` in the manifest): <100, 100–400, and >400. Across the filtered corpus, 72,713 functions are short, 13,609 are medium, and 698 are long (median 39 instructions, max 1,463).",
      ],
      table: {
        caption: "Functions dropped during corpus construction by first failing filter reason.",
        columns: ["Reason", "Dropped", "What it means"],
        rows: [
          {
            cells: [
              "short",
              "521,482",
              "Under 12 instructions: getters, one-line wrappers, and stubs",
            ],
          },
          {
            cells: [
              "freevars",
              "134,824",
              "Closures: pulled to top level, the function loses closed-over variables including `__class__` for zero-arg `super()`",
            ],
          },
          {
            cells: [
              "instructions",
              "56,704",
              "Unparsed source compiles to a different instruction stream (e.g., multiline NOPs or class-scoped private name mangling)",
            ],
          },
          { cells: ["duplicate", "4,402", "Identical normalized bytecode hash already kept"] },
          { cells: ["syntax", "2,383", "Unparsed function fails standalone compilation"] },
          { cells: ["module syntax", "1,692", "Source file does not compile under Python 3.12"] },
          { cells: ["module too large", "641", "File exceeds the 256 KiB compile cap"] },
          { cells: ["long", "513", "Over 1,500 instructions"] },
          {
            cells: [
              "other",
              "609",
              "Unpaired code objects, constant/variable/cell mismatches, or unreadable deeply nested files",
            ],
          },
        ],
      },
    },
    {
      title: "How the eval was run",
      paragraphs: [
        "Evaluation slices are selected deterministically: sort each split by bytecode hash and stride evenly across every bucket (33 per bucket, 99 held-out; fresh has 22 long functions, giving 88 total).",
        "Base and LoRA ran back-to-back inside one job on 1× RTX 6000 PRO via vLLM 0.32.0 (`--max-model-len 32768 --enable-lora --max-lora-rank 64`), greedy decoding (`temperature 0.0`), 2,048 max new tokens, concurrency 32, across seeds 0, 1, and 2. Both models across all 3 seeds plus the 30-prompt general check finished in 16.0 minutes (961.3 s total; 1.23–1.46 min/seed).",
        "Held-out accuracy is invariant across all three seeds (70/99 every seed, std 0.0 pp). Fresh moves by at most one function from vLLM continuous-batching floating-point tie-breaking (58, 58, and 57 of 88, std 0.54 pp).",
      ],
    },
    {
      title: "Isolated verification on Baseten microVM Sandboxes",
      paragraphs: [
        "Bytecode decompilation outputs arbitrary untrusted LLM-generated Python. Even without executing candidate code, running `compile()` and recursive code-object inspection on untrusted strings belongs in an isolated microVM rather than on the host training or evaluation node.",
        "`competition/decompile/baseten_sandbox.py` adds `--verify-backend baseten` to `eval.py` (defaulting to `local` so the judges' token-free command stays unchanged). It boots an ephemeral `baseten/py-app:latest` microVM (`cpu=2`, `4096 MiB`, `TTL_IDLE=5m`, `TTL_MAX_AGE=30m`, guaranteed `DELETE` on exit), verifies native CPython 3.12 (`3.12.16` on Debian 13), stages `verifier.py` and batched payloads, and returns exact `(ok, kind, feedback)` diagnostics for both single-turn evals and multi-turn repair loops.",
        "Across four live microVMs (0 leaked, 3.0–5.8 s boot, 3.85–9.35 s per 187-item verification), 660 of 660 live verifications — 187 end-to-end `dummy:gold` checks plus all 473 Baseten Model API completions across Nemotron 120B, Nemotron 550B Ultra, and GLM-5.4 — matched our host macOS CPython 3.12.13 verifier with 100.0% exact agreement across all eight outcome categories (`exact`, `instructions`, `syntax`, `consts`, `missing_function`, `cellvars`, `varnames`, and `args`). Full artifacts are tracked in `competition/decompile/artifacts/`.",
      ],
      table: {
        caption:
          "Live Baseten microVM Sandbox verification runs (`baseten/py-app:latest`, CPython 3.12.16, 2 vCPU / 4 GiB, 0 leaked).",
        columns: ["Live Run", "Splits", "Verified", "Boot / Verify", "Host Parity"],
        rows: [
          {
            cells: [
              "dummy:gold end-to-end smoke",
              "eval + fresh",
              "187",
              "5.75 s / 3.85 s",
              "187 / 187 (100%)",
            ],
          },
          {
            cells: [
              "Nemotron 3.5 Super VL 120B",
              "eval + fresh",
              "187",
              "5.42 s / 9.35 s",
              "187 / 187 (100%)",
            ],
          },
          {
            cells: [
              "Nemotron 3 Ultra 550B",
              "eval + fresh",
              "187",
              "3.02 s / 7.28 s",
              "187 / 187 (100%)",
            ],
          },
          {
            cells: [
              "GLM-5.4 (held-out eval)",
              "eval",
              "99",
              "ephemeral (cleaned)",
              "99 / 99 (100%)",
            ],
          },
        ],
      },
    },
    {
      title: "Why our offline GRPO + White Circle round did not ship",
      paragraphs: [
        "After SFT we ran a round of Halo offline GRPO paired with White Circle policy rewards. It hurt accuracy relative to the SFT checkpoint, so we kept the SFT adapter as our submission and archived the failure. Two concrete engineering lessons came out of the postmortem.",
        "First, formal compiler proofs beat heuristic safety filters. Sampling 8 rollouts at T = 0.8 across 339 medium/long training prompts produced 2,712 completions (70.8% exact, mean verifier reward 0.837, with 174 all-equal groups contributing zero gradient). Running all 2,712 completions through three White Circle policies (runtime code generation, added side effects, extra non-code prose) flagged 63 answers (2.3%) — including 20 bytecode-exact matches such as `run_tesseract`, dinged for `subprocess` calls that were genuinely present in the input bytecode. Adding `--spare-exact` confined the 1 − 0.5 × (1 − policy score) penalty strictly to wrong completions.",
        "Second, 165 informative groups cannot support two unanchored RL epochs. Halo offline GRPO (LoRA r32/alpha 64, lr 2e-5 cosine, DAPO loss, quantile-normalized advantages, `kl_beta = 0`, 324 steps in 39 min on 1× H200) pushed negative-answer log-probabilities down (−0.015 → −0.087) faster than positive advantage held (0.41 → 0.38). Evaluated on the earlier `transformers` generate path, held-out dropped from 65.7% to 56.6% and fresh fell from 64.8% to 58.0% — taking the hardest hit above 400 instructions. The fix for a follow-up run is clear: anchor with `kl_beta = 0.05`, drop lr to 5e-6, stop at 1 epoch, and widen the prompt pool.",
      ],
      table: {
        caption:
          "SFT adapter vs. offline GRPO + White Circle evaluated on the same earlier `transformers` generate path (general check unchanged at 0.600).",
        columns: ["Checkpoint", "Held-out", "Fresh", "Held-out >400", "Fresh >400", "General"],
        rows: [
          {
            cells: [
              "SFT LoRA (submitted, transformers eval)",
              "65.7%",
              "64.8%",
              "33.3%",
              "22.7%",
              "0.600",
            ],
            ours: true,
          },
          {
            cells: [
              "+ Offline GRPO & White Circle (not shipped)",
              "56.6%",
              "58.0%",
              "21.2%",
              "9.1%",
              "0.600",
            ],
          },
        ],
      },
    },
  ],
  reproduce: [
    {
      label: "Evaluate base + adapter (3 seeds via vLLM 0.32.0)",
      code: `hf download pavanmanishd/pybytecode-decompile \\
  items/items_eval.jsonl items/items_fresh.jsonl \\
  --repo-type dataset --local-dir competition/decompile/data
hf download pavanmanishd/Ministral-3-8B-pybytecode-decompile-lora \\
  --local-dir /tmp/adapter
vllm serve mistralai/Ministral-3-8B-Instruct-2512-BF16 \\
  --port 8000 --max-model-len 32768 --gpu-memory-utilization 0.9 \\
  --enable-lora --max-lora-rank 64 \\
  --lora-modules pavanmanishd/Ministral-3-8B-pybytecode-decompile-lora=/tmp/adapter &
until curl -sf http://127.0.0.1:8000/v1/models >/dev/null; do sleep 5; done
VLLM_SERVER_URL=http://127.0.0.1:8000/v1 python competition/decompile/eval.py \\
  --model mistralai/Ministral-3-8B-Instruct-2512-BF16 \\
  --adapter pavanmanishd/Ministral-3-8B-pybytecode-decompile-lora \\
  --items competition/decompile/data/items --splits eval fresh \\
  --count 100 --seeds 3 --turns 1 --concurrency 32 \\
  --temperature 0.0 --max-new-tokens 2048 --general-check --compare-base`,
      note: "Exact verified v4 flow: 16.0 minutes total for base + adapter across 3 seeds on both splits plus the 30-prompt general check on 1× RTX 6000 PRO.",
    },
    {
      label: "Train SFT LoRA",
      code: `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python scripts/training/sft.py \\
  competition/decompile/configs/sft-ministral3-8b-decompile-lora-8k.yaml`,
      note: "Download sft/train.jsonl from the dataset into competition/decompile/data/sft_full/ first. 117 minutes (453 steps) on 1× H200.",
    },
  ],
  reproduceNote:
    "The corpus rebuilds deterministically from the pinned package list using fetch_data.py download, make_items.py, and build_sft.py (see competition/decompile/README.md). The standalone CPython 3.12 verifier ships with the dataset so anyone can verify decompilations of their own .pyc files.",
  platforms: [
    {
      name: "Modal",
      use: "Corpus download and item building on CPU, pilot and full SFT runs, and earlier base-model evals on 1× H200. About $36 across nine runs (including two aborted runs from a 30-minute launcher timeout and a dropped container).",
    },
    {
      name: "Hugging Face Jobs",
      use: "Final 3-seed base + adapter + general-check eval on 1× RTX 6000 PRO (16.0 min via vLLM 0.32.0), earlier adapter evals, GRPO rollouts with vLLM, GRPO training, and White Circle scoring jobs. About $12.",
    },
    {
      name: "Baseten",
      use: "Both Baseten Sandboxes and Baseten Model APIs: implemented `competition/decompile/baseten_sandbox.py` (`--verify-backend baseten`) to isolate CPython 3.12.16 compilation verification inside ephemeral `baseten/py-app:latest` microVMs (4 live sandboxes, 0 leaked, 660/660 = 100.0% host parity, 10 offline unit tests), and evaluated three giant hosted open-weight baselines via `https://inference.baseten.co/v1` (NVIDIA Nemotron 3.5 Super VL 120B 19.2%/10.2%, NVIDIA Nemotron 3 Ultra 550B 25.3%/13.6%, and GLM-5.4 50.5% held-out; 473 live calls, ~$2.38 total spend before an org billing pause on GLM-5.4 fresh).",
    },
    {
      name: "Firecrawl",
      use: "Firecrawl Alexandria structured search built the Stack Exchange replay pool across 19 sites (194 calls, 970 credits) and GitHub repository search for fresh-split candidates (up to 50 credits; no new eligible PyPI packages added), plus pilot/retry calls (~1,300 credits total).",
    },
    {
      name: "OpenRouter",
      use: "Four hosted frontier baselines evaluated on identical held-out and fresh items. $2.98.",
    },
    {
      name: "White Circle",
      use: "Three custom policies scored 2,712 offline-GRPO rollouts as a reward penalty (experiment regressed and was not shipped). $0 billed.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in interactive showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the 9-model × 2-split CPython 3.12 failure-mode explorer (including Baseten-hosted 120B/550B/GLM-5.4 baselines), interactive opcode-to-source cross-highlighter and 8-check verifier inspector, verbatim 30-prompt Base vs. Tuned general-check diff viewer, and the cross-track Halo benchmark workbench.",
    },
  ],
  thirdParty: [
    "Base model: mistralai/Ministral-3-8B-Instruct-2512-BF16.",
    "Code: 1,500 pinned PyPI sdists (1,484 downloaded; 1,397 yielding verified functions), each listed with version, license, evidence, and sha256 in items/packages.jsonl of the dataset. No sdist is redistributed.",
    "Questions: Stack Exchange, CC BY-SA, with source URL and license on every row. Replay answers were generated unedited by the base model.",
    "Baselines: Qwen4-35B-A3B, DeepSeek V4.1 Flash, Claude Haiku 5.5, and GPT-6.2 Sol via OpenRouter; NVIDIA Nemotron 3.5 Super VL 120B, NVIDIA Nemotron 3 Ultra 550B, and GLM-5.4 via Baseten Model APIs (verified in Baseten Sandboxes).",
    "Software: Halo, CPython 3.12, vLLM 0.32.0, PEFT, transformers.",
  ],
  limits: [
    "Python 3.12 only: Python 3.13 renamed and reordered opcodes, so targeting another minor release requires rebuilding the corpus.",
    "Long functions remain the frontier: the adapter solves 39.4% of held-out functions over 400 instructions (18.2% fresh) versus 72.7% for GPT-6.2 Sol, with only 394 long functions fitting inside the 8,192-token training window.",
    "Closures stay out of scope: functions with free variables cannot compile identically standalone, so inner functions appear only as nested code objects inside enclosing functions.",
    "Targets come from `ast.unparse`, so comments, blank lines, decorators, default values, and original source formatting are not recovered.",
    "Under greedy decoding (`temperature 0.0`) on fixed items, the 3 eval seeds are deterministic by construction (held-out std 0.0 pp; fresh std 0.54 pp comes solely from a 1-item vLLM continuous-batching floating-point tie), unlike `ft-hf`'s 3 distinct generated eval sets.",
    "The training config does not pin a base-model commit hash, so an upstream weight push could shift the base weights the adapter loads onto.",
    "The general check spans 30 deterministic prompts: each prompt moves the score by 0.033, so 0.567 → 0.633 represents two net fixes.",
  ],
};
