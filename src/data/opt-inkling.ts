import { stepWindowSeconds } from "@/lib/format";
import type { OptEntry, OptPoint } from "./types";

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

const steps = 25;
const tokensPerStep = 4096;
const phasePoint = points[4]!;

export const optInkling: OptEntry = {
  slug: "opt-inkling",
  track: "optimization",
  plainWords: [
    "This entry trains a LoRA adapter on Inkling-2-Mini on one GPU. A few small pieces of the model's math, one activation and several normalizations, ran as chains of separate GPU operations, each reading and writing memory in turn.",
    "We rewrote the activation and the norms as single fused kernels, one of them through PyTorch's own fused RMS norm. The training step is 1.23 times faster over the row, at every point the card fits, with the same peak memory and the same step-1 loss as the base.",
  ],
  title: "Inkling-2-Mini LoRA SFT step time",
  model: "thinkingmachines/Inkling-2-Mini",
  row: "inkling2-mini-sft-lora-1gpu",
  category: "sft-step-time",
  hardware: "1× H200",
  summary:
    "The softcapped SwiGLU combine, the unweighted norm and the three L2-clipped head norms move to Triton and to torch's fused norm, which cuts the step at every point the card fits.",
  unit: "tokens/s/GPU",
  pointNoun: "sequence length and batch",
  branch: "opt-inkling-stack",
  baseRef: "f08583f6",
  runShape: { steps, perStep: tokensPerStep, perStepLabel: "tokens" },
  phasePoint: phasePoint.label,
  phaseBasis:
    "Start-up is the kit's median seconds from launch to the start of the measured window. The step window is the row's measured rate applied to the 25 steps of 4,096 tokens the kit runs in a launch.",
  phases: [
    {
      label: "Start-up",
      baseSeconds: 63.0,
      oursSeconds: 60.6,
      note: "Launch to the start of the measured window: model load, data load, first step compile, kernel warm-up.",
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
      baseSeconds: stepWindowSeconds(phasePoint.base, steps, tokensPerStep),
      oursSeconds: stepWindowSeconds(phasePoint.ours, steps, tokensPerStep),
      note: "25 steps at 4,096 tokens, batch 1.",
    },
  ],
  points,
  changes: [
    {
      what: "Softcapped SwiGLU in one kernel",
      how: "fused_glu.py gains the softcapped combine, so one Triton kernel reads the [gate | up] projection in place where the eager module held four fp32 tiles.",
    },
    {
      what: "Unweighted norm through torch's fused kernel",
      how: "families/inkling2.py runs the unweighted RMSNorm through torch.nn.functional.rms_norm instead of the eager chain.",
    },
    {
      what: "L2-clipped head norms in one kernel per direction",
      how: "l2_clip.py computes each head norm's norm, ratio, cap and multiply in a single Triton kernel, for the forward and the backward.",
    },
    {
      what: "Kernels warmed at load",
      how: "Every new kernel is warmed when the model loads, so the first measured step does not pay for its compilation. The patch raises where a module's softcaps cannot be read instead of guessing them, and leaves upstream's forward reachable.",
    },
  ],
  extras: [
    "The branch also carries the shared CPU preparation work: map-free span tokenization with a chunk dictionary and gigatoken's bulk encoder behind the hf backend, and the bake's tokenizer and input loads overlapped.",
  ],
  differences: [
    "Peak memory is the same on both sides at every point.",
    "batch_digests, data, order and step1_loss pass at every point, so the batches and the step-1 loss match the base.",
    "The L2-clip kernels read the same bounds the release's modules carry; where a module does not carry a readable softcap the patch raises rather than choosing one.",
  ],
  runNotes: [
    "Over the 9 points both sides fit, the geometric mean goes from 2,397.6 to 2,938.5 tokens per second per GPU; single points run from 1,054.0 to 3,672.3. Every point is outside noise and every check passed on every repeat.",
    "At 32,768 tokens neither side fits one row on the card, so that length is not measured.",
  ],
  reproduce: [
    {
      label: "One point",
      code: "python scripts/benchmarks/reference/compare.py measure inkling2-mini-sft-lora-1gpu --point 4096x1",
      note: "One H200, one GPU.",
    },
    {
      label: "The whole row",
      code: "python scripts/benchmarks/reference/compare.py run inkling2-mini-sft-lora-1gpu \\\n  --base f08583f65e4bb927f0f3d61d6d16daaa01ef7824 --repeats 3",
    },
  ],
  reproduceNote:
    "Run it in a checkout of f08583f65e4bb927f0f3d61d6d16daaa01ef7824 and in this branch, each with its own --root: the last line of both holds the same batch_digests_sha256.",
  platforms: [
    {
      name: "Modal",
      use: "Kit rows on H200 nodes, one GPU, and the A/B launches for the 16-CPU rows.",
    },
    {
      name: "Hugging Face Jobs",
      use: "Kit rows on the cpu-xl flavor, 16 vCPU, for the tokenization and data-processing work.",
    },
  ],
  buildsOn: [
    "gigatoken 0.9.0, the Rust batch tokenizer Halo takes as an optional extra: the raw-text bake encodes each span batch through its bulk encoder.",
    "PyTorch's fused RMSNorm, torch.nn.functional.rms_norm, which replaces Inkling 2's eager unweighted norm.",
  ],
  limits: [
    "The gain is smallest at batch 1 on short rows: 1,024 and 2,048 tokens at batch 1 gain about 10%, where the larger points gain 24% to 27%.",
    "At 32,768 tokens neither the base nor this branch fits a row on one H200, so that length is not measured.",
    "The L2-clip kernels serve the release's three head-norm classes. The softcapped combine reads its two bounds off the release's activation modules and refuses a module that does not carry them.",
  ],
};
