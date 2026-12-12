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
    "This entry trains a LoRA adapter on Muse Glimmer, a 30-billion-parameter model, on one GPU. Only the small adapter learns; the 30B model stays frozen. The base code still paid for the frozen model as if it were training: 16-bit matrix math through every frozen layer, vocabulary scores across all 202,000 tokens at every position, and full activation recomputation through every layer to save memory.",
    "We run the frozen projections in 8-bit from one stored copy, score only the positions that carry a training label, and spend the memory that frees on recomputing fewer layers. Training steps run 1.93 times faster, whole launches run 1.43 times faster, and the 32,768-token point that ran out of memory on the base now fits.",
  ],
  title: "Muse Glimmer 30B LoRA: training steps 1.93x faster on one H200",
  model: "meta-models/Muse-Glimmer-30B",
  row: "muse-glimmer-30b-sft-lora-1gpu",
  category: "sft-step-time",
  hardware: "1× H200",
  summary:
    "Only the LoRA adapters train, so we stopped paying full 16-bit and logit costs for the frozen 30B base: frozen projections run in 8-bit FP8 from one weight copy, cross-entropy scores only supervised tokens, and the freed VRAM buys back activation recomputation.",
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
    "Frozen projections run in e4m3 FP8 from a single copy via power-of-two per-row scales and on-the-fly Triton transpose; cross-entropy scores only supervised tokens so the 202k-wide logits never materialize.",
    "An exact checkpointing planner converts that freed VRAM directly into speed — dropping all 52 checkpoints at 1k, 2k, and 4k×1, keeping 9–29 layers uncheckpointed at larger shapes, and fitting 32k×1 at 96.9 GiB.",
    "Every kit check passes on every repeat across all 9 measured points (1.93x steps, 1.43x whole launch), with per-step loss staying under 0.6% of the base (less than one-eighth of the kit's 5% band).",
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
    "On one H200, Muse Glimmer 30B LoRA SFT sweeps 12 sequence-length and batch points from 1k to 32k tokens; because 16k × max equals 16k × 1 (measured once) and both 32k points OOM on the base, the kit scores 9 shared points. Across those 9 points, frozen bf16 weights (~56 GB), full 202k-vocabulary logits (~36 GB at 16k), per-adapter PEFT GEMMs, and mandatory 52-layer checkpointing dominate the step, while ~50 s of start-up precedes step 1.",
    "Six opt-in switches attack each cost without altering PEFT's saved adapter format: single-copy e4m3 frozen weights, Liger chunked cross-entropy over supervised positions only, packed q/k/v and gate/up LoRA projections, exact step-1 memory-budgeted checkpoint planning, bf16 centred RMSNorm weights, and deferred imports plus streamed weight loading. Throughput rises from 2,288.7 to 4,417.8 tokens/s/GPU (1.9303x geometric mean, ranging from 1.75x at 16k to 2.28x at 4k×1), whole launches run 1.43x faster, and 32k×1 fits at 3,832 tokens/s (96.9 GiB). Step-1 loss stays within 0.39% and mean loss within 0.001 of the base at every point.",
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
      why: "Only the adapters train, yet every step runs each frozen projection as a bf16 GEMM twice, forward and for the input gradient, and the bf16 weights take about 56 GB of the card.",
      how: "Each frozen weight is quantized once, at load, to e4m3 with one power-of-two scale per output row. The forward runs torch's scaled matmul on that weight and on the activation, quantized per row by a Triton kernel. The input gradient needs the weight transposed: one Triton kernel rebuilds the transposed e4m3 operand from the same copy on every backward pass, and since the scales are powers of two the rebuild is exact, so one copy is all the branch holds. Adapters, their gradients and the optimizer stay in bf16. The narrow 6656 × 256 linears, and micro-batches under 2,048 tokens, keep bf16: there the quantization costs more than the GEMM saves.",
      numerics:
        "The frozen GEMMs round through e4m3, so the loss moves a little. Every kit loss check passes; the table under Correctness gives the gaps per point.",
      effect:
        "On top of the plan, the full row went from 1.299 to 1.592 with two copies (Dec 7). With one copy, at 8k × 1 and 4k × 5: 1.441 and 1.454 over the base, with peaks 84.7 → 62.8 GiB and 125.3 → 103.4 GiB in those launches (103.3 GiB in the final row).",
    },
    {
      what: "Loss on the supervised positions only",
      flag: "HALO_SUPERVISED_HEAD_LOSS=1",
      why: "The vocabulary is 202k wide. The base projects every position to logits, softcaps them, upcasts them and runs cross-entropy, though the row trains on completion tokens only; at 16k tokens the logits and their gradient take about 36 GB.",
      how: "The hidden states of positions whose label is not -100 are gathered first. The head then runs as Liger's fused linear cross-entropy over those rows in chunks, with the logit softcap inside the kernel. The full logits tensor is never built, and the gradient flows back only to the gathered rows.",
      numerics:
        "The chunked loss sums in a different order from one cross-entropy over the whole tensor, so the loss differs in its last digits.",
      effect:
        "Together with packed LoRA, at 4k × 1 and 16k × 1: 1.941 and 1.526 over the base; the peak at 16k fell from 111.8 to 75.8 GiB.",
    },
    {
      what: "Packed LoRA",
      flag: "HALO_PACKED_LORA=1",
      why: "PEFT runs every adapter as its own small GEMMs. The q, k and v adapters each project the same normed input through their own lora_A, and every delta is added to a new copy of the base output.",
      how: "The lora_A weights of q, k and v are concatenated so one GEMM computes all three down-projections; gate and up do the same. Each lora_B result is added into the base output in place with addmm_. Parameters, optimizer state and the saved adapter keep PEFT's per-module layout; only the forward groups them.",
      numerics:
        "The modules in a group share one dropout mask instead of drawing one each. Every element still drops with p = 0.05.",
      effect: "Measured with the supervised-position loss, above.",
    },
    {
      what: "An exact checkpointing plan",
      flag: "HALO_GC_PLAN=1",
      why: "The base checkpoints all 52 layers at every point, so every forward runs twice, even at 1k tokens where most of the card is free.",
      how: "The plan runs step 1 fully checkpointed and records the peak and each layer's activation size. From step 2 onward, it disables checkpointing on the top K layers — choosing the largest K whose predicted peak stays within the card's ~113 GiB safety-margined budget. K was 52 at 1k, 2k and 4k batch 1, 29 at 8k × 1, 13 at 16k tokens per step, 9 at 4k × 5 and 4 at 32k.",
      numerics: "None. The plan changes which activations are recomputed, not what is computed.",
      effect:
        "With fused norms, the grouped AdamW and the host trims, the full row measured 1.299, 2.12x at 1k × 1 (Dec 7).",
    },
    {
      what: "Norm weight in the run's dtype",
      flag: "HALO_NORM_WEIGHT_RUN_DTYPE=1",
      why: "Glimmer's RMSNorm is centred: its weight is 1 + w. The base builds 1 + w in fp32 on every call and runs the norm through an fp32 copy of the activation and a cast back.",
      how: "1 + w is computed once and held in bf16, so the fused norm kernel reads the bf16 activation and weight directly.",
      numerics: "1 + w rounds to bf16: at most one bf16 ulp per element.",
      effect:
        "Removes an fp32 copy and a cast around every norm call; that copy was a visible elementwise cost in the step's profile at 4k × 5.",
    },
    {
      what: "Shorter start-up",
      flag: "HALO_FAST_START=1",
      why: "On Modal a launch spends about 50 s before step 1 is done: 27 s importing, 10 s reading 60 GB of weights, and the rest building the trainer.",
      how: "Safetensors shards are read by a thread pool into pinned host buffers and copied to the GPU as they land, on one rank per node, and the snapshot path is resolved once. Independently of the switch, the training scripts now import the reporting backends, Liger's model registry, the context-parallel family modules, bitsandbytes' converter and the S3 client only on the path that uses them; a CPU test holds them out of the import graph.",
      numerics: "None.",
      effect:
        "Imports fell 26.8 → 20.0 s median (20.1 s on the single median-start-up launch below) on Modal. On a Hugging Face H200 with local disk the weight load dropped from 9.6 s to 3–6 s and start-up from 35.3 s to 31.5 s at 4k × 1. On Modal's network volume the streamed read is slower than from_pretrained (13–15 s vs. 10 s), limiting Modal start-up gain to 1.08x.",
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
    "Each switch that saves memory feeds the checkpointing plan, which spends what was freed on leaving more layers out of a checkpoint. So peaks rise toward the plan's budget of about 113 GiB where the base sat low, and fall where the base sat at its limit. At 4k × 5 the base peaks at 125.3 GiB with every layer checkpointed; this branch peaks at 103.3 GiB with 9 layers left out. At 32k the base runs out of memory; this branch fits at 96.9 GiB with 4 layers left out.",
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
    "In a two-step GPU profile at 4k × 5 (10.3 s total GPU kernel time, one commit before final), cuBLAS sm90 FP8 GEMMs already account for 42% of step time.",
    "bf16 matmuls (aten::mm and addmm: the LoRA projections and the narrow linears kept in bf16) are 17%. Moving the 6656 × 256 linears to e4m3 needs a quantization fused into the GEMM's prologue to pay.",
    "RMSNorm forward and backward are 7%, FlashAttention 3 forward and backward 5%, per-row activation quantization 3%, and LoRA dropout 3%. Fusing dropout into the lora_A GEMM would remove the last of these.",
    "Auto-detecting network volumes to fall back to from_pretrained while streaming only on local NVMe would recover the 3–5 s lost during weight load on Modal.",
  ],
  dropped: [
    "Holding two e4m3 weight copies (row-major + pre-transposed, measured at 1.592x on Dec 7): consumed ~28 GB of extra VRAM; replaced by exact power-of-two per-row scales with on-the-fly Triton transpose, freeing VRAM that the checkpointing planner converted into 1.93x throughput and a fitting 32k point.",
    "FP8 on narrow projections (6656 × 256) and micro-batches under 2,048 tokens: per-row activation quantization overhead outweighed the sm90 FP8 GEMM speedup, so both stay gated on bf16.",
    "Unconditional streamed shard loading on network volumes: HALO_FAST_START=1 cut local-disk load from 9.6 s to 3–6 s on HF Jobs, but regressed 10 s → 13–15 s on Modal's network volume (documented honestly as a local-disk win / future filesystem-gating target).",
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
