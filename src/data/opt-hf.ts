import type { Launch, LossCurve, NumericsRow, OptEntry, OptPoint, Stage } from "./types";

const checks = ["finite_loss", "batch_digests", "step1_loss", "loss_mean"].map((name) => ({
  name,
  ok: true,
}));

const points: OptPoint[] = [
  { label: "seq 6k, batch 1", base: 4.3749, ours: 11.7994, peakBase: 31.5, peakOurs: 30.1, checks },
  {
    label: "seq 6k, batch 8",
    base: 11.3634,
    ours: 23.5156,
    peakBase: 31.6,
    peakOurs: 31.5,
    checks,
  },
];

const launches: Launch[] = [
  { label: "seq 6k, batch 1", startBase: 54.6, startOurs: 42.7, wholeBase: 77.7, wholeOurs: 51.1 },
  { label: "seq 6k, batch 8", startBase: 54.7, startOurs: 40.0, wholeBase: 124.3, wholeOurs: 73.7 },
];

const stages: Stage[] = [
  {
    label: "Packed varlen attention",
    adds: "One FlashAttention 3 varlen call per packed micro-batch",
    source: "Full row, Hugging Face Jobs H200, Dec 3, base e4048dd7",
    gain: 1.523,
    points: [1.125, 2.06],
  },
  {
    label: "+ RNG skip, clip in AdamW",
    adds: "No checkpoint RNG-state save; the fp32 clip applied in the optimizer",
    source: "Full row, one H200, Dec 4, base e4048dd7",
    gain: 1.583,
    points: [1.091, 2.297],
  },
  {
    label: "+ replayed one-row step",
    adds: "The batch-1 step captured once as a CUDA graph and replayed",
    source: "Full row, one H200, Dec 4, base e4048dd7",
    gain: 2.336,
    points: [2.554, 2.137],
  },
  {
    label: "+ start-up work, rebased",
    adds: "Maps in process, batched tokenizer, imports on use; on base f08583f6",
    source: "Full row, Modal H200, Dec 9, base f08583f6 (the submitted result)",
    gain: 2.3625,
    points: points.map((p) => p.ours / p.base),
  },
];

const lossCurve: LossCurve = {
  point: "seq 6k, batch 8",
  base: [
    0.1147, -0.0714, -0.2886, -0.0655, -0.12, -0.0762, -0.132, -0.198, 0.2868, -0.3778, -0.2071,
    0.1551, -0.2478, 0.1199, 0.2179, 0.1034, -0.5515, 0.464, -0.1338, -0.34, -0.5664, 0.1536,
    -0.2419, -0.285, 0.1212, -0.4301, 0.1755, -0.1466, -0.1592, -0.5535, -0.3297, 0.03, 0.3292,
    -0.2735, -0.1149, -0.2773, -0.1696, -0.2502, -0.1281, -0.4329, -0.0616, 0.1943, -0.3684, 0.3506,
    -0.322, -0.4121, 0.0689, -0.0839, 0.0248, 0.1671, -0.2196, -0.3033, -0.0211, -0.479, -0.1822,
    -0.1776, -0.3712, -0.0874, -0.4634, 0.0482, -0.0634, -0.3123, -0.2217, -0.0876, -0.2257, 0.0258,
    -0.2637, 0.2364, -0.1022, -0.1378, -0.0218, -0.1953, 0.0129, -0.0345, -0.0698, -0.3794, 0.0986,
    -0.324, -0.2959, -0.3365, -0.0754, 0.4189, -0.1879, 0.1554, -0.1576, 0.3518, -0.0748, -0.3468,
    -0.1092, -0.0037, 0.0706, -0.0294, -0.3586, -0.2145, -0.3042, -0.0241, 0.2511, -0.4384, -0.1422,
    -0.2042,
  ],
  ours: [
    0.1148, -0.0716, -0.2884, -0.0655, -0.1202, -0.0761, -0.1319, -0.1982, 0.2867, -0.3779, -0.2071,
    0.155, -0.2479, 0.12, 0.2182, 0.1033, -0.5521, 0.4645, -0.1338, -0.3397, -0.5664, 0.1539,
    -0.2419, -0.2849, 0.1218, -0.4305, 0.1759, -0.1464, -0.1588, -0.554, -0.3302, 0.0305, 0.3303,
    -0.2735, -0.1144, -0.2773, -0.1694, -0.2496, -0.1283, -0.432, -0.0618, 0.1939, -0.3676, 0.3496,
    -0.3202, -0.4116, 0.0684, -0.083, 0.0241, 0.166, -0.2199, -0.3014, -0.0219, -0.4774, -0.181,
    -0.1756, -0.371, -0.0871, -0.4645, 0.0487, -0.0646, -0.3131, -0.2211, -0.0872, -0.226, 0.0253,
    -0.2638, 0.2361, -0.1021, -0.1383, -0.0228, -0.1963, 0.0056, -0.0353, -0.0664, -0.3774, 0.0998,
    -0.325, -0.2949, -0.3371, -0.0755, 0.4161, -0.1863, 0.1547, -0.1594, 0.3526, -0.0709, -0.323,
    -0.1191, 0.0136, 0.0846, -0.0127, -0.3654, -0.2068, -0.302, -0.0212, 0.2652, -0.4316, -0.1326,
    -0.2043,
  ],
};

