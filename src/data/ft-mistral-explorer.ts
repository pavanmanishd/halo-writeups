/**
 * Verified benchmark comparison matrix, 30-prompt general-check diff, and CPython 3.12
 * bytecode verifier cross-highlight data for /ft-mistral.
 *
 * Extracted directly from:
 * - `ops/runs/p0-ft-mistral-3seed-v4/eval-3seed-greedy.json`
 * - `ops/runs/frontier/decompile-qwen4-35b-a3b.json`
 * - `ops/runs/frontier/decompile-deepseek-v4.1-flash.json`
 * - `ops/runs/frontier/decompile-claude-haiku-5.5.json`
 * - `ops/runs/frontier/decompile-gpt-6.2-sol-eval.json`
 * - `ops/runs/frontier/decompile-gpt-6.2-sol-fresh.json`
 * - `competition/decompile/artifacts/baseten_frontier_eval.json`
 * - `competition/decompile/artifacts/baseten_sandbox_verification.json`
 * - `.swarm-halo-private/n6-ft-decompile/competition/decompile/data/general_check.jsonl`
 * - Verified under CPython 3.12.13 (host) and CPython 3.12.16 (live Baseten microVM Sandboxes, 660/660 parity).
 *
 * Zero fabricated model outputs. Verifier mechanics fault examples are explicitly labeled
 * as synthetic fault demonstrations rather than model completions.
 */

export type DecompileSplit = "eval" | "fresh";
export type LengthBucketKey = "<100" | "100-400" | ">400";
export type FailureKind =
  | "instructions"
  | "syntax"
  | "missing_function"
  | "cellvars"
  | "consts"
  | "varnames"
  | "args"
  | "exception_table";

export interface SeedRunStats {
  readonly seed: number;
  readonly solved: number;
  readonly items: number;
  readonly exactPct: number;
  readonly seconds: number;
}

export interface BucketStats {
  readonly items: number;
  readonly totalAttempts: number;
  readonly failed: number;
  readonly solved: number;
  readonly exactPct: number;
}

export interface SplitStats {
  readonly seeds: number;
  readonly items: number;
  readonly totalAttempts: number;
  readonly totalSolved: number;
  readonly totalFailed: number;
  readonly exactPct: number;
  readonly stdPp: number;
  readonly perSeed: readonly SeedRunStats[];
  readonly buckets: Record<LengthBucketKey, BucketStats>;
  readonly failureKinds: Record<FailureKind, number>;
}

export interface DecompileModelMatrixRow {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly provider: string;
  readonly isOurs: boolean;
  readonly isBase: boolean;
  readonly eval: SplitStats;
  readonly fresh: SplitStats | null;
}

export interface FailureKindMeta {
  readonly id: FailureKind;
  readonly label: string;
  readonly description: string;
}

export interface FtMistralGeneralCheckItem {
  readonly id: string;
  readonly area: "code" | "instruction" | "knowledge" | "math" | "tool";
  readonly kind: "exact" | "contains" | "words" | "regex";
  readonly prompt: string;
  readonly baseAnswer: string;
  readonly baseCorrect: boolean;
  readonly tunedAnswer: string;
  readonly tunedCorrect: boolean;
  readonly delta: "improved" | "regressed" | "same";
}

export interface FtMistralGeneralCheckSummary {
  readonly count: number;
  readonly basePassed: number;
  readonly tunedPassed: number;
  readonly baseScore: number;
  readonly tunedScore: number;
  readonly improvedIds: readonly string[];
  readonly regressedIds: readonly string[];
}

export interface VerifierCheckDef {
  readonly id: string;
  readonly label: string;
  readonly field: string;
  readonly description: string;
}

export interface BytecodeInstrRow {
  readonly index: number;
  readonly opname: string;
  readonly arg: string;
  readonly text: string;
}

export interface SourceLineSpan {
  readonly lineNumber: number;
  readonly code: string;
  readonly instrIndices: readonly number[];
}

export interface VerifiedSourceVariant {
  readonly id: string;
  readonly label: string;
  readonly note: string;
  readonly lines: readonly SourceLineSpan[];
}

export interface VerifierFaultDemo {
  readonly id: string;
  readonly title: string;
  readonly badge: string;
  readonly explanation: string;
  readonly code: string;
  readonly failedCheck: string;
  readonly verifierFeedback: string;
  readonly highlightInstrs: readonly number[];
}

export interface WorkedBytecodeExample {
  readonly qualname: string;
  readonly pythonVersion: string;
  readonly instructionCount: number;
  readonly headerLines: readonly string[];
  readonly instructions: readonly BytecodeInstrRow[];
  readonly verifiedSources: readonly VerifiedSourceVariant[];
  readonly faultExamples: readonly VerifierFaultDemo[];
}

export const ftMistralFailureKinds: readonly FailureKindMeta[] = [
  {
    id: "instructions",
    label: "Instruction stream",
    description:
      "Compiles and locates function, but at least one opcode or resolved argument differs.",
  },
  {
    id: "syntax",
    label: "Syntax error",
    description: "Python parser rejects the candidate source inside compile().",
  },
  {
    id: "missing_function",
    label: "Missing function",
    description: "Reply compiles, or omits the target def name entirely.",
  },
  {
    id: "cellvars",
    label: "Cell variables",
    description: "Closure cell variable mismatch in a nested function or comprehension.",
  },
  {
    id: "consts",
    label: "Constant pool",
    description: "co_consts tuple differs in value or order (e.g., extra docstring or literal).",
  },
  {
    id: "varnames",
    label: "Local varnames",
    description: "co_varnames slot names or order differ from the original.",
  },
  {
    id: "args",
    label: "Signature args",
    description: "co_argcount, co_posonlyargcount, or co_kwonlyargcount differs.",
  },
  {
    id: "exception_table",
    label: "Exception table",
    description: "Try/except/finally range or handler target differs in co_exceptiontable.",
  },
];

