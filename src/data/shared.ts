import type { KitCheck } from "./types";

/** The four checks every CPU row prints. */
export const cpuChecks: KitCheck[] = [
  "inputs",
  "batch_digests",
  "cold_launches",
  "whole_launch",
].map((name) => ({ name, ok: true }));

/** Public metadata shared across writeups and showcase components. */
export const TEAM_LEAD = "@pavanmanishd";
export const WRITEUPS_REPO_URL = "https://github.com/pavanmanishd/halo-writeups";
