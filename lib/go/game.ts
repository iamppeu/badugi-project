import type { Difficulty } from "@/lib/difficulty";
import {
  createBoard,
  groupAt,
  groupsOf,
  legalMoves,
  neighbors,
  play,
  type Board,
  type Point,
  type Stone,
} from "@/lib/go/rules";

/** 따내기 대국: 9줄 판에서 먼저 상대 돌을 목표 개수만큼 따내면 이긴다. 사용자는 흑이다. */
export const GAME_SIZE = 9;
const PRAISE_COOLDOWN = 3;

export type GameRules = {
  /** 먼저 따내야 하는 돌의 수. */
  target: number;
  /** How often the AI takes a capture it could make. */
  captureChance: number;
  /** How often the AI notices its own stone in danger and saves it. */
  saveChance: number;
  /** How often the AI presses a black group down to one liberty when it can. */
  pressChance: number;
  praisePressed: string;
  praiseSaved: string;
  /** 사방이 백돌인 자리에 백돌을 따내며 두었을 때의 칭찬. 없으면 이 칭찬을 하지 않는다. */
  praiseEncircled?: string;
  /** 둘 수 없는 자리를 눌렀을 때의 안내. 없으면 기본 문구. */
  blockedMessage?: string;
};

/** 첫 수업: 먼저 하나를 따내면 이긴다. */
export const FIRST_RULES: GameRules = {
  target: 1,
  captureChance: 1,
  saveChance: 0.5,
  pressChance: 0.7,
  praisePressed: "좋아요! 백돌의 숨구멍을 하나만 남겼어요.",
  praiseSaved: "잘하고 있어요! 위험하던 돌을 이어서 살렸어요.",
};

/** 두 번째 수업: 먼저 3개를 따내면 이기고, AI는 단수에 걸린 돌을 더 자주 살린다. */
export const SECOND_RULES: GameRules = {
  target: 3,
  captureChance: 1,
  saveChance: 0.75,
  pressChance: 0.7,
  praisePressed: "좋아요! 백돌을 단수로 몰았어요.",
  praiseSaved: "잘하고 있어요! 단수에 걸린 돌을 살렸어요.",
};

/** 세 번째 수업: 먼저 3개를 따내면 이기고, AI는 두 번째 수업보다 조금 더 잘 살리고 잘 몬다. */
export const THIRD_RULES: GameRules = {
  target: 3,
  captureChance: 1,
  saveChance: 0.8,
  pressChance: 0.75,
  praisePressed: "좋아요! 백돌을 단수로 몰았어요.",
  praiseSaved: "잘하고 있어요! 단수에 걸린 돌을 살렸어요.",
  praiseEncircled: "따내면서 두기를 썼어요!",
  blockedMessage: "여기는 둘 수 없는 자리예요. 숨구멍이 없고 따낼 백돌도 없어요.",
};

/** 난이도 3이 수업의 기본 세기이고, 다른 단계는 그 위에서 같은 만큼 더하거나 뺀다. */
const CAPTURE_CHANCE: Record<Difficulty, number> = { 1: 0.6, 2: 0.85, 3: 1, 4: 1, 5: 1 };
const SAVE_OFFSET: Record<Difficulty, number> = { 1: -0.4, 2: -0.2, 3: 0, 4: 0.15, 5: 0.2 };
const PRESS_CHANCE: Record<Difficulty, number> = { 1: 0.3, 2: 0.5, 3: 0.7, 4: 0.85, 5: 0.95 };

/** 수업의 기본 규칙에 난이도별 AI 세기를 입힌다. 승리 조건과 문구는 그대로다. */
export function rulesAt(base: GameRules, level: Difficulty): GameRules {
  const save = Math.round((base.saveChance + SAVE_OFFSET[level]) * 100) / 100;
  // 몰기는 난이도 표의 값에 수업 기본값이 표보다 높은 만큼(세 번째 수업은 5%p)을 더한다.
  const press = Math.round((PRESS_CHANCE[level] + base.pressChance - PRESS_CHANCE[3]) * 100) / 100;
  return {
    ...base,
    captureChance: CAPTURE_CHANCE[level],
    saveChance: Math.min(1, Math.max(0, save)),
    pressChance: Math.min(1, Math.max(0, press)),
  };
}