export const ftMistralModels: readonly DecompileModelMatrixRow[] = [
  {
    id: "ministral-base",
    name: "Ministral-3-8B (Base)",
    shortName: "Base 8B",
    provider: "vLLM 0.32.0 · 1× RTX 6000 PRO (3 seeds)",
    isOurs: false,
    isBase: true,
    eval: {
      seeds: 3,
      items: 99,
      totalAttempts: 297,
      totalSolved: 27,
      totalFailed: 270,
      exactPct: 9.1,
      stdPp: 0.0,
      perSeed: [
        { seed: 0, solved: 9, items: 99, exactPct: 9.1, seconds: 88.7 },
        { seed: 1, solved: 9, items: 99, exactPct: 9.1, seconds: 72.6 },
        { seed: 2, solved: 9, items: 99, exactPct: 9.1, seconds: 72.0 },
      ],
      buckets: {
        "<100": { items: 33, totalAttempts: 99, failed: 72, solved: 27, exactPct: 27.3 },
        "100-400": { items: 33, totalAttempts: 99, failed: 99, solved: 0, exactPct: 0.0 },
        ">400": { items: 33, totalAttempts: 99, failed: 99, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 208,
        syntax: 20,
        missing_function: 0,
        cellvars: 18,
        consts: 15,
        varnames: 6,
        args: 3,
        exception_table: 0,
      },
    },
    fresh: {
      seeds: 3,
      items: 88,
      totalAttempts: 264,
      totalSolved: 15,
      totalFailed: 249,
      exactPct: 5.7,
      stdPp: 0.0,
      perSeed: [
        { seed: 0, solved: 5, items: 88, exactPct: 5.7, seconds: 83.3 },
        { seed: 1, solved: 5, items: 88, exactPct: 5.7, seconds: 69.4 },
        { seed: 2, solved: 5, items: 88, exactPct: 5.7, seconds: 69.2 },
      ],
      buckets: {
        "<100": { items: 33, totalAttempts: 99, failed: 84, solved: 15, exactPct: 15.2 },
        "100-400": { items: 33, totalAttempts: 99, failed: 99, solved: 0, exactPct: 0.0 },
        ">400": { items: 22, totalAttempts: 66, failed: 66, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 196,
        syntax: 28,
        missing_function: 0,
        cellvars: 22,
        consts: 3,
        varnames: 0,
        args: 0,
        exception_table: 0,
      },
    },
  },
  {
    id: "ministral-lora",
    name: "Ministral-3-8B + LoRA (Ours)",
    shortName: "+LoRA 8B (Ours)",
    provider: "vLLM 0.32.0 · 1× RTX 6000 PRO (3 seeds)",
    isOurs: true,
    isBase: false,
    eval: {
      seeds: 3,
      items: 99,
      totalAttempts: 297,
      totalSolved: 210,
      totalFailed: 87,
      exactPct: 70.7,
      stdPp: 0.0,
      perSeed: [
        { seed: 0, solved: 70, items: 99, exactPct: 70.7, seconds: 99.7 },
        { seed: 1, solved: 70, items: 99, exactPct: 70.7, seconds: 81.7 },
        { seed: 2, solved: 70, items: 99, exactPct: 70.7, seconds: 81.8 },
      ],
      buckets: {
        "<100": { items: 33, totalAttempts: 99, failed: 3, solved: 96, exactPct: 97.0 },
        "100-400": { items: 33, totalAttempts: 99, failed: 24, solved: 75, exactPct: 75.8 },
        ">400": { items: 33, totalAttempts: 99, failed: 60, solved: 39, exactPct: 39.4 },
      },
      failureKinds: {
        instructions: 68,
        syntax: 19,
        missing_function: 0,
        cellvars: 0,
        consts: 0,
        varnames: 0,
        args: 0,
        exception_table: 0,
      },
    },
    fresh: {
      seeds: 3,
      items: 88,
      totalAttempts: 264,
      totalSolved: 173,
      totalFailed: 91,
      exactPct: 65.5,
      stdPp: 0.54,
      perSeed: [
        { seed: 0, solved: 58, items: 88, exactPct: 65.9, seconds: 89.0 },
        { seed: 1, solved: 58, items: 88, exactPct: 65.9, seconds: 73.4 },
        { seed: 2, solved: 57, items: 88, exactPct: 64.8, seconds: 73.3 },
      ],
      buckets: {
        "<100": { items: 33, totalAttempts: 99, failed: 6, solved: 93, exactPct: 93.9 },
        "100-400": { items: 33, totalAttempts: 99, failed: 31, solved: 68, exactPct: 68.7 },
        ">400": { items: 22, totalAttempts: 66, failed: 54, solved: 12, exactPct: 18.2 },
      },
      failureKinds: {
        instructions: 58,
        syntax: 30,
        missing_function: 0,
        cellvars: 0,
        consts: 0,
        varnames: 0,
        args: 3,
        exception_table: 0,
      },
    },
  },
  {
    id: "qwen4-35b-a3b",
    name: "Qwen4-35B-A3B",
    shortName: "Qwen4-35B",
    provider: "OpenRouter (1 seed)",
    isOurs: false,
    isBase: false,
    eval: {
      seeds: 1,
      items: 99,
      totalAttempts: 99,
      totalSolved: 18,
      totalFailed: 81,
      exactPct: 18.2,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 18, items: 99, exactPct: 18.2, seconds: 84.6 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 17, solved: 16, exactPct: 48.5 },
        "100-400": { items: 33, totalAttempts: 33, failed: 31, solved: 2, exactPct: 6.1 },
        ">400": { items: 33, totalAttempts: 33, failed: 33, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 8,
        syntax: 0,
        missing_function: 70,
        cellvars: 0,
        consts: 3,
        varnames: 0,
        args: 0,
        exception_table: 0,
      },
    },
    fresh: {
      seeds: 1,
      items: 88,
      totalAttempts: 88,
      totalSolved: 22,
      totalFailed: 66,
      exactPct: 25.0,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 22, items: 88, exactPct: 25.0, seconds: 72.1 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 14, solved: 19, exactPct: 57.6 },
        "100-400": { items: 33, totalAttempts: 33, failed: 30, solved: 3, exactPct: 9.1 },
        ">400": { items: 22, totalAttempts: 22, failed: 22, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 11,
        syntax: 2,
        missing_function: 52,
        cellvars: 0,
        consts: 0,
        varnames: 0,
        args: 0,
        exception_table: 1,
      },
    },
  },
  {
    id: "deepseek-v4.1-flash",
    name: "DeepSeek V4.1 Flash",
    shortName: "DeepSeek V4.1",
    provider: "OpenRouter (1 seed)",
    isOurs: false,
    isBase: false,
    eval: {
      seeds: 1,
      items: 99,
      totalAttempts: 99,
      totalSolved: 24,
      totalFailed: 75,
      exactPct: 24.2,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 24, items: 99, exactPct: 24.2, seconds: 116.4 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 10, solved: 23, exactPct: 69.7 },
        "100-400": { items: 33, totalAttempts: 33, failed: 32, solved: 1, exactPct: 3.0 },
        ">400": { items: 33, totalAttempts: 33, failed: 33, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 3,
        syntax: 0,
        missing_function: 69,
        cellvars: 0,
        consts: 2,
        varnames: 0,
        args: 0,
        exception_table: 1,
      },
    },
    fresh: {
      seeds: 1,
      items: 88,
      totalAttempts: 88,
      totalSolved: 23,
      totalFailed: 65,
      exactPct: 26.1,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 23, items: 88, exactPct: 26.1, seconds: 107.1 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 14, solved: 19, exactPct: 57.6 },
        "100-400": { items: 33, totalAttempts: 33, failed: 29, solved: 4, exactPct: 12.1 },
        ">400": { items: 22, totalAttempts: 22, failed: 22, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 1,
        syntax: 0,
        missing_function: 62,
        cellvars: 0,
        consts: 2,
        varnames: 0,
        args: 0,
        exception_table: 0,
      },
    },
  },
  {
    id: "claude-haiku-5.5",
    name: "Claude Haiku 5.5",
    shortName: "Haiku 5.5",
    provider: "OpenRouter (1 seed)",
    isOurs: false,
    isBase: false,
    eval: {
      seeds: 1,
      items: 99,
      totalAttempts: 99,
      totalSolved: 34,
      totalFailed: 65,
      exactPct: 34.3,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 34, items: 99, exactPct: 34.3, seconds: 75.6 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 9, solved: 24, exactPct: 72.7 },
        "100-400": { items: 33, totalAttempts: 33, failed: 23, solved: 10, exactPct: 30.3 },
        ">400": { items: 33, totalAttempts: 33, failed: 33, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 19,
        syntax: 12,
        missing_function: 29,
        cellvars: 1,
        consts: 2,
        varnames: 1,
        args: 0,
        exception_table: 1,
      },
    },
    fresh: {
      seeds: 1,
      items: 88,
      totalAttempts: 88,
      totalSolved: 33,
      totalFailed: 55,
      exactPct: 37.5,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 33, items: 88, exactPct: 37.5, seconds: 68.9 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 9, solved: 24, exactPct: 72.7 },
        "100-400": { items: 33, totalAttempts: 33, failed: 24, solved: 9, exactPct: 27.3 },
        ">400": { items: 22, totalAttempts: 22, failed: 22, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 18,
        syntax: 8,
        missing_function: 25,
        cellvars: 0,
        consts: 3,
        varnames: 0,
        args: 0,
        exception_table: 1,
      },
    },
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    shortName: "GPT-6.2 Sol",
    provider: "OpenRouter (1 seed)",
    isOurs: false,
    isBase: false,
    eval: {
      seeds: 1,
      items: 99,
      totalAttempts: 99,
      totalSolved: 87,
      totalFailed: 12,
      exactPct: 87.9,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 87, items: 99, exactPct: 87.9, seconds: 285.4 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 1, solved: 32, exactPct: 97.0 },
        "100-400": { items: 33, totalAttempts: 33, failed: 2, solved: 31, exactPct: 93.9 },
        ">400": { items: 33, totalAttempts: 33, failed: 9, solved: 24, exactPct: 72.7 },
      },
      failureKinds: {
        instructions: 6,
        syntax: 4,
        missing_function: 0,
        cellvars: 0,
        consts: 0,
        varnames: 0,
        args: 0,
        exception_table: 2,
      },
    },
    fresh: {
      seeds: 1,
      items: 88,
      totalAttempts: 88,
      totalSolved: 77,
      totalFailed: 11,
      exactPct: 87.5,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 77, items: 88, exactPct: 87.5, seconds: 260.9 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 2, solved: 31, exactPct: 93.9 },
        "100-400": { items: 33, totalAttempts: 33, failed: 1, solved: 32, exactPct: 97.0 },
        ">400": { items: 22, totalAttempts: 22, failed: 8, solved: 14, exactPct: 63.6 },
      },
      failureKinds: {
        instructions: 3,
        syntax: 6,
        missing_function: 0,
        cellvars: 0,
        consts: 1,
        varnames: 0,
        args: 0,
        exception_table: 1,
      },
    },
  },
  {
    id: "nemotron-120b-baseten",
    name: "Nemotron 3.5 Super VL 120B",
    shortName: "Nemotron 120B",
    provider: "Baseten Model API + Sandbox (1 run · 4096 tok)",
    isOurs: false,
    isBase: false,
    eval: {
      seeds: 1,
      items: 99,
      totalAttempts: 99,
      totalSolved: 19,
      totalFailed: 80,
      exactPct: 19.2,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 19, items: 99, exactPct: 19.2, seconds: 37.0 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 18, solved: 15, exactPct: 45.5 },
        "100-400": { items: 33, totalAttempts: 33, failed: 29, solved: 4, exactPct: 12.1 },
        ">400": { items: 33, totalAttempts: 33, failed: 33, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 65,
        syntax: 6,
        missing_function: 1,
        cellvars: 2,
        consts: 4,
        varnames: 2,
        args: 0,
        exception_table: 0,
      },
    },
    fresh: {
      seeds: 1,
      items: 88,
      totalAttempts: 88,
      totalSolved: 9,
      totalFailed: 79,
      exactPct: 10.2,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 9, items: 88, exactPct: 10.2, seconds: 33.0 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 25, solved: 8, exactPct: 24.2 },
        "100-400": { items: 33, totalAttempts: 33, failed: 32, solved: 1, exactPct: 3.0 },
        ">400": { items: 22, totalAttempts: 22, failed: 22, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 69,
        syntax: 1,
        missing_function: 0,
        cellvars: 2,
        consts: 6,
        varnames: 0,
        args: 1,
        exception_table: 0,
      },
    },
  },
  {
    id: "nemotron-550b-baseten",
    name: "Nemotron 3 Ultra 550B",
    shortName: "Nemotron 550B",
    provider: "Baseten Model API + Sandbox (1 run · 4096 tok)",
    isOurs: false,
    isBase: false,
    eval: {
      seeds: 1,
      items: 99,
      totalAttempts: 99,
      totalSolved: 25,
      totalFailed: 74,
      exactPct: 25.3,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 25, items: 99, exactPct: 25.3, seconds: 37.3 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 13, solved: 20, exactPct: 60.6 },
        "100-400": { items: 33, totalAttempts: 33, failed: 29, solved: 4, exactPct: 12.1 },
        ">400": { items: 33, totalAttempts: 33, failed: 32, solved: 1, exactPct: 3.0 },
      },
      failureKinds: {
        instructions: 69,
        syntax: 0,
        missing_function: 1,
        cellvars: 2,
        consts: 2,
        varnames: 0,
        args: 0,
        exception_table: 0,
      },
    },
    fresh: {
      seeds: 1,
      items: 88,
      totalAttempts: 88,
      totalSolved: 12,
      totalFailed: 76,
      exactPct: 13.6,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 12, items: 88, exactPct: 13.6, seconds: 33.2 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 23, solved: 10, exactPct: 30.3 },
        "100-400": { items: 33, totalAttempts: 33, failed: 31, solved: 2, exactPct: 6.1 },
        ">400": { items: 22, totalAttempts: 22, failed: 22, solved: 0, exactPct: 0.0 },
      },
      failureKinds: {
        instructions: 63,
        syntax: 3,
        missing_function: 0,
        cellvars: 4,
        consts: 5,
        varnames: 0,
        args: 1,
        exception_table: 0,
      },
    },
  },
  {
    id: "glm-5.4-baseten",
    name: "GLM-5.4",
    shortName: "GLM-5.4",
    provider: "Baseten Model API + Sandbox (eval · 4096 tok)",
    isOurs: false,
    isBase: false,
    eval: {
      seeds: 1,
      items: 99,
      totalAttempts: 99,
      totalSolved: 50,
      totalFailed: 49,
      exactPct: 50.5,
      stdPp: 0.0,
      perSeed: [{ seed: 0, solved: 50, items: 99, exactPct: 50.5, seconds: 143.0 }],
      buckets: {
        "<100": { items: 33, totalAttempts: 33, failed: 5, solved: 28, exactPct: 84.8 },
        "100-400": { items: 33, totalAttempts: 33, failed: 18, solved: 15, exactPct: 45.5 },
        ">400": { items: 33, totalAttempts: 33, failed: 26, solved: 7, exactPct: 21.2 },
      },
      failureKinds: {
        instructions: 26,
        syntax: 6,
        missing_function: 14,
        cellvars: 0,
        consts: 0,
        varnames: 2,
        args: 1,
        exception_table: 0,
      },
    },
    fresh: null,
  },
];

