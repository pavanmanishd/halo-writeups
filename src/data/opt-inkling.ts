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
    "This entry trains a LoRA adapter on Inkling-2-Mini on one GPU. On this model the GPU is idle most of each training step: the CPU spends the step telling the GPU what to do, one small operation at a time, about 38,600 times per step at the shortest point.",
    "We replaced the model's normalizations and its activation, which ran as chains of small operations, with single fused kernels. That removes about 7,800 of those launches per step. The training step runs 1.23 times faster over the row, at every point the card fits, with the same peak memory and a step-1 loss within 0.6% of the base.",
  ],
  abstract: [
    "Inkling-2-Mini is a 24-layer mixture-of-experts model whose middle twelve layers run three times per forward, so one forward makes 48 layer calls. Each call runs a softcapped SwiGLU, an unweighted RMSNorm several times over, and three kinds of L2-clipped head norm, all as eager PyTorch: a handful of small kernels each. At 1,024 tokens a step issues 38,622 kernel launches, the GPU is busy for 18% of the step, and the launch calls alone take about 228 ms of CPU time.",
    "This branch moves the unweighted norm onto PyTorch's fused RMSNorm, writes the three L2-clip norms as one Triton kernel pair, adds the softcapped combine to Halo's fused GLU kernel, and drops a copy the attention entry made for one-row batches. Each kernel is compiled when the model loads. Together they remove about 7,800 launches per step at 1,024 tokens, and the gradients and outputs match the eager modules within rounding.",
    "Over the 9 points the card fits, the step rate goes from 2,397.6 to 2,938.5 tokens per second per GPU, a 1.2256x row gain, with every point outside noise and every check passing on every repeat. Points with at least 4,096 tokens per step gain 24% to 27%; the two short batch-1 points gain about 10%.",
  ],
  inShort: [
    "The step was launch-bound: 38,622 kernel launches per step at 1,024 tokens, with the GPU busy 18% of the time.",
    "Four eager chains became fused kernels: the unweighted RMSNorm, the three L2-clip head norms, the softcapped SwiGLU, and a one-row concatenation in attention. About 7,800 launches per step are gone.",
    "The row gain is 1.23x over 9 points, 24% to 27% wherever a step holds 4,096 tokens or more. Peak memory is identical to the byte and the step-1 loss stays inside the kit's band at every point.",
  ],
  kpis: [
    {
      value: "1.23x",
      label: "Training steps",
      detail: "Row gain over 9 points: 2,397.6 → 2,938.5 tokens/s/GPU",
    },
    {
      value: "1.24-1.27x",
      label: "At 4,096 tokens per step or more",
      detail: "Seven of the nine points; the two short batch-1 points gain about 10%",
    },
    {
      value: "−7.8k",
      label: "Launches per step",
      detail: "Of 38,622 at 1,024 tokens, batch 1",
    },
    {
      value: "0 GiB",
      label: "Peak memory change",
      detail: "Identical at every point, 53.6 to 136.6 GiB",
    },
  ],
  setup: [
    { label: "Hardware", value: "One NVIDIA H200 (141 GB), Modal" },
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
        "About 3,670 launches forward and 1,400 backward removed per step at 1,024 tokens, 12.7% of the total, the largest single cut.",
    },
    {
      what: "L2-clipped head norms as one Triton kernel pair",
      why: "Queries and keys pass through three head-norm classes, plain, learned-scale and log-position-scale. Each call computes the vector length, the ratio to the threshold, the cap and the multiply as separate kernels: 7 to 20 per call, 320 calls per step.",
      how: "l2_clip.py adds one forward and one backward Triton kernel that handle all three classes, 16 rows per program. The log variant computes its scale 1 + α·log(max((p + 1) / floor, 1)) inside the kernel and rounds to the run dtype between the clip and the position scale, as upstream does. Token count, head count and width are not specialized, so one compiled kernel serves every shape of a run.",
      numerics:
        "fp32 output bit-identical and gradients within 1e-6 of upstream autograd; in bf16 the output and input gradient are bit-exact and the scale gradient is within one bf16 rounding.",
      effect: "About 2,500 launches removed per step at 1,024 tokens.",
    },
    {
      what: "Softcapped SwiGLU in Halo's fused GLU kernel",
      flag: "HALO_FUSED_GLU (default on)",
      why: "The eager activation upcasts the gate and up halves to fp32, applies two tanh softcaps and a sigmoid, and multiplies, keeping several fp32 temporaries the full width of the expert dispatch.",
      how: "fused_glu.py gains a softcapped SiLU combine. One kernel reads the packed [gate | up] projection in place and writes only the output; the backward returns one gradient buffer. The softcaps are read off each activation module once and cached, and a module without readable softcaps raises instead of getting a default. The expert-parallel path uses the same combine.",
      numerics:
        "The packed kernel is bit-identical to running the two halves separately, and within 2e-5 (fp32) of the release module.",
      effect:
        "Alone, at 1,024 tokens, 1,140.3 → 1,167.8 tokens/s/GPU: 1.000, within noise. With repeats scattering ±5%, no single change under 10% could be measured on its own, so the four were measured together.",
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
      how: "Both new Triton kernels register with Halo's load-time warm-ups, once per distinct width and dtype, so step 1 pays no compilation. Review caught two bugs here before the final run: the warm-up walked into the clip nested inside the log-scaled class and crashed every load, and the clamp gradient dropped the radial term when a vector's length was exactly the threshold. Both are fixed and covered by tests.",
      effect:
        "Start-up grows by 1.3 s at 1,024 tokens, batch 1, and is within ±1.7 s of the base at every other point.",
    },
  ],
  extras: [
    "Built in this order. The fused GLU alone measured 1.000 at 1,024 tokens. The four changes together measured 1.213, 1.288 and 1.271 at 2k, 4k and 8k tokens, batch 1. The full branch measured the 1.2256 row on this page.",
    "The branch also carries the shared CPU preparation work of the tokenization entries: span tokenization with a chunk dictionary and gigatoken's bulk encoder, and the bake's tokenizer and input loads overlapped. It does not run on this row.",
  ],
  differences: [
    "Peak allocated memory is identical to the byte at every point.",
    "batch_digests, data and order pass at every point: both sides train on the same rows in the same order.",
    "The step-1 loss moves by at most 0.57% (1.2744 → 1.2817 at 1,024 tokens, batch 1), inside the kit's ±1% band. Elsewhere it moves by 0.2% or less.",
    "Mean loss over steps 2 to 25 moves by at most 0.0016 against the 0.0040 the kit allows, again at 1,024 tokens; elsewhere by 0.0006 or less.",
  ],
  numerics,
  numericsNote:
    "Both sides are deterministic: the three repeats of a side give the same loss to every printed digit, so the base's repeat range is a single value. The largest gap is at 1,024 tokens, batch 1, where the step-1 loss uses 57% of its allowed band.",
  runNotes: [
    "Over the 9 points both sides fit, the geometric mean goes from 2,397.6 to 2,938.5 tokens per second per GPU; single points run from 1,054.0 to 3,672.3. Every point is outside noise and every check passed on every repeat, in one 203-minute Modal job.",
    "At 32,768 tokens neither side fits one row on the card, so that length is not measured. The two 16k points are one measurement, since the largest batch there is 1.",
  ],
  headroom: [
    "The step is still three to four times its kernel time at 1,024 tokens, so the next gain is fewer launches, not faster kernels. Generic elementwise and copy kernels are 37.6% of GPU time and about 29,600 launches per step; aten copy and mul alone are 42% of all launches.",
    "The message gates are the largest remaining launch source, 5,184 per step. Fusing their fp32 round trips was built and reverted: it moved the loss at steps 2 and 3.",
    "torch.compile and CUDA graphs would remove most of the rest, and reentrant checkpointing recomputes every layer's forward, a third of the step. All three are settings in the row's config, which the kit fixes.",
    "Start-up is 55 to 63 s of every launch, about 70% of one at 1,024 tokens, batch 1, which is why the short batch-1 points gain about 10% end to end at most. The row does not score start-up.",
    "The relative-position logits are computed as an fp32 tensor per layer and pass, the largest per-layer intermediate (100 MB at 1,024 tokens). Running it in bf16 or TF32 would change the logits.",
  ],
  reproduce: [
    {
      label: "One point",
      code: "python scripts/benchmarks/reference/compare.py measure inkling2-mini-sft-lora-1gpu --point 4096x1",
      note: "One H200, about 90 seconds per launch.",
    },
    {
      label: "The whole row",
      code: "python scripts/benchmarks/reference/compare.py run inkling2-mini-sft-lora-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
      note: "About 3.4 hours on one H200, including the largest-batch probes.",
    },
  ],
  reproduceNote:
    "Run it in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, each with its own --root: the last line of both holds the same batch_digests_sha256. The branch adds CPU tests for every patch and GPU tests for both kernels: 135 targeted CPU tests, 50 fused-GLU GPU checks and 26 L2-clip GPU checks passed on the commits that introduced them.",
  platforms: [
    {
      name: "Modal",
      use: "The profile, the A/B launches while the branch was built, and the official row, all on one H200.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Kit rows on the cpu-xl flavor, 16 vCPU, for the shared tokenization work.",
    },
    { name: "Lovable", use: "Built and hosted this interactive writeup site." },
  ],
  buildsOn: [
    "PyTorch's fused RMSNorm, torch.nn.functional.rms_norm, which replaces Inkling 2's eager unweighted norm.",
    "Triton, for the L2-clip kernel pair and Halo's fused GLU kernel.",
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra, used by the shared CPU work.",
  ],
  limits: [
    "The gain is smallest at batch 1 on short rows: 1,024 and 2,048 tokens at batch 1 gain about 10%, where the larger points gain 24% to 27%. There the step is short and start-up dominates a launch.",
    "At 32,768 tokens neither the base nor this branch fits a row on one H200, so that length is not measured.",
    "The L2-clip kernels serve the release's three head-norm classes and the softcapped combine reads its bounds off the release's modules; a different Inkling variant would need the same checks.",
    "The L2-clip backward adds the scale gradient with atomics, so a full fine-tune with full determinism switched on would not replay bit for bit. LoRA freezes that scale, so this row is unaffected.",
  ],
};
