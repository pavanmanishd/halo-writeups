import type { FtEntry } from "./types";

export const ftMistral: FtEntry = {
  slug: "ft-mistral",
  track: "post-training",
  plainWords: [
    "Python ships programs as bytecode, a low-level form the interpreter runs and people struggle to read. We taught Ministral-3-8B to turn a function's bytecode back into Python source that compiles to the same bytecode. The training is a LoRA: a small set of extra weights learned on top of the model while the original weights stay frozen.",
    "On packages it never saw in training, the base model gets 9.1% of functions exactly right on its first try; after training it gets 70.7% across three seeds. A program checks every answer by compiling it and comparing the full code object with the original, so no person and no model grades the score.",
  ],
  title: "Ministral-3-8B learns to decompile Python bytecode",
  summary:
    "A LoRA on Ministral-3-8B reads a CPython 3.12 bytecode listing and writes the function's source. Across three seeds under a tightened code-object verifier, exact first-try accuracy on unseen packages rises from 9.1% to 70.7%, on fresh post-snapshot packages from 5.7% to 65.5%, and on functions over 400 instructions from 0% to 39.4%.",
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
      "Held-out split, 33 functions per bucket, 3 seeds, greedy decoding via vLLM 0.32.0 (--max-model-len 32768), up to 2,048 new tokens, one attempt. The length is the number of bytecode instructions in the listing. The base model and three of the four hosted models solve no function over 400 instructions.",
    unit: "%",
    rows: [
      { label: "Short, under 100 instructions", base: 27.3, ours: 97.0 },
      { label: "Medium, 100 to 400", base: 0.0, ours: 75.8 },
      { label: "Long, over 400", base: 0.0, ours: 39.4 },
    ],
  },
  comparison: {
    title: "Every model on the same items",
    caption:
      "Exact on the first attempt over 99 held-out functions (33 per length bucket) and 88 fresh ones (33, 33 and 22, since the fresh split has only 22 long functions). The length columns are the held-out split. Ministral-3-8B base and +LoRA ran 3 seeds on vLLM 0.32.0 under the tightened verifier (which also checks co_argcount, co_posonlyargcount and co_kwonlyargcount); std is 0.000 on held-out and 0.0054 on fresh. On fresh, the adapter scores 93.9% / 68.7% / 18.2% by bucket (base 15.2% / 0.0% / 0.0%) and GPT-6.2 Sol 93.9% / 97.0% / 63.6%. The hosted models ran once through OpenRouter with the same prompt, items and decoding settings. A gold run of the reference answers through that path scores 100% on held-out and 98.9% on fresh, so a hosted model's fresh number can be one item low.",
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
      "The check is 30 fixed prompts over five areas, scored by exact match, substring, word lists or regular expressions, with no judge model. It ran on both the base model and the adapter via vLLM 0.32.0 (17/30 to 19/30, +6.7 pp). Two areas moved, code (3/7 to 4/7) and tool use (5/7 to 6/7), each up by one prompt. Instruction following (6/7) and knowledge (3/7) are unchanged, and neither model answers the two math prompts.",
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
    note: "Ten percent of the training rows are general questions answered by the base model itself, unedited, so the adapter keeps seeing the base model's own answers outside the task. Any question that overlaps a check prompt, by substring or by more than 0.8 token overlap, was removed from that pool, so the replay cannot teach the check.",
  },
  data: [
    {
      label: "Sources",
      value:
        "1,500 permissively licensed PyPI projects published before 2026-09-01, each pinned by version and the sha256 of its sdist (the source archive a package publishes). 1,484 downloaded.",
    },
    {
      label: "Functions",
      value:
        "87,020 functions from 1,397 packages pass the round-trip and deduplication filters described below",
    },
    {
      label: "Held-out",
      value:
        "3,087 of them, from the 51 packages whose name hashes into the lowest 5%. Training keeps the other 83,933.",
    },
    {
      label: "Fresh",
      value:
        "1,114 functions from 33 packages whose first release on PyPI came after the snapshot date",
    },
    {
      label: "Training file",
      value:
        "37,182 rows: 33,464 function pairs up to 8,192 tokens and 3,718 replay rows. The pairs total 54.8M tokens, median 1,230, 90th percentile 3,269.",
    },
    {
      label: "Replay rows",
      value:
        "Drawn from 3,848 Stack Exchange questions with accepted answers, over 66 tags on 19 sites",
    },
    { label: "Licences", value: "725 MIT, 464 Apache-2.0, 276 BSD-3-Clause, 35 BSD-2-Clause" },
  ],
  example: {
    title: "One item",
    inputLabel: "The listing the model reads: 38 instructions, short bucket",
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
    outputLabel: "An answer the verifier accepts",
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
    "Halo SFT on one H200: 453 optimizer steps, one epoch, 117 minutes. Training loss ended at 0.137. Loss on a 1% slice held back from the training file went 0.109, 0.104 and 0.103 at steps 150, 300 and 453.",
    "LoRA r64, alpha 128, no dropout, on q, k, v and o of attention and on the gate, up and down projections of every MLP in the language tower. The vision tower gets no adapter.",
    "Learning rate 1e-4, cosine schedule, 32 warm-up steps, gradient clipping at 1.0, seed 42. Batch 2 with 8 accumulation steps, so 16 sequences per step, each packed up to 8,192 tokens. The loss covers the assistant reply only.",
    "A pilot came first at 4,096 tokens: 5,621 rows (5,059 pairs and 562 replay rows), 129 steps in 17 minutes. It reached 45.8% on held-out but 0% on long functions, because all 698 long functions in the corpus were over 4,096 tokens and had been dropped. Its replay pool was 38 prompts cycled, and the general check fell from 0.533 to 0.500. The full run doubled the context, which kept 394 of the long functions, and replaced the replay pool with 3,848 real questions.",
    "Short functions were capped at 20,000 rows on purpose. The pilot already solved 93.8% of them, so the token budget went to the medium and long buckets, where the score was missing.",
  ],
  results: [
    "Held-out and fresh scores stay close across all three seeds: 70.7% (std 0.000, 70/99 on every seed) and 65.5% (std 0.0054; 58, 58 and 57 of 88). Fresh packages did not exist when the corpus was frozen, so the gain is not memorised package code.",
    "The adapter is ahead of every hosted model tested except GPT-6.2 Sol, including a 35B mixture-of-experts. Almost all of the gap to GPT-6.2 Sol is in the long bucket: 39.4% against 72.7% on held-out.",
    "When the adapter misses, the reply is still a well-formed function with the wrong bytecode. Across the three seeds, the 87 held-out misses (29 per seed) are 68 instruction-stream mismatches and 19 parse errors, with zero argument-count mismatches; the 91 fresh misses are 58 instruction mismatches, 30 parse errors and 3 argument-count mismatches (one item caught across all three seeds by the tightened signature check).",
    "The hosted models mostly fail before any comparison: the reply holds no function with the target's name. That is 70 of Qwen4-35B-A3B's 81 held-out misses, 69 of DeepSeek V4.1 Flash's 75 and 29 of Claude Haiku 5.5's 65. GPT-6.2 Sol never fails that way; its 12 misses are 6 wrong instruction streams, 4 parse errors and 2 wrong exception tables.",
    "The last published model for this task, BlazingCustoms/pybytecode-v3-1.5b from August 2026, reported 84% overall and 0% above 400 instructions, also on Python 3.12. That is why every number here is split by length and the eval always samples the long bucket.",
  ],
  extraSections: [
    {
      title: "The task",
      paragraphs: [
        "Decompiling is reading a program you only have in compiled form: a .pyc from a vendor, a frozen app, a malware sample, a cache whose source is gone. CPython's bytecode changes with every minor release and the existing decompilers lag behind it, so recent bytecode is often the hardest to read back.",
        "The model sees one function's disassembly, normalised so it carries nothing a decompiler could not know. Byte offsets become instruction indices, jump targets become 'to N', set constants are sorted by their printed form, and line and column data are removed. A header gives the qualified name, the argument counts, the flags, the local, cell and free variables, the global names and the constant pool. Nested code objects, such as comprehensions and inner functions, follow as their own indented 'code:' blocks.",
        "The system prompt explains that format and asks for one Python code block holding exactly one top-level function definition and nothing else.",
      ],
    },
    {
      title: "How an answer is graded",
      paragraphs: [
        "The verifier calls compile() on the reply, with a 10-second deadline and a 256 KiB size cap, finds the code object with the target's name, and compares it with the original, recursively through every nested code object. Nothing is ever executed.",
        "To count as exact, the two code objects must match on all of these: the instruction stream as (opcode, resolved argument) pairs, the argument counts (co_argcount, co_posonlyargcount and co_kwonlyargcount), the constant pool in order, the exception table, the global names, the local, cell and free variable names, and five semantic flags. Line numbers, column positions, the qualified name and the nested flag are ignored, because a decompiler cannot recover them.",
        "So exact means bytecode-identical, not text-identical. Different sources that compile to the same code object all pass: in the example above, 'if not chunk: continue' and an 'if chunk:' block around the append produce the same instructions. Default argument values live in the enclosing code object, not the function's, so the listing does not show them and the grader does not check them.",
        "A failed reply gets a one-line reason, such as 'instruction 23: expected POP_JUMP_IF_TRUE to 25, got POP_JUMP_IF_FALSE to 24'. The eval can feed that back for a repair turn, but every score on this page is the first attempt. In the base model's kill test, two repair turns moved held-out from 10.4% to 14.6%.",
      ],
    },
    {
      title: "How the corpus was built",
      paragraphs: [
        "Every .py file in every package is compiled with Python 3.12. For each function, the target source is ast.unparse of its definition with the decorators removed. The function is kept only if that target, compiled on its own, gives a code object identical to the one inside the module. Functions that cannot round-trip are dropped, not repaired. The table counts every drop reason in the corpus run.",
        "Items are then deduplicated across the whole corpus on a sha256 of the normalised code object, and each package contributes at most 120 items. The held-out split is whole packages, chosen by the first four bytes of the sha256 of the package name, so no package has functions on both sides. The build checks package overlap between train and held-out, and between train and fresh. Both are zero.",
        "Length buckets count instructions: under 100, 100 to 400, over 400. The corpus is mostly short: 72,713 short, 13,609 medium and 698 long items, with a median of 39 instructions and a maximum of 1,463.",
      ],
      table: {
        caption:
          "Functions dropped while building the corpus, by reason. A function that fails several checks is counted once, at the first.",
        columns: ["Reason", "Dropped", "What it means"],
        rows: [
          {
            cells: [
              "short",
              "521,482",
              "Under 12 instructions: getters, one-line wrappers and stubs",
            ],
          },
          {
            cells: [
              "freevars",
              "134,824",
              "Closures. Pulled out to the top level, the function loses the variables it closed over, including the __class__ cell that zero-argument super() needs",
            ],
          },
          {
            cells: [
              "instructions",
              "56,704",
              "The unparsed source compiles to a different instruction stream, for example statements split over several lines where CPython emits NOPs, or name-mangled attributes that only mangle inside a class",
            ],
          },
          { cells: ["duplicate", "4,402", "Same normalised bytecode as an item already kept"] },
          { cells: ["syntax", "2,383", "The unparsed function does not compile on its own"] },
          { cells: ["module syntax", "1,692", "The file itself does not compile under 3.12"] },
          { cells: ["module too large", "641", "The file is over the 256 KiB compile cap"] },
          { cells: ["long", "513", "Over 1,500 instructions"] },
          {
            cells: [
              "other",
              "609",
              "Code objects the walk could not pair with a definition, cell, constant or variable-name mismatches, files too deeply nested or unreadable",
            ],
          },
        ],
      },
    },
    {
      title: "How the eval was run",
      paragraphs: [
        "Items are picked by sorting each split on the bytecode hash and stepping evenly through each bucket, 33 per bucket, so the sample is fixed and does not depend on a random seed. Fresh has only 22 long functions, so it has 88 items.",
        "Both the base model and the LoRA adapter ran in the same job on one RTX PRO 6000 through vLLM 0.32.0 (--max-model-len 32768 --enable-lora --max-lora-rank 64), greedy decoding, up to 2,048 new tokens, concurrency 32, across 3 seeds (0, 1, 2). The full 3-seed base + adapter run plus the 30-prompt general check completed in 16.0 minutes (961.3 s total; 1.23 to 1.46 minutes per seed on the adapter).",
        "Held-out exact accuracy is identical across all three seeds (70/99 every seed, std 0.000) and fresh varies by at most one item from vLLM continuous-batching floating-point non-associativity (58, 58 and 57 of 88, std 0.0054). The tightened verifier also checks co_argcount, co_posonlyargcount and co_kwonlyargcount.",
      ],
    },
    {
      title: "An RL round that did not ship",
      paragraphs: [
        "After SFT we tried one round of offline GRPO with a policy reward from White Circle. It made the model worse, and the SFT adapter is the submission. What happened is worth recording.",
        "The SFT adapter, served by vLLM 0.32.0, sampled 8 answers at temperature 0.8 for 339 training functions, 292 medium and 47 long. Each answer got the verifier reward: 1 if exact, otherwise half its opcode similarity (difflib's ratio over the opcode names), 0 if it did not compile. 1,921 of the 2,712 answers were exact (70.8%), the mean reward was 0.837, 42 prompts had no exact answer, and 174 groups had all answers equal, which GRPO cannot learn from.",
        "White Circle scored every answer against three policies written for this task: building code at run time (exec, marshal, types.CodeType) instead of writing source; adding file, network or process access the listing does not show; and anything besides the function, such as prose or alternative versions. A flagged answer kept 1 - 0.5 x (1 - policy score) of its reward.",
        "White Circle flagged 63 answers, 2.3%. 20 of them were exact, which means they compile to the original's bytecode and cannot have added anything. One was run_tesseract, flagged for adding subprocess calls the original makes itself. We exempted exact answers from the penalty, because the compiler's proof outranks the policy judgment. The other flags landed on wrong answers, where the penalty is the intended signal.",
        "Training was Halo offline GRPO from the merged SFT model: LoRA r32 and alpha 64, two epochs, learning rate 2e-5 cosine, DAPO loss, quantile-normalised advantages, no KL term, 324 steps in 39 minutes on one H200, over the 165 groups that were not tied. Evaluated on the earlier transformers generate path, held-out exact fell from 65.7% to 56.6% and fresh from 64.8% to 58.0%. The long bucket lost most: 33.3% to 21.2% on held-out and 22.7% to 9.1% on fresh. The general check stayed at 0.600.",
        "The training curves show the drift Halo's docs warn about. The log-probability of negative answers fell from -0.015 to -0.087 while the positive-advantage objective fell from 0.41 to 0.38: the model learned to avoid bad answers faster than it learned good ones. With 165 informative groups, two epochs at that learning rate overfit them. The next attempt would add a KL anchor at 0.05, cut the learning rate to 5e-6, run one epoch and sample more prompts.",
      ],
    },
  ],
  reproduce: [
    {
      label: "Evaluate (3 seeds via vLLM)",
      code: `hf download pavanmanishd/pybytecode-decompile --repo-type dataset \\
  --include 'items/items_eval.jsonl' 'items/items_fresh.jsonl' \\
  --local-dir competition/decompile/data
vllm serve mistralai/Ministral-3-8B-Instruct-2512-BF16 \\
  --enable-lora --max-lora-rank 64 \\
  --lora-modules decompile=pavanmanishd/Ministral-3-8B-pybytecode-decompile-lora \\
  --tokenizer-mode mistral --config-format mistral --load-format mistral \\
  --max-model-len 32768 --port 8000 &
VLLM_SERVER_URL=http://127.0.0.1:8000/v1 python competition/decompile/eval.py \\
  --backend openai \\
  --model mistralai/Ministral-3-8B-Instruct-2512-BF16 \\
  --adapter decompile \\
  --items competition/decompile/data/items --splits eval fresh \\
  --count 100 --seeds 3 --turns 1 --concurrency 32 \\
  --temperature 0.0 --max-new-tokens 2048 --general-check --compare-base`,
      note: "16.0 minutes total for base + adapter across 3 seeds on both splits plus the 30-prompt general check on one RTX PRO 6000.",
    },
    {
      label: "Train",
      code: `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python scripts/training/sft.py \\
  competition/decompile/configs/sft-ministral3-8b-decompile-lora-8k.yaml`,
      note: "Download sft/train.jsonl from the dataset into competition/decompile/data/sft_full/ first. About two hours on one H200.",
    },
  ],
  reproduceNote:
    "The corpus rebuilds from the pinned list with fetch_data.py download, make_items.py and build_sft.py; the README in competition/decompile/ has the commands. The same verifier ships with the dataset, so anyone can check a decompilation of their own .pyc files.",
  platforms: [
    {
      name: "Modal",
      use: "Corpus download and item building on CPU, the pilot and the full SFT run, and the earlier base-model evals on one H200. About $36 over nine runs, two of which were lost: one to a 30-minute launcher limit and one to a dropped connection.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Final 3-seed base + adapter + general-check eval on one RTX PRO 6000 (16.0 min via vLLM 0.32.0), earlier adapter evals, GRPO rollouts with vLLM, GRPO training and White Circle scoring jobs. About $12.",
    },
    {
      name: "Firecrawl",
      use: "The Stack Exchange replay pool, 194 calls, and a GitHub search for fresh-split candidates which turned up no new eligible PyPI package. About 1,300 credits.",
    },
    { name: "OpenRouter", use: "The four hosted baselines on the eval items. $2.98." },
    { name: "White Circle", use: "Three policies, and 2,712 GRPO answers scored. $0 billed." },
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  thirdParty: [
    "Base model: mistralai/Ministral-3-8B-Instruct-2512-BF16.",
    "Code: 1,500 PyPI sdists, each listed with version, licence, evidence and sha256 in items/packages.jsonl of the dataset. The stdlib portion is credited to CPython under PSF-2.0. No sdist is redistributed.",
    "Questions: Stack Exchange, CC BY-SA, with URL and licence on every row. The answers in the replay rows were written by the base model.",
    "Baselines: Qwen4-35B-A3B, DeepSeek V4.1 Flash, Claude Haiku 5.5 and GPT-6.2 Sol through OpenRouter.",
    "Software: Halo, CPython 3.12, vLLM 0.32.0, PEFT, transformers.",
  ],
  limits: [
    "Python 3.12 only. 3.13 renamed and reshuffled opcodes; a new version needs a new corpus.",
    "Long functions stay hard: the adapter gets 39.4% of held-out functions over 400 instructions (18.2% on fresh) exactly right, against 72.7% for GPT-6.2 Sol. Only 394 long functions fit in the training file.",
    "Closures are not covered. Functions with free variables were dropped because they cannot be checked on their own, so the model has seen inner functions only as nested code objects inside a larger function.",
    "The target is ast.unparse output, so comments, blank lines, decorators, default values and the original formatting are not recovered.",
    "The training config does not pin a revision of the base model, so a later push to that repository could change the weights the adapter loads on.",
    "The general check is 30 prompts. One prompt moves it by 0.033, so the rise from 0.567 to 0.633 is two prompts.",
  ],
};
