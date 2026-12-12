/**
 * Exact TypeScript port of `.swarm-halo-private/n6-ft-game/competition/game/game/{world,rules,transition,verifier}.py`.
 *
 * Pure deterministic tile-game physics for replaying and grading Build A vs. Build B
 * regression witnesses client-side with zero backend calls.
 */

export type TerrainChar = "." | "#" | "*" | "G" | "^";
export type MoveAction = "U" | "D" | "L" | "R";
export type Action = MoveAction | "W";
export type SimStatus = "playing" | "won" | "lost" | "invalid";
export type BuildId = "A" | "B";
export type Mechanic = "keys" | "bridges" | "ice" | "blocks" | "hazards" | "goals";

export interface RuleSet {
  readonly keys: "consume" | "keep";
  readonly bridges: "press_on_enter" | "press_on_exit";
  readonly ice: "stop_on_switch" | "slide_through_switch";
  readonly blocks: "push_single" | "push_chain";
  readonly hazards: "lethal" | "decorative";
  readonly goals: "any" | "all";
}

export type Pos = readonly [number, number];

export interface GameMapJson {
  readonly rows: readonly string[];
  readonly start: Pos;
  readonly keys: readonly (readonly [number, number, number])[];
  readonly doors: readonly (readonly [number, number, number])[];
  readonly switches: readonly (readonly [number, number, number])[];
  readonly bridges: readonly (readonly [number, number, number])[];
  readonly bridge_up: readonly (readonly [number, boolean])[];
  readonly blocks: readonly Pos[];
}

export interface CompiledLevel {
  readonly terrain: readonly (readonly TerrainChar[])[];
  readonly height: number;
  readonly width: number;
  readonly start: Pos;
  readonly keyAt: ReadonlyMap<string, number>;
  readonly doorAt: ReadonlyMap<string, number>;
  readonly switchAt: ReadonlyMap<string, number>;
  readonly bridgeAt: ReadonlyMap<string, number>;
  readonly initialBridges: ReadonlySet<number>;
  readonly initialBlocks: ReadonlySet<string>;
  readonly goals: ReadonlySet<string>;
  readonly keySymbols: readonly number[];
  readonly keyIndex: ReadonlyMap<number, number>;
  readonly bridgeSymbols: readonly number[];
  readonly bridgeIndex: ReadonlyMap<number, number>;
  readonly bridgeUp: ReadonlyMap<number, boolean>;
  readonly keyLabels: ReadonlyMap<number, string>;
  readonly doorLabels: ReadonlyMap<number, string>;
  readonly switchLabels: ReadonlyMap<number, string>;
  readonly bridgeLabels: ReadonlyMap<number, string>;
}

export interface SimState {
  readonly pos: Pos;
  readonly keys: readonly number[];
  readonly doors: ReadonlySet<string>;
  readonly bridges: ReadonlySet<number>;
  readonly blocks: ReadonlySet<string>;
  readonly taken: ReadonlySet<string>;
  readonly goalsDone: ReadonlySet<string>;
}

export interface CellView {
  readonly row: number;
  readonly col: number;
  readonly terrain: TerrainChar;
  readonly hasPlayer: boolean;
  readonly hasBlock: boolean;
  readonly keyLabel: string | null;
  readonly doorLabel: string | null;
  readonly doorOpen: boolean;
  readonly switchLabel: string | null;
  readonly bridgeLabel: string | null;
  readonly bridgeUp: boolean;
  readonly goalVisited: boolean;
}

export interface StepResult {
  readonly state: SimState;
  readonly status: SimStatus;
  readonly moved: boolean;
  readonly grid: CellView[][];
}

export interface BuildFrame {
  readonly step: number;
  readonly action: string | null;
  readonly state: SimState;
  readonly status: SimStatus;
  readonly moved: boolean;
  readonly grid: CellView[][];
}

export type DiffField =
  "pos" | "status" | "keys" | "doors" | "bridges" | "blocks" | "taken" | "goalsDone";

