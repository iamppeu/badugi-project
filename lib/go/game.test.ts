import { describe, expect, it } from "vitest";

import {
  chooseAiMove,
  FIRST_RULES,
  gameHint,
  playAiMove,
  playUserMove,
  SECOND_RULES,
  startGame,
  THIRD_RULES,
  type GameState,
} from "@/lib/go/game";
import { createBoard, play, pointAt, type Board } from "@/lib/go/rules";

const p = (x: number, y: number) => pointAt(9, x, y);
const always = (value: number) => () => value;

function stateWith(board: Board, overrides: Partial<GameState> = {}): GameState {
  return { ...startGame(), board, ...overrides };
}

describe("따내기 대국 승패", () => {
  it("빈 9줄 판에서 흑(사용자) 차례로 시작한다", () => {
    const state = startGame();
    expect(state.board.size).toBe(9);
    expect(state.board.cells.every((cell) => cell === null)).toBe(true);
    expect(state.status).toBe("playing");
    expect(state.turn).toBe("black");
  });

  it("사용자가 백돌을 먼저 따내면 바로 이긴다", () => {
    const state = stateWith(createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4]] }));
    const next = playUserMove(state, p(4, 5));
    expect(next.status).toBe("won");
  });

  it("AI가 흑돌을 먼저 따내면 바로 진다", () => {
    const state = stateWith(createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] }), {
      turn: "white",
    });
    const next = playAiMove(state, always(0.99));
    expect(next.status).toBe("lost");
  });

  it("숨구멍이 없는 자리에 두려 하면 놓이지 않고 안내가 나온다", () => {
    const state = stateWith(createBoard(9, { white: [[1, 0], [0, 1]] }));
    const next = playUserMove(state, p(0, 0));
    expect(next.board.cells[p(0, 0)]).toBeNull();
    expect(next.turn).toBe("black");
    expect(next.feedback).toEqual({ kind: "blocked", message: expect.stringContaining("둘 수 없어요") });
  });

  it("다시 두기는 빈 판에서 사용자 차례로 새로 시작한다", () => {
    expect(startGame()).toEqual(startGame());
  });
});

describe("AI 상대의 세기", () => {
  it("흑돌을 따낼 수 있는 자리가 있으면 항상 그 자리에 둔다", () => {
    const board = createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] });
    for (const r of [0, 0.3, 0.6, 0.99]) {
      expect(chooseAiMove(board, always(r))).toBe(p(4, 5));
    }
  });

  it("자기 돌이 숨구멍 하나로 몰려도 매번 살리지는 않는다", () => {
    // 백 (4,4)는 숨구멍이 (4,5) 하나뿐이다.
    const board = createBoard(9, { black: [[4, 3], [3, 4], [5, 4], [0, 8]], white: [[4, 4]] });
    expect(chooseAiMove(board, always(0))).toBe(p(4, 5));
    expect(chooseAiMove(board, always(0.99))).not.toBe(p(4, 5));
  });

  it("고른 자리는 언제나 둘 수 있는 자리다", () => {
    const board = createBoard(9, { white: [[1, 0], [0, 1]], black: [[4, 4]] });
    for (const r of [0, 0.25, 0.5, 0.75, 0.99]) {
      const move = chooseAiMove(board, always(r));
      expect(move).not.toBeNull();
      expect(play(board, move!, "white").ok).toBe(true);
    }
  });
});

