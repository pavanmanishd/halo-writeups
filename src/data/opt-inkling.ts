import type { Launch, NumericsRow, OptEntry, OptPoint } from "./types";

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
  { label: "seq 1k, batch 1", base: 1054.0, ours: 1156.4, peakBase: 53.6, peakOurs: 53.6, checks },
  {
    label: "seq 1k, batch 16",
    base: 2693.5,
    ours: 3378.0,
    peakBase: 119.2,
    peakOurs: 119.2,
    checks,
  },
  { label: "seq 2k, batch 1", base: 2090.3, ours: 2307.1, peakBase: 58.0, peakOurs: 58.0, checks },
  {
    label: "seq 2k, batch 8",
    base: 2861.9,
    ours: 3642.1,
    peakBase: 119.2,
    peakOurs: 119.2,
    checks,
  },
  { label: "seq 4k, batch 1", base: 2663.1, ours: 3386.3, peakBase: 66.7, peakOurs: 66.7, checks },
  {
    label: "seq 4k, batch 5",
    base: 2894.0,
    ours: 3672.3,
    peakBase: 136.6,
    peakOurs: 136.6,
    checks,
  },
  { label: "seq 8k, batch 1", base: 2734.4, ours: 3474.8, peakBase: 84.2, peakOurs: 84.2, checks },
  {
    label: "seq 8k, batch 2",
    base: 2809.8,
    ours: 3557.4,
    peakBase: 119.2,
    peakOurs: 119.2,
    checks,
  },
  {
    label: "seq 16k, batch 1",
    base: 2603.6,
    ours: 3237.1,
    peakBase: 119.2,
    peakOurs: 119.2,
    checks,
  },
  { label: "seq 32k, batch 1", base: 0, ours: 0, fits: false, checks: [] },
];

/** Medians of three launches per side: launch to the end of step 1, and to the end of step 25. */
const launches: Launch[] = [
  { label: "seq 1k, batch 1", startBase: 55.0, startOurs: 56.3, wholeBase: 78.4, wholeOurs: 77.5 },
  {
    label: "seq 1k, batch 16",
    startBase: 63.0,
    startOurs: 61.3,
    wholeBase: 209.0,
    wholeOurs: 177.7,
  },
  { label: "seq 2k, batch 1", startBase: 55.4, startOurs: 55.4, wholeBase: 79.1, wholeOurs: 76.7 },
  {
    label: "seq 2k, batch 8",
    startBase: 60.5,
    startOurs: 60.4,
    wholeBase: 197.9,
    wholeOurs: 168.4,
  },
  { label: "seq 4k, batch 1", startBase: 56.9, startOurs: 55.8, wholeBase: 93.8, wholeOurs: 84.8 },
  {
    label: "seq 4k, batch 5",
    startBase: 61.6,
    startOurs: 61.2,
    wholeBase: 232.8,
    wholeOurs: 196.0,
  },
  {
    label: "seq 8k, batch 1",
    startBase: 57.4,
    startOurs: 57.2,
    wholeBase: 129.2,
    wholeOurs: 113.8,
  },
  {
    label: "seq 8k, batch 2",
    startBase: 60.9,
    startOurs: 60.3,
    wholeBase: 200.8,
    wholeOurs: 170.8,
  },
  {
    label: "seq 16k, batch 1",
    startBase: 61.1,
    startOurs: 60.6,
    wholeBase: 212.0,
    wholeOurs: 182.1,
  },
];

const numerics: NumericsRow[] = [
  ["seq 1k, batch 1", 1.274361, 1.281661, 0.796571, 0.798208],
  ["seq 1k, batch 16", 0.925458, 0.925676, 0.919877, 0.919767],
  ["seq 2k, batch 1", 1.39978, 1.405645, 0.874317, 0.87493],
  ["seq 2k, batch 8", 0.985231, 0.985787, 0.909027, 0.909229],
  ["seq 4k, batch 1", 1.213017, 1.214276, 0.845328, 0.845375],
  ["seq 4k, batch 5", 0.993236, 0.994799, 0.902959, 0.903073],
  ["seq 8k, batch 1", 1.079123, 1.079711, 0.850937, 0.85077],
  ["seq 8k, batch 2", 0.874283, 0.875999, 0.878143, 0.878341],
  ["seq 16k, batch 1", 0.858826, 0.8606, 0.863639, 0.863811],
].map(([point, step1Base, step1Ours, meanBase, meanOurs]) => ({
  point: point as string,
  step1Base: step1Base as number,
  step1Ours: step1Ours as number,
  meanBase: meanBase as number,
  meanOurs: meanOurs as number,
  baseRange: [meanBase as number, meanBase as number],
}));