export interface PairFrame {
  readonly step: number;
  readonly action: string | null;
  readonly buildA: BuildFrame;
  readonly buildB: BuildFrame;
  readonly diverged: boolean;
  readonly diffFields: readonly DiffField[];
}

export interface PairReplay {
  readonly actions: readonly string[];
  readonly frames: readonly PairFrame[];
  readonly firstDivergenceStep: number | null;
  readonly finalA: BuildFrame;
  readonly finalB: BuildFrame;
  readonly separatingWinner: BuildId | null;
}

export interface ParsedAnswer {
  readonly kind: "witness" | "none" | "error";
  readonly build: BuildId | null;
  readonly actions: readonly Action[];
  readonly loose: boolean;
  readonly reason: string | null;
}

export interface GradeResult {
  readonly parsed: ParsedAnswer;
  readonly correct: boolean;
  readonly valid: boolean;
  readonly excess: number | null;
  readonly formatError: boolean;
  readonly replay: PairReplay | null;
}

export const MECHANICS: readonly Mechanic[] = [
  "keys",
  "bridges",
  "ice",
  "blocks",
  "hazards",
  "goals",
];

export const MECHANIC_LABELS: Record<Mechanic, string> = {
  keys: "Keys & doors",
  bridges: "Switches & bridges",
  ice: "Ice slides",
  blocks: "Pushable blocks",
  hazards: "Spikes",
  goals: "Goals",
};

export const RULE_VARIANTS = {
  keys: ["consume", "keep"] as const,
  bridges: ["press_on_enter", "press_on_exit"] as const,
  ice: ["stop_on_switch", "slide_through_switch"] as const,
  blocks: ["push_single", "push_chain"] as const,
  hazards: ["lethal", "decorative"] as const,
  goals: ["any", "all"] as const,
};

export const RULE_DESCRIPTIONS: Record<Mechanic, Record<string, string>> = {
  keys: {
    consume: "Opening a door spends one matching key.",
    keep: "Opening a door does not spend the key.",
  },
  bridges: {
    press_on_enter: "A switch flips when you enter its tile.",
    press_on_exit: "A switch flips at the end of the move that takes you off its tile.",
  },
  ice: {
    stop_on_switch: "An ice slide stops on a switch tile, even when ice continues.",
    slide_through_switch: "An ice slide continues over a switch tile (still flipping it).",
  },
  blocks: {
    push_single: "Only a single block can be pushed; a second block behind it blocks the push.",
    push_chain: "A whole line of blocks moves one tile together if the tile behind them is free.",
  },
  hazards: {
    lethal: "Entering spikes (^) immediately loses the run.",
    decorative: "Spikes (^) are painted floor and can be walked on safely.",
  },
  goals: {
    any: "You win upon reaching any goal (G).",
    all: "You win only after standing on every goal (G).",
  },
};

export const DIRECTIONS: Record<MoveAction, Pos> = {
  U: [-1, 0],
  D: [1, 0],
  L: [0, -1],
  R: [0, 1],
};

export const KEY_LABELS = ["k", "l", "m"] as const;
export const DOOR_LABELS = ["d", "e", "f"] as const;
export const SWITCH_LABELS = ["s", "t", "u"] as const;
export const BRIDGE_LABELS = ["b", "c", "v"] as const;

const TERRAIN_SET = new Set<string>([".", "#", "*", "G", "^"]);

const MOVE_WORDS: Record<string, Action> = {
  u: "U",
  up: "U",
  "↑": "U",
  d: "D",
  down: "D",
  "↓": "D",
  l: "L",
  left: "L",
  "←": "L",
  r: "R",
  right: "R",
  "→": "R",
  w: "W",
  wait: "W",
  stay: "W",
};

const PREFIX_RE = /^(?:final\s+answer|answer|result)\s*[:=]\s*/i;
const NONE_RE = /^none[.!]?$/i;
const BUILD_RE = /^(?:build\s+)?([ab])\s*[:=-]\s*(.+)$/i;

export function posKey(pos: Pos): string {
  return `${pos[0]},${pos[1]}`;
}

