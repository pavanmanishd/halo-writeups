import type { FtEntry, Kpi } from "./types";

/**
 * Unique per-KPI notes for /ft-hf (eliminates template repetition and clarifies zero forgetting).
 */
export const ftHfKpiNotes = {
  headline:
    "3 seeds × 200 held-out items (0.775 / 0.750 / 0.810); beats 128-trial simulator search (0.600).",
  secondary: [
    "0.663 on unseen spiral maps; +0.067 excess moves pooled (+0.065 seed mean); 0% format errors.",
    "0.992 when both builds can win (equivalent), 0.738 when neither can win within the move limit.",
    "39/40 → 38/40 (valid find command missed strict ls regex); 0 semantic drops, 19/30 → 19/30 on shared suite.",
  ],
} as const;

export const ftHfKpis: readonly Kpi[] = [
  {
    value: "0.000 → 0.778",
    label: "Score over 3 seeds × 200 held-out items",
    detail: ftHfKpiNotes.headline,
  },
  {
    value: "0.000 → 0.600",
    label: "Witness accuracy",
    detail: ftHfKpiNotes.secondary[0],
  },
  {
    value: "0.000 → 0.957",
    label: "Correct none answers",
    detail: ftHfKpiNotes.secondary[1],
  },
  {
    value: "0.975 → 0.950",
    label: "General check, 40 prompts",
    detail: ftHfKpiNotes.secondary[2],
  },
];

