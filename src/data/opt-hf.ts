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
    "Offline GRPO fine-tunes Qwen3-4B on completions that were already generated and scored ahead of time. Because no generation sits in the loop, every step is pure forward, backward, and optimizer math across 6,144-token rollouts.",
    "On stock Halo, a 141 GB H200 spent most of each step waiting on Python: launching thousands of tiny kernels one by one at batch 1, running eight separate padded attention calls at batch 8, and discarding every layer's activations to save memory the GPU was never close to filling. Removing those four layers of overhead triples training step throughput (3.10x), trims 16–21 s off cold start-up, and finishes a full 100-step launch 1.84x sooner.",
  ],
  title: "Qwen3-4B offline GRPO: steps 3.10x faster, start-up 16-21 s shorter",
  model: "Qwen/Qwen3-4B-Instruct-2507",
  row: "qwen3-4b-offline-grpo-1gpu",
  category: "other",
  hardware: "1× H200",
  abstract: [
    "Offline GRPO trains on pre-scored 6,144-token rollouts with no generation phase to hide behind — every millisecond is forward, backward, optimizer, or launch tax. On one H200, stock Halo hits four distinct walls: batch 1 is host launch-bound at 234 ms/step eager; batch 8 runs eight separate padded SDPA calls, per-tensor AdamW across 398 parameters, and a second fp32 gradient-clip pass; both points recompute all 36 decoder layers despite 141 GB of H200 VRAM; and cold start-up burns 58–59 s per launch — more than double the time spent on 100 batch-1 steps.",
    "We attack all four layers cleanly: packed FlashAttention 3 varlen micro-batches at batch 8, static-varlen CUDA graphs for batch 1, data-planned uncheckpointing paired with Hopper grouped `AdamWBF16` and fused clipping, and a 16–21 s cold-start diet. Training throughput jumps 3.10x (3.0984x geometric mean: 3.40x at batch 1, 2.82x at batch 8), whole launches finish 1.84x faster (1.65x batch 1, 2.04x batch 8), and every kit check passes on every repeat. Each fast path is env-gated, fails closed with a logged reason on unsupported layouts, and keeps shared components (`coordinated_map`, grouped `AdamWBF16`, deferred gradient clip, lazy imports) reusable across single-GPU Hopper runs.",
  ],
  setup: [
    { label: "Machine", value: "One NVIDIA H200 (141 GB), Modal" },
    {
      label: "Row scope",
      value: "6,144 tokens at batch 1 and batch 8, 100 steps per launch (steps 6–100 timed)",
    },
    {
      label: "Head",
      value: "Measured code commit 521a6aea on branch opt-hf-final (manifest HEAD 488a51df)",
    },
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
    "Four layers of waste throttled Qwen3-4B offline GRPO on an H200: 234 ms launch-bound batch-1 steps, eight padded SDPA calls at batch 8, full 36-layer recomputation despite 141 GB of VRAM, and ~58 s of cold start-up. Packed FlashAttention 3 varlen micro-batches, static-varlen batch-1 CUDA graphs, data-planned uncheckpointing, and a 16–21 s start-up diet push steps 3.10x faster and whole launches 1.84x faster.",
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
    "At batch 1, static-varlen markers let FlashAttention 3 run inside a captured forward+backward CUDA graph — collapsing a host-starved 234 ms step to 69 ms (3.40x).",
    "At batch 8, all 8 rows pack into a single unpadded FlashAttention 3 varlen call while Hopper grouped `AdamWBF16`, fused clipping, and data-planned uncheckpointing drop all 36 unnecessary layer checkpoints (2.82x).",
    "A 16–21 s cold-start diet kills post-CUDA fork pools, batches rollout tokenization, skips the unused eval split, and defers optional imports (1.84x end to end, every kit check green).",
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
  totalLayers: 36,
  switches: [
    {
      env: "HALO_ROW_STEP_GRAPHS",
      defaultVal: "1",
      offVal: "0",
      optIn: false,
      label: "Batch-1 CUDA graph replay",
      impact:
        "Lifts batch 1 from 1.09x to 2.55x (250 ms → 40 ms forward+backward); set =0 for eager step.",
    },
    {
      env: "HALO_ROW_STEP_FLASH",
      defaultVal: "1",
      offVal: "0",
      optIn: false,
      label: "FlashAttention 3 inside batch-1 graph",
      impact:
        "Replaces SDPA inside captured graphs (12.9 → 14.6 samples/s at batch 1); set =0 to keep SDPA.",
    },
    {
      env: "HALO_OFFLINE_GC_PLAN",
      defaultVal: "1",
      offVal: "0",
      optIn: false,
      label: "Data-driven checkpoint planner",
      impact:
        "Drops all 36 layer checkpoints on 4B/H200 (batch 8: 23.5 → 32.1 samples/s, 45.9 GiB peak); set =0 for config policy.",
    },
  ],
  phasePoint: phaseLaunch.label,
  phaseBasis:
    "Medians of three launches per side in the same Modal job. Start-up runs from launch to the end of step 1; training steps are steps 2 to 100, the rest of the launch. The kit's rate counts steps 6 to 100.",
  phases: [
    {
      label: "Start-up",
      baseSeconds: phaseLaunch.startBase,
      oursSeconds: phaseLaunch.startOurs,
      note: "Imports, model load, rollout prompt/completion tokenization and dataset maps, checkpointing probe, CUDA-graph capture and step 1. Dataset maps run in-process once CUDA is initialized, splits tokenize in one batched call, the unused eval split is skipped, and optional imports are deferred.",
    },
    {
      label: "Tokenization",
      baseSeconds: null,
      oursSeconds: null,
      note: "Timed inside Start-up above: offline GRPO tokenizes the rollout split during launch setup rather than in a standalone CPU bake.",
    },
    {
      label: "Data processing",
      baseSeconds: null,
      oursSeconds: null,
      note: "Timed inside Start-up above: rollout formatting and maps run during launch setup rather than as a separate CPU-bake phase.",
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
      why: "At batch 8, stock Halo dispatches attention separately for each of the eight rows — padding each row individually so eight small kernels do the work of one.",
      how: "`packed_rows.py` packs the micro-batch end to end into one unpadded sequence and hands its boundaries as `cu_seqlens` to a single variable-length FlashAttention 3 call, forward and backward. Block-diagonal masking isolates every row cleanly at its `cu_seqlens` boundary with zero padding entering attention.",
      numerics:
        "FlashAttention 3's varlen backward honors the run's `FLASH_ATTENTION_DETERMINISTIC` switch instead of overriding it. An earlier packed SDPA attempt failed `loss_mean` at batch 8 from backward scatter; on FlashAttention 3 every repeat passes.",
      effect:
        "Batch 8 jumped from 1.134x (packed SDPA) to 2.060x with a single FlashAttention 3 varlen call (Dec 3).",
    },
    {
      what: "The batch-1 step replayed from a CUDA graph",
      flag: "HALO_ROW_STEP_GRAPHS=0 turns it off",
      why: "One 6,144-token row at batch 1 is small enough that Python dispatch latency — not Hopper math — dictates the 234 ms step time.",
      how: "`row_graphs.py` right-pads each row to a 128-token bucket and captures one full forward+backward CUDA graph on the first step at that bucketed length. Subsequent steps copy the row into static input buffers and replay the entire graph in one launch; out-of-bucket lengths fall back cleanly to eager execution.",
      numerics:
        "Padding positions are masked out of the loss. A dedicated GPU test runs 12 steps both ways and verifies identical loss and gradient norm.",
      effect:
        "Replayed forward+backward drops from 250 ms eager to 40 ms in GPU tests; batch 1 surged from 1.091x to 2.554x over base (Dec 4).",
    },
    {
      what: "Grouped AdamW launch on Hopper",
      why: "Updating 398 tensors one kernel launch at a time burns more time in CPU dispatch than in actual arithmetic on a 4B model.",
      how: "`adamw_bf16.py` enables its multi-tensor grouped launch on `sm_90` and caches launch pointer tables across steps instead of rebuilding them every iteration.",
      numerics:
        "None: a GPU test verifies bit-for-bit equality against the per-tensor update across multiple steps.",
    },
    {
      what: "Gradient clip applied inside the optimizer",
      why: "Stock Halo runs fp32 gradient clipping in a separate pass, streaming every gradient tensor out of HBM twice before updating a single weight.",
      how: "`grad_clipping.py` computes the global norm and hands the scalar clip factor directly to the optimizer, applying it inline during the pass that already reads each gradient.",
      numerics: "Exact same clip factor, folded into the optimizer read pass.",
      effect: "Combined with the RNG skip below: 1.523x → 1.583x across the row (Dec 4).",
    },
    {
      what: "No checkpoint RNG-state save where nothing is random",
      why: "Gradient checkpointing stashes and restores CUDA RNG state around every checkpointed layer to replay dropout masks — even when dropout is zero and no random number is drawn.",
      how: "`gradient_checkpointing.py` inspects the wrapped model once for active stochastic layers (such as `dropout > 0`); finding none, it skips checkpoint RNG save/restore completely.",
      numerics: "None.",
    },
    {
      what: "Checkpointing planned from the data",
      flag: "HALO_OFFLINE_GC_PLAN=0 keeps the config's policy",
      why: "The stock config checkpoints all 36 layers, running every forward twice on a 141 GB H200 that never comes close to running out of memory. Even under the planner's conservative 8 B/param fp32 optimizer-moment budget (~45 GiB static; actual `AdamWBF16` usage is lower, with batch-1 total peak at 30.1 GiB), full activations fit with room to spare.",
      how: "`checkpoint_plan.py` scans the dataset for the widest micro-batch, runs a single uncheckpointed probe forward to measure exact activation bytes per token, and picks the sparsest checkpoint schedule whose predicted peak clears free VRAM with a 1.25x safety margin. Because `Trainer.train` resets checkpointing on startup, the plan installs at step 1. Here it uncheckpoints all 36 layers at both points (predicted 52.6 GiB batch 1 and 97.9 GiB batch 8 vs. 118 GiB budget; actual peaks 30.1 and 45.9 GiB).",
      numerics:
        "None: recomputation reproduces the same forward, and this row draws no random numbers.",
      effect:
        "Single probe launches jump 11.75 → 13.0 samples/s at batch 1 and 23.5 → 32.1 at batch 8, trading idle VRAM (31.6 → 45.9 GiB peak) directly for throughput.",
    },
    {
      what: "FlashAttention 3 inside the batch-1 graph",
      flag: "HALO_ROW_STEP_FLASH=0 keeps the SDPA graph",
      why: "Our first batch-1 CUDA graph ran SDPA's CUTLASS kernel (~7 ms of a 64 ms step). FlashAttention 3 is faster on Hopper, but `transformers` checks sequence packing on the host during every attention call — a host sync that immediately breaks CUDA-graph capture.",
      how: "`segment_markers.py` constructs static varlen metadata (`cu_seq_lens = [0, L]` and `max_length = L` as Python ints) before capture and passes it into every attention call, so FlashAttention 3 never queries the host. Rows using chunked log-probs remain on the eager path.",
      numerics:
        "Different attention kernel, so not bit-identical. Side-by-side GPU tests match step-1 loss and gradient norm within 0.1% and mean loss within 5e-3; on the official row, step-1 loss is 0.8730 vs. 0.8722 (+0.09%) and gradient norm is 3.31 vs. 3.33.",
      effect: "With checkpointing off, single-launch batch 1 climbs from 12.9 to 14.6 samples/s.",
    },
    {
      what: "No eval split when nothing evaluates",
      why: "Even with evaluation disabled (`eval_strategy=no`), stock Halo rendered, tokenized, expanded, and built a generation dataset for the eval split on every cold launch.",
      how: "`offline.py` builds the eval split only when evaluation or a run-start KL reference is actually active, logging the skip explicitly.",
      numerics: "None: the training split is untouched.",
    },
    {
      what: "No worker pool forked under a CUDA context",
      why: "Forking a Python worker pool after CUDA initialization duplicates the CUDA context's page tables into every child process — burning 1–4 s per dataset map regardless of how tiny the split is.",
      how: "`coordinated_map.py` executes dataset maps in-process once CUDA is live, and sizes pre-CUDA pools at 512 rows per worker so small maps never pay fork overhead either.",
      numerics: "None: identical map function over identical rows.",
      effect:
        "Combined with batched tokenization below, batch-8 start-up dropped from 39.7 to 35.8 s on Hugging Face Jobs (Dec 9).",
    },
    {
      what: "One batched tokenizer call per split",
      why: "Rollout prompts and completions were tokenized one row at a time from Python.",
      how: "`prompt_completion.py` and `group_rows.py` pass every prompt and completion in a split through one batched tokenizer call, letting the fast tokenizer parallelize internally.",
      numerics: "None: identical tokenizer, identical token IDs.",
    },
    {
      what: "Imports only on the path that uses them",
      why: "Launching GRPO eagerly imported every reporting backend, model-family module, and optional converter regardless of config.",
      how: "Entrypoint scripts defer reporting backends, Liger's model registry, context-parallel modules, `bitsandbytes`' converter, and the S3 client until the active branch calls them, guarded by a CPU regression test on the import graph.",
      numerics: "None.",
      effect: "Cold imports drop 21.5 → 18.4 s inside the Halo image.",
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
    "Cold start-up still eats 36–43 s — 58–86% of a 100-step launch. Persisting the checkpoint probe, CUDA-graph cache, and prepared dataset maps keyed to the input hash would cut repeat-launch latency further.",
    "Python imports alone still claim 23–26 s on this image, dominated by `torch`, `transformers`, and TRL (which eagerly drags `wandb` onto its import path).",
    "Batch 8 runs one unpadded varlen attention call per micro-batch yet still dispatches eager kernels around it; fusing adjacent norm and projection chains would tighten the remaining gap to tensor-core utilization.",
  ],
  dropped: [
    "Packed micro-batch CUDA graph buckets at batch 8: implemented and benchmarked on H200, where 4B batch-8 steps are already compute-bound — zero step speedup for ~9 s of extra graph-capture time.",
    "Packed micro-batch SDPA attention: stalled at 1.134x on batch 8 and tripped `loss_mean` on backward run-to-run scatter; replaced by FlashAttention 3 varlen (2.060x at that stage, passing every repeat).",
  ],
  differences: [
    "Each fast path refuses the layouts it cannot handle and logs why, so a run that hits one trains the base way and says so. The flash row graph runs a different attention kernel at batch 1, so that point is not bit-identical to the base.",
    "The packed backward takes its determinism from the run's switch instead of forcing it. batch_digests passes on every repeat, confirming both sides train on identical micro-batches across every repeat.",
    "Step-1 loss (+0.09% at batch 1: 0.8722 → 0.8730; +0.09% at batch 8: 0.1147 → 0.1148) and mean loss stay inside the kit's bands, step-1 gradient norm matches (3.31 vs. 3.33 at batch 1; 1.37 vs. 1.37 at batch 8), and the update record matches 398/398 parameters on every repeat.",
  ],
  runNotes: [
    "Samples per second per GPU go from 6.96 to 21.6 over the row's two points, a row gain of 3.0984x (3.40x at batch 1, 2.82x at batch 8).",
    "Every check passed on every repeat. Peak memory is 30.1 GiB against 31.5 GiB at batch 1 and 45.9 GiB against 31.6 GiB at batch 8, where no layer is checkpointed.",
  ],
  reproduce: [
    {
      label: "One point",
      code: "python scripts/benchmarks/reference/compare.py measure qwen3-4b-offline-grpo-1gpu --point 6144x1",
      note: "One H200, ~1–2 minutes for one launch of the current checkout.",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run qwen3-4b-offline-grpo-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "One H200, ~16 launches across both points (1 warm-up + 3 measured per side per point).",
    },
  ],
  reproduceNote:
    "For single-point verification, run compare.py measure in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch with separate --root paths; both print the same batch_digests_sha256. For the official score, compare.py run interleaves both commits automatically in one job.",
  platforms: [
    {
      name: "Modal",
      use: "Official 3-repeat H200 full-row measurement, stage A/B runs, and CUDA-graph equivalence tests.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Earlier full-row H200 baselines, two-point A/B checks of the start-up changes, in-image import-time profiles, and CPU convention tests.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in Halo results showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the cross-track benchmark comparison workbench, interactive stage/point ablation & phase-waterfall explorer, Amdahl run-length calculator, and live compare.py command & HALO_* flag builder.",
    },
  ],
  buildsOn: [
    "FlashAttention 3 through the flash backend Halo already loads: one varlen call per packed micro-batch.",
  ],
  limits: [
    "The row has two points, 6,144 tokens at batch 1 and at batch 8, and both are measured.",
    "The replayed step needs per_device_train_batch_size: 1 and a model family whose forward captures. Elsewhere the eager step runs, at the base speed.",
    "The gain at batch 8 is smaller than at batch 1, 2.82x against 3.40x: the per-row attention saving shrinks as rows fill the batch.",
    "The checkpointing plan trades memory for speed: on a GPU or model where activations do not fit, it checkpoints as many layers as needed and the gain from it shrinks.",
    "Shared components (coordinated_map, grouped AdamWBF16 on Hopper, deferred fp32 gradient clip, and deferred entrypoint imports) live in core Halo modules and benefit other single-GPU Hopper runs without changing GRPO-specific paths.",
  ],
};
