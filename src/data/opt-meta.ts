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
    "This entry trains a LoRA adapter on Muse Glimmer, a 30-billion-parameter model, on one GPU. Only the small adapter learns; the big model stays frozen. The base code still paid for the frozen model as if it were training: full-precision math through every layer, scores for all 202,000 vocabulary entries at every position, and a second forward pass through every layer to save memory.",
    "We run the frozen model's math in 8-bit, score only the positions the loss uses, and spend the memory that frees on recomputing less. Training steps run 1.93 times faster and a whole launch 1.43 times faster, with every kit check passing at every point.",
  ],
  title: "Muse Glimmer 30B LoRA: training steps 1.93x faster on one H200",
  model: "meta-models/Muse-Glimmer-30B",
  row: "muse-glimmer-30b-sft-lora-1gpu",
  category: "sft-step-time",
  hardware: "1× H200",
  summary:
    "Only the adapters train, so we stopped paying for the frozen 30B base as if it did: its matmuls run in 8-bit, the loss skips unlabeled positions, and the memory that frees buys back recomputation. Every kit check passes at every point.",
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
      detail: "Out of memory on the base; 3,832 tokens/s here",
    },
    {
      value: "0.5%",
      label: "Largest loss gap",
      detail: "Per step at 4k × 5, where the kit allows 5%",
    },
  ],
  inShort: [
    "The frozen base runs its matmuls in e4m3 from one 8-bit copy, and the loss is computed only where a label exists, so the 202k-wide logits are never built.",
    "The memory this frees goes to a checkpointing plan that recomputes fewer layers: none at all at 1k, 2k and 4k batch 1, which is where the step gains most.",
    "Every kit check passes on every repeat. Step by step the loss stays within 0.5% of the base's, a tenth of what the kit allows.",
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
    "LoRA fine-tuning of Muse Glimmer 30B on one H200 is bound by the frozen base. Only the adapters train, yet the base step runs every frozen projection as bf16 GEMMs forward and backward, builds 202k-wide logits for positions that carry no label, recomputes all 52 layers whatever memory is free, and spends about 50 s in start-up before step 1 is done.",
    "This branch adds six switches, each aimed at one of those costs. The frozen weights run in e4m3 with power-of-two row scales, so one copy serves the forward and the input gradient. The loss runs only on supervised positions, in chunks, so the full logits never exist. Adapters that read the same input share one GEMM. A checkpointing plan spends the memory those changes free on leaving layers out of a checkpoint. The centred norm weight is held in bf16. Start-up imports less and streams the weights.",
    "Over the kit's 9 points the training steps run 1.930x faster, 2,288.7 → 4,417.8 tokens/s/GPU, from 1.75x at 16k to 2.28x at 4k batch 1, and every kit check passes on every repeat. Start-up gains 1.08x on Modal, so a whole launch runs 1.43x faster. The 32k point, which runs out of memory on the base, fits on this branch.",
    "Four switches change numbers slightly. At every point the step-1 loss is within 0.39% of the base and the mean loss within 0.001, the size of the base's own run-to-run spread.",
  ],
  setup: [
    { label: "Hardware", value: "One NVIDIA H200 (141 GB), Modal" },
    {
      label: "Reference row",
      value:
        "muse-glimmer-30b-sft-lora-1gpu: 1k to 32k tokens, batch 1 and the largest batch the base fits",
    },
    { label: "Base", value: "f08583f6, the Halo 1.3.0 competition branch" },
    { label: "Head", value: "4aa70606 with all six switches set; submitted as opt-meta-stack" },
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
  phasePoint: "seq 4k, batch 1",
  phaseBasis:
    "Medians of three launches per side in the same Modal job. Start-up runs from launch to the end of step 1; training steps are steps 2 to 25, the rest of the launch. The kit's rate counts steps 6 to 25, so its 2.28x at this point is higher than the 2.11x of steps 2 to 25, which include the checkpointing plan's measuring steps.",
  phases: [
    {
      label: "Start-up",
      baseSeconds: phaseLaunch.startBase,
      oursSeconds: phaseLaunch.startOurs,
      note: "Imports, config, weight load, trainer setup and step 1. Imports fell from 26.8 s to 20.0 s. Modal reads the weights from a network volume, where the streamed load took 13-15 s against from_pretrained's 10 s; on a Hugging Face H200 with a local disk it took 3-6 s against 9.6 s.",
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
      how: "The plan runs step 1 fully checkpointed and records the peak and each layer's activation size. From step 2 it leaves the top K layers out of a checkpoint, K the largest count whose predicted peak stays under the memory budget with the margins the plan always kept. K was 52 at 1k, 2k and 4k batch 1, 29 at 8k × 1, 13 at 16k tokens per step, 9 at 4k × 5 and 4 at 32k.",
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
        "Imports 26.8 → 20.0 s on Modal. On a Hugging Face H200 with a local disk the weight load went from 9.6 s to 3-6 s and start-up from 35.3 s to 31.5 s at 4k × 1. On Modal's network volume the streamed read is slower than from_pretrained (13-15 s against 10 s), which is why start-up there gained only 1.08x.",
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
    "From a profile at 4k × 5 of the stack one commit before the final, 10.3 s of GPU time over two steps: the e4m3 GEMMs, cuBLAS's sm90 FP8 kernels, are 42% of it.",
    "bf16 matmuls (aten::mm and addmm: the LoRA projections and the narrow linears kept in bf16) are 17%. Moving the 6656 × 256 linears to e4m3 needs a quantization fused into the GEMM's prologue to pay.",
    "RMSNorm forward and backward are 7%, FlashAttention 3 forward and backward 5%, the per-row activation quantization 3% and LoRA dropout 3%. A dropout fused into the lora_A GEMM would remove the last of these.",
    "Start-up on a network volume: reading the shards with from_pretrained there and streaming only on a local disk would take back the 3-5 s the streamed read lost on Modal.",
  ],
  extras: [
    "Fused Glimmer norms, AdamWBF16's multi-tensor launch on Hopper and the skipped checkpoint RNG-state save carry over from this branch's earlier stack.",
  ],
  differences: [
    "Not bit-identical. From 2,048 tokens per micro-batch the frozen base GEMMs run in e4m3, and the head loss is a fused, chunked cross-entropy.",
    "The packed q/k/v and gate/up adapters share one dropout mask per group; each element still drops with p = 0.05.",
    "The norm weight 1 + w rounds to bf16, at most one bf16 ulp per element.",
    "Every kit loss check (step1_loss, loss_band, loss_mean) passes on every repeat. The checkpointing plan changes only what is recomputed.",
  ],
  runNotes: [
    "Tokens/s/GPU go from 2,288.7 to 4,417.8 over the row: a gain of 1.930 over the 9 points both sides fit. Every point is outside noise and every check passed on every repeat.",
    "32k fits on this branch, 3,832 tokens/s at 96.9 GiB, and not on the base.",
  ],
  reproduce: [
    {
      label: "One point",
      code: "HALO_GC_PLAN=1 HALO_FP8_FROZEN_BASE=1 HALO_FAST_START=1 \\\nHALO_SUPERVISED_HEAD_LOSS=1 HALO_PACKED_LORA=1 HALO_NORM_WEIGHT_RUN_DTYPE=1 \\\n  python scripts/benchmarks/reference/compare.py measure \\\n  muse-glimmer-30b-sft-lora-1gpu --point 4096x1",
      note: "One H200, about 2 minutes a launch.",
    },
    {
      label: "The whole row",
      code: "HALO_GC_PLAN=1 HALO_FP8_FROZEN_BASE=1 HALO_FAST_START=1 \\\nHALO_SUPERVISED_HEAD_LOSS=1 HALO_PACKED_LORA=1 HALO_NORM_WEIGHT_RUN_DTYPE=1 \\\n  python scripts/benchmarks/reference/compare.py run muse-glimmer-30b-sft-lora-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
    },
  ],
  reproduceNote:
    "Run it in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, with the same six variables set for the whole row. Without them the head trains in bf16, fully checkpointed, like the base.",
  platforms: [
    {
      name: "Modal",
      use: "The profiler run that ranked the step's kernels, the three-point check of the full stack and the measured full row, each on one H200; earlier two-point A/B runs and the 16-CPU preparation rows.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Two-point A/B runs of each change on one H200, the in-image import-time profiles and CPU tests, and the earlier full rows.",
    },
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  buildsOn: [
    "Liger Kernel's fused linear cross-entropy, which Halo already ships, for the supervised-position loss.",
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra, for the CPU preparation work this branch also carries.",
  ],
  limits: [
    "Tested on Hopper (H200) only. The e4m3 path runs only on frozen LoRA bases and stays off under 2,048 tokens per micro-batch.",
    "The checkpointing plan predicts its peak from the first steps.",
    "HALO_FAST_START's streamed load runs on one rank per node and is slower than from_pretrained on a network volume.",
  ],
};