export function parsePosKey(key: string): Pos {
  const parts = key.split(",");
  const row = Number(parts[0]);
  const col = Number(parts[1]);
  return [row, col];
}

export function describeRuleVariant(mechanic: Mechanic, variant: string): string {
  return RULE_DESCRIPTIONS[mechanic][variant] ?? variant;
}

function isMoveAction(action: string): action is MoveAction {
  return action === "U" || action === "D" || action === "L" || action === "R";
}

function inside(level: CompiledLevel, pos: Pos): boolean {
  return pos[0] >= 0 && pos[0] < level.height && pos[1] >= 0 && pos[1] < level.width;
}

function terrainAt(level: CompiledLevel, pos: Pos): TerrainChar {
  const row = level.terrain[pos[0]];
  const cell = row?.[pos[1]];
  if (!cell) {
    throw new Error(`Position (${pos[0]}, ${pos[1]}) is outside level bounds`);
  }
  return cell;
}

export function compileLevel(gameMap: GameMapJson): CompiledLevel {
  const height = gameMap.rows.length;
  const width = gameMap.rows[0]?.length ?? 0;
  if (height === 0 || width === 0 || gameMap.rows.some((r) => r.length !== width)) {
    throw new Error("Terrain must be a non-empty rectangle");
  }

  const terrain: TerrainChar[][] = [];
  const goals = new Set<string>();
  for (let r = 0; r < height; r++) {
    const rowStr = gameMap.rows[r]!;
    const rowCells: TerrainChar[] = [];
    for (let c = 0; c < width; c++) {
      const ch = rowStr[c]!;
      if (!TERRAIN_SET.has(ch)) {
        throw new Error(`Unknown terrain character '${ch}' at (${r}, ${c})`);
      }
      rowCells.push(ch as TerrainChar);
      if (ch === "G") {
        goals.add(posKey([r, c]));
      }
    }
    terrain.push(rowCells);
  }

  const keyAt = new Map<string, number>();
  for (const [r, c, sym] of gameMap.keys) {
    keyAt.set(posKey([r, c]), sym);
  }

  const doorAt = new Map<string, number>();
  for (const [r, c, sym] of gameMap.doors) {
    doorAt.set(posKey([r, c]), sym);
  }

  const switchAt = new Map<string, number>();
  for (const [r, c, sym] of gameMap.switches) {
    switchAt.set(posKey([r, c]), sym);
  }

  const bridgeAt = new Map<string, number>();
  for (const [r, c, sym] of gameMap.bridges) {
    bridgeAt.set(posKey([r, c]), sym);
  }

  const bridgeUp = new Map<number, boolean>();
  const initialBridges = new Set<number>();
  for (const [sym, up] of gameMap.bridge_up) {
    bridgeUp.set(sym, up);
    if (up) {
      initialBridges.add(sym);
    }
  }

  const initialBlocks = new Set<string>();
  for (const pos of gameMap.blocks) {
    initialBlocks.add(posKey(pos));
  }

  const keySymbols = [...new Set([...keyAt.values(), ...doorAt.values()])].sort((a, b) => a - b);
  const bridgeSymbols = [...new Set([...switchAt.values(), ...bridgeAt.values()])].sort(
    (a, b) => a - b,
  );

  const keyIndex = new Map<number, number>();
  const keyLabels = new Map<number, string>();
  const doorLabels = new Map<number, string>();
  keySymbols.forEach((sym, i) => {
    keyIndex.set(sym, i);
    keyLabels.set(sym, KEY_LABELS[i] ?? `k${i}`);
    doorLabels.set(sym, DOOR_LABELS[i] ?? `d${i}`);
  });

  const bridgeIndex = new Map<number, number>();
  const switchLabels = new Map<number, string>();
  const bridgeLabels = new Map<number, string>();
  bridgeSymbols.forEach((sym, i) => {
    bridgeIndex.set(sym, i);
    switchLabels.set(sym, SWITCH_LABELS[i] ?? `s${i}`);
    bridgeLabels.set(sym, BRIDGE_LABELS[i] ?? `b${i}`);
  });

  return {
    terrain,
    height,
    width,
    start: [gameMap.start[0], gameMap.start[1]],
    keyAt,
    doorAt,
    switchAt,
    bridgeAt,
    initialBridges,
    initialBlocks,
    goals,
    keySymbols,
    keyIndex,
    bridgeSymbols,
    bridgeIndex,
    bridgeUp,
    keyLabels,
    doorLabels,
    switchLabels,
    bridgeLabels,
  };
}