const numerics: NumericsRow[] = [
  {
    point: "seq 6k, batch 1",
    step1Base: 0.8722,
    step1Ours: 0.8726,
    meanBase: 0.0184,
    meanOurs: 0.0181,
    baseRange: [0.0182, 0.019],
  },
  {
    point: "seq 6k, batch 8",
    step1Base: 0.1147,
    step1Ours: 0.1148,
    meanBase: -0.1172,
    meanOurs: -0.1162,
    baseRange: [-0.1182, -0.1161],
  },
];

const phaseLaunch = launches[0]!;

export const optHf: OptEntry = {
  slug: "opt-hf",
  track: "optimization",
  title: "Qwen3-4B offline GRPO: steps 2.36x faster, start-up 12-15 s shorter",
  model: "Qwen/Qwen3-4B-Instruct-2507",
  row: "qwen3-4b-offline-grpo-1gpu",
  category: "other",
  hardware: "1× H200",
  abstract: [
    "Offline GRPO on Qwen3-4B trains on stored rollouts, so a step is a forward and backward over 6,144-token rows and an optimizer update. On one H200 the base spends much of that step on launches rather than arithmetic: one attention call per row at batch 8, eager kernels at batch 1, a launch per optimizer tensor and an extra clip pass. Each launch also spends about 55 s in start-up, more than its 100 measured steps take at batch 1.",
    "This branch packs a micro-batch's rows into one variable-length FlashAttention 3 call, replays the batch-1 step from a CUDA graph, groups the optimizer's launches and folds the clip into them. It also drops work the row never needs: the checkpoint RNG save, worker pools forked after CUDA init, row-by-row tokenization and unused imports.",
    "Over the row's two points the steps run 2.3625x faster, 2.70x at batch 1 and 2.07x at batch 8, with every kit check passing. Start-up drops from 54.6 to 42.7 s and from 54.7 to 40.0 s, so a whole launch runs 1.52x and 1.69x faster: 1.60x over the row.",
    "Each fast path refuses a layout it cannot keep exact and logs why, so a run that hits one trains the base way and says so.",
  ],
  setup: [
    { label: "Hardware", value: "One NVIDIA H200 (141 GB), Modal" },
    {
      label: "Reference row",
      value: "qwen3-4b-offline-grpo-1gpu: 6,144 tokens at batch 1 and batch 8, 100 steps a launch",
    },
    { label: "Base", value: "f08583f6, the Halo 1.3.0 competition branch" },
    { label: "Head", value: "f51cb46d; submitted as opt-hf-final" },
    {
      label: "Protocol",
      value:
        "compare.py run: both sides in one job, one discarded warm-up launch per side per point, 3 interleaved repeats per side",
    },
    {
      label: "Metric",
      value:
        "samples/s/GPU over steps 6 to 100; the row gain is the geometric mean of the two points' speedups",
    },
    {
      label: "Checks",
      value: "finite_loss, batch_digests, step1_loss, loss_mean, on every repeat",
    },
    { label: "Cost", value: "About 50 min of one H200 for the full row" },
  ],
  summary:
    "At one row per step the GPU waits on kernel launches, and at eight it runs attention eight times. We replay the one-row step from a CUDA graph, pack the eight rows into one attention call, and cut start-up work the row never needed.",
  kpis: [
    {
      value: "2.36x",
      label: "Training steps",
      detail: "Row gain over 2 points: 7.05 → 16.7 samples/s/GPU",
    },
    {
      value: "1.60x",
      label: "Whole launch",
      detail: "Start-up plus 100 steps, geometric mean over the row",
    },
    {
      value: "−13 s",
      label: "Start-up per launch",
      detail: "54.6 → 42.7 s at batch 1, 54.7 → 40.0 s at batch 8",
    },
    {
      value: "40 ms",
      label: "One replayed step",
      detail: "Against 250 ms eager, with equal loss and gradient norm",
    },
  ],
  inShort: [
    "At batch 1 the whole forward and backward replays from one CUDA graph, so a step costs one launch instead of thousands: 2.70x.",
    "At batch 8 the rows of a micro-batch run as one variable-length FlashAttention 3 call instead of eight padded ones: 2.07x.",
    "Start-up loses 12-15 s: no worker pools forked after CUDA init, one batched tokenizer call, fewer imports. A whole launch runs 1.60x faster.",
  ],
  glossary: [
    {
      term: "Offline GRPO",
      meaning:
        "Group-relative policy optimization on completions generated and scored ahead of time, so training never waits on generation.",
    },
    {
      term: "CUDA graph",
      meaning: "A recorded sequence of GPU kernels that replays with one launch from the CPU.",
    },
    {
      term: "Varlen attention",
      meaning:
        "Attention over several sequences packed end to end into one, with their boundaries passed as offsets so none attends across another.",
    },
    {
      term: "Row gain",
      meaning:
        "The kit's score: the geometric mean, over the row's points, of this branch's throughput over the base's.",
    },
    {
      term: "Start-up",
      meaning:
        "Process start to the end of step 1: imports, model load, dataset preparation, trainer setup and the first step.",
    },
    {
      term: "Whole launch",
      meaning: "Start-up plus every training step of one launch, here 100 steps.",
    },
  ],
  unit: "samples/s/GPU",
  pointNoun: "sequence length and batch",
  branch: "opt-hf-final",
  baseRef: "f08583f6",
  phasePoint: phaseLaunch.label,
  phaseBasis:
    "Medians of three launches per side in the same Modal job. Start-up runs from launch to the end of step 1; training steps are steps 2 to 100, the rest of the launch. The kit's rate counts steps 6 to 100.",
  phases: [
    {
      label: "Start-up",
      baseSeconds: phaseLaunch.startBase,
      oursSeconds: phaseLaunch.startOurs,
      note: "Imports, model load, the rollout buffer's tokenization and maps, CUDA-graph capture and step 1. Dataset maps stop forking a worker pool once the process holds a CUDA context, prompts and completions are tokenized in one batched call, and unused backends are no longer imported.",
    },
    {
      label: "Tokenization",
      baseSeconds: null,
      oursSeconds: null,
      note: "The dataset is prepared before the launch, so this phase does not run on this row.",
    },
    {
      label: "Data processing",
      baseSeconds: null,
      oursSeconds: null,
      note: "The dataset is prepared before the launch, so this phase does not run on this row.",
    },
    {
      label: "Training steps",
      baseSeconds: Number((phaseLaunch.wholeBase - phaseLaunch.startBase).toFixed(1)),
      oursSeconds: Number((phaseLaunch.wholeOurs - phaseLaunch.startOurs).toFixed(1)),
      note: "Steps 2 to 100 at 6,144 tokens, batch 1.",
    },
  ],
  launches,
  points,
  changes: [
    {
      what: "One varlen attention call per packed micro-batch",
      why: "At batch 8 the base runs attention once per row, each row padded to its own length, so eight small kernels do the work of one.",
      how: "packed_rows.py concatenates the micro-batch's rows into one sequence and passes their boundaries as cu_seqlens to a single variable-length FlashAttention 3 call, forward and backward. No row attends across another's boundary, and no token is padding.",
      numerics:
        "FlashAttention 3's varlen backward is deterministic under the run's FLASH_ATTENTION_DETERMINISTIC switch, which the branch reads instead of forcing. An earlier packed version on SDPA failed loss_mean at batch 8 on run-to-run scatter; on FlashAttention 3 every repeat passes.",
      effect:
        "Batch 8 went from 1.134x with packed SDPA to 2.060x with one FlashAttention 3 varlen call (Dec 3).",
    },
    {
      what: "The batch-1 step replayed from a CUDA graph",
      flag: "HALO_ROW_STEP_GRAPHS=0 turns it off",
      why: "At batch 1 a step is one 6,144-token row, small enough that kernel launches, not arithmetic, set the pace.",
      how: "row_graphs.py pads each row on the right to a multiple of 128 tokens and, the first time it meets a length, captures one forward and backward as a CUDA graph. Later steps copy the row into the graph's static input buffers and replay it. A row whose length no captured graph covers runs the eager step.",
      numerics:
        "Padding is masked out of the loss. A GPU test runs 12 steps both ways and finds equal loss and gradient norm.",
      effect:
        "In the GPU test a replayed step takes 40 ms against 250 ms eager. Batch 1 went from 1.091x to 2.554x over the base (Dec 4).",
    },
    {
      what: "Grouped AdamW launch on Hopper",
      why: "The optimizer updates 398 tensors. Launched one tensor at a time, the update costs more in launches than in arithmetic at this model size.",
      how: "adamw_bf16.py takes its multi-tensor launch on sm_90 as well, and keeps its launch tables between steps instead of rebuilding them each step.",
      numerics:
        "None: a GPU test checks the grouped update against the per-tensor update bit for bit over several steps.",
    },
    {
      what: "Gradient clip applied inside the optimizer",
      why: "The base clips in fp32 in its own pass, reading every gradient one more time before the optimizer reads it again.",
      how: "grad_clipping.py computes the global norm and hands the clip factor to the optimizer, which applies it as a scale in the pass where it already reads each gradient.",
      numerics: "The same clip factor, applied in a different pass.",
      effect: "With the RNG skip below: 1.523x → 1.583x over the row (Dec 4).",
    },
    {
      what: "No checkpoint RNG-state save where nothing is random",
      why: "Gradient checkpointing saves and restores the RNG state around every checkpointed layer so dropout can replay its mask; this row draws no random number in the forward.",
      how: "gradient_checkpointing.py checks, once the model is wrapped, whether any forward draws a random number, and skips the save and restore when none does.",
      numerics: "None.",
    },
    {
      what: "No worker pool forked under a CUDA context",
      why: "Each dataset map inside the launch forked a worker pool after the process held a CUDA context. The fork copies the context's page tables into every worker: 1-4 s per map, whatever its size.",
      how: "coordinated_map.py runs a map in the process once CUDA is initialized, and before that sizes the pool by rows, 512 rows per worker, so small maps stay in the process too.",
      numerics: "None: the same function runs over the same rows.",
      effect:
        "With the batched tokenizer below, start-up at batch 8 went from 39.7 to 35.8 s on Hugging Face Jobs (Dec 9).",
    },
    {
      what: "One batched tokenizer call per split",
      why: "Prompts and completions were tokenized row by row, in Python.",
      how: "prompt_completion.py and group_rows.py tokenize all prompts and all completions of a split in one call, on the fast tokenizer's own threads.",
      numerics: "None: the same tokenizer produces the same ids.",
    },
    {
      what: "Imports only on the path that uses them",
      why: "The GRPO entry point imported every reporting backend and model-family module at start, used or not.",
      how: "The training scripts import the reporting backends, Liger's model registry, the context-parallel family modules, bitsandbytes' converter and the S3 client only on the path that uses them. A CPU test holds them out of the import graph.",
      numerics: "None.",
      effect: "Imports 21.5 → 18.4 s in the Halo image.",
    },
  ],
  anatomy: [
    {
      point: "seq 6k, batch 1",
      base: [
        { label: "Imports", seconds: 26.8 },
        { label: "Config and weights", seconds: 3.7 },
        { label: "Setup and step 1", seconds: 24.1 },
        { label: "Steps 2-100", seconds: 23.1 },
      ],
      ours: [
        { label: "Imports", seconds: 20.8 },
        { label: "Config and weights", seconds: 3.7 },
        { label: "Setup and step 1", seconds: 18.3 },
        { label: "Steps 2-100", seconds: 8.4 },
      ],
    },
    {
      point: "seq 6k, batch 8",
      base: [
        { label: "Imports", seconds: 26.3 },
        { label: "Config and weights", seconds: 3.0 },
        { label: "Setup and step 1", seconds: 25.3 },
        { label: "Steps 2-100", seconds: 69.6 },
      ],
      ours: [
        { label: "Imports", seconds: 20.9 },
        { label: "Config and weights", seconds: 3.7 },
        { label: "Setup and step 1", seconds: 15.4 },
        { label: "Steps 2-100", seconds: 33.7 },
      ],
    },
  ],
  anatomyTitle: "Steps shrink 2-3x and every start-up phase but the weight load gets shorter",
  anatomyCaption:
    "One launch per side and point, the repeat whose start-up is the median, split at its log lines. At batch 1, this branch's step 1 includes about 4 s of CUDA-graph capture; every later step replays the graph.",
  diagram: "grpo-step",
  diagramCaption:
    "The step at batch 1 and at batch 8, and the start-up, on the base (left) and on this branch (right). Numbered boxes are the changes below.",
  ladder: {
    caption:
      "Speedup at each point after each stage, as full kit rows with 3 repeats per side on one H200. The first three ran against base e4048dd7 and the last against f08583f6, the competition's base. Packing makes batch 8; the replayed step makes batch 1. The last stage leaves the step where it was and takes 12-15 s off start-up, which shows in the whole-launch gain, not here.",
    pointLabels: points.map((p) => p.label),
    stages,
  },
  lossGap: {
    point: "seq 6k, batch 8",
    title:
      "At batch 8 the loss gap stays inside the base's own run-to-run spread at 61 of 100 steps",
    mode: "absolute",
    gap: [
      0.0002, -0.0002, 0.0002, 0.0001, -0.0002, 0.0001, 0.0001, -0.0002, -0.0001, -0.0001, 0.0001,
      -0.0001, -0.0001, 0.0001, 0.0003, -0.0001, -0.0006, 0.0005, 0.0, 0.0003, 0.0, 0.0002, 0.0,
      0.0001, 0.0006, -0.0004, 0.0004, 0.0002, 0.0004, -0.0006, -0.0004, 0.0004, 0.0012, -0.0,
      0.0005, -0.0, 0.0002, 0.0006, -0.0001, 0.0009, -0.0002, -0.0004, 0.0008, -0.0009, 0.0018,
      0.0004, -0.0006, 0.0009, -0.0007, -0.0011, -0.0002, 0.0019, -0.0008, 0.0016, 0.0012, 0.0019,
      0.0002, 0.0003, -0.0011, 0.0005, -0.0012, -0.0008, 0.0006, 0.0004, -0.0002, -0.0005, -0.0001,
      -0.0003, 0.0, -0.0004, -0.001, -0.001, -0.0073, -0.0008, 0.0033, 0.002, 0.0012, -0.001, 0.001,
      -0.0006, -0.0001, -0.0028, 0.0016, -0.0006, -0.0018, 0.0008, 0.0038, 0.0238, -0.0099, 0.0173,
      0.014, 0.0167, -0.0069, 0.0077, 0.0022, 0.0029, 0.0141, 0.0068, 0.0097, -0.0001,
    ],
    lo: [
      0.0, -0.0001, -0.0001, -0.0002, -0.0002, -0.0, -0.0001, -0.0002, -0.0001, -0.0001, -0.0003,
      -0.0002, -0.0004, -0.0003, -0.0, -0.0005, -0.0009, -0.0001, -0.0002, -0.0, -0.0003, -0.0001,
      -0.0002, -0.0004, -0.0004, -0.0009, -0.0004, -0.0006, -0.0, -0.002, -0.0003, -0.0001, -0.0002,
      -0.0001, -0.0009, -0.0002, -0.0003, -0.0003, -0.0007, -0.0003, -0.0003, -0.001, -0.0004,
      -0.0023, -0.0018, -0.0004, -0.0003, -0.0006, -0.0, -0.0024, -0.0004, -0.0005, -0.0016,
      -0.0021, -0.0011, -0.0004, -0.0005, -0.0011, -0.0002, -0.0015, -0.0011, -0.002, -0.0001,
      -0.0003, -0.0, -0.0004, -0.0001, -0.0026, -0.0004, -0.0008, -0.0009, -0.0014, -0.0148,
      -0.0002, -0.0, -0.0001, -0.0004, -0.0018, -0.0005, -0.0009, -0.0042, -0.0111, -0.0034,
      -0.0014, -0.0015, -0.0027, -0.0013, -0.0158, -0.0221, -0.0, -0.0158, -0.0077, -0.0035,
      -0.0048, -0.0054, -0.0106, -0.006, -0.0014, -0.012, -0.0008,
    ],
    hi: [
      0.0, 0.0001, 0.0004, 0.0, 0.0, 0.0001, 0.0, 0.0, 0.0, 0.0001, 0.0001, 0.0, 0.0001, 0.0001,
      0.0005, 0.0003, 0.0001, 0.0, 0.0001, 0.0005, 0.0, 0.0004, 0.0, 0.0, 0.0005, 0.0001, 0.0005,
      0.0002, 0.0002, 0.0, 0.0003, 0.0005, 0.0002, 0.0018, 0.0004, 0.0004, 0.0001, 0.0001, 0.0006,
      0.0018, 0.0012, 0.0001, 0.0008, 0.0, 0.0003, 0.0, 0.0001, 0.0024, 0.0005, 0.0005, 0.0007,
      0.0005, 0.0, 0.0015, 0.0019, 0.0028, 0.0005, 0.0013, 0.0011, 0.0002, 0.0004, 0.0015, 0.0029,
      0.0001, 0.0007, 0.0006, 0.0003, 0.0004, 0.0006, 0.0018, 0.0012, 0.0008, 0.0001, 0.0001,
      0.0011, 0.0052, 0.0005, 0.0001, 0.0081, 0.0003, 0.0007, 0.0023, 0.0029, 0.0051, 0.0009,
      0.0032, 0.0044, 0.018, 0.0152, 0.0127, 0.0096, 0.0123, 0.0198, 0.0055, 0.0078, 0.0074, 0.0102,
      0.0024, 0.0088, 0.0018,
    ],
    bandLabel: "the base's own spread",
    caption:
      "This branch's loss minus the base's at every step, medians over three launches per side. The shaded band is how far the base's own three launches sit from their median. The GRPO loss is a policy-gradient objective near zero, so absolute gaps are shown. The kit checks this row's step-1 loss (1%) and mean loss, and both passed on every repeat.",
  },
  lossCurve,
  numerics,
  numericsNote:
    "The GRPO loss is a policy-gradient objective, so it sits near zero and changes sign from step to step; compare the gap with the base's own spread in the last column. Every kit check (finite_loss, batch_digests, step1_loss, loss_mean) passed on every repeat, and batch_digests shows both sides trained on the same batches.",
  headroom: [
    "Start-up is still 40-43 s, 54-84% of a launch. CUDA-graph capture takes about 4 s of it and the dataset maps about 9 s; both could move to a cached artifact keyed to the data and the checkout.",
    "Imports are still about 18 s, mostly torch, transformers and TRL, which pulls wandb in on its own import path.",
    "Batch 8 runs one varlen call per micro-batch but still launches eager kernels around it; a graph per packed length would do for batch 8 what the replayed step did for batch 1.",
  ],
  differences: [
    "Each fast path refuses the layouts it cannot keep bit-identical and logs why, so a run that hits one trains the base way and says so.",
    "The packed backward takes its determinism from the run's switch instead of forcing it. batch_digests passes on every repeat, so the batches one side trains on are the ones the other side trains on.",
    "Step-1 loss and the mean loss stay inside the kit's band at both points.",
  ],
  runNotes: [
    "Samples per second per GPU go from 7.05 to 16.7 over the row's two points, a gain of 2.3625: 2.70x at batch 1 and 2.07x at batch 8.",
    "Every check passed on every repeat, and peak memory is 30.1 GiB against 31.5 GiB at batch 1.",
  ],
  reproduce: [
    {
      label: "One point",
      code: "python scripts/benchmarks/reference/compare.py measure qwen3-4b-offline-grpo-1gpu --point 6144x1",
      note: "One H200, one GPU.",
    },
    {
      label: "The whole row",
      code: "python scripts/benchmarks/reference/compare.py run qwen3-4b-offline-grpo-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
    },
  ],
  reproduceNote:
    "Run the command in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, each with its own --root: the last line of both holds the same batch_digests_sha256.",
  platforms: [
    {
      name: "Modal",
      use: "The measured full row on one H200, and the A/B launches for the 16-CPU rows.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Two-point A/B runs of the start-up changes on one H200, the import-time profiles and CPU tests, the earlier full rows, and the kit rows on the cpu-xl flavor for the tokenization and data-processing work.",
    },
  ],
  buildsOn: [
    "FlashAttention 3 through the flash backend Halo already loads: one varlen call per packed micro-batch.",
  ],
  limits: [
    "The row has two points, 6,144 tokens at batch 1 and at batch 8, and both are measured.",
    "The replayed step needs per_device_train_batch_size: 1 and a model family whose forward captures. Elsewhere the eager step runs, at the base speed.",
    "The gain at batch 8 is smaller than at batch 1, 2.07x against 2.70x: the per-row attention saving shrinks as rows fill the batch.",
  ],
};
