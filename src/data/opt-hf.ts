import type { Launch, OptEntry, OptPoint } from "./types";

const checks = ["finite_loss", "batch_digests", "step1_loss", "loss_mean"].map((name) => ({
  name,
  ok: true,
}));

const points: OptPoint[] = [
  { label: "seq 6k, batch 1", base: 4.37, ours: 11.8, peakBase: 31.5, peakOurs: 30.1, checks },
  { label: "seq 6k, batch 8", base: 11.4, ours: 23.5, peakBase: 31.6, peakOurs: 31.5, checks },
];

const launches: Launch[] = [
  { label: "seq 6k, batch 1", startBase: 54.6, startOurs: 42.7, wholeBase: 77.7, wholeOurs: 51.1 },
  { label: "seq 6k, batch 8", startBase: 54.7, startOurs: 40.0, wholeBase: 124.3, wholeOurs: 73.7 },
];

const phaseLaunch = launches[0]!;

export const optHf: OptEntry = {
  slug: "opt-hf",
  track: "optimization",
  title: "Offline GRPO on Qwen3-4B step time",
  model: "Qwen/Qwen3-4B-Instruct-2507",
  row: "qwen3-4b-offline-grpo-1gpu",
  category: "other",
  hardware: "1× H200",
  summary:
    "Offline GRPO's step is per-row attention and the optimizer's launch. One varlen attention call per packed batch, batch-1 steps replayed from CUDA graphs and a grouped AdamW launch make the steps 2.36x faster over the row, and three start-up changes take 12-15 s off every launch.",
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
      note: "Imports, model load, the rollout buffer's tokenization and maps, CUDA-graph capture and step 1. Dataset maps stop forking a worker pool once the process holds a CUDA context, prompts and completions are tokenized in one batched call, and unused backends are no longer imported.",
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
      note: "Steps 2 to 100 at 6,144 tokens, batch 1.",
    },
  ],
  launches,
  points,
  changes: [
    {
      what: "One varlen attention call per packed batch",
      how: "packed_rows.py sends each multi-row training micro-batch to the backbone as a single variable-length FlashAttention 3 call, in place of one call per row.",
    },
    {
      what: "Batch-1 steps replayed from CUDA graphs",
      how: "row_graphs.py captures the batch-1 step at the first step and replays it. A row whose length no captured graph covers falls back to the eager step, and HALO_ROW_STEP_GRAPHS=0 keeps the eager step for the whole run.",
    },
    {
      what: "Multi-tensor AdamW on Hopper",
      how: "adamw_bf16.py runs its grouped launch on sm_90 and keeps its launch tables between steps.",
    },
    {
      what: "Gradient clip deferred to the optimizer",
      how: "grad_clipping.py hands the fp32 clip to the optimizer's scale, which already reads the gradients, instead of a separate pass over the parameters.",
    },
    {
      what: "Checkpoint RNG save skipped",
      how: "gradient_checkpointing.py skips the checkpoint's RNG-state save where no forward draws a random number.",
    },
    {
      what: "No worker pool forked under a CUDA context",
      how: "coordinated_map.py runs a dataset map in the process once it holds a CUDA context: a fork copies the context's page tables into every worker, which cost 1-4 s per map whatever its size.",
    },
    {
      what: "One batched tokenizer call per split",
      how: "prompt_completion.py and group_rows.py tokenize all prompts and all completions of a split in one call, on the tokenizer's own threads.",
    },
    {
      what: "Imports only on the path that uses them",
      how: "The training scripts import reporting backends, Liger's model registry, the context-parallel family modules, bitsandbytes' converter and the S3 client only where they are used, about 2 s per launch. A CPU test holds them out.",
    },
  ],
  differences: [
    "Each fast path refuses the layouts it cannot keep bit-identical and logs why, so a run that hits one trains the base way and says so.",
    "The packed backward takes its determinism from the run's switch instead of forcing it. batch_digests passes on every repeat, so the batches one side trains on are the ones the other side trains on.",
    "Step-1 loss and the mean loss stay inside the kit's band at both points.",
  ],
  runNotes: [
    "Samples per second per GPU go from 7.05 to 16.7 over the row's two points, a gain of 2.3625: 2.70x at batch 1 and 2.07x at batch 8.",
    "Every check passed on every repeat, and peak memory is 30.1 GiB against 31.5 GiB at batch 1.",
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
  ],
  buildsOn: [
    "FlashAttention 3 through the flash backend Halo already loads: one varlen call per packed micro-batch.",
  ],
  limits: [
    "The row has two points, 6,144 tokens at batch 1 and at batch 8, and both are measured.",
    "The replayed step needs per_device_train_batch_size: 1 and a model family whose forward captures. Elsewhere the eager step runs, at the base speed.",
    "The gain at batch 8 is smaller than at batch 1, 2.07x against 2.70x: the per-row attention saving shrinks as rows fill the batch.",
  ],
};