describe("대국 힌트", () => {
  it("숨구멍이 하나 남은 백돌이 있으면 그 돌을 가장 먼저 짚는다", () => {
    const board = createBoard(9, {
      black: [[4, 3], [3, 4], [5, 4], [0, 0]],
      white: [[4, 4], [1, 0]],
    });
    expect(gameHint(board)).toMatchObject({ kind: "capture-ready", stones: [p(4, 4)] });
  });

  it("그다음으로 숨구멍이 하나 남은 흑돌을 경고한다", () => {
    const board = createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] });
    expect(gameHint(board)).toMatchObject({ kind: "in-danger", stones: [p(4, 4)] });
  });

  it("둘 다 없으면 숨구멍이 가장 적은 백돌과 남은 숨구멍 수를 알려 준다", () => {
    const board = createBoard(9, { black: [[4, 3]], white: [[4, 4], [0, 0]] });
    expect(gameHint(board)).toMatchObject({ kind: "reduce", stones: [p(0, 0)], liberties: 2 });
  });

  it("판에 백돌이 없으면 가운데쯤 먼저 두라고 안내한다", () => {
    expect(gameHint(createBoard(9)).kind).toBe("opening");
  });

  it("힌트는 둘 자리를 알려 주지 않고 돌만 짚는다", () => {
    const board = createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4]] });
    const hint = gameHint(board);
    expect(hint).not.toHaveProperty("point");
    expect(hint.stones.every((s) => board.cells[s] !== null)).toBe(true);
  });
});

describe("대국 칭찬", () => {
  it("백돌을 숨구멍 하나 남은 상태로 몰면 칭찬한다", () => {
    const state = stateWith(createBoard(9, { black: [[4, 3], [3, 4]], white: [[4, 4], [0, 8]] }));
    const next = playUserMove(state, p(5, 4));
    expect(next.feedback?.kind).toBe("praise");
  });

  it("숨구멍 하나뿐이던 흑돌을 이어서 숨구멍 둘 이상으로 살리면 칭찬한다", () => {
    const state = stateWith(createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] }));
    const next = playUserMove(state, p(4, 5));
    expect(next.feedback?.kind).toBe("praise");
  });

  it("칭찬 직후 3수 안에는 다시 칭찬하지 않는다", () => {
    const board = createBoard(9, { black: [[4, 3], [3, 4]], white: [[4, 4], [1, 1]] });
    const praised = playUserMove(stateWith(board), p(5, 4));
    expect(praised.feedback?.kind).toBe("praise");
    // 바로 다음 수로 또 다른 백돌을 숨구멍 하나로 몬다.
    const afterAi = { ...praised, turn: "black" as const };
    const withSetup = {
      ...afterAi,
      board: createBoard(9, {
        black: [[4, 3], [3, 4], [5, 4], [1, 0], [0, 1]],
        white: [[4, 4], [1, 1]],
      }),
    };
    const again = playUserMove(withSetup, p(2, 1));
    expect(again.feedback?.kind).not.toBe("praise");
  });

  it("칭찬 뒤 세 번째 수에서도 다시 칭찬하지 않고, 네 번째 수부터 칭찬할 수 있다", () => {
    const setup = createBoard(9, {
      black: [[4, 3], [3, 4], [5, 4], [1, 0], [0, 1]],
      white: [[4, 4], [1, 1]],
    });
    const praisedAtFirstMove = { ...startGame(), board: setup, userMoves: 3, lastPraiseAt: 1 };
    expect(playUserMove(praisedAtFirstMove, p(2, 1)).feedback?.kind).not.toBe("praise");
    const praisedEarlier = { ...praisedAtFirstMove, userMoves: 4 };
    expect(playUserMove(praisedEarlier, p(2, 1)).feedback?.kind).toBe("praise");
  });

  it("평범한 수에는 칭찬하지 않는다", () => {
    const next = playUserMove(startGame(), p(4, 4));
    expect(next.feedback).toBeNull();
  });
});