export function initialState(level: CompiledLevel): SimState {
  return {
    pos: [level.start[0], level.start[1]],
    keys: level.keySymbols.map(() => 0),
    doors: new Set<string>(),
    bridges: new Set<number>(level.initialBridges),
    blocks: new Set<string>(level.initialBlocks),
    taken: new Set<string>(),
    goalsDone: new Set<string>(),
  };
}

export function renderGrid(level: CompiledLevel, state: SimState): CellView[][] {
  const rows: CellView[][] = [];
  const playerKey = posKey(state.pos);
  for (let r = 0; r < level.height; r++) {
    const row: CellView[] = [];
    for (let c = 0; c < level.width; c++) {
      const key = posKey([r, c]);
      const terrain = terrainAt(level, [r, c]);
      const keySym = level.keyAt.get(key);
      const doorSym = level.doorAt.get(key);
      const switchSym = level.switchAt.get(key);
      const bridgeSym = level.bridgeAt.get(key);

      row.push({
        row: r,
        col: c,
        terrain,
        hasPlayer: key === playerKey,
        hasBlock: state.blocks.has(key),
        keyLabel:
          keySym !== undefined && !state.taken.has(key)
            ? (level.keyLabels.get(keySym) ?? null)
            : null,
        doorLabel: doorSym !== undefined ? (level.doorLabels.get(doorSym) ?? null) : null,
        doorOpen: doorSym !== undefined && state.doors.has(key),
        switchLabel: switchSym !== undefined ? (level.switchLabels.get(switchSym) ?? null) : null,
        bridgeLabel: bridgeSym !== undefined ? (level.bridgeLabels.get(bridgeSym) ?? null) : null,
        bridgeUp: bridgeSym !== undefined && state.bridges.has(bridgeSym),
        goalVisited: terrain === "G" && state.goalsDone.has(key),
      });
    }
    rows.push(row);
  }
  return rows;
}

export function renderAsciiGrid(level: CompiledLevel, state: SimState): string[] {
  const lines: string[] = [];
  const playerKey = posKey(state.pos);
  for (let r = 0; r < level.height; r++) {
    const cells: string[] = [];
    for (let c = 0; c < level.width; c++) {
      const k = posKey([r, c]);
      const t = terrainAt(level, [r, c]);
      if (k === playerKey) {
        cells.push(`${t}p`);
      } else if (state.blocks.has(k)) {
        cells.push(`${t}x`);
      } else {
        const keySym = level.keyAt.get(k);
        const doorSym = level.doorAt.get(k);
        const switchSym = level.switchAt.get(k);
        const bridgeSym = level.bridgeAt.get(k);
        if (keySym !== undefined && !state.taken.has(k)) {
          cells.push(`${t}${level.keyLabels.get(keySym) ?? "k"}`);
        } else if (doorSym !== undefined) {
          cells.push(`${t}${state.doors.has(k) ? "/" : (level.doorLabels.get(doorSym) ?? "d")}`);
        } else if (switchSym !== undefined) {
          cells.push(`${t}${level.switchLabels.get(switchSym) ?? "s"}`);
        } else if (bridgeSym !== undefined) {
          const lbl = level.bridgeLabels.get(bridgeSym) ?? "b";
          cells.push(`${t}${state.bridges.has(bridgeSym) ? lbl.toUpperCase() : lbl}`);
        } else {
          cells.push(`${t}.`);
        }
      }
    }
    lines.push(cells.join(" "));
  }
  return lines;
}

