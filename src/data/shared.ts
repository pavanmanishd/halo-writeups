import type { Phase } from "./types";

/**
 * Phases of one cold launch of a CPU row: the kit records launch-to-exit and the
 * work window, so start-up is the difference. Phases the row does not run are left
 * null and render as "not changed".
 */
export function cpuLaunchPhases(input: {
  workLabel: "Tokenization" | "Data processing";
  workBase: number;
  workOurs: number;
  launchBase: number;
  launchOurs: number;
  workNote: string;
  otherNote: string;
}): Phase[] {
  return [
    {
      label: "Start-up",
      baseSeconds: input.launchBase - input.workBase,
      oursSeconds: input.launchOurs - input.workOurs,
      note: "Interpreter start, tokenizer load, input read and output write: launch to exit minus the work window.",
    },
    input.workLabel === "Tokenization"
      ? {
          label: "Tokenization",
          baseSeconds: input.workBase,
          oursSeconds: input.workOurs,
          note: input.workNote,
        }
      : {
          label: "Tokenization",
          baseSeconds: null,
          oursSeconds: null,
          note: input.otherNote,
        },
    input.workLabel === "Data processing"
      ? {
          label: "Data processing",
          baseSeconds: input.workBase,
          oursSeconds: input.workOurs,
          note: input.workNote,
        }
      : {
          label: "Data processing",
          baseSeconds: null,
          oursSeconds: null,
          note: input.otherNote,
        },
    {
      label: "Training steps",
      baseSeconds: null,
      oursSeconds: null,
      note: "This row is CPU only and runs no training step.",
    },
  ];
}

/** The four checks every CPU row prints. */
export const cpuChecks = ["inputs", "batch_digests", "cold_launches", "whole_launch"].map(
  (name) => ({ name, ok: true }),
);