describe("먼저 3개 따내기 대국", () => {
  const second = () => startGame(SECOND_RULES);
  const withBoard = (board: Board, overrides: Partial<GameState> = {}): GameState => ({ ...second(), board, ...overrides });
  // 백 (4,4) 하나가 숨구멍 (4,5)만 남은 판.
  const atari = () => createBoard(9, { black: [[4, 3], [3, 4], [5, 4], [0, 0]], white: [[4, 4], [8, 8]] });

  it("따낸 돌 0 / 0으로 시작하고 첫 수업 규칙과 목표가 다르다", () => {
    const state = second();
    expect(state.captured).toEqual({ user: 0, ai: 0 });
    expect(SECOND_RULES.target).toBe(3);
    expect(FIRST_RULES.target).toBe(1);
    expect(SECOND_RULES.saveChance).toBeGreaterThan(FIRST_RULES.saveChance);
  });

  it("1개를 따내도 대국은 계속되고 따낸 개수와 안내가 남는다", () => {
    const next = playUserMove(withBoard(atari()), p(4, 5));
    expect(next.status).toBe("playing");
    expect(next.captured.user).toBe(1);
    expect(next.turn).toBe("white");
    expect(next.feedback?.message).toContain("1 / 3");
  });

  it("누적 3개를 따내면 즉시 이기고, 한 수에 여러 개를 따내면 모두 센다", () => {
    const two = createBoard(9, { black: [[4, 3], [3, 4], [5, 4], [0, 0]], white: [[4, 4], [8, 8]] });
    const almost = playUserMove(withBoard(two, { captured: { user: 2, ai: 0 } }), p(4, 5));
    expect(almost.status).toBe("won");
    expect(almost.captured.user).toBe(3);

    // 백 두 돌 (3,4),(4,4)이 숨구멍 (5,4) 하나만 남은 판: 한 수에 2개.
    const board = createBoard(9, {
      black: [[3, 3], [4, 3], [2, 4], [3, 5], [4, 5]],
      white: [[3, 4], [4, 4]],
    });
    const multi = playUserMove(withBoard(board), p(5, 4));
    expect(multi.captured.user).toBe(2);
    expect(multi.status).toBe("playing");
    const finished = playUserMove(withBoard(board, { captured: { user: 1, ai: 0 } }), p(5, 4));
    expect(finished.captured.user).toBe(3);
    expect(finished.status).toBe("won");
  });

  it("AI가 누적 3개를 따내면 즉시 진다", () => {
    const board = createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] });
    const once = playAiMove(withBoard(board, { turn: "white" }), always(0.99));
    expect(once.status).toBe("playing");
    expect(once.captured.ai).toBe(1);
    expect(once.feedback?.message).toContain("1 / 3");
    const lost = playAiMove(withBoard(board, { turn: "white", captured: { user: 0, ai: 2 } }), always(0.99));
    expect(lost.status).toBe("lost");
  });

  it("단수에 걸린 자기 돌을 75% 확률로 살린다", () => {
    const board = createBoard(9, { black: [[4, 3], [3, 4], [5, 4], [0, 0]], white: [[4, 4]] });
    expect(chooseAiMove(board, always(0.7), SECOND_RULES)).toBe(p(4, 5));
    expect(chooseAiMove(board, always(0.7))).not.toBe(p(4, 5));
    expect(chooseAiMove(board, always(0.9), SECOND_RULES)).not.toBe(p(4, 5));
  });

  it("따낸 수 안내가 칭찬보다 우선하고, 칭찬은 쿨다운을 지킨다", () => {
    const pressBoard = createBoard(9, { black: [[3, 4], [5, 4], [0, 0]], white: [[4, 4]] });
    const first = playUserMove(withBoard(pressBoard), p(4, 3));
    expect(first.feedback).toEqual({ kind: "praise", message: expect.stringContaining("단수로 몰았어요") });
    const again = playUserMove({ ...first, turn: "black", board: pressBoard }, p(4, 3));
    expect(again.feedback).toBeNull();
  });
});