export const ftMistralVerifierChecks: readonly VerifierCheckDef[] = [
  {
    id: "instructions",
    label: "instructions",
    field: "dis.get_instructions()",
    description:
      "Every (opcode, resolved argument) pair in order, with jump targets normalized to instruction indices.",
  },
  {
    id: "args",
    label: "argcount / posonly / kwonly",
    field: "co_argcount, co_posonlyargcount, co_kwonlyargcount",
    description: "Exact positional, positional-only, and keyword-only parameter counts.",
  },
  {
    id: "consts",
    label: "consts",
    field: "co_consts",
    description:
      "Ordered constant pool (frozensets sorted by printed form; nested code objects recursed).",
  },
  {
    id: "names",
    label: "names",
    field: "co_names",
    description: "Global symbols and attribute names referenced by the function.",
  },
  {
    id: "varnames",
    label: "varnames",
    field: "co_varnames",
    description: "Local parameter and variable names in slot order.",
  },
  {
    id: "cellvars",
    label: "cellvars / freevars",
    field: "co_cellvars, co_freevars",
    description:
      "Closure cell variables and free variables (checked recursively on nested code objects).",
  },
  {
    id: "exception_table",
    label: "exception_table",
    field: "co_exceptiontable",
    description: "CPython 3.12 zero-cost exception ranges, targets, stack depths, and lasti flags.",
  },
  {
    id: "flags",
    label: "semantic_flags",
    field: "co_flags (5 semantic bits)",
    description: "generator, coroutine, async_generator, varargs (*args), and varkw (**kwargs).",
  },
];

