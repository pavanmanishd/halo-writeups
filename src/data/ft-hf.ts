import type { FtEntry } from "./types";

export const ftHf: FtEntry = {
  slug: "ft-hf",
  track: "post-training",
  plainWords: [
    "When a game's rules change, its developers need a test that catches the change. We give Qwen3-4B a small puzzle level and two versions of its rules that differ in one mechanic, such as how ice or keys behave. The model has to write the shortest sequence of moves that wins under one version and not the other, or say that no such sequence exists. A sequence that wins under exactly one version is called a witness. The training is a LoRA: a small set of extra weights learned on top of the model while the original weights stay frozen.",
    "A program replays every answer under both rule sets, so the score is checked, not judged. The base model scored 0.000; after training it scores 0.778, on combinations of mechanics it never saw in training.",
  ],
  title: "Qwen3-4B writes regression tests for game patches",
  summary:
    "Given a level and two builds of a game's rules that differ in one mechanic, the model writes the shortest input that wins under one build and not the other, or says no such input exists. The base model scores 0.000; the adapter scores 0.778.",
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
  ],
  buckets: {
    title: "Witness accuracy by changed mechanic",
    caption:
      "Eval items come from mechanic combinations training never used. The base model produces no surviving witness on any of them. The weak mechanics are the ones where the difference appears only after several objects interact.",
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
      "Score is the mean of witness accuracy and none accuracy over three seeds of 200 held-out items, greedy decoding. Always none and random search answer without reading the rules; the exact solver is the reference ceiling.",
    columns: ["Responder", "Witness", "none", "Score"],
    rows: [
      { cells: ["Qwen3-4B-Instruct-2507, base", "0.000", "0.000", "0.000"] },
      { cells: ["Qwen3-4B + this LoRA", "0.600", "0.957", "0.778"], ours: true },
      { cells: ["Always none", "0.000", "1.000", "0.500"] },
      { cells: ["Random search, 128 trials", "0.200", "1.000", "0.600"] },
      { cells: ["Exact solver, with the formal rules", "1.000", "1.000", "1.000"] },
    ],
  },
  data: [
    {
      label: "Train",
      value: "8,000 items, half witness and half none, balanced between the builds",
    },
    {
      label: "Coverage",
      value: "Ten mechanic combinations over four map layouts: open, corridor, rooms, ice chamber",
    },
    {
      label: "Labels",
      value:
        "Breadth-first search over the product of both builds' states, re-verified by a fresh search and replay",
    },
    {
      label: "Eval",
      value:
        "Three disjoint mechanic combinations plus a spiral layout, 100 witness and 100 none items per seed",
    },
    {
      label: "Prompts",
      value:
        "Three phrasings of the instructions and answer format, picked per item by a seeded hash",
    },
    {
      label: "Deduplication",
      value: "Eight rotations and reflections, symbol renaming, and the build labels swapped",
    },
  ],
  example: {
    title: "One item",
    inputLabel: "Prompt, abridged",
    input: `map: 9x7 grid, one goal, two keys, two doors
build A: opening a door spends the key
build B: the key is kept
move limit: 6
rules: doors, keys, goals, walls, floor
What is a shortest input that wins under one build only?`,
    outputLabel: "Answer",
    output: `B: R R D W L`,
  },
  method: [
    "Halo SFT, LoRA r64 / alpha 128 on every attention and MLP projection, learning rate 1e-4 cosine, two epochs, 2,048 tokens, loss on the completion only, seed 42.",
    "500 steps on one H100 in 1,003 seconds.",
    "Labels come from breadth-first search over the product of the two builds' states, one action applied to both. The first depth at which exactly one build has won is the shortest witness. A none item is certified by exhausting that product up to the limit.",
  ],
  results: [
    "Per seed the adapter scores 0.775, 0.750 and 0.810. Its valid witnesses average 0.07 moves longer than the shortest one, and it makes no format errors.",
    "The base model never answers none, and none of its witnesses replay to a one-sided win.",
    "Random search plays 128 random sequences against the real simulator and answers none when none separates the builds. The adapter beats it by reading the rules instead of trying inputs.",
    "On the spiral layout, which training never showed, witness accuracy is 0.66. None accuracy is lowest at 0.74 on items where neither build can win at all, a case that is rarer in training.",
  ],
  extraSections: [
    {
      title: "The task",
      paragraphs: [
        "When a game team changes a mechanic, the question QA has to answer is whether any level now plays differently, and if so, which inputs show it. Writing that input by hand means simulating two versions of the rules in your head. A model that can do it turns a patch note into a regression test: replay the input under the old build and the new one, and the outcomes must differ.",
        "A level is a grid of floor, walls, ice, goals and spikes, with keys and doors, switches and bridges, pushable blocks and the player. Each item pairs two rule sets that share five mechanics and differ in one. The model gets the map, both rule lists and a move limit, and replies with a build label and a key sequence, or none.",
        "A witness answer is correct when it stays within the limit and wins under the named build only. A none answer is correct when no separating sequence exists within the limit. The answer is scored by replaying it, so no model is in the loop.",
      ],
      table: {
        caption: "The six mechanics an item can differ in.",
        columns: ["Mechanic", "Build A", "Build B"],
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
      title: "General capability",
      paragraphs: [
        "No general-capability check was run for this entry. The training set is the generated items and their verified labels, so there was no second task to measure against.",
        "What the baselines table buys instead: always none scores 0.500 without reading anything, random search 0.600 after 128 real plays, and the exact solver 1.000. The adapter's 0.778 sits above both weak baselines and below the solver.",
      ],
    },
  ],
  reproduce: [
    {
      label: "Evaluate",
      code: `python competition/game/eval.py --model Qwen/Qwen3-4B-Instruct-2507 \\
  --adapter pavanmanishd/Qwen3-4B-game-regression-tester-lora --seeds 3`,
      note: "The eval generates its items from seeds 7000 to 7002; the same items are eval_0..2.jsonl in the dataset.",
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
    },
  ],
  reproduceNote:
    "competition/game/viewer.py writes a self-contained HTML page that replays a witness under both builds side by side.",
  platforms: [
    {
      name: "Modal",
      use: "Generation and label checks on CPU, the base-model evals, the SFT run and the three-seed base and tuned evals on one H100. About $1.50 for the training run and both evals.",
    },
    { name: "Hugging Face", use: "The published adapter and dataset." },
  ],
  thirdParty: [
    "Base model: Qwen/Qwen3-4B-Instruct-2507 at revision cdbee75f.",
    "Everything else, the simulator, maps, labels and prompts, is generated by the code in competition/game/. No model wrote any training row.",
    "Software: Halo, PEFT, transformers.",
  ],
  limits: [
    "Interacting mechanics are hard: 0.31 witness accuracy when blocks or bridges change.",
    "none is certified up to each item's move limit, not for all lengths.",
    "The simulator is small and fully specified. A real game would need its rules written down in the same form before this applies, and the levels here are small grids.",
  ],
};
