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
    "CPython compiles every Python function into bytecode (.pyc) before executing it. This LoRA adapter translates that bytecode back into readable Python source, and CPython's own compiler grades every reply: an answer counts only if it compiles to the exact same code object as the original. No candidate code runs, and no judge model sits in the loop.",
  ],
  title: "Ministral-3-8B decompiles CPython 3.12 bytecode to verified source (9.1% → 70.7%)",
  summary:
    "A LoRA on Ministral-3-8B translates normalized CPython 3.12 bytecode into Python source checked directly by CPython's compiler: no candidate code runs, and no judge model grades it. Across three greedy seeds, first-try exact accuracy rises from 9.1% to 70.7% on unseen packages, 5.7% to 65.5% on packages released after the corpus snapshot, and 0% to 39.4% on functions over 400 instructions, outperforming Qwen4-35B-A3B (18.2%), DeepSeek V4.1 Flash (24.2%), and Claude Haiku 5.5 (34.3%) while gaining +6.7 pp on general checks.",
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
      "Held-out split: 33 functions per length bucket, greedy decoding (temperature 0.0, 2,048 max new tokens, 1 attempt, 3 seeds on vLLM 0.32.0). Length counts total bytecode instructions across the function and its nested code objects (labeled dis_lines in the manifest). Neither the base model nor three of the four hosted baselines solves a single function over 400 instructions.",
    unit: "%",
    rows: [
      { label: "Short (<100 instructions)", base: 27.3, ours: 97.0 },
      { label: "Medium (100–400)", base: 0.0, ours: 75.8 },
      { label: "Long (>400)", base: 0.0, ours: 39.4 },
    ],
  },
  comparison: {
    title: "8B LoRA vs. hosted frontier models (identical items, exact@1)",
    caption:
      "First-attempt exact match on 99 held-out functions (33 per bucket) and 88 fresh post-snapshot functions (33 short, 33 medium, 22 long). Short, Medium, and Long columns show held-out accuracy; on fresh, the adapter scores 93.9% / 68.7% / 18.2% (base 15.2% / 0.0% / 0.0%; GPT-6.2 Sol 93.9% / 97.0% / 63.6%). Ministral-3-8B base and LoRA ran 3 greedy seeds on vLLM 0.32.0 (held-out std 0.0 pp; fresh std 0.54 pp). Hosted baselines ran once via OpenRouter under identical prompts and decoding; because their replies were verified locally on macOS rather than the Linux build container, 1 of 88 fresh reference targets differed at the CPython 3.12 patch level (gold parity 100% held-out, 98.9% fresh).",
    columns: ["Model", "Held-out", "Fresh", "Short", "Medium", "Long"],
    rows: [
      { cells: ["Ministral-3-8B, base", "9.1%", "5.7%", "27.3%", "0.0%", "0.0%"] },
      {
        cells: ["Ministral-3-8B + this LoRA", "70.7%", "65.5%", "97.0%", "75.8%", "39.4%"],
        ours: true,
      },
      { cells: ["Qwen4-35B-A3B", "18.2%", "25.0%", "48.5%", "6.1%", "0.0%"] },
      { cells: ["DeepSeek V4.1 Flash", "24.2%", "26.1%", "69.7%", "3.0%", "0.0%"] },
      { cells: ["Claude Haiku 5.5", "34.3%", "37.5%", "72.7%", "30.3%", "0.0%"] },
      { cells: ["GPT-6.2 Sol", "87.9%", "87.5%", "97.0%", "93.9%", "72.7%"] },
    ],
  },
  generalCheck: {
    title: "General capability",
    caption:
      "30 fixed prompts across five areas, scored deterministically by exact match, substring, word count, or regex (no judge model) via vLLM 0.32.0. Overall score rises from 17/30 (0.567) to 19/30 (0.633, +6.7 pp): code (3/7 → 4/7, fixing float-compare) and tool use (5/7 → 6/7, fixing tool-ok) each gain one prompt, while instruction following (6/7) and knowledge (3/7) stay flat. Both base and adapter compute the two math prompts accurately in prose (17 × 23 = 391 and 2^10 = 1,024) but score 0/2 under the bare-number exact string matcher.",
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
    note: "Ten percent of training rows are general questions answered unedited by the base model itself, keeping its voice intact outside bytecode. Any question overlapping a check prompt by substring or >0.8 token overlap was filtered out of the replay pool so replay cannot teach the check.",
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
    title: "Worked example: bytecode in, compiler-verified Python out",
    inputLabel: "Normalized CPython 3.12 listing (Meter.window: 38 instructions, short bucket)",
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
      "Compiler-verified Python source (all 8 CPython 3.12 code-object checks pass; 'if chunk: out.append(...)' also compiles identically)",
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
    "Halo SFT on 1× H200: 453 optimizer steps, 1 epoch, 117 minutes. Final training loss 0.137; 1% held-back validation loss fell 0.109 → 0.104 → 0.103 at steps 150, 300, and 453.",
    "LoRA r64, alpha 128, zero dropout on q, k, v, and o attention projections plus gate, up, and down MLP projections across the language tower (vision tower frozen with no adapter).",
    "Learning rate 1e-4 cosine, 32 warm-up steps, gradient clipping 1.0, seed 42, batch 2 × 8 gradient accumulation = 16 packed sequences per step up to 8,192 tokens. Loss covers assistant tokens only.",
    "Pilot lessons (4,096-token context, 5,621 rows, 129 steps, 17 min): reached 45.8% held-out but 0% on >400-instruction functions because every long function exceeded 4,096 tokens and was dropped. Cycling 38 hand-written replay prompts also dipped the general check (0.533 → 0.500).",
    "Full-run fixes: doubled context to 8,192 tokens (retaining 394 of 698 long functions) and replaced the 38 cycled prompts with 3,848 distinct Stack Exchange questions (3,718 base-answered rows), lifting the general check to +6.7 pp.",
    "Short functions were capped at 20,000 rows intentionally: the pilot already solved 93.8% of short items, freeing token budget for medium and long functions.",
  ],
  results: [
    "Held-out and fresh accuracy stay tight across three seeds: 70.7% held-out (70/99 on every seed, std 0.0 pp) and 65.5% fresh (58, 58, and 57 of 88, std 0.54 pp). Fresh packages did not exist before the corpus snapshot, ruling out memorized package code.",
    "The 8B LoRA outperforms every hosted baseline tested except GPT-6.2 Sol, beating Qwen4-35B-A3B (18.2%), DeepSeek V4.1 Flash (24.2%), and Claude Haiku 5.5 (34.3%). Almost all of the remaining gap to GPT-6.2 Sol lies in >400-instruction functions (39.4% vs. 72.7% held-out).",
    "Failure profile: unlike mid-tier hosted models, the adapter always emits a target-named function. Across 3 seeds, its 87 held-out misses are 68 instruction-stream mismatches, 19 syntax errors, and 0 signature errors; its 91 fresh misses are 58 instruction mismatches, 30 syntax errors, and 3 signature mismatches (the same item caught on all 3 seeds).",
    "By contrast, Qwen4-35B-A3B (70/81 held-out misses), DeepSeek V4.1 Flash (69/75), and Claude Haiku 5.5 (29/65) mostly fail before bytecode comparison by omitting the target function name. GPT-6.2 Sol never fails that way: its 12 held-out misses are 6 instruction mismatches, 4 syntax errors, and 2 exception-table mismatches.",
    "Prior public work on CPython 3.12 bytecode (BlazingCustoms/pybytecode-v3-1.5b, Aug 2026) reported 84% overall but 0% above 400 instructions, which is why every split here is length-stratified and explicitly evaluates the >400 bucket.",
  ],
  extraSections: [
    {
      title: "The task",
      paragraphs: [
        "Decompiling recovers readable Python when only compiled bytecode survives: a vendor .pyc, a frozen executable, a malware artifact, or a cache whose source is missing. CPython changes opcodes across minor releases and hand-written decompilers lag behind, making current 3.12 bytecode difficult to recover cleanly.",
        "The model reads one function's normalized disassembly containing only information a decompiler can observe: byte offsets become instruction indices, jump targets become 'to N', frozensets are sorted by printed form, and source line/column tables are stripped. A header lists qualname, argument counts, semantic flags, locals, cell/free variables, globals, and constants; nested code objects (comprehensions and inner functions) follow as indented 'code:' blocks.",
        "The system prompt defines this format and requests one Python code block holding exactly one top-level function definition and nothing else.",
      ],
    },
    {
      title: "How an answer is graded",
      paragraphs: [
        "The verifier runs CPython compile() on the candidate with a 10-second timeout and 256 KiB size cap, locates the target function by name, and recursively compares its code object against the original across all nested code objects. Candidate code is never executed.",
        "An exact match requires equality across eight code-object properties: the normalized (opcode, resolved argument) instruction stream, argument counts (co_argcount, co_posonlyargcount, co_kwonlyargcount), ordered co_consts, co_exceptiontable, co_names, co_varnames, co_cellvars/co_freevars, and five semantic co_flags (generator, coroutine, async_generator, varargs, varkw). Line numbers, column offsets, qualname, and the nested flag are excluded because a decompiler cannot recover them.",
        "Exact therefore means bytecode-identical, not text-identical. Distinct source forms that compile to the same CPython 3.12 code object all pass: in Meter.window above, both 'if not chunk: continue' and an 'if chunk:' block around out.append(...) compile to the exact same 38 instructions. Default argument values live in the enclosing code object rather than the function's own code object, so the listing omits them and the verifier does not test them.",
        "Failed replies receive a one-line compiler diagnostic such as 'instr 9: expected LOAD_CONST 1, got CALL 1'. Multi-turn repair is supported (in the base kill test, two repair turns moved held-out from 10.4% to 14.6%), while every headline number on this page is strict first-attempt exact@1.",
      ],
    },
    {
      title: "How the corpus was built",
      paragraphs: [
        "Every .py file in each downloaded sdist is compiled under CPython 3.12. Each function's target source is ast.unparse of its definition with decorators stripped, retained only if compiling that standalone source reproduces a code object identical to the module's original. Non-round-tripping functions are dropped rather than patched.",
        "Surviving functions are deduplicated globally by the sha256 of their normalized code object, capped at 120 items per package. Held-out splits hold out whole packages whose name hash falls in the bottom 5%; automated checks confirm zero package overlap between train and held-out and between train and fresh.",
        "Length buckets count total instructions (labeled dis_lines in the manifest): <100, 100–400, and >400. The filtered corpus holds 72,713 short, 13,609 medium, and 698 long functions (median 39 instructions, max 1,463).",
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
              "Closures: pulled to top level, the function loses closed-over variables including __class__ for zero-arg super()",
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
        "Evaluation samples are selected deterministically by sorting each split by bytecode hash and striding evenly across each bucket (33 per bucket, 99 held-out; fresh has 22 long items, giving 88 total).",
        "Base and LoRA ran back-to-back in the same job on 1× RTX 6000 PRO via vLLM 0.32.0 (--max-model-len 32768 --enable-lora --max-lora-rank 64), greedy decoding (temperature 0.0), 2,048 max new tokens, concurrency 32, across seeds 0, 1, and 2. Both models across all 3 seeds plus the 30-prompt general check completed in 16.0 minutes (961.3 s total; 1.23–1.46 min/seed).",
        "Held-out exact accuracy is identical across all three seeds (70/99 every seed, std 0.0 pp), while fresh varies by at most one item from vLLM continuous-batching floating-point tie-breaking (58, 58, and 57 of 88, std 0.54 pp).",
      ],
    },
    {
      title: "Why our offline GRPO + White Circle round did not ship",
      paragraphs: [
        "After SFT we ran one round of Halo offline GRPO with White Circle policy rewards. It regressed accuracy relative to the SFT checkpoint, so the SFT adapter remains our submission. Two concrete lessons from that experiment are worth documenting.",
        "First, formal compiler proofs outrank heuristic safety filters. Sampling 8 rollouts at T = 0.8 on 339 medium/long training prompts produced 2,712 completions (70.8% exact, mean verifier reward 0.837, with 174 all-equal groups carrying zero gradient). Scoring all 2,712 rollouts against three White Circle policies (runtime code generation, added side effects, extra non-code prose) flagged 63 answers (2.3%) — including 20 bytecode-exact matches such as run_tesseract, flagged for subprocess calls present in the original bytecode. Exempting exact matches (--spare-exact) kept the 1 − 0.5 × (1 − policy score) penalty strictly on wrong completions.",
        "Second, 165 informative groups were too small for two epochs without a KL anchor. Running Halo offline GRPO (LoRA r32/alpha 64, lr 2e-5 cosine, DAPO loss, quantile-normalized advantages, kl_beta = 0, 324 steps in 39 min on 1× H200) drove negative-answer log-prob down (−0.015 → −0.087) faster than positive advantage held (0.41 → 0.38). On the earlier transformers evaluation path, held-out dropped 65.7% → 56.6% and fresh dropped 64.8% → 58.0% (worst in >400-instruction functions). A follow-up run would add kl_beta = 0.05, lower lr to 5e-6, train 1 epoch, and expand the prompt pool.",
      ],
      table: {
        caption:
          "SFT adapter vs. offline GRPO + White Circle evaluated on the same earlier transformers generate path (general check unchanged at 0.600).",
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
      name: "Firecrawl",
      use: "Stack Exchange replay pool (194 calls, 970 credits) and GitHub repository search for fresh-split candidates (up to 50 credits; no new eligible PyPI packages added), plus pilot/retry calls (~1,300 credits total).",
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
      use: "Built and published this public no-sign-in interactive showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the 6-model × 2-split CPython 3.12 failure-mode explorer, interactive opcode-to-source cross-highlighter and 8-check verifier inspector, verbatim 30-prompt Base vs. Tuned general-check diff viewer, and the cross-track Halo benchmark workbench.",
    },
  ],
  thirdParty: [
    "Base model: mistralai/Ministral-3-8B-Instruct-2512-BF16.",
    "Code: 1,500 pinned PyPI sdists (1,484 downloaded; 1,397 yielding verified functions), each listed with version, license, evidence, and sha256 in items/packages.jsonl of the dataset. No sdist is redistributed.",
    "Questions: Stack Exchange, CC BY-SA, with source URL and license on every row. Replay answers were generated unedited by the base model.",
    "Baselines: Qwen4-35B-A3B, DeepSeek V4.1 Flash, Claude Haiku 5.5, and GPT-6.2 Sol via OpenRouter.",
    "Software: Halo, CPython 3.12, vLLM 0.32.0, PEFT, transformers.",
  ],
  limits: [
    "Python 3.12 only: Python 3.13 renamed and reordered opcodes, so targeting another minor release requires rebuilding the corpus.",
    "Long functions remain challenging: the adapter solves 39.4% of held-out functions over 400 instructions (18.2% fresh) vs. 72.7% for GPT-6.2 Sol, with only 394 long functions fitting inside the 8,192-token training window.",
    "Closures are excluded: functions with free variables cannot compile identically standalone, so inner functions appear only as nested code objects inside enclosing functions.",
    "Targets come from ast.unparse, so comments, blank lines, decorators, default values, and original source formatting are not recovered.",
    "Under greedy decoding (temperature 0.0) on fixed items, the 3 eval seeds are deterministic by construction (held-out std 0.0 pp; fresh std 0.54 pp comes solely from a 1-item vLLM continuous-batching floating-point tie), unlike ft-hf's 3 distinct generated eval sets.",
    "The training config does not pin a base-model commit hash, so an upstream weight push could alter the base weights the adapter loads onto.",
    "The general check uses 30 deterministic prompts: each prompt moves the score by 0.033, so 0.567 → 0.633 reflects two net improvements.",
  ],
};