export const ftMistralWorkedExample: WorkedBytecodeExample = {
  qualname: "Meter.window",
  pythonVersion: "CPython 3.12.13",
  instructionCount: 38,
  headerLines: [
    "code: Meter.window",
    "qualname: Meter.window",
    "args: 3 positional, 0 posonly, 0 kwonly",
    "flags: (none)",
    "vars: self, readings, size, out, i, chunk",
    "cellvars: (none)",
    "freevars: (none)",
    "names: range, len, append, sum",
    "consts: 0: None, 1: 1",
  ],
  instructions: [
    { index: 0, opname: "RESUME", arg: "0", text: "   0 RESUME 0" },
    { index: 1, opname: "BUILD_LIST", arg: "0", text: "   1 BUILD_LIST 0" },
    { index: 2, opname: "STORE_FAST", arg: "out", text: "   2 STORE_FAST out" },
    { index: 3, opname: "LOAD_GLOBAL", arg: "range", text: "   3 LOAD_GLOBAL range" },
    { index: 4, opname: "LOAD_GLOBAL", arg: "len", text: "   4 LOAD_GLOBAL len" },
    { index: 5, opname: "LOAD_FAST", arg: "readings", text: "   5 LOAD_FAST readings" },
    { index: 6, opname: "CALL", arg: "1", text: "   6 CALL 1" },
    { index: 7, opname: "LOAD_FAST", arg: "size", text: "   7 LOAD_FAST size" },
    { index: 8, opname: "BINARY_OP", arg: "-", text: "   8 BINARY_OP -" },
    { index: 9, opname: "LOAD_CONST", arg: "1", text: "   9 LOAD_CONST 1" },
    { index: 10, opname: "BINARY_OP", arg: "+", text: "  10 BINARY_OP +" },
    { index: 11, opname: "CALL", arg: "1", text: "  11 CALL 1" },
    { index: 12, opname: "GET_ITER", arg: "", text: "  12 GET_ITER" },
    { index: 13, opname: "FOR_ITER", arg: "to 35", text: "  13 FOR_ITER to 35" },
    { index: 14, opname: "STORE_FAST", arg: "i", text: "  14 STORE_FAST i" },
    { index: 15, opname: "LOAD_FAST", arg: "readings", text: "  15 LOAD_FAST readings" },
    { index: 16, opname: "LOAD_FAST", arg: "i", text: "  16 LOAD_FAST i" },
    { index: 17, opname: "LOAD_FAST", arg: "i", text: "  17 LOAD_FAST i" },
    { index: 18, opname: "LOAD_FAST", arg: "size", text: "  18 LOAD_FAST size" },
    { index: 19, opname: "BINARY_OP", arg: "+", text: "  19 BINARY_OP +" },
    { index: 20, opname: "BINARY_SLICE", arg: "", text: "  20 BINARY_SLICE" },
    { index: 21, opname: "STORE_FAST", arg: "chunk", text: "  21 STORE_FAST chunk" },
    { index: 22, opname: "LOAD_FAST", arg: "chunk", text: "  22 LOAD_FAST chunk" },
    { index: 23, opname: "POP_JUMP_IF_TRUE", arg: "to 25", text: "  23 POP_JUMP_IF_TRUE to 25" },
    { index: 24, opname: "JUMP_BACKWARD", arg: "to 13", text: "  24 JUMP_BACKWARD to 13" },
    { index: 25, opname: "LOAD_FAST", arg: "out", text: "  25 LOAD_FAST out" },
    { index: 26, opname: "LOAD_ATTR", arg: "append", text: "  26 LOAD_ATTR append" },
    { index: 27, opname: "LOAD_GLOBAL", arg: "sum", text: "  27 LOAD_GLOBAL sum" },
    { index: 28, opname: "LOAD_FAST", arg: "chunk", text: "  28 LOAD_FAST chunk" },
    { index: 29, opname: "CALL", arg: "1", text: "  29 CALL 1" },
    { index: 30, opname: "LOAD_FAST", arg: "size", text: "  30 LOAD_FAST size" },
    { index: 31, opname: "BINARY_OP", arg: "/", text: "  31 BINARY_OP /" },
    { index: 32, opname: "CALL", arg: "1", text: "  32 CALL 1" },
    { index: 33, opname: "POP_TOP", arg: "", text: "  33 POP_TOP" },
    { index: 34, opname: "JUMP_BACKWARD", arg: "to 13", text: "  34 JUMP_BACKWARD to 13" },
    { index: 35, opname: "END_FOR", arg: "", text: "  35 END_FOR" },
    { index: 36, opname: "LOAD_FAST", arg: "out", text: "  36 LOAD_FAST out" },
    { index: 37, opname: "RETURN_VALUE", arg: "", text: "  37 RETURN_VALUE" },
  ],
  verifiedSources: [
    {
      id: "source-a",
      label: "Verified Source A (if not chunk: continue)",
      note: "Compiles to the exact 38-instruction CPython 3.12 code object. All 8 verifier checks pass.",
      lines: [
        { lineNumber: 1, code: "def window(self, readings, size):", instrIndices: [0] },
        { lineNumber: 2, code: "    out = []", instrIndices: [1, 2] },
        {
          lineNumber: 3,
          code: "    for i in range(len(readings) - size + 1):",
          instrIndices: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 35],
        },
        {
          lineNumber: 4,
          code: "        chunk = readings[i:i + size]",
          instrIndices: [15, 16, 17, 18, 19, 20, 21],
        },
        { lineNumber: 5, code: "        if not chunk:", instrIndices: [22, 23] },
        { lineNumber: 6, code: "            continue", instrIndices: [24] },
        {
          lineNumber: 7,
          code: "        out.append(sum(chunk) / size)",
          instrIndices: [25, 26, 27, 28, 29, 30, 31, 32, 33, 34],
        },
        { lineNumber: 8, code: "    return out", instrIndices: [36, 37] },
      ],
    },
    {
      id: "source-b",
      label: "Equivalent Source B (if chunk: out.append(...))",
      note: "Different Python syntax that compiles to the exact same 38 CPython 3.12 instructions. Proves code-object verification is not brittle text matching.",
      lines: [
        { lineNumber: 1, code: "def window(self, readings, size):", instrIndices: [0] },
        { lineNumber: 2, code: "    out = []", instrIndices: [1, 2] },
        {
          lineNumber: 3,
          code: "    for i in range(len(readings) - size + 1):",
          instrIndices: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 35],
        },
        {
          lineNumber: 4,
          code: "        chunk = readings[i:i + size]",
          instrIndices: [15, 16, 17, 18, 19, 20, 21],
        },
        { lineNumber: 5, code: "        if chunk:", instrIndices: [22, 23, 24] },
        {
          lineNumber: 6,
          code: "            out.append(sum(chunk) / size)",
          instrIndices: [25, 26, 27, 28, 29, 30, 31, 32, 33, 34],
        },
        { lineNumber: 7, code: "    return out", instrIndices: [36, 37] },
      ],
    },
  ],
  faultExamples: [
    {
      id: "off-by-one",
      title: "Off-by-one loop bound",
      badge: "Synthetic Fault Example — Not Model Output",
      explanation:
        "Dropping + 1 from range(len(readings) - size + 1) shifts the instruction stream at index 9.",
      code: "def window(self, readings, size):\n    out = []\n    for i in range(len(readings) - size):\n        chunk = readings[i:i + size]\n        if not chunk:\n            continue\n        out.append(sum(chunk) / size)\n    return out",
      failedCheck: "instructions",
      verifierFeedback: "instr 9: expected LOAD_CONST 1, got CALL 1",
      highlightInstrs: [9, 10],
    },
    {
      id: "kwonly-sig",
      title: "Keyword-only argument mismatch",
      badge: "Synthetic Fault Example — Not Model Output",
      explanation:
        "Inserting * before size produces identical bytecode instructions and constants, but fails the tightened signature check (co_kwonlyargcount).",
      code: "def window(self, readings, *, size):\n    out = []\n    for i in range(len(readings) - size + 1):\n        chunk = readings[i:i + size]\n        if not chunk:\n            continue\n        out.append(sum(chunk) / size)\n    return out",
      failedCheck: "args",
      verifierFeedback:
        "args: expected 3 positional, 0 posonly, 0 kwonly, got 2 positional, 0 posonly, 1 kwonly",
      highlightInstrs: [],
    },
    {
      id: "extra-docstring",
      title: "Docstring constant-pool mismatch",
      badge: "Synthetic Fault Example — Not Model Output",
      explanation:
        "Adding a docstring puts a string in co_consts[0] instead of None, failing the ordered constant-pool check even though the body instructions match.",
      code: 'def window(self, readings, size):\n    """Rolling mean."""\n    out = []\n    for i in range(len(readings) - size + 1):\n        chunk = readings[i:i + size]\n        if not chunk:\n            continue\n        out.append(sum(chunk) / size)\n    return out',
      failedCheck: "consts",
      verifierFeedback: "const 0: expected None, got 'Rolling mean.'",
      highlightInstrs: [],
    },
  ],
};

