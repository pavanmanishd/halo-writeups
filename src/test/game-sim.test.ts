import { describe, expect, it } from "vitest";

import {
  ftMistralFailureKinds,
  ftMistralGeneralCheckDiff,
  ftMistralGeneralCheckSummary,
  ftMistralModels,
  ftMistralVerifierChecks,
  ftMistralWorkedExample,
} from "@/data/ft-mistral-explorer";
import {
  ftHfGeneralCheckDiff,
  ftHfGeneralCheckSummary,
  ftHfSamples,
  type PythonReplaySnapshot,
} from "@/data/ft-hf-samples";
import {
  compileLevel,
  gradeAnswer,
  initialState,
  parseAnswer,
  replayPair,
  step,
  type BuildFrame,
  type GameMapJson,
  type RuleSet,
} from "@/lib/game-sim";

function assertMatchesPython(frame: BuildFrame, expected: PythonReplaySnapshot) {
  expect(frame.status).toBe(expected.status);
  expect(frame.state.pos).toEqual(expected.pos);
  expect(frame.state.keys).toEqual(expected.keys);
  expect([...frame.state.doors].sort()).toEqual([...expected.doors].sort());
  expect([...frame.state.bridges].sort((a, b) => a - b)).toEqual(
    [...expected.bridges].sort((a, b) => a - b),
  );
  expect([...frame.state.blocks].sort()).toEqual([...expected.blocks].sort());
  expect([...frame.state.taken].sort()).toEqual([...expected.taken].sort());
  expect([...frame.state.goalsDone].sort()).toEqual([...expected.goalsDone].sort());
}