export type Feedback = { kind: "praise" | "blocked" | "captured" | "lost-stones"; message: string };

export type GameState = {
  rules: GameRules;
  /** 지금까지 따낸 돌의 수. user는 사용자가 따낸 백돌, ai는 AI가 따낸 흑돌이다. */
  captured: { user: number; ai: number };
  board: Board;
  turn: Stone;
  status: "playing" | "won" | "lost";
  userMoves: number;
  lastPraiseAt: number | null;
  lastMove: Point | null;
  /** 사용자가 마지막으로 눌러 둘 수 없다고 안내받은 자리. 다음 수를 두면 사라진다. */
  blockedAt: Point | null;
  feedback: Feedback | null;
};

export type GameHint =
  | { kind: "capture-ready" | "in-danger"; stones: Point[] }
  | { kind: "reduce"; stones: Point[]; liberties: number }
  | { kind: "opening"; stones: [] };

export function startGame(rules: GameRules = FIRST_RULES): GameState {
  return {
    rules,
    captured: { user: 0, ai: 0 },
    board: createBoard(GAME_SIZE),
    turn: "black",
    status: "playing",
    userMoves: 0,
    lastPraiseAt: null,
    lastMove: null,
    blockedAt: null,
    feedback: null,
  };
}

const BLOCKED = "숨구멍이 하나도 없는 자리에는 둘 수 없어요. 다른 곳에 놓아 보세요.";

export function playUserMove(state: GameState, point: Point): GameState {
  if (state.status !== "playing" || state.turn !== "black") return state;
  const result = play(state.board, point, "black");
  if (!result.ok) {
    if (result.reason === "occupied") return state;
    const message = state.rules.blockedMessage ?? BLOCKED;
    return { ...state, blockedAt: point, feedback: { kind: "blocked", message } };
  }
  const userMoves = state.userMoves + 1;
  const captured = { ...state.captured, user: state.captured.user + result.captured.length };
  const base = { ...state, board: result.board, lastMove: point, userMoves, captured, blockedAt: null, feedback: null };
  if (captured.user >= state.rules.target) return { ...base, status: "won" };
  const cooledDown = state.lastPraiseAt === null || userMoves - state.lastPraiseAt > PRAISE_COOLDOWN;
  if (result.captured.length > 0) {
    const count = `백돌 ${result.captured.length}개를 따냈어요! (${captured.user} / ${state.rules.target})`;
    const encircled = neighbors(state.board.size, point).every((n) => state.board.cells[n] === "white");
    if (state.rules.praiseEncircled && encircled && cooledDown) {
      const message = `${state.rules.praiseEncircled} ${count}`;
      return { ...base, turn: "white", lastPraiseAt: userMoves, feedback: { kind: "praise", message } };
    }
    return { ...base, turn: "white", feedback: { kind: "captured", message: count } };
  }

  const praise = praiseFor(state.rules, state.board, result.board, point);
  if (praise && cooledDown) {
    return { ...base, turn: "white", lastPraiseAt: userMoves, feedback: { kind: "praise", message: praise } };
  }
  return { ...base, turn: "white" };
}

function praiseFor(rules: GameRules, before: Board, after: Board, point: Point): string | null {
  const endangered = groupsOf(before, "black")
    .filter((group) => group.liberties.length === 1)
    .flatMap((group) => group.stones);
  const mine = groupAt(after, point);
  if (mine.liberties.length >= 2 && mine.stones.some((stone) => endangered.includes(stone))) {
    return rules.praiseSaved;
  }
  const pressed = neighbors(after.size, point).some(
    (n) => after.cells[n] === "white" && groupAt(after, n).liberties.length === 1,
  );
  return pressed ? rules.praisePressed : null;
}