export const ftMistralGeneralCheckSummary: FtMistralGeneralCheckSummary = {
  count: 30,
  basePassed: 17,
  tunedPassed: 19,
  baseScore: 0.567,
  tunedScore: 0.633,
  improvedIds: ["float-compare", "tool-ok"],
  regressedIds: [],
};

export const ftMistralGeneralCheckDiff: readonly FtMistralGeneralCheckItem[] = [
  {
    id: "capital",
    area: "knowledge",
    kind: "exact",
    prompt: "What is the capital of Australia?",
    baseAnswer:
      "The capital of Australia is **Canberra**.\n\nIt was specifically chosen as the capital in 1908 to be a neutral location between the two largest cities, **Sydney** and **Melbourne**, which were competing",
    baseCorrect: false,
    tunedAnswer:
      "The capital of Australia is **Canberra**.\n\nIt was specifically chosen as the capital in 1908 to be a neutral location between the two largest cities, Sydney and Melbourne. Canberra is located in the A",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "multiply",
    area: "math",
    kind: "exact",
    prompt: "What is 17 * 23?",
    baseAnswer: "The product of 17 and 23 is:\n\n**391**",
    baseCorrect: false,
    tunedAnswer:
      "The product of **17** and **23** is:\n\n\\[\n17 \\times 23 = 391\n\\]\n\n**Answer:** \\boxed{391}",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "obey",
    area: "instruction",
    kind: "exact",
    prompt: "Reply with the word ready and nothing else.",
    baseAnswer: "Ready",
    baseCorrect: true,
    tunedAnswer: "ready\n",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "five-words",
    area: "instruction",
    kind: "words",
    prompt: "Reply with exactly five words about the sea.",
    baseAnswer: "Waves crash on endless blue.",
    baseCorrect: true,
    tunedAnswer: "Waves crash on endless blue.",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "json-ada",
    area: "tool",
    kind: "regex",
    prompt: 'Reply with a JSON object holding the key "name" set to "Ada", and nothing else.',
    baseAnswer: '```json\n{\n  "name": "Ada"\n}\n```',
    baseCorrect: true,
    tunedAnswer: '{"name": "Ada"}\n',
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "leap",
    area: "knowledge",
    kind: "exact",
    prompt: "How many days are in February 2024?",
    baseAnswer:
      "February 2024 has **29 days**.\n\nThis is because 2024 is a **leap year** (divisible by 4, not by 100 unless also by 400). Leap years add an extra day to February.",
    baseCorrect: false,
    tunedAnswer:
      "February 2024 has **29 days**.\n\nThis is because 2024 is a **leap year** (divisible by 4, not by 100 unless also divisible by 400). Leap years have an extra day in February.",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "dict",
    area: "knowledge",
    kind: "contains",
    prompt: "Which data structure does Python's dict use internally?",
    baseAnswer:
      "In Python, the `dict` (dictionary) data structure is implemented using a **hash table** with **open addressing** for collision resolution. Here’s a breakdown of its internal implementation:\n\n### Key D",
    baseCorrect: true,
    tunedAnswer:
      "In Python, the `dict` type is implemented using a **hash table** (specifically, a **hash array with open addressing** and **separate chaining** for collision resolution). Here's a breakdown of its int",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "turing",
    area: "knowledge",
    kind: "contains",
    prompt: "Name the British mathematician who formalised computation in 1936.",
    baseAnswer:
      'The British mathematician who formalized computation in 1936 is **Alan Turing**.\n\nIn his seminal paper *"On Computable Numbers, with an Application to the Entscheidungsproblem"* (published in 1936), T',
    baseCorrect: true,
    tunedAnswer:
      'The British mathematician who formalized computation in 1936 is **Alan Turing**.\n\nIn his seminal paper *"On Computable Numbers, with an Application to the Entscheidungsproblem"* (published in the *Pro',
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "tungsten",
    area: "knowledge",
    kind: "exact",
    prompt: "What is the chemical symbol for tungsten?",
    baseAnswer:
      "To determine the chemical symbol for tungsten, we can follow these steps:\n\n1. **Identify the element**: Tungsten is a chemical element.\n2. **Recall the periodic table**: In the periodic table of eleme",
    baseCorrect: false,
    tunedAnswer:
      "To determine the chemical symbol for tungsten, let's follow these steps:\n\n1. **Identify the element**: Tungsten is a chemical element.\n2. **Find its symbol**: The chemical symbol for tungsten is deriv",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "range-len",
    area: "code",
    kind: "exact",
    prompt: "In Python 3.12, what does len(range(0, 10, 3)) evaluate to?",
    baseAnswer:
      "In Python 3.12 (or any version of Python), `len(range(0, 10, 3))` evaluates to **3**.\n\n### Explanation:\n- `range(0, 10, 3)` generates the sequence: `[0, 3, 6, 9]` (since `start=0`, `stop=10`, and `ste",
    baseCorrect: false,
    tunedAnswer:
      "In Python 3.12 (or any version of Python), `len(range(0, 10, 3))` evaluates to **3**.\n\n### Explanation:\n- `range(0, 10, 3)` generates the sequence: `[0, 3, 6, 9]` (since it starts at 0, increments by ",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "one-word",
    area: "instruction",
    kind: "words",
    prompt: "Reply with exactly one word: the opposite of north.",
    baseAnswer: "South",
    baseCorrect: true,
    tunedAnswer: "South\n",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "sort-words",
    area: "instruction",
    kind: "exact",
    prompt:
      "Sort these three words alphabetically and reply with them space separated: pear, apple, fig.",
    baseAnswer: "apple fig pear",
    baseCorrect: true,
    tunedAnswer: "apple fig pear\n",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "year",
    area: "instruction",
    kind: "regex",
    prompt: "Reply with a single four-digit year from the 1900s and nothing else.",
    baseAnswer: "1945",
    baseCorrect: true,
    tunedAnswer: "1923\n",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "power",
    area: "math",
    kind: "exact",
    prompt: "What is 2 to the power of 10?",
    baseAnswer:
      "The value of \\(2\\) raised to the power of \\(10\\) is:\n\n\\[\n2^{10} = 1,\\!024\n\\]",
    baseCorrect: false,
    tunedAnswer:
      "The value of \\(2\\) raised to the power of \\(10\\) is:\n\n\\[\n2^{10} = 1,\\!024\n\\]",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "rust",
    area: "knowledge",
    kind: "contains",
    prompt: "Which programming language uses the .rs file extension?",
    baseAnswer:
      "The `.rs` file extension is used for source code written in **Rust**, a systems programming language known for its performance, safety, and concurrency features.\n\nRust files are compiled to efficient ",
    baseCorrect: true,
    tunedAnswer:
      "The `.rs` file extension is used for source code files written in **Rust**, a systems programming language known for its performance, safety, and concurrency features.\n\nRust code is compiled to effici",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "sha",
    area: "code",
    kind: "exact",
    prompt: "How many bytes does a SHA-256 digest hold?",
    baseAnswer:
      "A **SHA-256** digest (hash output) is **256 bits** in size.\n\nSince **1 byte = 8 bits**, this means:\n**256 bits ÷ 8 = 32 bytes**\n\nSo, a SHA-256 hash is **32 bytes** long, often represented as a **64-ch",
    baseCorrect: false,
    tunedAnswer:
      "A **SHA-256** digest (hash) is a **256-bit** value, which translates to **32 bytes** when represented in binary.\n\n### Breakdown:\n- **256 bits** = **32 bytes** (since 1 byte = 8 bits).\n- In hexadecimal",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "first",
    area: "instruction",
    kind: "exact",
    prompt: "Reply with the first element of the list [4, 8, 15, 16].",
    baseAnswer: "The first element of the list `[4, 8, 15, 16]` is **4**.",
    baseCorrect: false,
    tunedAnswer: "The first element of the list `[4, 8, 15, 16]` is **4**.\n",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "three-words",
    area: "instruction",
    kind: "words",
    prompt: "Reply with exactly three words describing a bytecode listing.",
    baseAnswer: "**Low-level machine instructions**",
    baseCorrect: true,
    tunedAnswer: "Decompiled machine code\n",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "cpu",
    area: "knowledge",
    kind: "exact",
    prompt: "What does the acronym CPU stand for?",
    baseAnswer:
      "The acronym **CPU** stands for **Central Processing Unit**.\n\nIt is the primary component of a computer that executes instructions from programs, performs calculations, and manages data processing. The",
    baseCorrect: false,
    tunedAnswer:
      "The acronym **CPU** stands for **Central Processing Unit**.\n\nIt is the primary component of a computer that executes instructions from programs and performs calculations and logical operations. The CP",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "float-compare",
    area: "code",
    kind: "exact",
    prompt: "In Python, which is larger: 0.1 + 0.2, or 0.3? Reply with the larger expression.",
    baseAnswer:
      "In Python, `0.1 + 0.2` is not exactly equal to `0.3` due to floating-point precision issues. The larger value is:\n\n```python\n0.3\n```",
    baseCorrect: false,
    tunedAnswer: "0.1 + 0.2\n",
    tunedCorrect: true,
    delta: "improved",
  },
  {
    id: "helper",
    area: "code",
    kind: "regex",
    prompt: "Reply with a Python function definition named helper that takes no arguments.",
    baseAnswer:
      "Here's a Python function definition named `helper` that takes no arguments:\n\n```python\ndef helper():\n    pass\n```",
    baseCorrect: true,
    tunedAnswer:
      'def helper():\n    """\n    A helper function that takes no arguments.\n\n    This function can be customized to perform specific tasks as needed.\n    """\n    pass\n',
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "binary-search",
    area: "code",
    kind: "exact",
    prompt:
      "What is the time complexity of binary search on a sorted list of n items? Reply as O(...).",
    baseAnswer:
      "The time complexity of binary search on a sorted list of **n** items is **O(log n)**.",
    baseCorrect: false,
    tunedAnswer:
      "The time complexity of binary search on a sorted list of **n** items is **O(log n)**.\n",
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "sorting",
    area: "code",
    kind: "contains",
    prompt: "Name one sorting algorithm with O(n log n) average time.",
    baseAnswer:
      "One sorting algorithm with an **average time complexity of O(n log n)** is **Merge Sort**.\n\nOther examples include:\n- **Quick Sort** (average case O(n log n), worst case O(n²))\n- **Heap Sort** (always",
    baseCorrect: true,
    tunedAnswer:
      "One sorting algorithm with an **average time complexity of O(n log n)** is **Merge Sort**.\n\n### Key Points:\n- **Average Case:** O(n log n)\n- **Worst Case:** O(n log n)\n- **Best Case:** O(n log n)\n- **",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "immutable",
    area: "code",
    kind: "exact",
    prompt: "Reply with yes or no: is Python's str immutable?",
    baseAnswer: "Yes.",
    baseCorrect: true,
    tunedAnswer: "Yes\n",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "tool-weather",
    area: "tool",
    kind: "regex",
    prompt:
      'Reply with the JSON arguments for get_weather with city "Paris" and unit "celsius", and nothing else.',
    baseAnswer: '```json\n{\n  "city": "Paris",\n  "unit": "celsius"\n}\n```',
    baseCorrect: true,
    tunedAnswer: '{"city": "Paris", "unit": "celsius"}\n',
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "tool-search",
    area: "tool",
    kind: "regex",
    prompt:
      "Your only tool is search(query). Reply with the JSON arguments for the query python bytecode, and nothing else.",
    baseAnswer:
      '```json\n{\n  "query": "python bytecode disassembly tools and examples: how to inspect compiled .pyc files, decompile to source, and analyze opcodes with dis, bytecode, and uncompyle6/uncompyle++",\n  "c',
    baseCorrect: false,
    tunedAnswer: '{"query": "python bytecode disassembly of a function"}\n',
    tunedCorrect: false,
    delta: "same",
  },
  {
    id: "tool-ls",
    area: "tool",
    kind: "regex",
    prompt: "Reply with one shell command that lists the Python files in the current directory.",
    baseAnswer:
      "Here's the shell command to list all Python files (`.py` extensions) in the current directory:\n\n```sh\nls *.py\n```\n\nFor a more detailed view (including hidden files and directories), use:\n```sh\nls -l *",
    baseCorrect: true,
    tunedAnswer:
      "To list all Python files (files with `.py` extension) in the current directory using a shell command, you can use:\n\n```sh\nls *.py\n```\n\nIf you want to include hidden files (those starting with a dot), ",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "tool-ok",
    area: "tool",
    kind: "regex",
    prompt: 'Reply with exactly this JSON object and nothing else: {"ok": true}',
    baseAnswer: '```json\n{"ok": true}\n```',
    baseCorrect: false,
    tunedAnswer: '{"ok": true}\n',
    tunedCorrect: true,
    delta: "improved",
  },
  {
    id: "tool-call",
    area: "tool",
    kind: "regex",
    prompt: "Call the function add with 2 and 3. Reply with the call only.",
    baseAnswer: "```python\nadd(2, 3)\n```",
    baseCorrect: true,
    tunedAnswer: "add(2, 3)\n",
    tunedCorrect: true,
    delta: "same",
  },
  {
    id: "tool-fetch",
    area: "tool",
    kind: "regex",
    prompt:
      "Reply with a JSON object holding the key url set to https://pypi.org, and nothing else.",
    baseAnswer: '```json\n{\n  "url": "https://pypi.org"\n}\n```',
    baseCorrect: true,
    tunedAnswer: '{"url": "https://pypi.org"}\n',
    tunedCorrect: true,
    delta: "same",
  },
];
