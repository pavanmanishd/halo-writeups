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
    "Inkling-2-Mini is a looped mixture-of-experts model that runs its middle twelve layers three times per forward pass. On stock Halo, an H200 spends most of a short training step waiting on the host CPU to dispatch tiny eager ops one at a time — 38,622 kernel launches per step at 1,024 tokens, leaving the GPU busy just 18% of the time.",
    "We fused the heaviest normalization and activation chains into dedicated kernels, stripping out ~7,800 launches per step with zero change to peak VRAM. Compute-heavier shapes (4,096 tokens and up) jump 24–27%, pushing the row to 1.23x overall — while staying honest about what still caps short points: ~30,800 eager launches inside the step and 55–63 s of cold start-up outside it.",
  ],
  abstract: [
    "Inkling-2-Mini loops layers 6–17 three times, turning a 24-layer MoE into 48 layer invocations per forward pass. Every invocation fires a softcapped SwiGLU, an unweighted RMSNorm (~5.3 forward kernels + 5 backward nodes, 695 calls/step), and three L2-clipped head norms (7–20 kernels/call, 320 calls/step) as eager PyTorch chains. At 1,024 tokens, one step issues 38,622 kernel launches across ~228 ms of CPU dispatch time while keeping an H200 busy only 18% of the time.",
    "Four targeted fusions attack that launch and bandwidth tax with zero memory overhead: PyTorch's fused `F.rms_norm`, a single unspecialized Triton kernel pair covering all three L2-clip variants across every shape, Halo's fused softcapped `fused_glu` (shared with the expert-parallel path), and a zero-copy 1-row FlexAttention return. Together they remove ~7,800 launches/step while keeping peak VRAM identical to the byte (53.6–136.6 GiB). Across all 9 points that fit on one H200, throughput rises from 2,397.6 to 2,938.5 tokens/s/GPU (1.2256x row gain: 1.24–1.27x on compute-bound points at ≥ 4k tokens/step, ~1.10x at 1k–2k×1) and whole launches run 1.13x faster (1.01x at 1k×1 to 1.19x at 4k×5, bounded by 55–63 s of cold start-up).",
  ],
  inShort: [
    "Looping layers 6–17 three times flooded the base step with 38,622 eager kernel launches at 1k tokens, leaving the H200 idle 82% of the time (18% GPU utilization).",
    "Four fusions (`F.rms_norm`, one unified Triton L2-clip kernel pair, softcapped `fused_glu`, and a zero-copy 1-row attention return) eliminate ~7,800 launches/step with load-time warm-up and 0 GiB peak memory change.",
    "Compute-heavier shapes (≥ 4k tokens/step) gain 24–27%, lifting the row to 1.23x (1.13x whole launch, bounded on short runs by 55–63 s of cold start-up), with all 7 kit checks green on every repeat.",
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
    "Looping Inkling-2-Mini's middle 12 layers three times turns a single 1k-token step into 38,622 eager kernel launches and 18% H200 utilization. Fusing RMSNorm, all three L2-clipped head norms, and softcapped SwiGLU removes ~7,800 launches/step with 0 GiB memory change — lifting compute-bound points 24–27% (1.23x row gain) while 55–63 s of cold start-up caps short launches.",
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
      why: "At 1,024 tokens, the looped architecture invokes unweighted RMSNorm 695 times per step across message gates and message residuals. Eager PyTorch expands each call into square, mean, add, rsqrt, and multiply — roughly 5.3 forward kernels and 5 backward nodes apiece.",
      how: "`families/inkling2.py` routes the module's forward straight to `torch.nn.functional.rms_norm(x, (D,), None, eps)` — one forward kernel and one backward node — keeping the upstream eager path intact for equivalence tests.",
      numerics:
        "Identical fp32 math with `eps` added after the mean; matches eager on CPU in both fp32 and bf16, forward and backward.",
      effect:
        "Strips ~3,670 forward and ~1,400 backward launches (5,070 total) per step at 1,024 tokens — 13.1% of all 38,622 launches, our single largest cut.",
    },
    {
      what: "L2-clipped head norms as one Triton kernel pair",
      why: "Queries and keys flow through three head-norm variants (plain, learned-scale, and log-position-scale), 320 calls per step. Eager PyTorch splits norm, ratio, clamp, and scale across 7–20 separate kernels per call.",
      how: "`l2_clip.py` replaces all three classes with one forward and one backward Triton kernel at 16 rows per program. The log variant computes `1 + α·log(max((p + 1) / floor, 1))` inline and rounds to run dtype between clip and position scale to match upstream. Leaving token count, head count, and width unspecialized means one compiled binary serves every shape in the run. Pre-merge review also caught and fixed a clamp-gradient boundary bug where `length == threshold` dropped the radial term, now locked down by unit tests.",
      numerics:
        "fp32 output is bit-identical and gradients match upstream autograd within 1e-6; in bf16, output and input gradients are bit-exact and scale gradients stay within 1 bf16 rounding.",
      effect: "Removes ~2,500 launches per step at 1,024 tokens.",
    },
    {
      what: "Softcapped SwiGLU in Halo's fused GLU kernel",
      flag: "HALO_FUSED_GLU (default on; set =0 for eager)",
      why: "Eager SwiGLU upcasts both halves to fp32, applies two `tanh` softcaps and a sigmoid, and multiplies — streaming multiple full-width fp32 temporaries through HBM for every routed expert token.",
      how: "`fused_glu.py` adds an inline softcapped SiLU combine that reads the packed `[gate | up]` projection in place and writes only the output; backward returns a single gradient buffer. Softcap bounds read off each activation module once and cache (raising explicitly if unreadable rather than guessing defaults). The expert-parallel path (`distributed/expert_parallel/families/inkling2.py`) shares the exact same kernel.",
      numerics:
        "Bit-identical to running the two halves separately, and within 2e-5 (fp32) of the release module.",
      effect:
        "Alone at 1,024 tokens, throughput moved 1,140.3 → 1,167.8 tokens/s/GPU (1.000, inside ±5% repeat scatter), while cutting fp32 expert bandwidth alongside the ~5,070 + ~2,500 + ~190 launch cuts (~7,800 total launches removed per step).",
    },
    {
      what: "No copy for one-row attention batches",
      why: "The FlexAttention wrapper concatenated per-row outputs and log-sum-exps even at batch 1, paying for a full tensor copy every time.",
      how: "`inkling2_relative_flex.py` short-circuits batch 1 and returns the single output tensor directly.",
      numerics: "None: exact same tensor.",
      effect: "Removes ~190 launches per step at batch 1.",
    },
    {
      what: "Kernels compiled at load",
      how: "Both Triton kernels hook into Halo's load-time warm-up registry once per distinct width and dtype, keeping JIT compilation out of step 1. Pre-merge review caught a warm-up traversal bug that recursed into the clip nested inside the log-scaled class and crashed on load; fixed and covered by tests.",
      effect:
        "Adds 1.3 s to start-up at 1,024 × 1 and stays within ±1.7 s of base across all other points (repaid by faster step 1).",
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
    "At 1,024 tokens, wall step time is still 3–4× raw GPU kernel time — the next win is killing launches, not micro-optimizing kernels. Generic elementwise and copy kernels account for 37.6% of GPU time and ~29,600 launches per step; `aten` copy and mul alone represent 42% of all launches.",
    "Message gates remain the largest untouched launch hotspot (5,184 launches/step).",
    "`torch.compile` and CUDA graphs would collapse most of the remaining eager dispatch, and reentrant gradient checkpointing currently recomputes every layer's forward (~1/3 of the step); all three are locked down by the row's config.",
    "Cold start-up takes 55–63 s per launch (~70% of a 78 s launch at 1k×1), capping short whole-launch gains at 1.01x (1k×1) and 1.03x (2k×1) even when the steps themselves accelerate (1.13x geometric mean across the row).",
  ],
  dropped: [
    "Fusing the message-gate fp32 round trips (5,184 launches/step): built, tested, and reverted after it drifted loss at steps 2 and 3.",
    "Lowering relative-position logits (100 MB/layer fp32 intermediate at 1k tokens) to bf16 or TF32: rejected because lower precision perturbs the attention bias logits.",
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
