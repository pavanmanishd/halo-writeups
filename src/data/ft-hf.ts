import type { FtEntry } from "./types";

export const ftHf: FtEntry = {
  slug: "ft-hf",
  track: "post-training",
  plainWords: [
    "When a game's rules change, its developers need a test that catches the change. We give Qwen3-4B a small puzzle level and two versions of its rules that differ in one mechanic, such as how ice or keys behave. The model has to write a sequence of key presses that wins under one version and not the other, or say that no such sequence exists within the move limit. A sequence that wins under exactly one version is called a witness. The training is a LoRA: a small set of extra weights learned on top of the model while the original weights stay frozen.",
    "A program replays every answer under both rule sets, so the score is checked, not judged. The base model scored 0.000; after training it scores 0.778, on combinations of mechanics it never saw in training.",
  ],
  title: "Qwen3-4B writes regression tests for game patches",
  summary:
    "Given a level and two builds of a game's rules that differ in one mechanic, the model writes an input that wins under one build and not the other, or says no such input exists. The base model scores 0.000; the adapter scores 0.778 on held-out mechanic combinations.",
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
    metric: "Score over three seeds of 200 held-out items",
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
      "Pooled over three seeds, about 50 witness items per mechanic. Every eval item comes from a mechanic combination training never used. The base model produces no witness that survives replay on any of them. The weak mechanics are the ones where the two builds only diverge after several objects interact: a block pushed into a line, a switch that flips on leaving its tile.",
    unit: "accuracy",
    rows: [
      { label: "goals", base: 0.0, ours: 0.92 },
      { label: "ice", base: 0.0, ours: 0.9 },
      { label: "hazards", base: 0.0, ours: 0.69 },
      { label: "keys", base: 0.0, ours: 0.49 },
      { label: "blocks", base: 0.0, ours: 0.31 },
      { label: "bridges", base: 0.0, ours: 0.31 },
    ],
  },
  comparison: {
    title: "Responders on the same items",
    caption:
      "Score is the mean of witness accuracy and none accuracy, over three seeds of 200 held-out items, greedy decoding. Always none and random search never read the rules. Random search is privileged: it plays 128 random sequences on the real simulator and answers none when nothing separates the builds. The exact solver searches the formal rules and is the ceiling.",
    columns: ["Responder", "Witness", "none", "Score"],
    rows: [
      { cells: ["Qwen3-4B-Instruct-2507, base", "0.000", "0.000", "0.000"] },
      { cells: ["Qwen3-4B + this LoRA", "0.600", "0.957", "0.778"], ours: true },
      { cells: ["Always none", "0.000", "1.000", "0.500"] },
      { cells: ["Random search, 128 trials on the simulator", "0.200", "1.000", "0.600"] },
      { cells: ["Exact solver, with the formal rules", "1.000", "1.000", "1.000"] },
    ],
  },
  generalCheck: {
    title: "General capability",
    caption:
      'A 40-prompt deterministic check (8 prompts per area) run greedily on the base model and on the adapter on one RTX PRO 6000. Four of five areas are identical (39/40 vs 38/40); the only difference is one shell-command prompt where the base answered `ls *.py` and the adapter answered `find . -type f -name "*.py" | sort`, which missed the strict `ls` regex. On the exact 30-prompt check from our ft-mistral entry, both base and adapter score 0.633 (19/30).',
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
    note: "Measured with competition/game/game/general_check.py and competition/game/data/general_check.jsonl, also available via `eval.py --general-check`.",
  },
  data: [
    {
      label: "Train",
      value:
        "8,000 items, 4,000 witness and 4,000 none, from generation seed 20261203. Build A wins 2,031 of the witness items and build B 1,969.",
    },
    {
      label: "Train coverage",
      value:
        "Ten mechanic combinations on three layouts (open, corridor, rooms), plus an ice chamber whenever ice is the changed mechanic",
    },
    {
      label: "Eval",
      value:
        "Three combinations disjoint from training, (blocks, goals, hazards), (bridges, goals, ice, keys) and (bridges, goals, hazards, keys), on the spiral layout training never used and the open layout. 100 witness and 100 none items per seed, seeds 7000 to 7002.",
    },
    {
      label: "Labels",
      value:
        "Breadth-first search over the product of both builds' states, capped at 2 million nodes, then re-verified by a fresh search and replay. All 8,000 training labels pass.",
    },
    {
      label: "Prompts",
      value:
        "Three phrasings (tester, brief, notebook) of the instructions and answer format, picked per item from the sha1 of its id. Prompts run 409 to 755 tokens, answers 7 to 15.",
    },
    {
      label: "Deduplication",
      value:
        "A canonical key over the eight rotations and reflections of the grid, renamings of key, door, switch and bridge symbols, and the two build labels swapped",
    },
  ],
  example: {
    title: "One eval item",
    inputLabel:
      "Prompt in the notebook phrasing: open layout, combination (bridges, goals, hazards, keys), keys changed. Build B's rules are cut to the line that differs.",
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

Write exactly one final line and nothing else: \`A: U D L\`, \`B: U D L\`, or \`none\`. Name one build only, never both, and write no explanation.`,
    outputLabel: "The certified answer",
    output: `A: D D D D L L L L`,
  },
  method: [
    "Halo SFT on one H100: two epochs over the 8,000 rows, 32 rows per step (batch 8, 4 accumulation steps), 500 optimizer steps in 1,003 seconds. Final training loss 0.246.",
    "LoRA r64, alpha 128, on q, k, v and o of attention and on the gate, up and down projections of every MLP. The base model is pinned to revision cdbee75f.",
    "Learning rate 1e-4 cosine, 32 warm-up steps, fused AdamW, gradient clipping at 1.0, gradient checkpointing, SDPA attention, rows up to 2,048 tokens with no packing, seeds 42. The loss covers the answer line only.",
    "A 250-step pilot, one epoch, came first. It scored 0.690: witness 0.41, none 0.97, no format errors. It solved no bridges item and 6% of blocks items. The second epoch lifted both to 0.31.",
    "Before any training, the answer contract was rewritten. The first version asked for 'A: <moves> / B: <moves> / none' and the base model echoed that template: 62% of its answers did not parse, and 58 of the 59 that parsed as witnesses left the run unresolved under both builds. On the one-line contract used here, the base model's format errors fall to 1.5% and its score is still 0.000, so the zero is a failure to play, not a failure to format.",
  ],
  results: [
    "Per seed the adapter scores 0.775, 0.750 and 0.810. It makes no format errors, so every miss is a well-formed answer that does not separate the builds or a wrong none.",
    "Valid witnesses are 0.067 moves longer than the shortest one on average. The prompt asks for the shortest sequence, but the grader accepts any separating sequence within the limit and only reports the excess.",
    "On the spiral layout, which training never showed, witness accuracy is 0.66. The open layout, which training did show, is the weakest at 0.46, so the misses come from the new mechanic combinations, not from the new layout.",
    "None accuracy is 0.99 when both builds can win and 0.74 when neither build can win within the limit. The second case is one none item in seven in training.",
    "The base model never answers none, and none of its witnesses replay to a one-sided win.",
  ],
  extraSections: [
    {
      title: "The task",
      paragraphs: [
        "When a game team changes a mechanic, QA has to find out whether any level now plays differently, and if so, which inputs show it. Writing that input by hand means simulating two versions of the rules in your head. A model that can do it turns a patch note into a regression test: replay the input under the old build and the new one, and the outcomes must differ.",
        "A level is a grid of floor, walls, ice, goals and spikes, with keys and doors, switches and bridges, pushable blocks and the player. Each cell is printed as two characters, terrain first and object second. Each item pairs two rule sets that agree on every mechanic but one. The model gets the map, a legend, both rule lists, the controls and the move limit, and replies with one line: a build label and its presses, or none.",
        "Each mechanic has two variants, listed below. For every item the generator decides at random which build gets which variant, so the model cannot learn that build A is always the old behaviour.",
      ],
      table: {
        caption: "The six mechanics and the two variants of each.",
        columns: ["Mechanic", "One variant", "The other"],
        rows: [
          { cells: ["keys", "opening a door spends the key", "the key is kept"] },
          {
            cells: [
              "bridges",
              "a switch flips on entering its tile",
              "at the end of the move that leaves it",
            ],
          },
          { cells: ["ice", "a slide stops on a switch tile", "slides over it"] },
          { cells: ["blocks", "one block is pushed", "a whole line moves"] },
          { cells: ["hazards", "spikes lose the run", "spikes are painted floor"] },
          { cells: ["goals", "any goal wins", "every goal must be visited"] },
        ],
      },
    },
    {
      title: "How an answer is graded",
      paragraphs: [
        "The parser strips markdown, reads the reply from the last line upward, drops an optional 'answer:' prefix, and accepts 'none' or a build label followed by moves. It also reads arrows and words such as 'up' as moves.",
        "A witness answer is correct when it names one build, stays within the limit, wins under that build when replayed, and does not win under the other. A none answer is correct when the item has no witness within the limit. The score is the mean of witness accuracy and none accuracy, per seed, then averaged over seeds.",
        "Witness items have a shortest witness of 3 to 11 presses, and their limit is that length plus 0, 1 or 2, never over 14. A none item is one of two kinds. Equivalent: both builds can win, but no sequence within the limit wins under only one. Unreachable: neither build can win within the limit, which is 7 to 9. Every seventh none item is forced to be unreachable.",
      ],
    },
    {
      title: "How the items are made",
      paragraphs: [
        "Generation is seeded. For each item the generator picks a combination containing the mechanic to change, places a case for that mechanic plus decoys for the others on a layout, and rejects the map unless exactly that set of mechanics is present. The mechanics that do not change get random variants, shared by both builds.",
        "The label is a breadth-first search over pairs of states, one per build, with each press applied to both. The first depth at which exactly one build has won gives the shortest witness. A none label means the search exhausted every pair up to the limit; if it hits the 2-million-node cap, the item is discarded instead of being labelled.",
        "Every stored label is checked again by a fresh search and a replay, and duplicates are removed on a canonical key that ignores rotation, reflection, symbol names and which build is called A. The game package has 87 tests, among them breadth-first search against brute-force enumeration, and canonical-key invariance under all eight transforms and every renaming.",
        "Training rows are the rendered prompt and the certified answer. The eval renders its prompts with the same code, and for all 8,000 training rows and all 200 eval items of a seed, the prompt the eval sends is token-identical to the training prefix.",
      ],
    },
    {
      title: "Where it fails",
      paragraphs: [
        "By combination, witness accuracy is 0.52 on (blocks, goals, hazards), 0.57 on (bridges, goals, hazards, keys) and 0.68 on (bridges, goals, ice, keys).",
        "Wrong none answers concentrate on bridges and keys, where none accuracy is 0.86 and 0.88; on the other four mechanics it is 1.00. Both are mechanics whose effect shows only after a later press, such as reaching a second door or stepping back onto a bridge.",
        "Every ice item uses the ice chamber layout, in training and in the eval, which helps explain why ice scores 0.90 despite being part of a held-out combination.",
      ],
    },
    {
      title: "What was not run",
      paragraphs: [
        "An offline GRPO stage is written but was not run. Its data file is built, 2,000 prompts with 4 answers each, rewarded 1.0 for a correct answer, max(0.5, 0.95 - 0.1 x excess moves) for a valid but longer witness, and 0 otherwise. The answers come from the solver and from mutations of its answers, not from the model, which limits what that stage could teach.",
      ],
    },
  ],
  reproduce: [
    {
      label: "Evaluate",
      code: `python competition/game/eval.py --model Qwen/Qwen3-4B-Instruct-2507 \\
  --adapter pavanmanishd/Qwen3-4B-game-regression-tester-lora --seeds 3 --general-check`,
      note: "Greedy decoding, up to 96 new tokens on game items (200 on the 40-prompt general check), batch 8. The eval generates its items from seeds 7000 to 7002; the same items are eval_0..2.jsonl in the dataset.",
    },
    {
      label: "Generate the training items",
      code: `python competition/game/generate.py --split train --seed 20261203 \\
  --n-witness 4000 --n-none 4000 --out competition/game/data/train_items.jsonl
python competition/game/dataset.py sft --items competition/game/data/train_items.jsonl \\
  --out competition/game/data/sft_train.jsonl`,
    },
    {
      label: "Train",
      code: `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python scripts/training/sft.py \\
  competition/game/configs/qwen3-4b-game-sft-lora-1gpu.yaml`,
      note: "About 17 minutes on one H100. Halo makes no final save, so the config saves every 250 steps and the adapter is checkpoint-500.",
    },
  ],
  reproduceNote:
    "competition/game/viewer.py writes a self-contained HTML page that replays a witness under both builds side by side, with keys held, doors and bridge states shown at every press.",
  platforms: [
    {
      name: "Modal",
      use: "Generation and label checks on CPU, the base-model evals, the pilot, the SFT run and the three-seed base and tuned evals on one H100. The final job, base eval, training and tuned eval together, ran 45 minutes and is booked at about $2.50; the pilot about $1.20.",
    },
    {
      name: "Hugging Face Jobs",
      use: "The general-capability retention check on one RTX PRO 6000 (79 seconds, about $0.08), plus hosting the published adapter and dataset on the Hub.",
    },
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  thirdParty: [
    "Base model: Qwen/Qwen3-4B-Instruct-2507 at revision cdbee75f.",
    "Everything else, the simulator, maps, labels and prompts, is generated by the code in competition/game/. No model wrote any training row.",
    "Software: Halo, PEFT, transformers.",
  ],
  limits: [
    "Interacting mechanics are hard: 0.31 witness accuracy when blocks or bridges change.",
    "A none answer is certified up to each item's move limit, not for all lengths.",
    "The eval's layouts are not all new: spiral is held out, but open is a training layout and ice items always use the ice chamber. The held-out part is the mechanic combinations.",
    "The simulator is small and fully specified. A real game would need its rules written down in the same form before this applies, and the levels here are grids of at most a few dozen cells.",
  ],
};