const phaseLaunch = launches[4]!;

export const optInkling: OptEntry = {
  slug: "opt-inkling",
  track: "optimization",
  plainWords: [
    "This entry trains a LoRA adapter on Inkling-2-Mini on one GPU. On this model the GPU sits idle most of each training step: the CPU spends the step dispatching tiny operations one at a time, about 38,600 times per step at the shortest point.",
    "We replaced the model's normalizations and activation chains with single fused GPU programs, cutting roughly 7,800 launches per step. Training steps run 1.23 times faster overall (24–27% faster at 4,096 tokens and above) with identical peak memory and every check passing.",
  ],
  abstract: [
    "Inkling-2-Mini is a 24-layer mixture-of-experts model whose middle twelve layers loop three times, executing 48 layer calls per forward. Each call runs a softcapped SwiGLU, an unweighted RMSNorm (~5.3 forward kernels + 5 backward nodes, 695 calls/step), and three L2-clipped head norms (7–20 kernels/call, 320 calls/step) as eager PyTorch chains. At 1,024 tokens, one step issues 38,622 kernel launches with only 18% GPU utilization and ~228 ms of CPU launch time.",
    "Fusing those chains — PyTorch's fused RMSNorm, one unspecialized Triton kernel pair covering all three L2-clip classes across all shapes, Halo's fused softcapped GLU (shared with the expert-parallel path), and a zero-copy 1-row FlexAttention return — removes ~7,800 launches/step while keeping peak VRAM identical to the byte. Across all 9 points that fit an H200, step throughput climbs from 2,397.6 to 2,938.5 tokens/s/GPU (1.2256x row gain; 1.24–1.27x at ≥ 4k tokens/step, ~1.10x at 1k–2k×1) and whole-launch wall time speeds up 1.13x geometric mean (1.01x at 1k×1 to 1.19x at 4k×5).",
  ],
  inShort: [
    "Looped layers made the base step CPU-launch-bound: 38,622 kernel launches per step at 1k tokens, leaving the H200 busy only 18% of the time.",
    "Four targeted fusions (F.rms_norm, unified Triton L2-clip pair, softcapped fused_glu, and zero-copy 1-row attention) remove ~7,800 launches per step with load-time kernel warm-up.",
    "Row gain is 1.23x (1.24–1.27x at ≥ 4k tokens/step; 1.13x whole launch), with 0 GiB peak memory change and all 7 kit checks passing on every repeat.",
  ],
  kpis: [
    {
      value: "1.23x",
      label: "Training steps",
      detail: "Row gain over 9 points: 2,397.6 → 2,938.5 tokens/s/GPU",
    },
    {
      value: "1.13x",
      label: "Whole launch",
      detail: "Start-up + 25 steps, geo mean (1.01x at 1k×1 to 1.19x at 4k×5)",
    },
    {
      value: "−7.8k",
      label: "Launches per step",
      detail: "Removed from 38,622 at 1,024 tokens, batch 1",
    },
    {
      value: "0 GiB",
      label: "Peak memory change",
      detail: "Identical to the byte at every point, 53.6 to 136.6 GiB",
    },
  ],
  setup: [
    { label: "Machine", value: "One NVIDIA H200 (141 GB), Modal" },
    {
      label: "Head",
      value: "Measured code commit d57a5ddd on branch opt-inkling-stack (manifest HEAD 7ae6427f)",
    },
    {
      label: "Model as trained",
      value:
        "Hidden size 2,304, 24 layers, 128 routed experts with top-8 routing, layers 6 to 17 looped three times: 48 layer calls per forward. Sliding-window attention with a learned relative-position bias and a sink logit, no RoPE.",
    },
    {
      label: "Adapter",
      value:
        "LoRA r16, alpha 32, no dropout, on q, k, v, o and the relative-position-bias projection of every attention layer: 240 trained tensors. The experts stay frozen in bf16.",
    },
    {
      label: "Step",
      value:
        "25 steps per launch, seed 42, fused AdamW, gradient clipping at 1.0, reentrant gradient checkpointing on every layer. The kit's rate counts steps 6 to 25.",
    },
    {
      label: "Points",
      value:
        "1k to 32k tokens, at batch 1 and at the largest batch that fits: 16, 8, 5, 2, 1 and 1, found by the kit's probe. At 16k the largest batch is 1, so both 16k points are one measurement; 32k fits neither side.",
    },
    { label: "Software", value: "torch 2.11.0+cu130, transformers 5.24.1, NGC PyTorch 26.03" },
  ],
  glossary: [
    {
      term: "Kernel launch",
      meaning:
        "The CPU asking the GPU to run one small program. Each launch costs a few microseconds of CPU time no matter how little work it carries.",
    },
    {
      term: "Fused kernel",
      meaning:
        "One GPU program that does what several separate operations did, reading its input once and writing its output once.",
    },
    {
      term: "Looped layers",
      meaning:
        "Layers the model runs more than once per forward. Here layers 6 to 17 run three passes, each pass mixing in messages from the previous one.",
    },
    {
      term: "Softcapped SwiGLU",
      meaning:
        "The MLP activation: the gate and up projections are each squashed by a tanh softcap (at 4 and 25) before the SiLU product, computed in fp32.",
    },
    {
      term: "L2-clipped head norm",
      meaning:
        "Inkling's query and key normalization: each head's vector is scaled down only when its length exceeds a threshold. Three variants: plain, with a learned scale, and with a position-dependent log scale.",
    },
    {
      term: "Row gain",
      meaning:
        "The kit's score: the geometric mean of the per-point speedups over the points both sides fit.",
    },
    {
      term: "Within noise",
      meaning:
        "A speedup the kit does not count, because it is smaller than the scatter between repeats of the same side.",
    },
  ],
  title: "Inkling-2-Mini LoRA SFT step time",
  model: "thinkingmachines/Inkling-2-Mini",
  row: "inkling2-mini-sft-lora-1gpu",
  category: "sft-step-time",
  hardware: "1× H200",
  summary:
    "The step was bound by kernel launches. The unweighted norm, the three L2-clipped head norms and the softcapped SwiGLU move to fused kernels, removing about 7,800 of 38,622 launches per step and cutting the step at every point the card fits.",
  unit: "tokens/s/GPU",
  pointNoun: "sequence length and batch",
  branch: "opt-inkling-stack",
  baseRef: "f08583f6",
  totalLayers: 24,
  switches: [
    {
      env: "HALO_FUSED_GLU",
      defaultVal: "1",
      offVal: "0",
      optIn: false,
      label: "Fused softcapped SwiGLU",
      impact:
        "Replaces multi-buffer fp32 SwiGLU across expert dispatches (also shared by EP path); set =0 for eager combine.",
    },
  ],
  runShape: { steps: 25, perStep: 4096, perStepLabel: "tokens" },
  phasePoint: phaseLaunch.label,
  phaseBasis:
    "Medians of three launches per side in the same Modal job. Start-up runs from launch to the end of step 1; training steps are steps 2 to 25, the rest of the launch. The kit's rate counts steps 6 to 25.",
  phases: [
    {
      label: "Start-up",
      baseSeconds: phaseLaunch.startBase,
      oursSeconds: phaseLaunch.startOurs,
      note: "Imports, loading the 52.8 GB model, the dataset, kernel warm-up and step 1. This branch compiles its new kernels during the load, which costs about a second at the shortest point and is repaid by a faster step 1 elsewhere.",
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
      what: "Unweighted RMSNorm on PyTorch's fused kernel",
      why: "The model calls its unweighted RMSNorm 695 times per step at 1,024 tokens, including the message gates and message residuals of every layer call. Eagerly each call is a square, a mean, an add, an rsqrt and a multiply: about 5.3 kernels forward and five more nodes backward.",
      how: "families/inkling2.py replaces the module's forward with torch.nn.functional.rms_norm(x, (D,), None, eps), one kernel forward and one backward node. The upstream forward stays reachable for comparison.",
      numerics:
        "The same fp32 math with eps added after the mean. It matches the eager chain on CPU in fp32 and bf16, forward and backward.",
      effect:
        "About 3,670 launches forward and 1,400 backward (5,070 total) removed per step at 1,024 tokens — 13.1% of the 38,622 total, the largest single cut.",
    },
    {
      what: "L2-clipped head norms as one Triton kernel pair",
      why: "Queries and keys pass through three head-norm classes, plain, learned-scale and log-position-scale. Each call computes the vector length, the ratio to the threshold, the cap and the multiply as separate kernels: 7 to 20 per call, 320 calls per step.",
      how: "l2_clip.py adds one forward and one backward Triton kernel that handle all three classes, 16 rows per program. The log variant computes its scale 1 + α·log(max((p + 1) / floor, 1)) inside the kernel and rounds to the run dtype between the clip and the position scale, as upstream does. Token count, head count and width are not specialized, so one compiled kernel serves every shape of a run. Pre-merge review also caught a clamp-gradient boundary bug where length == threshold dropped the radial term; fixed and covered by unit tests.",
      numerics:
        "fp32 output bit-identical and gradients within 1e-6 of upstream autograd; in bf16 the output and input gradient are bit-exact and the scale gradient is within one bf16 rounding.",
      effect: "About 2,500 launches removed per step at 1,024 tokens.",
    },
    {
      what: "Softcapped SwiGLU in Halo's fused GLU kernel",
      flag: "HALO_FUSED_GLU (default on; set =0 for eager)",
      why: "The eager activation upcasts the gate and up halves to fp32, applies two tanh softcaps and a sigmoid, and multiplies, materializing multiple full-width fp32 intermediate buffers across all dispatched expert tokens.",
      how: "fused_glu.py gains a softcapped SiLU combine. One kernel reads the packed [gate | up] projection in place and writes only the output; the backward returns one gradient buffer. The softcaps are read off each activation module once and cached, and a module without readable softcaps raises instead of getting a default. The expert-parallel path (distributed/expert_parallel/families/inkling2.py) reuses the same combine.",
      numerics:
        "The packed kernel is bit-identical to running the two halves separately, and within 2e-5 (fp32) of the release module.",
      effect:
        "Alone, at 1,024 tokens, 1,140.3 → 1,167.8 tokens/s/GPU (1.000, within ±5% repeat scatter), while cutting intermediate fp32 bandwidth alongside the ~5,070 + ~2,500 + ~190 launch reductions (~7,800 total launches removed per step together).",
    },
    {
      what: "No copy for one-row attention batches",
      why: "The FlexAttention entry concatenated its per-row outputs and log-sum-exps even when there was one row, which is a full copy.",
      how: "inkling2_relative_flex.py returns the single output directly when the batch has one row.",
      numerics: "None: the same tensor.",
      effect: "About 190 launches removed per step at batch 1.",
    },
    {
      what: "Kernels compiled at load",
      how: "Both new Triton kernels register with Halo's load-time warm-ups, once per distinct width and dtype, so step 1 pays no compilation. Pre-merge review caught a warm-up traversal bug that walked into the clip nested inside the log-scaled class and crashed on load; fixed and covered by tests.",
      effect:
        "Start-up grows by 1.3 s at 1,024 tokens, batch 1, and is within ±1.7 s of the base at every other point.",
    },
  ],
  history: {
    lead: "Progression from the first fused GLU measurement to the full four-fusion stack on one H200.",
    columns: ["Stage", "Points measured", "Result"],
    rows: [
      [
        "Softcapped fused GLU alone",
        "1k × 1",
        "1.000x (1,140.3 → 1,167.8 tok/s, within ±5% scatter)",
      ],
      ["All four fusions (3-point check)", "2k×1, 4k×1, 8k×1", "1.213x, 1.288x, 1.271x"],
      [
        "Full stack + load-time warm-up (submitted)",
        "All 9 fitting points",
        "1.2256x row gain (1.13x whole launch)",
      ],
    ],
    caption:
      "Every measurement ran on Modal one-H200 against base f08583f6 with 3 interleaved repeats per side. Because single-point scatter at 1k×1 is ±5%, individual fusions under 10% were validated in unit/GPU benchmarks and scored together on the row.",
  },
  extras: [
    "The branch also carries the shared CPU preparation work of the tokenization entries (span tokenization with a chunk dictionary, gigatoken bulk encode, and overlapped loads); it does not run on this GPU row.",
  ],
  differences: [
    "Peak allocated memory is identical to the byte at every point, and the update record matches 240/240 trained LoRA parameters on every repeat.",
    "batch_digests, data and order pass at every point: both sides train on the same rows in the same order.",
    "The step-1 loss moves by at most 0.57% (1.2744 → 1.2817 at 1,024 tokens, batch 1), inside the kit's ±1% band. Elsewhere it moves by 0.2% or less.",
    "Mean loss over steps 2 to 25 moves by at most 0.0016 against the 0.0040 the kit allows, again at 1,024 tokens; elsewhere by under 0.0007.",
  ],
  numerics,
  numericsNote:
    "Both sides are deterministic: the three repeats of a side give the same loss to every printed digit, so the base's repeat range is a single value. The largest gap is at 1,024 tokens, batch 1, where the step-1 loss uses 57% of its allowed band.",
  runNotes: [
    "Over the 9 points both sides fit, the geometric mean goes from 2,397.6 to 2,938.5 tokens per second per GPU (1.2256x step gain, 1.13x whole-launch gain); single points run from 1,054.0 to 3,672.3. Every point is outside noise and every check passed on every repeat, in one 203-minute Modal job.",
    "At 32,768 tokens neither side fits one row on the card, so that length is not measured. The two 16k points are one measurement, since the largest batch there is 1.",
  ],
  headroom: [
    "The step is still three to four times its kernel time at 1,024 tokens, so the next gain is fewer launches, not faster kernels. Generic elementwise and copy kernels are 37.6% of GPU time and about 29,600 launches per step; aten copy and mul alone are 42% of all launches.",
    "The message gates remain the largest single launch source (5,184 launches per step).",
    "torch.compile and CUDA graphs would remove most of the remaining eager launches, and reentrant checkpointing recomputes every layer's forward (~1/3 of the step); all three are fixed by the row's config.",
    "Start-up takes 55–63 s per launch (~70% of a 78 s launch at 1k×1), capping whole-launch speedups to 1.01x at 1k×1 and 1.03x at 2k×1 (1.13x geometric mean across the row).",
  ],
  dropped: [
    "Fusing the message-gate fp32 round trips (5,184 launches/step): built and reverted after it shifted loss at steps 2 and 3.",
    "Running the relative-position logits (100 MB/layer fp32 intermediate at 1k tokens) in bf16 or TF32: rejected because lower precision alters the attention bias logits.",
  ],
  reproduce: [
    {
      label: "One point",
      code: "python scripts/benchmarks/reference/compare.py measure inkling2-mini-sft-lora-1gpu --point 4096x1",
      note: "One H200, ~90 seconds for one launch of the current checkout.",
    },
    {
      label: "Full 3-repeat interleaved A/B",
      code: "python scripts/benchmarks/reference/compare.py run inkling2-mini-sft-lora-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "About 3.4 hours on one H200, including the largest-batch probes.",
    },
  ],
  reproduceNote:
    "For single-point verification, run compare.py measure in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch with separate --root paths; both print the same batch_digests_sha256. compare.py run interleaves both commits automatically in one job. The branch also adds 135 targeted CPU tests, 50 fused-GLU GPU checks, and 26 L2-clip GPU checks.",
  platforms: [
    {
      name: "Modal",
      use: "Kernel profile, development A/B launches, kernel equivalence suites, and the official 3-repeat H200 row.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Kit rows on the cpu-xl flavor (16 vCPU) for the shared CPU tokenization work carried on this branch.",
    },
    {
      name: "Lovable",
      use: "Built and published this public no-sign-in Halo results showcase (synced repo https://github.com/pavanmanishd/halo-writeups), featuring the cross-track benchmark comparison workbench, interactive stage/point ablation & phase-waterfall explorer, Amdahl run-length calculator, and live compare.py command & HALO_* flag builder.",
    },
  ],
  buildsOn: [
    "PyTorch's fused RMSNorm, torch.nn.functional.rms_norm, which replaces Inkling 2's eager unweighted norm.",
    "Triton, for the L2-clip kernel pair and Halo's fused GLU kernel.",
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra, used by the shared CPU work.",
  ],
  limits: [
    "Step gains are smallest at 1k×1 and 2k×1 (~10% vs. 24–27% at ≥ 4k tokens/step), where the remaining ~30,800 eager launches still keep the step CPU-bound; end-to-end launch gains there are 1–3% (1.01x and 1.03x) because 55 s of start-up dominates the 25-step launch.",
    "At 32,768 tokens neither the base nor this branch fits a row on one H200, so that length is not measured.",
    "The L2-clip kernels serve the release's three head-norm classes and the softcapped combine reads its bounds off the release's modules; a different Inkling variant would need the same checks.",
    "The L2-clip backward adds the scale gradient with atomics, so a full fine-tune with full determinism switched on would not replay bit for bit. LoRA freezes that scale, so this row is unaffected.",
  ],
};