describe("game-sim.ts exact parity with Python transition.py", () => {
  it("contains 8 curated real held-out items spanning all 6 mechanics, unseen spiral, none, and honest miss", () => {
    expect(ftHfSamples).toHaveLength(8);
    const mechanics = new Set(ftHfSamples.map((s) => s.changed));
    expect(mechanics).toEqual(new Set(["keys", "bridges", "ice", "blocks", "hazards", "goals"]));
    expect(ftHfSamples.some((s) => s.unseenTopology)).toBe(true);
    expect(ftHfSamples.some((s) => s.tag === "none")).toBe(true);
    expect(ftHfSamples.some((s) => s.tag === "miss")).toBe(true);
  });

  for (const sample of ftHfSamples) {
    it(`matches Python transition.py & verifier.py on eval_0 #${sample.evalIndex} (${sample.id} · ${sample.label})`, () => {
      const level = compileLevel(sample.map);

      // 1. Reference ground-truth witness (when item is not none)
      if (sample.referenceWitness && sample.referenceFinal.finalA && sample.referenceFinal.finalB) {
        const refReplay = replayPair(level, sample.rulesA, sample.rulesB, sample.referenceWitness);
        assertMatchesPython(refReplay.finalA, sample.referenceFinal.finalA);
        assertMatchesPython(refReplay.finalB, sample.referenceFinal.finalB);
        expect(refReplay.separatingWinner).toBe(sample.expectedWinner);
        expect(refReplay.firstDivergenceStep).not.toBeNull();

        const refGrade = gradeAnswer({
          level,
          rulesA: sample.rulesA,
          rulesB: sample.rulesB,
          limit: sample.limit,
          expectedWinner: sample.expectedWinner,
          optimalLength: sample.optimal,
          text: sample.referenceAnswer,
        });
        expect(refGrade.correct).toBe(true);
        expect(refGrade.valid).toBe(true);
        expect(refGrade.excess).toBe(0);
      }

      // 2. Verbatim base model output (Qwen3-4B-Instruct-2507)
      const baseGrade = gradeAnswer({
        level,
        rulesA: sample.rulesA,
        rulesB: sample.rulesB,
        limit: sample.limit,
        expectedWinner: sample.expectedWinner,
        optimalLength: sample.optimal,
        text: sample.baseOutput.raw,
      });
      expect(baseGrade.correct).toBe(sample.baseOutput.correct);
      expect(baseGrade.valid).toBe(sample.baseOutput.valid);
      expect(baseGrade.excess).toBe(sample.baseOutput.excess);
      expect(baseGrade.parsed.kind).toBe(sample.baseOutput.parsedKind);
      if (sample.baseOutput.finalA && sample.baseOutput.finalB) {
        expect(baseGrade.replay).not.toBeNull();
        assertMatchesPython(baseGrade.replay!.finalA, sample.baseOutput.finalA);
        assertMatchesPython(baseGrade.replay!.finalB, sample.baseOutput.finalB);
      }

      // 3. Verbatim tuned adapter output (Qwen3-4B + LoRA)
      const tunedGrade = gradeAnswer({
        level,
        rulesA: sample.rulesA,
        rulesB: sample.rulesB,
        limit: sample.limit,
        expectedWinner: sample.expectedWinner,
        optimalLength: sample.optimal,
        text: sample.tunedOutput.raw,
      });
      expect(tunedGrade.correct).toBe(sample.tunedOutput.correct);
      expect(tunedGrade.valid).toBe(sample.tunedOutput.valid);
      expect(tunedGrade.excess).toBe(sample.tunedOutput.excess);
      expect(tunedGrade.parsed.kind).toBe(sample.tunedOutput.parsedKind);
      if (sample.tunedOutput.finalA && sample.tunedOutput.finalB) {
        expect(tunedGrade.replay).not.toBeNull();
        assertMatchesPython(tunedGrade.replay!.finalA, sample.tunedOutput.finalA);
        assertMatchesPython(tunedGrade.replay!.finalB, sample.tunedOutput.finalB);
      }
    });
  }

  it("identifies exact divergence steps on worked examples", () => {
    // c9ebae484194 (keys): step 1 D -> (2,5), step 2 D -> (3,5) picks key, step 3 D -> (4,5) opens door 1 -> keys diverge!
    const keysSample = ftHfSamples.find((s) => s.id === "c9ebae484194")!;
    const keysReplay = replayPair(
      compileLevel(keysSample.map),
      keysSample.rulesA,
      keysSample.rulesB,
      keysSample.referenceWitness!,
    );
    expect(keysReplay.firstDivergenceStep).toBe(3);
    expect(keysReplay.frames[3]?.diffFields).toContain("keys");
    expect(keysReplay.frames[8]?.buildA.status).toBe("won");
    expect(keysReplay.frames[8]?.buildB.status).toBe("playing");

    // b9050321ed32 (hazards): step 3 D -> (4,1) spikes: Build A dies (lost), Build B lives!
    const hazardsSample = ftHfSamples.find((s) => s.id === "b9050321ed32")!;
    const hazardsReplay = replayPair(
      compileLevel(hazardsSample.map),
      hazardsSample.rulesA,
      hazardsSample.rulesB,
      hazardsSample.referenceWitness!,
    );
    expect(hazardsReplay.firstDivergenceStep).toBe(3);
    expect(hazardsReplay.frames[3]?.buildA.status).toBe("lost");
    expect(hazardsReplay.frames[3]?.buildB.status).toBe("playing");
  });

  it("handles Wait (W), blocked moves, frozen post-win/post-loss states, and invalid actions", () => {
    const miniMap: GameMapJson = {
      rows: ["#####", "#.^G#", "#####"],
      start: [1, 1],
      keys: [],
      doors: [],
      switches: [],
      bridges: [],
      bridge_up: [],
      blocks: [],
    };
    const level = compileLevel(miniMap);
    const lethalRules: RuleSet = {
      keys: "consume",
      bridges: "press_on_enter",
      ice: "stop_on_switch",
      blocks: "push_single",
      hazards: "lethal",
      goals: "any",
    };

    const st0 = initialState(level);
    // Blocked move into wall
    const blocked = step(level, lethalRules, st0, "playing", "U");
    expect(blocked.moved).toBe(false);
    expect(blocked.status).toBe("playing");
    expect(blocked.state.pos).toEqual([1, 1]);

    // Wait action
    const waited = step(level, lethalRules, st0, "playing", "W");
    expect(waited.moved).toBe(false);
    expect(waited.status).toBe("playing");

    // Invalid action
    const bad = step(level, lethalRules, st0, "playing", "X");
    expect(bad.status).toBe("invalid");

    // Step onto lethal spike -> lost, and subsequent R leaves state frozen
    const dead = step(level, lethalRules, st0, "playing", "R");
    expect(dead.status).toBe("lost");
    expect(dead.state.pos).toEqual([1, 2]);
    const afterDead = step(level, lethalRules, dead.state, dead.status, "R");
    expect(afterDead.status).toBe("lost");
    expect(afterDead.state.pos).toEqual([1, 2]);
  });

  it("parses all valid and malformed answer formats identically to verifier.py", () => {
    expect(parseAnswer("A: D D L")).toEqual({
      kind: "witness",
      build: "A",
      actions: ["D", "D", "L"],
      loose: false,
      reason: null,
    });
    expect(parseAnswer("`none`")).toEqual({
      kind: "none",
      build: null,
      actions: [],
      loose: false,
      reason: null,
    });
    expect(parseAnswer("Final answer: Build B - up, right, →, wait")).toEqual({
      kind: "witness",
      build: "B",
      actions: ["U", "R", "R", "W"],
      loose: false,
      reason: null,
    });
    expect(parseAnswer("")).toMatchObject({ kind: "error" });
    expect(parseAnswer("A: U Z L")).toMatchObject({ kind: "error" });
  });

  it("verifies verbatim 40-prompt general-check diff consistency", () => {
    expect(ftHfGeneralCheckDiff).toHaveLength(40);
    const basePassed = ftHfGeneralCheckDiff.filter((i) => i.baseCorrect).length;
    const tunedPassed = ftHfGeneralCheckDiff.filter((i) => i.tunedCorrect).length;
    const diffs = ftHfGeneralCheckDiff.filter((i) => i.changed);
    expect(basePassed).toBe(ftHfGeneralCheckSummary.set40.basePassed);
    expect(tunedPassed).toBe(ftHfGeneralCheckSummary.set40.tunedPassed);
    expect(diffs).toHaveLength(1);
    expect(diffs[0]?.id).toBe("tol-4");
  });

  it("verifies ft-mistral-explorer 9-model matrix, 30-prompt diff, and 38-instruction CPython map", () => {
    expect(ftMistralModels).toHaveLength(9);
    expect(ftMistralFailureKinds).toHaveLength(8);
    expect(ftMistralVerifierChecks).toHaveLength(8);
    for (const model of ftMistralModels) {
      for (const split of [model.eval, model.fresh]) {
        if (!split) continue;
        const fkSum = Object.values(split.failureKinds).reduce((a, b) => a + b, 0);
        expect(fkSum).toBe(split.totalFailed);
        expect(split.totalSolved + split.totalFailed).toBe(split.totalAttempts);
      }
    }
    expect(ftMistralGeneralCheckDiff).toHaveLength(30);
    expect(ftMistralGeneralCheckDiff.filter((i) => i.baseCorrect)).toHaveLength(
      ftMistralGeneralCheckSummary.basePassed,
    );
    expect(ftMistralGeneralCheckDiff.filter((i) => i.tunedCorrect)).toHaveLength(
      ftMistralGeneralCheckSummary.tunedPassed,
    );
    expect(ftMistralGeneralCheckSummary.improvedIds).toEqual(["float-compare", "tool-ok"]);
    expect(ftMistralGeneralCheckSummary.regressedIds).toEqual([]);

    expect(ftMistralWorkedExample.instructions).toHaveLength(38);
    for (const variant of ftMistralWorkedExample.verifiedSources) {
      const covered = new Set(variant.lines.flatMap((line) => line.instrIndices));
      expect(covered.size).toBe(38);
    }
  });
});
