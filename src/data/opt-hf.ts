import type { Launch, LossCurve, NumericsRow, OptEntry, OptPoint, Stage } from "./types";

const checks = ["finite_loss", "batch_digests", "step1_loss", "loss_mean"].map((name) => ({
  name,
  ok: true,
}));

const points: OptPoint[] = [
  { label: "seq 6k, batch 1", base: 4.2798, ours: 14.5534, peakBase: 31.5, peakOurs: 30.1, checks },
  {
    label: "seq 6k, batch 8",
    base: 11.334,
    ours: 31.997,
    peakBase: 31.6,
    peakOurs: 45.9,
    checks,
  },
];

const launches: Launch[] = [
  { label: "seq 6k, batch 1", startBase: 59.1, startOurs: 42.8, wholeBase: 82.1, wholeOurs: 49.7 },
  { label: "seq 6k, batch 8", startBase: 57.9, startOurs: 36.4, wholeBase: 127.7, wholeOurs: 62.6 },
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
    source: "Full row, Modal H200, Dec 9, base f08583f6",
    gain: 2.3625,
    points: [2.697, 2.069],
  },
  {
    label: "+ planned checkpointing, flash row",
    adds: "No checkpointing where the data fits; FlashAttention 3 in the batch-1 graph; no unused eval split",
    source: "Full row, Modal H200, Dec 9, base f08583f6 (the submitted result)",
    gain: 3.0984,
    points: points.map((p) => p.ours / p.base),
  },
];

const lossCurve: LossCurve = {
  point: "seq 6k, batch 8",
  base: [
    0.1147, -0.0712, -0.2885, -0.0654, -0.1201, -0.0761, -0.132, -0.1983, 0.2867, -0.3777, -0.2073,
    0.1547, -0.2478, 0.1197, 0.2182, 0.1035, -0.5517, 0.4626, -0.1338, -0.3393, -0.5658, 0.1537,
    -0.2415, -0.2855, 0.1213, -0.4301, 0.1751, -0.1466, -0.1592, -0.5531, -0.3296, 0.0299, 0.3291,
    -0.2727, -0.1154, -0.2771, -0.1689, -0.2497, -0.1272, -0.4324, -0.0619, 0.1936, -0.3668, 0.3494,
    -0.3197, -0.4118, 0.0691, -0.0847, 0.0227, 0.1677, -0.2192, -0.3061, -0.0245, -0.4824, -0.1825,
    -0.1759, -0.3715, -0.0877, -0.4634, 0.0494, -0.0642, -0.3142, -0.2208, -0.0896, -0.2241, 0.0265,
    -0.264, 0.2365, -0.1022, -0.1388, -0.0228, -0.1956, 0.0164, -0.0335, -0.0683, -0.377, 0.0992,
    -0.3318, -0.297, -0.3351, -0.0769, 0.4227, -0.1895, 0.1557, -0.1599, 0.3515, -0.064, -0.2929,
    -0.0906, 0.0323, 0.0655, -0.0073, -0.3006, -0.203, -0.2876, -0.0058, 0.2593, -0.4337, -0.1268,
    -0.2001,
  ],
  ours: [
    0.1148, -0.0715, -0.2882, -0.0655, -0.1201, -0.0761, -0.1319, -0.1983, 0.2867, -0.3777, -0.2072,
    0.155, -0.2479, 0.12, 0.2181, 0.1035, -0.5519, 0.4643, -0.1338, -0.3398, -0.5667, 0.1539,
    -0.242, -0.2854, 0.1214, -0.431, 0.1766, -0.1472, -0.1589, -0.5541, -0.3296, 0.0302, 0.3291,
    -0.2733, -0.1148, -0.2772, -0.1703, -0.25, -0.1279, -0.4316, -0.0622, 0.1939, -0.3684, 0.3489,
    -0.3204, -0.4119, 0.0688, -0.0834, 0.0229, 0.1656, -0.2193, -0.3027, -0.0219, -0.4751, -0.1801,
    -0.1754, -0.3699, -0.0879, -0.4635, 0.0483, -0.064, -0.3133, -0.2206, -0.088, -0.2246, 0.0258,
    -0.264, 0.2376, -0.1033, -0.1385, -0.0236, -0.1956, 0.0205, -0.0321, -0.069, -0.3741, 0.0974,
    -0.3274, -0.2942, -0.337, -0.0742, 0.4248, -0.1872, 0.1548, -0.157, 0.3539, -0.0692, -0.3235,
    -0.0999, 0.0164, 0.0837, -0.0042, -0.3624, -0.2041, -0.2988, -0.0096, 0.2576, -0.4305, -0.1301,
    -0.2019,
  ],
};