export function playAiMove(state: GameState, random: () => number = Math.random): GameState {
  if (state.status !== "playing" || state.turn !== "white") return state;
  const move = chooseAiMove(state.board, random, state.rules);
  if (move === null) return { ...state, turn: "black" };
  const result = play(state.board, move, "white");
  if (!result.ok) return { ...state, turn: "black" };
  const captured = { ...state.captured, ai: state.captured.ai + result.captured.length };
  const next = { ...state, board: result.board, lastMove: move, turn: "black" as const, captured };
  if (captured.ai >= state.rules.target) return { ...next, status: "lost" };
  if (result.captured.length === 0) return next;
  const message = `흑돌 ${result.captured.length}개가 따내졌어요. (${captured.ai} / ${state.rules.target})`;
  return { ...next, feedback: { kind: "lost-stones", message } };
}

/** Strong enough to punish a stone left in danger, weak enough to lose to a learner who counts liberties. */
export function chooseAiMove(
  board: Board,
  random: () => number = Math.random,
  rules: GameRules = FIRST_RULES,
): Point | null {
  const options = legalMoves(board, "white");
  if (options.length === 0) return null;
  const libertiesAfter = (point: Point) => {
    const result = play(board, point, "white");
    return result.ok ? groupAt(result.board, point).liberties.length : 0;
  };

  const captures = options.filter((point) => {
    const result = play(board, point, "white");
    return result.ok && result.captured.length > 0;
  });
  if (captures.length > 0 && (rules.captureChance >= 1 || random() < rules.captureChance)) return captures[0];
  // 따내지 않기로 했다면 아래 선택에서도 따내는 수는 빼서, 따내는 비율이 확률표와 같게 한다.
  const quiet = options.filter((point) => !captures.includes(point));
  const moves = quiet.length > 0 ? quiet : options;

  const save = groupsOf(board, "white")
    .filter((group) => group.liberties.length === 1 && libertiesAfter(group.liberties[0]) >= 2)
    .map((group) => group.liberties[0])
    .find((point) => moves.includes(point));
  if (save !== undefined && random() < rules.saveChance) return save;

  const press = groupsOf(board, "black")
    .filter((group) => group.liberties.length === 2)
    .flatMap((group) => group.liberties.filter((point) => libertiesAfter(point) >= 2).slice(0, 1))
    .find((point) => moves.includes(point));
  if (press !== undefined && random() < rules.pressChance) return press;

  const center = Math.floor(board.size / 2);
  const near = moves.filter((point) => {
    const x = point % board.size;
    const y = Math.floor(point / board.size);
    const touchesStone = neighbors(board.size, point).some((n) => board.cells[n] !== null);
    return touchesStone || Math.abs(x - center) + Math.abs(y - center) <= 2;
  });
  const candidates = near.length > 0 ? near : moves;
  const safe = candidates.filter((point) => libertiesAfter(point) >= 2);
  const pool = safe.length > 0 ? safe : candidates;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

/** The single most urgent group on the board. Never names an intersection to play. */
export function gameHint(board: Board): GameHint {
  const whites = groupsOf(board, "white");
  const whiteInAtari = whites.find((group) => group.liberties.length === 1);
  if (whiteInAtari) return { kind: "capture-ready", stones: whiteInAtari.stones };
  const blackInAtari = groupsOf(board, "black").find((group) => group.liberties.length === 1);
  if (blackInAtari) return { kind: "in-danger", stones: blackInAtari.stones };
  if (whites.length === 0) return { kind: "opening", stones: [] };
  const weakest = whites.reduce((a, b) => (b.liberties.length < a.liberties.length ? b : a));
  return { kind: "reduce", stones: weakest.stones, liberties: weakest.liberties.length };
}