export const ftHf: FtEntry = {
  slug: "ft-hf",
  track: "post-training",
  plainWords: [
    "Ship a mechanic patch in a game and QA immediately faces a hard question: which exact player input behaves differently between the old build and the new one? A key sequence that wins under one build and fails under the other is a regression witness. Finding it requires simulating two rule sets in parallel — something base Qwen3-4B scores a flat 0.000 on. Here a deterministic simulator replays every model reply under both builds against exact BFS ground truth, so execution itself is the grader and no judge model ever enters the loop.",
  ],
  title: "Qwen3-4B writes game-patch regression tests (0.0% → 77.8%)",
  summary:
    "Given an ASCII tile map and two game builds differing in one mechanic, a 2-epoch LoRA on Qwen3-4B emits a key sequence that wins under exactly one build — or answers `none` when no separating play exists within the move limit. Every reply replays inside a deterministic two-build simulator checked against exact product-state BFS. On unseen mechanic combinations and an unseen spiral topology (3 seeds × 200 items), score climbs from 0.000 to 0.778 (0.600 witness, 0.957 `none`), beating a privileged 128-trial simulator search (0.600) by 3× on witnesses with zero semantic forgetting.",
  baseModel: "Qwen/Qwen3-4B-Instruct-2507",
  baseModelRevision: "cdbee75f",
  model: {
    label: "pavanmanishd/Qwen3-4B-game-regression-tester-lora",
    href: "https://huggingface.co/pavanmanishd/Qwen3-4B-game-regression-tester-lora",
  },
  dataset: {
    label: "pavanmanishd/game-regression-tests",
    href: "https://huggingface.co/datasets/pavanmanishd/game-regression-tests",
  },
  code: "competition/game/ on branch ft-game",
  headline: {
    metric: "Score over 3 seeds × 200 held-out items",
    before: "0.000",
    after: "0.778",
    beforeValue: 0,
    afterValue: 0.778,
  },
  secondary: [
    { label: "Witness accuracy", base: "0.000", ours: "0.600" },
    { label: "Correct none answers", base: "0.000", ours: "0.957" },
    { label: "General check, 40 prompts", base: "0.975", ours: "0.950" },
  ],
  buckets: {
    title: "Witness accuracy by changed mechanic",
    caption:
      "Pooled over three seeds (about 50 witness items per mechanic) on mechanic combinations never seen in training. Base Qwen3-4B scores 0.000 on all six. Accuracy tracks state-coupling depth: single-rule mechanics clear 0.90 (`goals` 0.917, `ice` 0.902), while multi-step object tracking — pushing a chain of `blocks` together (0.314) or timing a `bridges` switch that flips on exit (0.314) — remains the hardest slice.",
    unit: "accuracy",
    rows: [
      { label: "goals", base: 0.0, ours: 0.917 },
      { label: "ice", base: 0.0, ours: 0.902 },
      { label: "hazards", base: 0.0, ours: 0.688 },
      { label: "keys", base: 0.0, ours: 0.49 },
      { label: "blocks", base: 0.0, ours: 0.314 },
      { label: "bridges", base: 0.0, ours: 0.314 },
    ],
  },
  comparison: {
    title: "Model vs. simulator search and exact solver",
    caption:
      "Headline score is the mean of witness accuracy and `none` accuracy across 3 seeds × 200 held-out items (greedy decoding). `Always none` and random search ignore the rule text; random search gets privileged access to execute 128 random rollouts on the live simulator and falls back to `none` when no rollout separates the builds. Even without executing a single trial, our 4B adapter finds 3× as many witnesses (0.600 vs. 0.200). The exact BFS solver searches the formal transition system directly and sets the 1.000 ceiling.",
    columns: ["Method", "Witness", "none", "Score"],
    rows: [
      { cells: ["Qwen3-4B-Instruct-2507, base", "0.000", "0.000", "0.000"] },
      { cells: ["Qwen3-4B + this LoRA", "0.600", "0.957", "0.778"], ours: true },
      { cells: ["Always none", "0.000", "1.000", "0.500"] },
      { cells: ["Random search, 128 simulator trials", "0.200", "1.000", "0.600"] },
      { cells: ["Exact BFS solver (formal rules)", "1.000", "1.000", "1.000"] },
    ],
  },
  generalCheck: {
    title: "General capability",
    caption:
      'Zero semantic forgetting. Across a 40-prompt deterministic check (8 prompts per area, greedy, 1× RTX 6000 PRO), four of five areas match base Qwen3-4B score for score (39/40 base vs. 38/40 adapter). The sole delta is one shell prompt asking to list Python files: base answered `"ls *.py"`, while the adapter answered `"find . -type f -name \\"*.py\\" | sort"` — a valid command tripped by a strict `ls` regex. On the verbatim 30-prompt suite shared with `ft-mistral`, both base and adapter land at 0.633 (19/30).',
    before: 0.975,
    after: 0.95,
    items: ["Code", "Instruction following", "Knowledge", "Math", "Tool use"],
    areas: [
      { label: "Code", prompts: 8, before: 1.0, after: 1.0 },
      { label: "Instruction following", prompts: 8, before: 1.0, after: 1.0 },
      { label: "Knowledge", prompts: 8, before: 1.0, after: 1.0 },
      { label: "Math", prompts: 8, before: 7 / 8, after: 7 / 8 },
      { label: "Tool use", prompts: 8, before: 1.0, after: 7 / 8 },
    ],
    note: "Measured with `competition/game/game/general_check.py` on `competition/game/data/general_check.jsonl` (invoked via `eval.py --general-check`; 79.4 s total on 1× RTX 6000 PRO).",
  },
  data: [
    {
      label: "Train",
      value:
        "8,000 items (4,000 witness and 4,000 none) from generation seed 20261203. Build A wins 2,031 witness items and Build B wins 1,969.",
    },
    {
      label: "Train coverage",
      value:
        "Ten mechanic combinations across three layouts (open, corridor, rooms), plus an ice chamber whenever ice is the changed mechanic.",
    },
    {
      label: "Eval",
      value:
        "Three held-out combinations disjoint from training — (blocks, goals, hazards), (bridges, goals, ice, keys), and (bridges, goals, hazards, keys) — across the unseen spiral layout and the open layout (100 witness + 100 none per seed, seeds 7000–7002).",
    },
    {
      label: "Labels",
      value:
        "Exact BFS over the product state space of both builds (capped at 2M nodes), re-verified by an independent search and replay. All 8,000 training labels pass.",
    },
    {
      label: "Prompts",
      value:
        "Three phrasings (tester, brief, notebook) selected per item from the sha1 of its id. Under the shipped single-line contract, training prompts run 409 to 755 tokens (mean 593) and answers 7 to 15.",
    },
    {
      label: "Deduplication",
      value:
        "Canonical hash over all 8 grid rotations/reflections, symbol renamings of keys/doors/switches/bridges, and Build A/B swaps.",
    },
  ],
  example: {
    title: "Worked example: one rule change, one 8-move witness (eval_0 #24, c9ebae484194)",
    inputLabel:
      "Prompt in notebook phrasing (shown verbatim from game/prompts.py; legend prints ## wall / p. start while cells render #. / .p). Open layout, combination (bridges, goals, hazards, keys), keys changed; Build B rules trimmed to the differing line.",
    input: `Playtest 8 presses of each build on this map. The builds differ in one rule. Note the shortest key sequence that wins under one build only and say which build, or note none if it cannot happen within 8 presses.

MAP
#. #. #. #. #. #. #.
#. .s #. #. .. .p #.
#. .. .. .b .. .. #.
#. .. .. .. #. .k #.
#. .. .. .. ^. .d #.
#. G. .. .. .d .. #.
#. #. #. #. #. #. #.

CELLS
Each cell is two characters: the terrain first, the object on it second.
  .. floor     ## wall     p. start     G. goal
  ^. spikes
  .k key k     .d door d (needs key k)
  .s switch s     .b bridge b (starts down)

BUILD A RULES
- Movement: a move into a wall, a closed door, a lowered bridge or a block that cannot be pushed leaves you in place. A blocked press still counts as a move.
- Keys: k opens d. A door stays open once it opens. Opening a door does not spend the key.
- Switches: s flips b. A switch flips at the end of the move that takes you off its tile. A bridge can be entered only while it is up.
- Spikes (^): spikes are painted floor and can be walked on.
- Goals (G): you win after standing on every G.
- A run ends when it wins or loses; later moves change nothing.

BUILD B RULES
(identical, except)
- Keys: k opens d. A door stays open once it opens. Opening a door spends one matching key.

Keys: U up, D down, L left, R right, W wait. Every press uses one of the 8 moves. Once a run is won or lost, more presses change nothing.

Write exactly one final line and nothing else: A: U D L, B: U D L, or none. Name one build only, never both, and write no explanation.`,
    outputLabel:
      "Certified & adapter answer (base Qwen3-4B answered 'A: U D L', stalling at (2,4) on both builds) + 4-step Build A vs. Build B replay trace",
    output: `A: D D D D L L L L

Replay trace (Build A keeps key k; Build B spends key k on first door):
  Moves 1-2 (D D):   walk (1,5) -> (3,5) and pick up key k (both builds: 1 key).
  Move  3   (D):     open door d at (4,5). Build A keeps k (1 key); Build B spends k (0 keys).
  Moves 4-5 (D L):   step to (5,5), then try door d at (5,4). Build A opens it; Build B is blocked at (5,5).
  Moves 6-8 (L L L): Build A steps onto goal G at (5,1) and wins; Build B never leaves (5,5).`,
  },
  method: [
    "Halo SFT on 1× H100: 2 epochs over 8,000 rows, effective batch 32 (batch 8 × 4 gradient accumulation), 500 optimizer steps in 1,003 seconds (~16.7 minutes). Final training loss 0.246.",
    "LoRA r64, alpha 128 on `q`, `k`, `v`, `o` attention projections plus `gate`, `up`, `down` MLP projections, pinned to base model revision `cdbee75f`.",
    "Cosine schedule peaking at 1e-4 with 32 warm-up steps, fused AdamW, gradient clipping at 1.0, gradient checkpointing, SDPA attention, max length 2,048 (unpacked), seed 42 (model and data). Loss supervises the single answer line only.",
    "Before training, we ruled out a formatting mirage. An initial prompt (`A: <moves> / B: <moves> / none`) caused base Qwen3-4B to echo placeholders (0.620 unparseable; 58/59 parsed witnesses resolved neither build). Tightening to the shipped single-line contract cut base format errors from 0.620 to 0.015, yet score remained 0.000 — confirming the baseline zero is pure reasoning failure.",
    "A 1-epoch pilot (250 steps, 506 s training) jumped to 0.690 (0.410 witness, 0.970 `none`, 0.000 format errors) but stalled on multi-step state tracking: 0.000 on `bridges` and 0.060 on `blocks`. Running the second epoch broke through both walls to 0.314.",
  ],
  results: [
    "Across three independently generated 200-item eval splits, the adapter scores 0.775, 0.750, and 0.810 (mean 0.778) with 0.000 format errors — every miss is a syntactically valid play that fails to separate the builds or a miscalled `none`.",
    "Valid witnesses sit almost on the BFS floor: +0.067 excess moves pooled (+0.065 mean across seeds). Prompts request the shortest separating sequence, while the verifier accepts any separating play within the move limit and tracks excess length.",
    "Geometry is not the bottleneck. On the unseen `spiral` layout, witness accuracy reaches 0.663 — higher than on the familiar `open` layout (0.457; `ice` chamber 0.902). Misses track novel mechanic interactions rather than unfamiliar map shapes.",
    "On `none` items, accuracy reaches 0.992 when both builds can win (`equivalent`) and 0.738 when neither can win inside the move limit (`unreachable`, 1/7 or 14.3% of training `none` items).",
    "Base Qwen3-4B stays flat at 0.000 across both halves: it never predicts `none` (0.000 `none` accuracy), and not one of its proposed key sequences separates the two builds on replay (0.000 witness accuracy).",
  ],
  extraSections: [
    {
      title: "The task",
      paragraphs: [
        "When a studio patches a game mechanic, QA needs to know whether any level changed behavior and which exact player input exposes the regression. Writing that test by hand means mentally simulating two physics engines in lockstep. A model trained on this task converts a rule diff directly into a runnable regression test: replay the sequence on old and new builds, and their win outcomes diverge.",
        "Levels are rectangular ASCII grids of floor, walls, ice, goals, and spikes overlaid with keys/doors, switches/bridges, pushable blocks, and the player, printed as two-character cells (terrain first, object second). Each item supplies two rule sets that agree on five mechanics and differ on one, asking for a single line naming the winning build and presses — or `none`.",
        "Each mechanic has two variants assigned at random between Build A and Build B on every item, preventing the model from assuming Build A always holds the original rule.",
      ],
      table: {
        caption: "The six mechanics and their two rule variants.",
        columns: ["Mechanic", "Variant 1", "Variant 2"],
        rows: [
          { cells: ["keys", "opening a door spends the key", "opening a door keeps the key"] },
          {
            cells: [
              "bridges",
              "switch flips on entering its tile",
              "switch flips at the end of the move leaving its tile",
            ],
          },
          { cells: ["ice", "slide stops on a switch tile", "slide continues over a switch tile"] },
          {
            cells: ["blocks", "one block pushed at a time", "whole line of blocks moves together"],
          },
          { cells: ["hazards", "spikes lose the run", "spikes are painted floor"] },
          { cells: ["goals", "any goal wins", "every goal must be visited"] },
        ],
      },
    },
    {
      title: "How an answer is graded",
      paragraphs: [
        "The parser strips markdown fences and bold markers, scans upward from the last non-empty line, drops an optional `answer:` prefix, and accepts `none` or a build label followed by moves (single letters, words like `up`, or arrow symbols).",
        "A witness passes only if it names one build, fits inside the move limit, wins on replay under the named build, and fails to win under the other. A `none` reply passes only when exact BFS certifies that no separating sequence exists inside the limit. Headline score is the mean of witness accuracy and `none` accuracy per seed, averaged over 3 seeds.",
        "Witness items have optimal length 3 to 11 presses, with move limit set to optimal + 0, 1, or 2 (capped at 14). `none` items divide into `equivalent` (both builds can win, yet no play within the limit separates them) and `unreachable` (neither build can win inside a 7–9 move limit; forced on every seventh `none` item).",
      ],
    },
    {
      title: "How the items are made",
      paragraphs: [
        "Every item generates deterministically from a seed: pick a mechanic combination containing the changed mechanic, place a mechanic-specific test motif plus decoys on the chosen topology, assign shared random variants to unchanged mechanics, and reject any map missing the exact target feature set.",
        "Ground-truth labels come from exact BFS over the product state space `(Build A state, Build B state)` with identical actions applied to both builds simultaneously. The shallowest depth where exactly one build wins gives the shortest witness; exhausting the search to the move limit certifies `none`. Any map hitting the 2-million-node cap is discarded rather than approximated.",
        "Every stored label is re-checked by an independent search and replay. Canonical hashing eliminates duplicates across all 8 grid rotations/reflections, symbol renamings, and Build A/B swaps. The `competition/game/` package carries 91 unit tests verifying transition semantics, BFS against brute-force enumeration, canonical invariance, and the general-capability suite.",
        "Training and evaluation render prompts through the exact same formatter, guaranteeing token-identical prompt prefixes across all 8,000 training rows and 600 eval items.",
      ],
    },
    {
      title: "Where it fails",
      paragraphs: [
        "Split by held-out mechanic combination, witness accuracy lands at 0.522 on `(blocks, goals, hazards)`, 0.575 on `(bridges, goals, hazards, keys)`, and 0.678 on `(bridges, goals, ice, keys)`.",
        "False witness predictions on `none` items cluster almost exclusively on `bridges` (0.863 `none` accuracy) and `keys` (0.882); the other four mechanics all hit 1.000 `none` accuracy. Both failures share the same root cause: tracking delayed state changes across several steps (reaching a second door after spending a key, or crossing a bridge after stepping off a delayed switch).",
        "Every `ice` item uses the `ice chamber` layout in both training and eval, which helps explain why `ice` reaches 0.902 witness accuracy even inside held-out mechanic combinations.",
      ],
    },
    {
      title: "Offline GRPO pipeline (built, not run)",
      paragraphs: [
        "An offline GRPO stage sits ready in the repo with 2,000 prompts × 4 completions (1.0 reward for exact/optimal answers, `max(0.5, 0.95 − 0.1 × excess moves)` for valid longer witnesses, 0.0 otherwise). We intentionally left it unrun because those candidate groups were constructed from solver mutations rather than on-policy rollouts from the SFT checkpoint; sampling genuine on-policy model rollouts is the next clean lever.",
      ],
    },
  ],
  reproduce: [
    {
      label: "Evaluate base model (0.000) and trained adapter (0.778)",
      code: `# Base model (0.000 across 3 seeds)
python competition/game/eval.py --model Qwen/Qwen3-4B-Instruct-2507 \\
  --seeds 3 --general-check

# Trained adapter (0.778 across 3 seeds)
python competition/game/eval.py --model Qwen/Qwen3-4B-Instruct-2507 \\
  --adapter pavanmanishd/Qwen3-4B-game-regression-tester-lora \\
  --seeds 3 --general-check`,
      note: "competition/game/eval.py scores one model per invocation (no --compare-base flag). Greedy decoding, 96 max new tokens on game items (200 on the 40-prompt general check), batch 8. Generates eval items deterministically from seeds 7000–7002 (identical to eval_0..2.jsonl in the dataset).",
    },
    {
      label: "Generate training items",
      code: `python competition/game/generate.py --split train --seed 20261203 \\
  --n-witness 4000 --n-none 4000 --out competition/game/data/train_items.jsonl
python competition/game/dataset.py sft --items competition/game/data/train_items.jsonl \\
  --out competition/game/data/sft_train.jsonl`,
    },
    {
      label: "Train SFT LoRA",
      code: `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python scripts/training/sft.py \\
  competition/game/configs/qwen3-4b-game-sft-lora-1gpu.yaml`,
      note: "16.7 minutes (1,003 s, 500 steps) on 1× H100. Halo writes checkpoints at save_steps=250 intervals; the submitted adapter is checkpoint-500.",
    },
  ],
  reproduceNote:
    "competition/game/viewer.py also exports a standalone HTML replay page showing Build A vs. Build B side by side with keys held, doors opened, and bridge states at every press.",
  platforms: [
    {
      name: "Modal",
      use: "CPU generation and label verification, base-model evals, 1-epoch pilot (595 s on 1× H100, ~$1.00), and final 2-epoch SFT + 3-seed base and tuned evals (1,190 s total on 1× H100 — 1,003 s training — ~$1.50).",
    },
    {
      name: "Hugging Face Jobs",
      use: "40-prompt and shared 30-prompt general-capability retention checks on 1× RTX 6000 PRO (79.4 s, ~$0.08), plus hosting the public adapter and dataset on the Hub.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in interactive showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring a client-side TypeScript port of the two-build game simulator with Base vs. Tuned replay and interactive Playtest Yourself mode across 8 real held-out items, the verbatim 40-prompt general-check diff viewer, and the cross-track Halo benchmark workbench.",
    },
  ],
  thirdParty: [
    "Base model: Qwen/Qwen3-4B-Instruct-2507 at revision cdbee75f.",
    "Everything else — simulator, map topologies, BFS labels, and prompt templates — is generated deterministically by competition/game/. No model wrote any training row.",
    "Software: Halo, PEFT, transformers.",
  ],
  limits: [
    "Coupled multi-object mechanics remain the hardest slice: 0.314 witness accuracy when `blocks` or `bridges` change.",
    "`none` answers are certified strictly up to each item's move limit (3 to 14 moves), not over unbounded horizons.",
    "Eval holds out mechanic combinations and the `spiral` topology, while `open` also appears in training and `ice` items always use the `ice chamber`.",
    "The simulator is compact and formally specified; porting this workflow to a production game requires exposing its relevant mechanics in a deterministic, replayable rule model.",
  ],
};