const numerics: NumericsRow[] = [
  {
    point: "seq 6k, batch 1",
    step1Base: 0.8722,
    step1Ours: 0.873,
    meanBase: 0.0011,
    meanOurs: 0.0013,
    baseRange: [0.0008, 0.0015],
  },
  {
    point: "seq 6k, batch 8",
    step1Base: 0.1147,
    step1Ours: 0.1148,
    meanBase: -0.1179,
    meanOurs: -0.118,
    baseRange: [-0.1198, -0.1158],
  },
];

const phaseLaunch = launches[0]!;

export const optHf: OptEntry = {
  slug: "opt-hf",
  track: "optimization",
  plainWords: [
    "This entry speeds up reinforcement-learning fine-tuning of Qwen3-4B from answers that were already generated and scored. Each training step reads 6,144 tokens of text, works out how to nudge the model, and updates its 4 billion weights.",
    "On the base code the GPU spends much of each step waiting. It starts thousands of tiny jobs one after another, runs attention once per example instead of once per batch, and recomputes work it threw away to save memory it never needed. We removed each of those costs. The same 100 steps now take less than a third of the time, and a whole run, start-up included, finishes 1.84 times sooner.",
  ],
  title: "Qwen3-4B offline GRPO: steps 3.10x faster, start-up 16-21 s shorter",
  model: "Qwen/Qwen3-4B-Instruct-2507",
  row: "qwen3-4b-offline-grpo-1gpu",
  category: "other",
  hardware: "1× H200",
  abstract: [
    "Offline GRPO on Qwen3-4B trains on stored rollouts, so a step is a forward and backward over 6,144-token rows and an optimizer update. On one H200 the base spends much of that step on launches rather than arithmetic: one attention call per row at batch 8, eager kernels at batch 1, a launch per optimizer tensor and an extra clip pass. The row's config also checkpoints every layer, recomputing each forward in the backward although the model fits without it. Each launch spends about 58 s in start-up, more than twice what its 100 measured steps take at batch 1.",
    "This branch packs a micro-batch's rows into one variable-length FlashAttention 3 call, replays the batch-1 step from a CUDA graph that also runs FlashAttention 3, groups the optimizer's launches and folds the clip into them. It plans checkpointing from the data: one probe forward measures activation bytes per token, and the run checkpoints only as many layers as the GPU needs, here none. It also drops work the row never needs: the checkpoint RNG save, worker pools forked after CUDA init, row-by-row tokenization, an eval split nothing evaluates and unused imports.",
    "Over the row's two points the steps run 3.0984x faster, 3.40x at batch 1 and 2.82x at batch 8, with every kit check passing. Start-up drops from 59.1 to 42.8 s and from 57.9 to 36.4 s, so a whole launch runs 1.65x and 2.04x faster: 1.84x over the row.",
    "Each fast path refuses a layout it cannot handle and logs why, so a run that hits one trains the base way and says so. The flash row graph changes the attention kernel at batch 1, so the run is not bit-identical to the base; step-1 loss, step-1 gradient norm and the mean loss stay inside the kit's bands.",
  ],
  setup: [
    { label: "Hardware", value: "One NVIDIA H200 (141 GB), Modal" },
    {
      label: "Reference row",
      value: "qwen3-4b-offline-grpo-1gpu: 6,144 tokens at batch 1 and batch 8, 100 steps a launch",
    },
    { label: "Base", value: "f08583f6, the Halo 1.3.0 competition branch" },
    { label: "Head", value: "521a6aea; submitted as opt-hf-final" },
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
    {
      label: "Cost",
      value: "Under an hour of one H200 for the full row and the GPU tests, about $5 on Modal",
    },
  ],
  summary:
    "At one row per step the GPU waits on kernel launches, at eight it runs attention eight times, and at both it recomputes every layer it never needed to checkpoint. We replay the one-row step from a flash CUDA graph, pack the eight rows into one attention call, checkpoint only what memory requires, and cut start-up work the row never needed.",
  kpis: [
    {
      value: "3.10x",
      label: "Training steps",
      detail: "Row gain over 2 points: 6.96 → 21.6 samples/s/GPU",
    },
    {
      value: "1.84x",
      label: "Whole launch",
      detail: "Start-up plus 100 steps, geometric mean over the row",
    },
    {
      value: "−16 to −21 s",
      label: "Start-up per launch",
      detail: "59.1 → 42.8 s at batch 1, 57.9 → 36.4 s at batch 8",
    },
    {
      value: "69 ms",
      label: "One batch-1 step",
      detail: "Against 234 ms on the base, optimizer included",
    },
  ],
  inShort: [
    "At batch 1 the whole forward and backward replays from one CUDA graph running FlashAttention 3, so a step costs one launch instead of thousands: 3.40x.",
    "At batch 8 the rows of a micro-batch run as one variable-length FlashAttention 3 call instead of eight padded ones, and no layer is recomputed in the backward: 2.82x.",
    "Start-up loses 16-21 s: no worker pools forked after CUDA init, one batched tokenizer call, no unused eval split, fewer imports. A whole launch runs 1.84x faster.",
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
      term: "Row and kit",
      meaning:
        "A row is one of the competition's reference workloads: a model, a training config and the points (sequence length and batch size) it is measured at. The kit is the competition's benchmark harness: it runs the base and this branch side by side on each point and applies the correctness checks.",
    },
    {
      term: "SDPA",
      meaning: "PyTorch's built-in scaled-dot-product attention, the attention path the base uses.",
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
      note: "Imports, model load, the rollout buffer's tokenization and maps, the checkpointing probe, CUDA-graph capture and step 1. Dataset maps stop forking a worker pool once the process holds a CUDA context, prompts and completions are tokenized in one batched call, the eval split is no longer rendered when nothing evaluates, and unused backends are no longer imported.",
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
      note: "Also prepared before the launch, as above.",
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
      what: "Checkpointing planned from the data",
      flag: "HALO_OFFLINE_GC_PLAN=0 keeps the config's policy",
      why: "The row's config checkpoints all 36 layers, so every backward reruns the forward. Qwen3-4B with AdamWBF16 needs about 45 GiB of static memory on a 141 GB GPU, so the activations of even the widest micro-batch fit without recomputation.",
      how: "checkpoint_plan.py finds the longest micro-batch the dataset can form, runs one probe forward with every layer plain to measure activation bytes per token, and picks the sparsest policy whose predicted peak fits the free memory with a 1.25x margin. Trainer.train switches checkpointing on for every layer when it starts, so the plan lands at the first training step. Here the plan is no checkpointing at either point: a predicted 52.6 GiB peak at batch 1 and 97.9 GiB at batch 8 against a 118 GiB budget. The prediction is cautious by design: the measured peaks are 30.1 and 45.9 GiB.",
      numerics:
        "None: recomputation reruns the same forward, and the run draws no random number in it.",
      effect:
        "In single probe launches: 11.75 → 13.0 samples/s at batch 1 and 23.5 → 32.1 at batch 8. Peak memory at batch 8 rises from 31.6 to 45.9 GiB.",
    },
    {
      what: "FlashAttention 3 inside the batch-1 graph",
      flag: "HALO_ROW_STEP_FLASH=0 keeps the SDPA graph",
      why: "The replayed row ran SDPA's cutlass kernel, about 7 ms of a 64 ms step. FlashAttention 3 is faster on Hopper, but transformers decides at each call whether a batch is packed by reading the sequence layout from the host, which a CUDA graph cannot capture.",
      how: "segment_markers.py builds a static varlen set for each captured length before the capture, cu_seq_lens [0, L] and max_length L as Python ints, and the row step passes it to every attention call, so FlashAttention never asks the host. A row that runs chunked log-probs keeps the eager step.",
      numerics:
        "A different attention kernel, so not bit-identical. A GPU test runs the flash and SDPA graphs side by side and finds equal step-1 loss and gradient norm and a mean loss within 5e-3; on the row the step-1 loss is 0.8730 against the base's 0.8722.",
      effect:
        "In its own pair of single launches with checkpointing off, batch 1 went from 12.9 to 14.6 samples/s.",
    },
    {
      what: "No eval split when nothing evaluates",
      why: "The script rendered, tokenized and expanded the eval split, and built a generation dataset from it, on a run whose eval strategy is no.",
      how: "offline.py prepares the eval split only when the run evaluates or scores a run-start KL reference, and logs that it skipped it.",
      numerics: "None: the training split is the same.",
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
        { label: "Imports", seconds: 31.4 },
        { label: "Config and weights", seconds: 3.5 },
        { label: "Setup and step 1", seconds: 24.3 },
        { label: "Steps 2-100", seconds: 23.0 },
      ],
      ours: [
        { label: "Imports", seconds: 25.5 },
        { label: "Config and weights", seconds: 3.9 },
        { label: "Setup and step 1", seconds: 13.3 },
        { label: "Steps 2-100", seconds: 6.9 },
      ],
    },
    {
      point: "seq 6k, batch 8",
      base: [
        { label: "Imports", seconds: 28.8 },
        { label: "Config and weights", seconds: 2.9 },
        { label: "Setup and step 1", seconds: 26.2 },
        { label: "Steps 2-100", seconds: 69.8 },
      ],
      ours: [
        { label: "Imports", seconds: 22.7 },
        { label: "Config and weights", seconds: 2.9 },
        { label: "Setup and step 1", seconds: 10.9 },
        { label: "Steps 2-100", seconds: 25.2 },
      ],
    },
  ],
  anatomyTitle:
    "Steps shrink about 3x and setup plus step 1 halves; the weight load stays where it was",
  anatomyCaption:
    "One launch per side and point, the repeat whose start-up is the median, split at its log lines. Imports run from launch to the model config load, about 1 s of it dataset loading. This branch's setup includes the checkpointing probe, about 2 s at batch 1 and 4 s at batch 8, and at batch 1 step 1 includes the CUDA-graph capture; every later step replays the graph.",
  diagram: "grpo-step",
  diagramCaption:
    "The step at batch 1 and at batch 8, and the start-up, on the base (left) and on this branch (right). Numbered boxes are the changes below.",
  ladder: {
    caption:
      "Speedup at each point after each stage, as full kit rows with 3 repeats per side on one H200. The first three ran against base e4048dd7 and the last two against f08583f6, the competition's base. Packing makes batch 8; the replayed step makes batch 1. The start-up stage changes no step code. It is also the first row measured against f08583f6, so its small moves at each point come from the new base and run-to-run scatter; its own gain shows in the whole-launch numbers, not here. The last stage drops checkpointing at both points and puts FlashAttention 3 in the batch-1 graph.",
    pointLabels: points.map((p) => p.label),
    stages,
  },
  lossGap: {
    point: "seq 6k, batch 8",
    title:
      "At batch 8 the loss gap stays inside the base's own run-to-run spread at 54 of 100 steps",
    mode: "absolute",
    gap: [
      0.0002, -0.0003, 0.0003, -0.0001, -0.0001, -0.0, 0.0001, 0.0001, -0.0001, -0.0, 0.0001,
      0.0002, -0.0001, 0.0003, -0.0001, -0.0, -0.0002, 0.0016, -0.0, -0.0005, -0.0009, 0.0002,
      -0.0005, 0.0002, 0.0001, -0.0009, 0.0016, -0.0006, 0.0003, -0.001, -0.0, 0.0003, 0.0, -0.0005,
      0.0005, -0.0001, -0.0014, -0.0003, -0.0007, 0.0007, -0.0003, 0.0003, -0.0016, -0.0004,
      -0.0006, -0.0001, -0.0003, 0.0013, 0.0002, -0.0021, -0.0001, 0.0034, 0.0026, 0.0072, 0.0024,
      0.0005, 0.0016, -0.0002, -0.0001, -0.0011, 0.0002, 0.0009, 0.0003, 0.0016, -0.0005, -0.0007,
      0.0001, 0.0011, -0.0011, 0.0003, -0.0008, -0.0, 0.004, 0.0015, -0.0007, 0.0029, -0.0018,
      0.0044, 0.0028, -0.0018, 0.0027, 0.0022, 0.0023, -0.0009, 0.0029, 0.0024, -0.0052, -0.0306,
      -0.0093, -0.0159, 0.0182, 0.003, -0.0617, -0.0011, -0.0112, -0.0038, -0.0017, 0.0032, -0.0033,
      -0.0018,
    ],
    lo: [
      0.0, -0.0002, -0.0001, -0.0002, -0.0001, -0.0001, -0.0001, -0.0, -0.0002, -0.0, -0.0003,
      -0.0002, -0.0001, -0.0001, -0.0002, -0.0001, -0.0, -0.0017, -0.0, -0.0005, -0.0001, -0.0007,
      -0.0003, -0.0003, -0.0, -0.0006, -0.0005, -0.0001, -0.0003, -0.0009, -0.0006, -0.0, -0.0005,
      -0.0005, -0.0006, -0.0004, -0.0004, -0.0004, -0.0001, -0.0002, -0.0013, -0.0006, -0.0011,
      -0.001, -0.0003, -0.0001, -0.0014, -0.0001, -0.0005, -0.0008, -0.0019, -0.0028, -0.0015, -0.0,
      -0.0001, -0.0006, -0.0012, -0.001, -0.0005, -0.004, -0.0007, -0.0007, -0.0016, -0.0003,
      -0.0017, -0.0031, -0.0, -0.0074, -0.0003, -0.0009, -0.0013, -0.0026, -0.0427, -0.0104,
      -0.0002, -0.0113, -0.0013, -0.0014, -0.0035, -0.0014, -0.0059, -0.0484, -0.0041, -0.0005,
      -0.003, -0.0342, -0.0061, -0.0254, -0.0092, -0.0154, -0.0294, -0.0248, -0.0537, -0.0081,
      -0.0069, -0.0315, -0.0017, -0.006, -0.0371, -0.0111,
    ],
    hi: [
      0.0, 0.0002, 0.0001, 0.0002, 0.0, 0.0001, 0.0001, 0.0004, 0.0001, 0.0001, 0.0006, 0.0002,
      0.0004, 0.0001, 0.0002, 0.0001, 0.0007, 0.0002, 0.0003, 0.0002, 0.001, 0.0005, 0.0003, 0.0003,
      0.0006, 0.0002, 0.0005, 0.0011, 0.0004, 0.0012, 0.0002, 0.0, 0.0005, 0.0002, 0.0008, 0.0007,
      0.0005, 0.0001, 0.0001, 0.0003, 0.0, 0.0002, 0.0004, 0.0003, 0.0012, 0.0001, 0.0012, 0.002,
      0.0011, 0.0, 0.0001, 0.0057, 0.0017, 0.0053, 0.0019, 0.0002, 0.0007, 0.0011, 0.0015, 0.002,
      0.0006, 0.0005, 0.0014, 0.0015, 0.0006, 0.0, 0.001, 0.0004, 0.0001, 0.0039, 0.0033, 0.0007,
      0.0118, 0.0006, 0.0071, 0.0009, 0.0001, 0.0055, 0.0254, 0.0011, 0.0026, 0.0018, 0.0002,
      0.0015, 0.0007, 0.0016, 0.001, 0.0318, 0.0147, 0.0072, 0.0107, 0.0048, 0.0054, 0.0191, 0.0429,
      0.0086, 0.0009, 0.0479, 0.0029, 0.0125,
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
    "Start-up is still 36-43 s, 58-86% of a launch. The checkpointing probe, CUDA-graph capture and the dataset maps could all move to a cached artifact keyed to the data and the checkout.",
    "Imports are still 23-26 s on this image, mostly torch, transformers and TRL, which pulls wandb in on its own import path.",
    "Batch 8 runs one varlen call per micro-batch but still launches eager kernels around it. A graph per packed bucket was built and measured; on this 4B row it gained nothing and added about 9 s of capture, so it is not in the branch.",
  ],
  differences: [
    "Each fast path refuses the layouts it cannot handle and logs why, so a run that hits one trains the base way and says so. The flash row graph runs a different attention kernel at batch 1, so that point is not bit-identical to the base.",
    "The packed backward takes its determinism from the run's switch instead of forcing it. batch_digests passes on every repeat, so the batches one side trains on are the ones the other side trains on.",
    "Step-1 loss and the mean loss stay inside the kit's band at both points, and the step-1 gradient norm matches the base: 3.31 against 3.33 at batch 1, 1.37 against 1.37 at batch 8.",
  ],
  runNotes: [
    "Samples per second per GPU go from 6.96 to 21.6 over the row's two points, a gain of 3.0984: 3.40x at batch 1 and 2.82x at batch 8.",
    "Every check passed on every repeat. Peak memory is 30.1 GiB against 31.5 GiB at batch 1 and 45.9 GiB against 31.6 GiB at batch 8, where no layer is checkpointed.",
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
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  buildsOn: [
    "FlashAttention 3 through the flash backend Halo already loads: one varlen call per packed micro-batch.",
  ],
  limits: [
    "The row has two points, 6,144 tokens at batch 1 and at batch 8, and both are measured.",
    "The replayed step needs per_device_train_batch_size: 1 and a model family whose forward captures. Elsewhere the eager step runs, at the base speed.",
    "The gain at batch 8 is smaller than at batch 1, 2.82x against 3.40x: the per-row attention saving shrinks as rows fill the batch.",
    "The checkpointing plan trades memory for speed: on a GPU or model where the activations do not fit, it checkpoints as many layers as needed and the gain from it shrinks.",
  ],
};