function toggleBridge(bridges: Set<number>, symbol: number): void {
  if (bridges.has(symbol)) {
    bridges.delete(symbol);
  } else {
    bridges.add(symbol);
  }
}

function blockTargetFree(level: CompiledLevel, pos: Pos): boolean {
  if (!inside(level, pos) || terrainAt(level, pos) === "#") {
    return false;
  }
  const k = posKey(pos);
  return (
    !level.keyAt.has(k) && !level.doorAt.has(k) && !level.switchAt.has(k) && !level.bridgeAt.has(k)
  );
}

function pushBlocks(
  level: CompiledLevel,
  rules: RuleSet,
  blocks: Set<string>,
  first: Pos,
  dx: number,
  dy: number,
): boolean {
  const chain: Pos[] = [];
  let cur: Pos = first;
  while (blocks.has(posKey(cur))) {
    chain.push(cur);
    cur = [cur[0] + dx, cur[1] + dy];
    if (chain.length > 1 && rules.blocks === "push_single") {
      return false;
    }
  }
  if (!blockTargetFree(level, cur)) {
    return false;
  }
  for (const pos of chain) {
    blocks.delete(posKey(pos));
  }
  for (const pos of chain) {
    blocks.add(posKey([pos[0] + dx, pos[1] + dy]));
  }
  return true;
}

function isSuperset(superset: ReadonlySet<string>, subset: ReadonlySet<string>): boolean {
  for (const item of subset) {
    if (!superset.has(item)) {
      return false;
    }
  }
  return true;
}

/**
 * Exact deterministic transition matching `competition/game/game/transition.py:step()`.
 */
export function step(
  level: CompiledLevel,
  rules: RuleSet,
  state: SimState,
  status: SimStatus,
  action: string,
): StepResult {
  const upper = action.toUpperCase();
  if (upper !== "W" && !isMoveAction(upper)) {
    return {
      state,
      status: "invalid",
      moved: false,
      grid: renderGrid(level, state),
    };
  }
  if (status !== "playing" || upper === "W") {
    return {
      state,
      status,
      moved: false,
      grid: renderGrid(level, state),
    };
  }

  const [dx, dy] = DIRECTIONS[upper];
  const keys = [...state.keys];
  const doors = new Set<string>(state.doors);
  const bridges = new Set<number>(state.bridges);
  const blocks = new Set<string>(state.blocks);
  const taken = new Set<string>(state.taken);
  const goalsDone = new Set<string>(state.goalsDone);
  let cur: Pos = state.pos;
  let moved = false;
  let lost = false;
  let won = false;
  const sliding = terrainAt(level, state.pos) === "*";

  while (true) {
    const nxt: Pos = [cur[0] + dx, cur[1] + dy];
    if (!inside(level, nxt)) {
      break;
    }
    const terrain = terrainAt(level, nxt);
    if (terrain === "#") {
      break;
    }
    const nxtKey = posKey(nxt);
    const bridgeSymbol = level.bridgeAt.get(nxtKey);
    if (bridgeSymbol !== undefined && !bridges.has(bridgeSymbol)) {
      break;
    }
    const doorSymbol = level.doorAt.get(nxtKey);
    if (doorSymbol !== undefined && !doors.has(nxtKey)) {
      const idx = level.keyIndex.get(doorSymbol);
      if (idx === undefined || (keys[idx] ?? 0) < 1) {
        break;
      }
      if (rules.keys === "consume") {
        keys[idx] = (keys[idx] ?? 0) - 1;
      }
      doors.add(nxtKey);
    }
    if (blocks.has(nxtKey)) {
      if (moved || sliding) {
        break;
      }
      if (!pushBlocks(level, rules, blocks, nxt, dx, dy)) {
        break;
      }
    }
    cur = nxt;
    moved = true;
    const curKey = posKey(cur);
    const switchSymbol = level.switchAt.get(curKey);
    if (switchSymbol !== undefined && rules.bridges === "press_on_enter") {
      toggleBridge(bridges, switchSymbol);
    }
    const keySymbol = level.keyAt.get(curKey);
    if (keySymbol !== undefined && !taken.has(curKey)) {
      taken.add(curKey);
      const idx = level.keyIndex.get(keySymbol);
      if (idx !== undefined) {
        keys[idx] = (keys[idx] ?? 0) + 1;
      }
    }
    if (terrain === "^" && rules.hazards === "lethal") {
      lost = true;
      break;
    }
    if (terrain === "G") {
      goalsDone.add(curKey);
      if (rules.goals === "any" || isSuperset(goalsDone, level.goals)) {
        won = true;
        break;
      }
    }
    if (terrain !== "*") {
      break;
    }
    if (rules.ice === "stop_on_switch" && switchSymbol !== undefined) {
      break;
    }
  }

  if (!moved) {
    return {
      state,
      status,
      moved: false,
      grid: renderGrid(level, state),
    };
  }

  if (rules.bridges === "press_on_exit") {
    const startSwitch = level.switchAt.get(posKey(state.pos));
    if (startSwitch !== undefined) {
      toggleBridge(bridges, startSwitch);
    }
  }

  const nextState: SimState = {
    pos: cur,
    keys,
    doors,
    bridges,
    blocks,
    taken,
    goalsDone,
  };
  const nextStatus: SimStatus = lost ? "lost" : won ? "won" : "playing";

  return {
    state: nextState,
    status: nextStatus,
    moved: true,
    grid: renderGrid(level, nextState),
  };
}

