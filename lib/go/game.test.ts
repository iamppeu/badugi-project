import { describe, expect, it } from "vitest";

import { chooseAiMove, gameHint, playAiMove, playUserMove, startGame, type GameState } from "@/lib/go/game";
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