describe("3강 대국: 둘 수 없는 자리와 따내면서 두기", () => {
  // 백 (0,0)을 흑 (1,0)·(0,1)이 둘러싼 귀퉁이가 아니라, 흑이 놓을 자리 (0,0)을 백 (1,0)·(0,1)이 둘러싼 판.
  const blocked = createBoard(9, { white: [[1, 0], [0, 1]], black: [[4, 4]] });
  // 같은 귀퉁이인데 백돌 둘의 숨구멍이 (0,0)뿐이라 놓으면 따낸다.
  const encircled = createBoard(9, { white: [[1, 0], [0, 1]], black: [[2, 0], [1, 1], [0, 2]] });

  it("둘 수 없는 자리를 누르면 놓이지 않고 차례가 넘어가지 않으며 정해진 안내와 표시 자리가 남는다", () => {
    const state = playUserMove(stateWith(blocked, { rules: THIRD_RULES }), p(0, 0));
    expect(state.board).toBe(blocked);
    expect(state.turn).toBe("black");
    expect(state.userMoves).toBe(0);
    expect(state.blockedAt).toBe(p(0, 0));
    expect(state.feedback).toEqual({
      kind: "blocked",
      message: "여기는 둘 수 없는 자리예요. 숨구멍이 없고 따낼 백돌도 없어요.",
    });
  });

  it("1강·2강의 둘 수 없는 자리 안내 문구는 그대로다", () => {
    for (const rules of [FIRST_RULES, SECOND_RULES]) {
      const state = playUserMove(stateWith(blocked, { rules }), p(0, 0));
      expect(state.feedback?.message).toBe("숨구멍이 하나도 없는 자리에는 둘 수 없어요. 다른 곳에 놓아 보세요.");
    }
  });

  it("다음 수를 두면 둘 수 없음 표시가 사라진다", () => {
    const first = playUserMove(stateWith(blocked, { rules: THIRD_RULES }), p(0, 0));
    expect(playUserMove(first, p(8, 8)).blockedAt).toBeNull();
  });

  it("사방이 백돌인 자리에 두어 따내면 따낸 돌이 늘고 따내면서 두기를 칭찬한다", () => {
    const state = playUserMove(stateWith(encircled, { rules: THIRD_RULES }), p(0, 0));
    expect(state.captured.user).toBe(2);
    expect(state.feedback?.kind).toBe("praise");
    expect(state.feedback?.message).toContain("따내면서 두기를 썼어요!");
    expect(state.feedback?.message).toContain("(2 / 3)");
    expect(state.lastPraiseAt).toBe(1);
  });

  it("2강 규칙에서는 같은 수에 따내면서 두기 칭찬을 하지 않는다", () => {
    const state = playUserMove(stateWith(encircled, { rules: SECOND_RULES }), p(0, 0));
    expect(state.feedback?.kind).toBe("captured");
  });

  it("사방이 백돌이 아니면(판 끝 포함해 빈 자리가 있으면) 따내도 이 칭찬을 하지 않는다", () => {
    const open = createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4]] });
    const state = playUserMove(stateWith(open, { rules: THIRD_RULES }), p(4, 5));
    expect(state.feedback?.kind).toBe("captured");
  });

  it("쿨다운 중에는 칭찬하지 않고 따낸 안내만 하고, 쿨다운이 끝나면 다시 칭찬한다", () => {
    const cooling = playUserMove(stateWith(encircled, { rules: THIRD_RULES, userMoves: 2, lastPraiseAt: 1 }), p(0, 0));
    expect(cooling.feedback?.kind).toBe("captured");
    expect(cooling.lastPraiseAt).toBe(1);
    const cooled = playUserMove(stateWith(encircled, { rules: THIRD_RULES, userMoves: 4, lastPraiseAt: 1 }), p(0, 0));
    expect(cooled.feedback?.kind).toBe("praise");
  });

  it("한 수에 여럿이 해당하면 따내면서 두기 칭찬을 먼저 한다", () => {
    // (0,0)에 두면 (1,0)을 따내면서 남은 백돌 (0,1)도 단수가 된다(몰기 칭찬 조건).
    const both = createBoard(9, { white: [[1, 0], [0, 1]], black: [[2, 0], [1, 1]] });
    const state = playUserMove(stateWith(both, { rules: THIRD_RULES }), p(0, 0));
    expect(state.board.cells[p(1, 0)]).toBeNull();
    expect(state.feedback?.message).toContain("따내면서 두기를 썼어요!");
  });

  it("누적 3개를 따내면 즉시 이기고 AI가 3개를 따내면 즉시 진다", () => {
    const win = playUserMove(stateWith(encircled, { rules: THIRD_RULES, captured: { user: 1, ai: 0 } }), p(0, 0));
    expect(win.status).toBe("won");
    const lose = playAiMove(
      stateWith(createBoard(9, { black: [[4, 4]], white: [[4, 3], [3, 4], [5, 4]] }), {
        rules: THIRD_RULES,
        turn: "white",
        captured: { user: 0, ai: 2 },
      }),
      always(0),
    );
    expect(lose.status).toBe("lost");
  });
});
