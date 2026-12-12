import type { Launch, LossCurve, NumericsRow, OptEntry, OptPoint, Stage } from "./types";

const checks = [
  "finite_loss",
  "batch_digests",
  "order",
  "data",
  "step1_loss",
  "loss_band",
  "loss_mean",
].map((name) => ({ name, ok: true }));

const points: OptPoint[] = [
  {
    label: "seq 1k, batch 1",
    base: 1533.3,
    ours: 3259.6,
    peakBase: 61.1,
    peakOurs: 73.9,
    planLayers: 52,
    checks,
  },
  {
    label: "seq 1k, batch 16",
    base: 2527.8,
    ours: 4603.3,
    peakBase: 111.8,
    peakOurs: 108.5,
    planLayers: 13,
    checks,
  },
  {
    label: "seq 2k, batch 1",
    base: 2144.0,
    ours: 4686.1,
    peakBase: 64.4,
    peakOurs: 68.0,
    planLayers: 52,
    checks,
  },
  {
    label: "seq 2k, batch 8",
    base: 2507.3,
    ours: 4543.6,
    peakBase: 111.8,
    peakOurs: 108.5,
    planLayers: 13,
    checks,
  },
  {
    label: "seq 4k, batch 1",
    base: 2337.7,
    ours: 5323.4,
    peakBase: 71.2,
    peakOurs: 99.9,
    planLayers: 52,
    checks,
  },
  {
    label: "seq 4k, batch 5",
    base: 2486.3,
    ours: 4363.9,
    peakBase: 125.3,
    peakOurs: 103.3,
    planLayers: 9,
    checks,
  },
  {
    label: "seq 8k, batch 1",
    base: 2413.8,
    ours: 4709.1,
    peakBase: 84.7,
    peakOurs: 109.8,
    planLayers: 29,
    checks,
  },
  {
    label: "seq 8k, batch 2",
    base: 2446.9,
    ours: 4339.7,
    peakBase: 111.8,
    peakOurs: 108.5,
    planLayers: 13,
    checks,
  },
  {
    label: "seq 16k, batch 1",
    base: 2409.0,
    ours: 4226.5,
    peakBase: 111.8,
    peakOurs: 108.6,
    planLayers: 13,
    checks,
  },
  {
    label: "seq 32k, batch 1",
    base: 0,
    ours: 3832.4,
    fits: false,
    oursOnly: true,
    peakOurs: 96.9,
    planLayers: 4,
    checks: [],
  },
];

const launches: Launch[] = [
  { label: "seq 1k, batch 1", startBase: 50.3, startOurs: 48.2, wholeBase: 66.0, wholeOurs: 56.5 },
  {
    label: "seq 1k, batch 16",
    startBase: 53.8,
    startOurs: 48.7,
    wholeBase: 209.4,
    wholeOurs: 134.8,
  },
  { label: "seq 2k, batch 1", startBase: 48.2, startOurs: 46.7, wholeBase: 71.0, wholeOurs: 58.1 },
  {
    label: "seq 2k, batch 8",
    startBase: 55.2,
    startOurs: 48.1,
    wholeBase: 211.9,
    wholeOurs: 135.7,
  },
  { label: "seq 4k, batch 1", startBase: 49.6, startOurs: 45.7, wholeBase: 91.5, wholeOurs: 65.6 },
  {
    label: "seq 4k, batch 5",
    startBase: 55.5,
    startOurs: 50.1,
    wholeBase: 252.6,
    wholeOurs: 163.2,
  },
  { label: "seq 8k, batch 1", startBase: 50.3, startOurs: 48.6, wholeBase: 131.6, wholeOurs: 91.3 },
  {
    label: "seq 8k, batch 2",
    startBase: 53.9,
    startOurs: 52.6,
    wholeBase: 214.6,
    wholeOurs: 143.7,
  },
  {
    label: "seq 16k, batch 1",
    startBase: 56.8,
    startOurs: 50.3,
    wholeBase: 220.0,
    wholeOurs: 143.9,
  },
];

const pointLabels = points.filter((p) => p.fits !== false).map((p) => p.label);