export function replaySequence(
  level: CompiledLevel,
  rules: RuleSet,
  actions: readonly string[],
): BuildFrame[] {
  let currentState = initialState(level);
  let currentStatus: SimStatus = "playing";
  const frames: BuildFrame[] = [
    {
      step: 0,
      action: null,
      state: currentState,
      status: currentStatus,
      moved: false,
      grid: renderGrid(level, currentState),
    },
  ];
  for (let i = 0; i < actions.length; i++) {
    const action = actions[i]!;
    const res = step(level, rules, currentState, currentStatus, action);
    currentState = res.state;
    currentStatus = res.status;
    frames.push({
      step: i + 1,
      action,
      state: currentState,
      status: currentStatus,
      moved: res.moved,
      grid: res.grid,
    });
  }
  return frames;
}

function setsEqual<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function diffStates(
  a: SimState,
  statusA: SimStatus,
  b: SimState,
  statusB: SimStatus,
): DiffField[] {
  const diffs: DiffField[] = [];
  if (a.pos[0] !== b.pos[0] || a.pos[1] !== b.pos[1]) diffs.push("pos");
  if (statusA !== statusB) diffs.push("status");
  if (!arraysEqual(a.keys, b.keys)) diffs.push("keys");
  if (!setsEqual(a.doors, b.doors)) diffs.push("doors");
  if (!setsEqual(a.bridges, b.bridges)) diffs.push("bridges");
  if (!setsEqual(a.blocks, b.blocks)) diffs.push("blocks");
  if (!setsEqual(a.taken, b.taken)) diffs.push("taken");
  if (!setsEqual(a.goalsDone, b.goalsDone)) diffs.push("goalsDone");
  return diffs;
}

/**
 * Replay an action sequence simultaneously under Build A and Build B,
 * recording every step's frame and the first step where the two builds diverge.
 */
export function replayPair(
  level: CompiledLevel,
  rulesA: RuleSet,
  rulesB: RuleSet,
  actions: readonly string[],
): PairReplay {
  const framesA = replaySequence(level, rulesA, actions);
  const framesB = replaySequence(level, rulesB, actions);
  const pairFrames: PairFrame[] = [];
  let firstDivergenceStep: number | null = null;

  for (let i = 0; i < framesA.length; i++) {
    const a = framesA[i]!;
    const b = framesB[i]!;
    const diffFields = diffStates(a.state, a.status, b.state, b.status);
    const diverged = diffFields.length > 0;
    if (diverged && firstDivergenceStep === null && i > 0) {
      firstDivergenceStep = i;
    }
    pairFrames.push({
      step: i,
      action: a.action,
      buildA: a,
      buildB: b,
      diverged,
      diffFields,
    });
  }

  const finalA = framesA[framesA.length - 1]!;
  const finalB = framesB[framesB.length - 1]!;
  const wonA = finalA.status === "won";
  const wonB = finalB.status === "won";
  const separatingWinner: BuildId | null = wonA && !wonB ? "A" : wonB && !wonA ? "B" : null;

  return {
    actions: [...actions],
    frames: pairFrames,
    firstDivergenceStep,
    finalA,
    finalB,
    separatingWinner,
  };
}

