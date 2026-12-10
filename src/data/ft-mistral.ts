import type { FtEntry } from "./types";

export const ftMistral: FtEntry = {
  slug: "ft-mistral",
  track: "post-training",
  plainWords: [
    "Python ships programs as bytecode, a low-level form the interpreter runs and people struggle to read. We taught Ministral-3-8B to turn a function's bytecode back into the Python source that produced it. The training is a LoRA: a small set of extra weights learned on top of the model while the original weights stay frozen.",
    "On packages it never saw in training, the base model got 9.1% of functions exactly right on its first try; after training it gets 65.7%. A program checks every answer by compiling it and comparing its bytecode with the original, so no person grades the score.",
  ],
  title: "Ministral-3-8B learns to decompile Python bytecode",
  summary:
    "A LoRA on Ministral-3-8B reads a CPython 3.12 bytecode listing and writes the function's source. On packages it never saw, the share of functions it gets exactly right on the first try goes from 9.1% to 65.7%.",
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
    metric: "Exact functions, held-out packages",
    before: "9.1%",
    after: "65.7%",
    beforeValue: 9.1,
    afterValue: 65.7,
  },
  secondary: [
    { label: "Fresh packages, released after the snapshot", base: "5.7%", ours: "64.8%" },
    { label: "General check, 30 prompts", base: "0.533", ours: "0.600" },
  ],
  buckets: {
    title: "Exact functions by listing length",
    caption:
      "Held-out split, greedy decoding, 2,048 new tokens, a third of the items from each bucket. The base model and three of the four hosted models solve no long function at all.",
    unit: "%",
    rows: [
      { label: "Short, under 100 lines", base: 24.2, ours: 97.0 },
      { label: "Medium, 100 to 400", base: 3.0, ours: 66.7 },
      { label: "Long, over 400", base: 0.0, ours: 33.3 },
    ],
  },
  comparison: {
    title: "Every model on the same items",
    caption:
      "Exact on the first attempt, over 99 held-out functions (33 from each length bucket) and 88 fresh ones. The length columns are the held-out split. On fresh, the adapter scores 87.9% / 69.7% / 22.7% by bucket. The four hosted models ran through OpenRouter on the same items and the same verifier; a gold run there scores 100% on held-out and 98.9% on fresh, so a hosted model's fresh number can be one item low.",
    columns: ["Model", "Held-out", "Fresh", "Short", "Medium", "Long"],
    rows: [
      { cells: ["Ministral-3-8B, base", "9.1%", "5.7%", "24.2%", "3.0%", "0.0%"] },
      {
        cells: ["Ministral-3-8B + this LoRA", "65.7%", "64.8%", "97.0%", "66.7%", "33.3%"],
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
      "The check is 30 prompts over code, knowledge, math, instruction following and tool use, run before and after training.",
    before: 0.533,
    after: 0.6,
    items: ["Code", "Knowledge", "Math", "Instruction following", "Tool use"],
    note: "Ten percent of the training rows are general questions answered by the base model, unedited. Questions that overlap the check's prompts are removed, so the replay pool cannot teach the check.",
  },
  data: [
    { label: "Train", value: "87,020 functions from 1,397 packages" },
    {
      label: "Held-out",
      value: "3,087 functions from the 5% of packages picked by a hash of the name",
    },
    { label: "Fresh", value: "1,114 functions from 33 packages first released after the snapshot" },
    { label: "Training set", value: "37,182 rows at up to 8,192 tokens, median 1,230 tokens" },
    {
      label: "Replay rows",
      value: "3,718 rows drawn from 3,848 Stack Exchange questions with accepted answers",
    },
    {
      label: "Sources",
      value:
        "1,500 PyPI projects, each pinned by version and the sha256 of its sdist, the source archive a package publishes",
    },
    { label: "Licences", value: "725 MIT, 464 Apache-2.0, 276 BSD-3-Clause, 35 BSD-2-Clause" },
  ],
  example: {
    title: "One item",
    inputLabel: "Prompt",
    input: `code: Cls.scaled
args: 2 positional, 0 posonly, 0 kwonly
vars: self, factor
   0 RESUME 0
   1 LOAD_FAST self
   2 LOAD_ATTR value
   3 LOAD_FAST factor
   4 BINARY_OP *
   5 RETURN_VALUE`,
    outputLabel: "Answer",
    output: `def scaled(self, factor):
    return self.value * factor`,
  },
  method: [
    "Halo SFT, LoRA r64 / alpha 128 on every attention and MLP projection of the language tower, learning rate 1e-4 with a cosine schedule, one epoch, packing, loss on the completion only, seed 42.",
    "453 steps on one H200 in 117 minutes. Eval loss went 0.109, 0.104, 0.103 at steps 150, 300 and 453.",
    "A pilot came first: 5,059 rows at 4,096 tokens, 129 steps. It reached 45.8% on held-out but 0% on long functions, because every long function was over 4,096 tokens and had been dropped. The full run raised the context to 8,192 and trained long functions for the first time.",
  ],
  results: [
    "Held-out and fresh scores are close, 65.7% and 64.8%, so the gain is not memorised package code.",
    "The adapter is ahead of every model tested except GPT-6.2 Sol, including a 35B mixture-of-experts. The gap to the frontier model sits almost entirely in long functions.",
    "When the adapter misses, the reply is usually valid Python with the wrong bytecode: of the 34 held-out misses, 28 compile but differ and 6 do not parse.",
  ],
  extraSections: [
    {
      title: "The task",
      paragraphs: [
        "Decompiling is reading a program you only have in compiled form: a .pyc from a vendor, a frozen app, a malware sample, a cache whose source is gone. Python's bytecode changes with each release and the existing decompilers lag behind it, so recent bytecode is often the hardest to read back.",
        "The answer can be checked by a program nobody here wrote. The model sees one function's bytecode, normalised so it carries no line numbers or byte offsets: instruction indices, jump targets as indices, sorted set constants, and nested code objects as indented blocks. It answers with Python source.",
        "A reply counts only if CPython compiles it to a code object identical to the original's. No model labels the data and no model grades the eval. Every score on this page is exact match on the first attempt.",
        "Every function in a corpus package was compiled with Python 3.12 and kept only if ast.unparse of its source recompiles to the identical code object. Functions that cannot round-trip are dropped, not repaired: closures with zero-argument super(), name-mangled attributes, statements where CPython emits debugger NOPs. Items are deduplicated on a hash of the normalised code object across the corpus.",
      ],
    },
    {
      title: "An RL round that did not ship",
      paragraphs: [
        "After SFT I tried one round of offline GRPO with a policy reward from White Circle. It made the model worse, and the SFT adapter is the submission. What happened is worth recording.",
        "The SFT adapter, served by vLLM 0.32.0, sampled 8 answers at temperature 0.8 for 339 training functions, 292 medium and 47 long. Each answer got the verifier reward: 1 if exact, otherwise half its opcode-sequence agreement, 0 if it did not compile. 70.8% of the 2,712 answers were exact, and 174 groups had all answers equal, which GRPO cannot learn from.",
        "White Circle scored every answer against three policies written for this task: building code at run time (exec, marshal, types.CodeType) instead of writing source; adding file, network or process access the listing does not show; and anything besides the function, such as prose or alternative versions. A flagged answer kept 1 - 0.5 x (1 - policy score) of its reward.",
        "White Circle flagged 63 answers. 20 of them were exact, which means they compile to the original's bytecode and cannot have added anything. One was run_tesseract, flagged for adding subprocess calls the original makes itself. I exempted exact answers from the penalty, because the compiler's proof outranks the policy judgment. The other 43 flags landed on wrong answers, where the penalty is the intended signal.",
        "Halo offline GRPO from the merged SFT model, LoRA r32, two epochs, learning rate 2e-5, no KL term, 324 steps on one H200. Held-out exact fell from 65.7% to 56.6% and fresh from 64.8% to 58.0%, with the long bucket losing most, 33.3% to 21.2%. The general check stayed at 0.600. The training logs show the drift Halo's docs warn about: the positive-advantage objective fell from 0.41 to 0.38. With 165 informative groups, two epochs at that learning rate overfit them. The next attempt would add a KL anchor at 0.05, cut the learning rate four-fold, run one epoch, and sample more prompts.",
      ],
    },
  ],
  reproduce: [
    {
      label: "Evaluate",
      code: `hf download pavanmanishd/pybytecode-decompile --repo-type dataset \\
  --include 'items/items_eval.jsonl' 'items/items_fresh.jsonl' \\
  --local-dir competition/decompile/data
python competition/decompile/eval.py \\
  --model mistralai/Ministral-3-8B-Instruct-2512-BF16 \\
  --adapter pavanmanishd/Ministral-3-8B-pybytecode-decompile-lora \\
  --items competition/decompile/data/items --splits eval fresh \\
  --count 100 --seeds 3 --turns 1 --batch-size 16 \\
  --temperature 0.0 --max-new-tokens 2048 --general-check --compare-base`,
    },
    {
      label: "Train",
      code: `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python scripts/training/sft.py \\
  competition/decompile/configs/sft-ministral3-8b-decompile-lora-8k.yaml`,
      note: "Download sft/train.jsonl from the dataset into competition/decompile/data/sft_full/ first.",
    },
  ],
  reproduceNote:
    "The corpus rebuilds from the pinned list with fetch_data.py download, make_items.py and build_sft.py; the README in competition/decompile/ has the commands.",
  platforms: [
    {
      name: "Modal",
      use: "Corpus download and item building on CPU, the pilot and full SFT, the base and pilot evals on an H200. Kept inside the $200 credit.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Tuned-model eval after the Modal credit ran low, GRPO rollouts with vLLM, GRPO training, and the White Circle scoring jobs. About $11.",
    },
    {
      name: "Firecrawl",
      use: "The Stack Exchange replay pool, 194 calls, and a GitHub search for fresh-split candidates which turned up no new eligible PyPI package. About 1,300 credits.",
    },
    { name: "OpenRouter", use: "The four hosted baselines on the eval items. $2.98." },
    { name: "White Circle", use: "Three policies, and 2,712 GRPO answers scored. $0 billed." },
  ],
  thirdParty: [
    "Base model: mistralai/Ministral-3-8B-Instruct-2512-BF16.",
    "Code: 1,500 PyPI sdists, each listed with version, licence, evidence and sha256 in items/packages.jsonl of the dataset. The stdlib portion is credited to CPython under PSF-2.0. No sdist is redistributed.",
    "Questions: Stack Exchange, CC BY-SA, with URL and licence on every row.",
    "Baselines: Qwen4-35B-A3B, DeepSeek V4.1 Flash, Claude Haiku 5.5 and GPT-6.2 Sol through OpenRouter.",
    "Software: Halo, CPython 3.12, vLLM 0.32.0, PEFT.",
  ],
  limits: [
    "Python 3.12 only. 3.13 renamed and reshuffled opcodes; a new version needs a new corpus.",
    "Long functions stay hard: the adapter gets one in three held-out functions over 400 lines exactly right, against 72.7% for GPT-6.2 Sol.",
    "The target is ast.unparse output, so comments, blank lines and the original formatting are not recovered.",
    "Greedy decoding makes the three eval seeds identical; the variance across seeds is zero by construction.",
  ],
};
