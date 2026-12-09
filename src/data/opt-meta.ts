import type { Launch, OptEntry, OptPoint } from "./types";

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
  { label: "seq 1k, batch 1", base: 1533.3, ours: 3259.6, peakBase: 61.1, peakOurs: 73.9, checks },
  { label: "seq 1k, batch 16", base: 2527.8, ours: 4603.3, peakBase: 111.8, peakOurs: 108.5, checks },
  { label: "seq 2k, batch 1", base: 2144.0, ours: 4686.1, peakBase: 64.4, peakOurs: 68.0, checks },
  { label: "seq 2k, batch 8", base: 2507.3, ours: 4543.6, peakBase: 111.8, peakOurs: 108.5, checks },
  { label: "seq 4k, batch 1", base: 2337.7, ours: 5323.4, peakBase: 71.2, peakOurs: 99.9, checks },
  { label: "seq 4k, batch 5", base: 2486.3, ours: 4363.9, peakBase: 125.3, peakOurs: 103.3, checks },
  { label: "seq 8k, batch 1", base: 2413.8, ours: 4709.1, peakBase: 84.7, peakOurs: 109.8, checks },
  { label: "seq 8k, batch 2", base: 2446.9, ours: 4339.7, peakBase: 111.8, peakOurs: 108.5, checks },
  { label: "seq 16k, batch 1", base: 2409.0, ours: 4226.5, peakBase: 111.8, peakOurs: 108.6, checks },
  { label: "seq 32k, batch 1", base: 0, ours: 3832.4, fits: false, oursOnly: true, peakOurs: 96.9, checks: [] },
];

const launches: Launch[] = [
  { label: "seq 1k, batch 1", startBase: 50.3, startOurs: 48.2, wholeBase: 66.0, wholeOurs: 56.5 },
  { label: "seq 1k, batch 16", startBase: 53.8, startOurs: 48.7, wholeBase: 209.4, wholeOurs: 134.8 },
  { label: "seq 2k, batch 1", startBase: 48.2, startOurs: 46.7, wholeBase: 71.0, wholeOurs: 58.1 },
  { label: "seq 2k, batch 8", startBase: 55.2, startOurs: 48.1, wholeBase: 211.9, wholeOurs: 135.7 },
  { label: "seq 4k, batch 1", startBase: 49.6, startOurs: 45.7, wholeBase: 91.5, wholeOurs: 65.6 },
  { label: "seq 4k, batch 5", startBase: 55.5, startOurs: 50.1, wholeBase: 252.6, wholeOurs: 163.2 },
  { label: "seq 8k, batch 1", startBase: 50.3, startOurs: 48.6, wholeBase: 131.6, wholeOurs: 91.3 },
  { label: "seq 8k, batch 2", startBase: 53.9, startOurs: 52.6, wholeBase: 214.6, wholeOurs: 143.7 },
  { label: "seq 16k, batch 1", startBase: 56.8, startOurs: 50.3, wholeBase: 220.0, wholeOurs: 143.9 },
];

const phaseLaunch = launches[4]!;

export const optMeta: OptEntry = {
  slug: "opt-meta",
  track: "optimization",
  title: "Muse Glimmer 30B LoRA SFT step time",
  model: "meta-models/Muse-Glimmer-30B",
  row: "muse-glimmer-30b-sft-lora-1gpu",
  category: "sft-step-time",
  hardware: "1× H200",
  summary:
    "Six switches on one H200: an e4m3 frozen base, a loss on the supervised positions only, packed LoRA, an exact checkpointing plan, the norm weight in the run's dtype and a shorter start-up. Steps run 1.93x faster over the row, with every kit check passing.",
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
      note: "The dataset is prepared before the launch, so this phase does not run on this row.",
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
      what: "e4m3 frozen base (HALO_FP8_FROZEN_BASE=1)",
      how: "Only the adapters train, so each frozen base weight is stored once in e4m3 with a power-of-two scale per row. The forward and the input gradient run through torch's scaled matmul; one Triton kernel rebuilds the transposed operand per backward pass, exactly, because the scales are powers of two. One copy takes half the bytes of bf16, about 28 GB less on this model.",
    },
    {
      what: "Loss on the supervised positions only (HALO_SUPERVISED_HEAD_LOSS=1)",
      how: "The row trains on completions only, so the head and the softcapped cross-entropy run through Liger's fused linear cross-entropy on the rows whose label is not -100, in chunks. The 202k-wide logits never exist in full: 36 GB less at 16k tokens.",
    },
    {
      what: "Packed LoRA (HALO_PACKED_LORA=1)",
      how: "The q/k/v adapters, and the gate/up adapters, read the same input, so their lora_A projections run as one GEMM per group, and each LoRA delta is added into the base output in place. Parameters, optimizer state and the saved adapter keep PEFT's layout.",
    },
    {
      what: "An exact checkpointing plan (HALO_GC_PLAN=1)",
      how: "The plan measures the first step fully checkpointed and leaves as many of the top layers out of a checkpoint as its memory budget holds: all 52 layers at 1k and 2k batch 1, 9 at 4k batch 5, 13 at 16k batch 1.",
    },
    {
      what: "Norm weight in the run's dtype (HALO_NORM_WEIGHT_RUN_DTYPE=1)",
      how: "Glimmer's centred RMSNorm weight 1 + w is held in bf16, so the fused norm reads the activation directly instead of through an fp32 copy and a cast back.",
    },
    {
      what: "Shorter start-up (HALO_FAST_START=1, plus import changes that are always on)",
      how: "The weights stream from the safetensors shards through pinned, threaded reads, and the training scripts import reporting backends, Liger's model registry and the context-parallel family modules only on the path that uses them.",
    },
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
      code: "HALO_GC_PLAN=1 HALO_FP8_FROZEN_BASE=1 HALO_FAST_START=1 HALO_SUPERVISED_HEAD_LOSS=1 HALO_PACKED_LORA=1 \\\n  HALO_NORM_WEIGHT_RUN_DTYPE=1 \\\n  python scripts/benchmarks/reference/compare.py measure muse-glimmer-30b-sft-lora-1gpu --point 4096x1",
      note: "One H200, about 2 minutes a launch.",
    },
    {
      label: "The whole row",
      code: "python scripts/benchmarks/reference/compare.py run muse-glimmer-30b-sft-lora-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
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