/** Base and head tokens/s/GPU per point, in `pointLabels` order, for each full row. */
const rowPlanOnly: [number, number][] = [
  [1610.7, 3420.3],
  [2539.9, 2873.7],
  [2168.0, 3822.5],
  [2502.7, 2823.5],
  [2373.9, 3232.9],
  [2500.3, 2819.9],
  [2409.3, 2739.1],
  [2460.0, 2768.4],
  [2422.6, 2720.7],
];
const rowWithE4m3: [number, number][] = [
  [1645.7, 3459.9],
  [2538.3, 3738.9],
  [2130.8, 4700.6],
  [2514.7, 3691.7],
  [2355.2, 3487.5],
  [2495.0, 3642.9],
  [2417.8, 3522.6],
  [2458.5, 3568.5],
  [2421.2, 3472.4],
];
const ratios = (row: [number, number][]) => row.map(([b, o]) => o / b);

const stages: Stage[] = [
  {
    label: "Plan and host work",
    adds: "Checkpointing plan, fused norms, grouped AdamW, skipped RNG-state save",
    source: "Full row, Hugging Face Jobs H200, Dec 7",
    gain: 1.2992,
    points: ratios(rowPlanOnly),
  },
  {
    label: "+ e4m3 frozen base",
    adds: "Two e4m3 copies of each frozen weight, gated at 2,048 tokens",
    source: "Full row, Hugging Face Jobs H200, Dec 7",
    gain: 1.5922,
    points: ratios(rowWithE4m3),
  },
  {
    label: "+ head loss, packed LoRA, the rest",
    adds: "Supervised-position loss, packed LoRA, one e4m3 copy, bf16 norm weight, start-up",
    source: "Full row, Modal H200, Dec 9 (the submitted result)",
    gain: 1.9303,
    points: points.filter((p) => p.fits !== false).map((p) => p.ours / p.base),
  },
];

const lossCurve: LossCurve = {
  point: "seq 4k, batch 5",
  base: [
    0.9569, 0.8622, 0.8529, 0.941, 0.8601, 0.8707, 0.8547, 0.7844, 0.8865, 0.9003, 0.8617, 0.777,
    0.8481, 0.8247, 0.9125, 0.9, 0.9051, 0.9164, 0.8388, 0.8629, 0.9135, 0.97, 0.9345, 0.9014,
    0.9042,
  ],
  ours: [
    0.9571, 0.8576, 0.8528, 0.9421, 0.8613, 0.8701, 0.8551, 0.7859, 0.8879, 0.9012, 0.8626, 0.7774,
    0.8496, 0.8253, 0.9121, 0.9015, 0.9056, 0.9189, 0.8398, 0.8645, 0.9138, 0.9701, 0.936, 0.9015,
    0.906,
  ],
};

const numerics: NumericsRow[] = [
  {
    point: "seq 1k, batch 1",
    step1Base: 0.9757,
    step1Ours: 0.9775,
    meanBase: 0.784,
    meanOurs: 0.784,
    baseRange: [0.7834, 0.785],
  },
  {
    point: "seq 1k, batch 16",
    step1Base: 0.8679,
    step1Ours: 0.8696,
    meanBase: 0.8915,
    meanOurs: 0.8921,
    baseRange: [0.8912, 0.8917],
  },
  {
    point: "seq 2k, batch 1",
    step1Base: 1.1906,
    step1Ours: 1.1952,
    meanBase: 0.838,
    meanOurs: 0.8389,
    baseRange: [0.8375, 0.8391],
  },
  {
    point: "seq 2k, batch 8",
    step1Base: 0.9239,
    step1Ours: 0.9244,
    meanBase: 0.8984,
    meanOurs: 0.8977,
    baseRange: [0.898, 0.8987],
  },
  {
    point: "seq 4k, batch 1",
    step1Base: 1.0681,
    step1Ours: 1.071,
    meanBase: 0.8672,
    meanOurs: 0.8681,
    baseRange: [0.8669, 0.8676],
  },
  {
    point: "seq 4k, batch 5",
    step1Base: 0.9569,
    step1Ours: 0.9571,
    meanBase: 0.8816,
    meanOurs: 0.8822,
    baseRange: [0.8815, 0.882],
  },
  {
    point: "seq 8k, batch 1",
    step1Base: 1.0047,
    step1Ours: 1.007,
    meanBase: 0.8776,
    meanOurs: 0.8784,
    baseRange: [0.8776, 0.8781],
  },
  {
    point: "seq 8k, batch 2",
    step1Base: 0.8776,
    step1Ours: 0.8802,
    meanBase: 0.8819,
    meanOurs: 0.8827,
    baseRange: [0.8817, 0.8821],
  },
  {
    point: "seq 16k, batch 1",
    step1Base: 0.8825,
    step1Ours: 0.883,
    meanBase: 0.8862,
    meanOurs: 0.8868,
    baseRange: [0.8862, 0.887],
  },
];