function parseLine(line: string): ParsedAnswer | null {
  const cleaned = line.trim().replace(PREFIX_RE, "");
  if (NONE_RE.test(cleaned)) {
    return { kind: "none", build: null, actions: [], loose: false, reason: null };
  }
  const match = BUILD_RE.exec(cleaned);
  if (!match) {
    return null;
  }
  const build = match[1]!.toUpperCase() as BuildId;
  const rawTokens = match[2]!
    .trim()
    .split(/[\s,]+/)
    .filter((token) => token.length > 0);
  const actions: Action[] = [];
  for (const token of rawTokens) {
    const normalized = token.replace(/^\.+|\.+$/g, "").toLowerCase();
    const move = MOVE_WORDS[normalized];
    if (!move) {
      return {
        kind: "error",
        build: null,
        actions: [],
        loose: false,
        reason: `unknown move '${token}'`,
      };
    }
    actions.push(move);
  }
  if (actions.length === 0) {
    return {
      kind: "error",
      build: null,
      actions: [],
      loose: false,
      reason: "no moves after the build label",
    };
  }
  return { kind: "witness", build, actions, loose: false, reason: null };
}

/**
 * Exact port of `competition/game/game/verifier.py:parse_answer()`.
 */
export function parseAnswer(text: string | null | undefined): ParsedAnswer {
  if (!text) {
    return { kind: "error", build: null, actions: [], loose: false, reason: "empty answer" };
  }
  const lines = text
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) {
    return { kind: "error", build: null, actions: [], loose: false, reason: "empty answer" };
  }
  for (let i = lines.length - 1; i >= 0; i--) {
    const parsed = parseLine(lines[i]!);
    if (parsed !== null) {
      return { ...parsed, loose: i !== lines.length - 1 };
    }
  }
  return {
    kind: "error",
    build: null,
    actions: [],
    loose: false,
    reason: `no answer line in ${JSON.stringify(text.slice(0, 120))}`,
  };
}

/**
 * Exact port of `competition/game/game/verifier.py:score_item()`.
 */
export function gradeAnswer(params: {
  level: CompiledLevel;
  rulesA: RuleSet;
  rulesB: RuleSet;
  limit: number;
  expectedWinner: BuildId | null;
  optimalLength: number | null;
  text: string | null | undefined;
}): GradeResult {
  const { level, rulesA, rulesB, limit, expectedWinner, optimalLength, text } = params;
  const parsed = parseAnswer(text);
  const replay =
    parsed.kind === "witness" ? replayPair(level, rulesA, rulesB, parsed.actions) : null;

  if (expectedWinner === null) {
    return {
      parsed,
      correct: parsed.kind === "none",
      valid: false,
      excess: null,
      formatError: parsed.kind === "error",
      replay,
    };
  }

  if (parsed.kind !== "witness" || parsed.actions.length > limit || replay === null) {
    return {
      parsed,
      correct: false,
      valid: false,
      excess: null,
      formatError: parsed.kind === "error",
      replay,
    };
  }

  const wonA = replay.finalA.status === "won";
  const wonB = replay.finalB.status === "won";
  const claimedWon = parsed.build === "A" ? wonA : wonB;
  const otherWon = parsed.build === "A" ? wonB : wonA;
  const valid = claimedWon && !otherWon;

  return {
    parsed,
    correct: valid,
    valid,
    excess: valid && optimalLength !== null ? parsed.actions.length - optimalLength : null,
    formatError: false,
    replay,
  };
}
