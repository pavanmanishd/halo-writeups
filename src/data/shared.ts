/** The four checks every CPU row prints. */
export const cpuChecks = ["inputs", "batch_digests", "cold_launches", "whole_launch"].map(
  (name) => ({ name, ok: true }),
);