const phaseLaunch = launches[4]!;

export const optMeta: OptEntry = {
  slug: "opt-meta",
  track: "optimization",
  plainWords: [
    "LoRA fine-tuning on Muse Glimmer 30B updates only a tiny set of low-rank adapter matrices while the 30-billion-parameter base model stays completely frozen. Stock Halo still billed every step as if the whole 30B model were training: 16-bit matrix math across every frozen projection, full 202,000-token vocabulary logits at every position, and mandatory activation recomputation across all 52 layers to survive the memory pressure those choices created.",
    "We invert that trade-off: run the frozen base in 8-bit FP8 from a single stored copy, compute loss exclusively on supervised label positions so the 202k-wide logit tensor never materializes, and reinvest every gigabyte freed into uncheckpointing decoder layers. Training steps run 1.93 times faster, whole launches finish 1.43 times faster, and 32,768-token training — which runs out of memory on stock Halo — fits comfortably at 96.9 GiB.",
  ],
  title: "Muse Glimmer 30B LoRA: training steps 1.93x faster on one H200",
  model: "meta-models/Muse-Glimmer-30B",
  row: "muse-glimmer-30b-sft-lora-1gpu",
  category: "sft-step-time",
  hardware: "1× H200",
  summary:
    "LoRA leaves the 30B base completely frozen, yet stock Halo still paid full bf16 weight, 202k-logit, and 52-layer recomputation costs on every step. Quantizing frozen projections to single-copy power-of-two `e4m3`, scoring supervised tokens only, and feeding the freed VRAM straight into an exact checkpoint planner drives 1.93x faster steps, stays under 0.6% loss gap, and fits 32k context on a single H200 where base OOMs.",
  kpis: [
    {
      value: "1.93x",
      label: "Training steps",
      detail: "Row gain over 9 points: 2,289 → 4,418 tokens/s/GPU",
    },
    {
      value: "1.43x",
      label: "Whole launch",
      detail: "Start-up plus 25 steps, geometric mean over the row",
    },
    {
      value: "32k",
      label: "New point that fits",
      detail: "Out of memory on the base; 3,832 tokens/s at 96.9 GiB here",
    },
    {
      value: "0.53%",
      label: "Largest loss gap",
      detail: "Max per-step gap at 4k × 5 (step 2: −0.534%), where the kit allows 5%",
    },
  ],
  inShort: [
    "Frozen weights halve into single-copy `e4m3` FP8 with power-of-two per-row scales (rebuilt transposed on the fly in Triton during backward), while Liger chunked cross-entropy over supervised positions keeps ~36 GB of 202k-wide logits from ever materializing.",
    "An exact step-1 checkpoint planner turns that freed VRAM directly into speed — leaving all 52 layers uncheckpointed at 1k, 2k, and 4k×1, keeping 9–29 layers uncheckpointed at larger shapes, and fitting 32k×1 at 96.9 GiB where stock Halo OOMs.",
    "Every kit check passes on every repeat across all 9 shared points (1.93x steps, 1.43x whole launch), with per-step loss staying under 0.6% of base — less than one-eighth of the kit's 5% tolerance.",
  ],
  glossary: [
    {
      term: "LoRA",
      meaning:
        "Low-rank adapters: small trainable matrices added beside frozen weights. Only they and their optimizer state train.",
    },
    {
      term: "e4m3",
      meaning:
        "An 8-bit floating-point format with 4 exponent and 3 mantissa bits. Hopper GPUs multiply it at twice the bf16 rate.",
    },
    {
      term: "Activation checkpointing",
      meaning:
        "Dropping a layer's activations after the forward pass and recomputing them in the backward: less memory, more compute.",
    },
    {
      term: "Row and kit",
      meaning:
        "A row is one of the competition's reference workloads: a model, a training config and the points (sequence length and batch size) it is measured at. The kit is the competition's benchmark harness: it runs the base and this branch side by side on each point and applies the correctness checks.",
    },
    {
      term: "Row gain",
      meaning:
        "The kit's score: the geometric mean, over the row's points, of this branch's throughput over the base's.",
    },
    {
      term: "Start-up",
      meaning:
        "Process start to the end of step 1: imports, config, weight load, trainer setup and the first step.",
    },
    {
      term: "Whole launch",
      meaning: "Start-up plus every training step of one launch, here 25 steps.",
    },
  ],
  abstract: [
    "On one H200, Muse Glimmer 30B LoRA SFT sweeps 12 sequence-length and batch points from 1k to 32k tokens; because 16k × max equals 16k × 1 (measured once) and both 32k points OOM on base, the kit scores 9 shared points. Across those 9 points, stock Halo pays for frozen bf16 weights (~56 GB), full 202k-vocabulary logits (~36 GB at 16k), fragmented per-adapter PEFT GEMMs, and mandatory 52-layer activation recomputation, preceded by ~50 s of cold start-up.",
    "Six opt-in switches dismantle those costs while keeping PEFT's saved adapter format intact: single-copy power-of-two `e4m3` frozen weights, Liger chunked cross-entropy over supervised positions only, packed `q/k/v` and `gate/up` LoRA projections, exact step-1 memory-budgeted checkpoint planning, bf16 centred RMSNorm weights, and deferred imports with streamed loading. Throughput jumps from 2,288.7 to 4,417.8 tokens/s/GPU (1.9303x geometric mean; 1.75x at 16k to 2.28x at 4k×1), whole launches speed up 1.43x, and 32k×1 trains at 3,832 tokens/s (96.9 GiB). Step-1 loss holds within 0.39% and mean loss within 0.001 of base at every single point.",
  ],
  setup: [
    { label: "Machine", value: "One NVIDIA H200 (141 GB), Modal" },
    {
      label: "Row scope",
      value:
        "1k to 32k tokens, batch 1 and largest batch that fits (9 shared measured points; 16k × max = 16k × 1; 32k fits head only)",
    },
    {
      label: "Head",
      value: "2916b130 (all six switches set) on branch opt-meta-stack",
    },
    {
      label: "Protocol",
      value:
        "compare.py run: both sides in one job, one discarded warm-up launch per side, 3 interleaved repeats per side",
    },
    {
      label: "Metric",
      value:
        "tokens/s/GPU over steps 6 to 25 of a 25-step launch; the row gain is the geometric mean of the per-point speedups",
    },
    {
      label: "Checks",
      value:
        "finite_loss, batch_digests, order, data, step1_loss, loss_band, loss_mean, on every repeat",
    },
    { label: "Cost", value: "About 3 h 20 min of one H200 for the full row" },
  ],
  unit: "tokens/s/GPU",
  pointNoun: "sequence length and batch",
  branch: "opt-meta-stack",
  baseRef: "f08583f6",
  totalLayers: 52,
  switches: [
    {
      env: "HALO_FP8_FROZEN_BASE",
      defaultVal: "1",
      offVal: "0",
      optIn: true,
      label: "Single-copy e4m3 frozen base",
      impact:
        "Runs frozen projections ≥ 2,048 tokens in sm90 FP8 with power-of-two row scales (~28 GB saved vs. two copies).",
    },
    {
      env: "HALO_SUPERVISED_HEAD_LOSS",
      defaultVal: "1",
      offVal: "0",
      optIn: true,
      label: "Supervised-only chunked head loss",
      impact:
        "Skips unlabeled positions and computes Liger chunked CE with softcap, avoiding ~36 GB full logits at 16k.",
    },
    {
      env: "HALO_PACKED_LORA",
      defaultVal: "1",
      offVal: "0",
      optIn: true,
      label: "Packed q/k/v and gate/up LoRA",
      impact:
        "Fuses shared-input lora_A GEMMs and adds lora_B deltas in place with addmm_ (unchanged PEFT layout).",
    },
    {
      env: "HALO_GC_PLAN",
      defaultVal: "1",
      offVal: "0",
      optIn: true,
      label: "Exact memory-budgeted checkpoint plan",
      impact:
        "Converts freed VRAM into 4–52 uncheckpointed top layers (0 recomputed layers at 1k, 2k, 4k×1).",
    },
    {
      env: "HALO_NORM_WEIGHT_RUN_DTYPE",
      defaultVal: "1",
      offVal: "0",
      optIn: true,
      label: "Centred norm weight in bf16",
      impact:
        "Caches 1 + w in bf16 so fused RMSNorm avoids per-call fp32 activation copies and casts.",
    },
    {
      env: "HALO_FAST_START",
      defaultVal: "1",
      offVal: "0",
      optIn: true,
      label: "Threaded pinned safetensors load",
      impact:
        "Cuts local-disk load 9.6 → 3–6 s on HF Jobs (slower on Modal network volume: 13–15 s vs. 10 s).",
    },
  ],
  phasePoint: "seq 4k, batch 1",
  phaseBasis:
    "Medians of three launches per side in the same Modal job. Start-up runs from launch to the end of step 1; training steps are steps 2 to 25, the rest of the launch. The kit's rate counts steps 6 to 25, so its 2.28x at this point is higher than the 2.11x of steps 2 to 25, which include the checkpointing plan's measuring steps.",
  phases: [
    {
      label: "Start-up",
      baseSeconds: phaseLaunch.startBase,
      oursSeconds: phaseLaunch.startOurs,
      note: "Imports, config, weight load, trainer setup and step 1. Imports fell from 26.8 s to 20.1 s on the median launch (20.0 s median across repeats). Modal reads weights from a network volume, where the streamed load took 13–15 s against from_pretrained's 10 s; on a Hugging Face H200 with local disk it took 3–6 s against 9.6 s.",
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
      note: "Steps 2 to 25 at 4,096 tokens, batch 1.",
    },
  ],
  launches,
  points,
  changes: [
    {
      what: "e4m3 frozen base",
      flag: "HALO_FP8_FROZEN_BASE=1",
      why: "Even though LoRA freezes the entire 30B backbone, every step still executes every frozen projection twice in bf16 (forward and input gradient) while parking ~56 GB of bf16 weights in HBM.",
      how: "At load, each frozen weight quantizes once to `e4m3` with one power-of-two scale per output row. Forward dispatches PyTorch scaled matmul against activations quantized per row by a Triton kernel. For the input gradient, a second Triton kernel reconstructs the transposed `e4m3` operand on the fly from that same single copy — exact because power-of-two scales shift exponents without rounding mantissas — eliminating ~28 GB of duplicate transposed weights. Adapters, gradients, and optimizer state remain bf16. Narrow 6656 × 256 linears and micro-batches under 2,048 tokens stay gated on bf16 where quantization overhead beats Hopper FP8 savings.",
      numerics:
        "Frozen GEMMs round through `e4m3`, nudging loss slightly. Every kit loss check passes with wide margin; per-point deltas sit in the Correctness table below.",
      effect:
        "Layered onto the checkpoint plan, two-copy `e4m3` lifted the full row from 1.299 to 1.592 (Dec 7). Dropping the second copy hit 1.441 at 8k × 1 and 1.454 at 4k × 5, slicing peaks 84.7 → 62.8 GiB and 125.3 → 103.4 GiB (103.3 GiB in the final row).",
    },
    {
      what: "Loss on the supervised positions only",
      flag: "HALO_SUPERVISED_HEAD_LOSS=1",
      why: "With a 202k-token vocabulary, projecting every position to logits, softcapping, upcasting, and running cross-entropy burns ~36 GB at 16k tokens — even though SFT supervises completion tokens only.",
      how: "Hidden states whose label is not `-100` gather first, then flow into Liger's chunked fused linear cross-entropy with the logit softcap fused inside the kernel. The full 202k logit matrix never exists in HBM, and gradients scatter straight back to the supervised positions.",
      numerics:
        "Chunked accumulation sums in a different order than monolithic cross-entropy, differing only in the lowest digits.",
      effect:
        "Paired with packed LoRA, 4k × 1 hit 1.941 and 16k × 1 hit 1.526 over base, cutting 16k peak VRAM from 111.8 to 75.8 GiB.",
    },
    {
      what: "Packed LoRA",
      flag: "HALO_PACKED_LORA=1",
      why: "Stock PEFT launches separate small GEMMs for every adapter — `q`, `k`, and `v` each project the exact same normalized input through their own `lora_A` and allocate a fresh copy of the base output for every delta.",
      how: "We concatenate `lora_A` across `q/k/v` and across `gate/up` so one GEMM computes each group's down-projections, then accumulate `lora_B` deltas directly into the base output in place with `addmm_`. Parameter tensors, optimizer state, and saved adapter checkpoints preserve PEFT's standard per-module layout.",
      numerics:
        "Adapters inside a group share one dropout mask instead of drawing separately; every element still drops at p = 0.05.",
      effect: "Measured alongside supervised-position head loss above.",
    },
    {
      what: "An exact checkpointing plan",
      flag: "HALO_GC_PLAN=1",
      why: "Stock Halo checkpoints all 52 layers unconditionally — running every forward pass twice even at 1k tokens where half the H200 sits empty.",
      how: "Step 1 runs fully checkpointed to measure real peak VRAM and exact per-layer activation footprints. From step 2 onward, the planner leaves the top K layers uncheckpointed — picking the largest K whose predicted peak stays inside the card's ~113 GiB safety-margined budget. Here K lands at 52 (zero recomputation) for 1k, 2k, and 4k×1; 29 at 8k×1; 13 at 16k tokens/step; 9 at 4k×5; and 4 at 32k.",
      numerics: "None: skipping recomputation computes the exact same forward activations.",
      effect:
        "Combined with fused norms, grouped AdamW, and host trims, the full row reached 1.299 (2.12x at 1k × 1, Dec 7).",
    },
    {
      what: "Norm weight in the run's dtype",
      flag: "HALO_NORM_WEIGHT_RUN_DTYPE=1",
      why: "Glimmer uses centred RMSNorm (`1 + w`). Stock Halo recomputes `1 + w` in fp32 on every call, forcing an fp32 activation copy and round-trip cast around every norm.",
      how: "`1 + w` is materialized once and held in bf16 so the fused RMSNorm kernel reads bf16 activations and weights straight from memory.",
      numerics: "`1 + w` rounds once to bf16 — at most 1 bf16 ULP per element.",
      effect:
        "Eliminates an fp32 copy and cast at every norm call, previously a visible elementwise hotspot in the 4k × 5 profile.",
    },
    {
      what: "Shorter start-up",
      flag: "HALO_FAST_START=1",
      why: "Cold Modal launches burned ~50 s before step 1 finished: 27 s importing modules, 10 s reading 60 GB of weights, and the rest wiring up the trainer.",
      how: "A thread pool streams safetensors shards into pinned host buffers and pushes them to GPU as they arrive (one rank per node) while resolving the snapshot path once. Independently of the flag, training scripts defer reporting backends, Liger's model registry, context-parallel modules, `bitsandbytes`' converter, and the S3 client until the active branch calls them, verified by a CPU import-graph test.",
      numerics: "None.",
      effect:
        "Imports fell 26.8 → 20.0 s median (20.1 s on the median-start-up launch below) on Modal. On local NVMe (Hugging Face Jobs H200), weight load dropped 9.6 → 3–6 s and 4k × 1 start-up dropped 35.3 → 31.5 s. On Modal's network volume, streamed threads contend and run slower than `from_pretrained` (13–15 s vs. 10 s), holding Modal start-up gain to 1.08x.",
    },
  ],
  anatomy: [
    {
      point: "seq 4k, batch 1",
      base: [
        { label: "Imports", seconds: 26.8 },
        { label: "Config and weights", seconds: 14.4 },
        { label: "Setup and step 1", seconds: 8.3 },
        { label: "Steps 2-25", seconds: 41.9 },
      ],
      ours: [
        { label: "Imports", seconds: 20.1 },
        { label: "Config and weights", seconds: 16.8 },
        { label: "Setup and step 1", seconds: 8.8 },
        { label: "Steps 2-25", seconds: 19.9 },
      ],
    },
  ],
  anatomyTitle: "At 4k, batch 1: steps take half the time, imports 7 s less, weights 2 s more",
  anatomyCaption:
    "One launch per side, the repeat whose start-up is the median, split at its log lines. Imports run from the process start to the first log line. The weight load is slower on this branch on Modal's network volume (13 s against 10 s); on a local disk it took 3-6 s against 9.6 s.",
  diagram: "glimmer-layer",
  diagramCaption:
    "One decoder layer and the head on this branch. Numbered boxes are the changes below; plain boxes run as on the base. The stack on the right is the plan at 4k, batch 5: the top 9 layers keep their activations and the other 43 are recomputed in the backward.",
  ladder: {
    caption:
      "Speedup at each point after each stage, as full rows of the kit with 3 repeats per side. The first two rows ran on Hugging Face Jobs and the last on Modal, all on one H200 against the same base. The plan pays most at batch 1, where memory is free; the e4m3 base lifts every point from 4k up; the last stage lifts 4k and 8k at batch 1 most, because the memory it frees lets the plan leave 52 and 29 layers out of a checkpoint there.",
    pointLabels,
    stages,
  },
  memoryTitle: "Peaks rise where memory was free and fall where the base was at its limit",
  memoryBudget: 113,
  memoryNote:
    "Memory savings feed a closed loop: every gigabyte reclaimed from single-copy `e4m3` weights and supervised-only loss goes straight to the checkpoint planner, which spends it on keeping more layers uncheckpointed. Peaks therefore rise toward the ~113 GiB budget where stock Halo left VRAM idle, and drop sharply where stock Halo hit the wall. At 4k × 5, base peaks at 125.3 GiB with all 52 layers checkpointed; our branch peaks at 103.3 GiB with 9 layers left uncheckpointed. At 32k, base OOMs while our branch trains at 96.9 GiB with 4 layers uncheckpointed.",
  lossGap: {
    point: "seq 4k, batch 5",
    title: "At 4k, batch 5 the loss gap stays under 0.6% at every step; the kit allows 5%",
    mode: "relative",
    gap: [
      0.021, -0.534, -0.023, 0.106, 0.14, -0.069, 0.047, 0.191, 0.158, 0.089, 0.104, 0.051, 0.165,
      0.073, -0.033, 0.178, 0.055, 0.273, 0.119, 0.185, 0.033, 0.01, 0.15, 0.0, 0.188,
    ],
    lo: [
      -1.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0,
      -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0, -5.0,
    ],
    hi: [
      1.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0,
      5.0, 5.0, 5.0, 5.0, 5.0, 5.0,
    ],
    bandLabel: "the kit's band",
    domain: [-6, 6],
    caption:
      "This branch's loss minus the base's at every step, as a percentage of the base's, medians over three launches per side. The shaded band is what the kit's checks allow: 1% at step 1 and at least 5% of the base's loss from step 2. Every repeat at every point stayed inside it.",
  },
  lossCurve,
  numerics,
  numericsNote:
    "Step-1 loss is the first step's loss before any update. Mean loss is over the 25 steps of the median curve. The last column is the spread of the base's own three repeats: the gap to this branch is of the same size as the base's run-to-run spread, and every kit loss check (step1_loss, loss_band, loss_mean) passed on every repeat.",
  headroom: [
    "In a two-step GPU profile at 4k × 5 (10.3 s total GPU kernel time, one commit before final), cuBLAS `sm90` FP8 GEMMs already own 42% of step time — the workload is squarely tensor-core heavy.",
    "bf16 matmuls (`aten::mm` and `addmm` for LoRA projections and narrow linears kept in bf16) take 17%. Moving the 6656 × 256 linears to `e4m3` would require fusing quantization straight into the GEMM prologue to pay back.",
    "RMSNorm forward and backward account for 7%, FlashAttention 3 forward and backward 5%, per-row activation quantization 3%, and LoRA dropout 3% — the last removable by fusing dropout into `lora_A`.",
    "Gating `HALO_FAST_START` to local NVMe while falling back to `from_pretrained` on network volumes would reclaim the 3–5 s lost during Modal weight loads.",
  ],
  dropped: [
    "Keeping two `e4m3` copies per frozen weight (row-major + pre-transposed, measured at 1.592x on Dec 7): ate ~28 GB of VRAM; replaced with power-of-two per-row scales and on-the-fly Triton transpose, handing that memory to the checkpoint planner for 1.93x throughput and a fitting 32k point.",
    "FP8 on narrow 6656 × 256 projections and micro-batches under 2,048 tokens: per-row activation quantization cost more than `sm90` FP8 GEMMs saved, so both remain gated on bf16.",
    "Unconditional streamed shard loading on network volumes: `HALO_FAST_START=1` cut local-disk load from 9.6 s to 3–6 s on Hugging Face Jobs, yet slowed down 10 s → 13–15 s on Modal's network volume (kept honestly documented as a local-disk win and future filesystem-gating target).",
  ],
  extras: [
    "Fused Glimmer norms, AdamWBF16's multi-tensor launch on Hopper, and the skipped checkpoint RNG-state save carry over from this branch's earlier stack.",
  ],
  differences: [
    "Not bit-identical. From 2,048 tokens per micro-batch the frozen base GEMMs run in e4m3, and the head loss is a fused, chunked cross-entropy.",
    "Packed q/k/v and gate/up adapters share one dropout mask per group (each element still drops with p = 0.05) and sum concatenated lora_A + in-place addmm_ deltas with one rounding where PEFT rounded per adapter.",
    "The norm weight 1 + w rounds to bf16 (at most one bf16 ulp per element), and the fused RMSNorm reduces in fp32 blocks where the eager norm summed in order.",
    "Every kit check passes on every repeat (including 728/728 trained parameter updates matching the first base repeat). Step-1 gradient norms differ at 2k × 8 (3.7 → 1.0) and 16k × 1 (4.2 → 1.0) — printed and not judged by the kit because Muse Glimmer exhibits documented bf16 single-row gradient spikes in rows.yaml.",
  ],
  runNotes: [
    "Tokens/s/GPU go from 2,288.7 to 4,417.8 over the row: a gain of 1.9303x over the 9 points both sides fit (1.43x whole launch, from 1.17x at 1k×1 to 1.56x at 2k×8). Every point is outside noise and every check passed on every repeat.",
    "32k fits on this branch, 3,832 tokens/s at 96.9 GiB, and not on the base.",
  ],
  reproduce: [
    {
      label: "One point",
      code: "HALO_GC_PLAN=1 HALO_FP8_FROZEN_BASE=1 HALO_FAST_START=1 \\\nHALO_SUPERVISED_HEAD_LOSS=1 HALO_PACKED_LORA=1 HALO_NORM_WEIGHT_RUN_DTYPE=1 \\\n  python scripts/benchmarks/reference/compare.py measure \\\n  muse-glimmer-30b-sft-lora-1gpu --point 4096x1",
      note: "One H200, ~2 minutes for one launch of the current checkout.",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "HALO_GC_PLAN=1 HALO_FP8_FROZEN_BASE=1 HALO_FAST_START=1 \\\nHALO_SUPERVISED_HEAD_LOSS=1 HALO_PACKED_LORA=1 HALO_NORM_WEIGHT_RUN_DTYPE=1 \\\n  python scripts/benchmarks/reference/compare.py run muse-glimmer-30b-sft-lora-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "One H200, ~3 h 20 min for all points (1 warm-up + 3 interleaved repeats per side).",
    },
  ],
  reproduceNote:
    "Pass all six HALO_* switches to every launch; without them this branch runs Halo's default bf16 fully checkpointed path. Use compare.py measure in separate checkouts for a quick single-point check, or compare.py run to interleave base and head automatically in one job.",
  platforms: [
    {
      name: "Modal",
      use: "Kernel profiling run, three-point full-stack check, official 3-repeat H200 full-row measurement, and earlier two-point A/B runs.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Two-point H200 A/B runs of each individual switch, in-image import-time profiles, CPU tests, and earlier full-row checkpoints.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in Halo results showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the cross-track benchmark comparison workbench, interactive stage/point ablation & phase-waterfall explorer, Amdahl run-length calculator, and live compare.py command & HALO_* flag builder.",
    },
  ],
  buildsOn: [
    "Liger Kernel's fused linear cross-entropy, which Halo already ships, for the supervised-position head loss.",
    "Triton, for the per-row e4m3 activation quantizer and exact on-the-fly weight transpose kernels.",
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra, carried on the branch's shared CPU preparation commits (unused on this GPU training row).",
  ],
  limits: [
    "Tested on Hopper (H200) only. The e4m3 path runs only on frozen LoRA bases and stays off under 2,048 tokens per micro-batch.",
    "The checkpointing plan sizes K from step 1's activation profile; workloads whose later steps see longer sequences or higher supervised-token ratios than step 1 can exceed the predicted peak.",
    "HALO_FAST_START's streamed load runs on one rank per node and is slower than from_pretrained on a network volume.",
    "All six mechanisms are env-gated and preserve PEFT's saved adapter format, so single-copy e4m3 frozen bases, supervised chunked head loss, and exact checkpoint planning generalize cleanly to other single-GPU Hopper LoRA models with large vocabularies.",
  ],
};
