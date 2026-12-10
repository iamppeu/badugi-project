import { describe, expect, it } from "vitest";

import { createBoard, groupAt, play, pointAt } from "@/lib/go/rules";

describe("숨구멍", () => {
  it("가운데 돌 하나는 숨구멍이 4개다", () => {
    const board = createBoard(7, { white: [[3, 3]] });
    expect(groupAt(board, pointAt(7, 3, 3)).liberties).toHaveLength(4);
  });

  it("붙어 있는 돌 두 개는 숨구멍 6개를 함께 쓴다", () => {
    const board = createBoard(7, { white: [[3, 3], [4, 3]] });
    const group = groupAt(board, pointAt(7, 3, 3));
    expect(group.stones).toHaveLength(2);
    expect(group.liberties).toHaveLength(6);
  });

  it("가장자리 돌은 판 바깥쪽에 숨구멍이 없다", () => {
    const board = createBoard(7, { white: [[0, 3]] });
    expect(groupAt(board, pointAt(7, 0, 3)).liberties).toHaveLength(3);
  });
});

describe("돌 따내기", () => {
  it("마지막 숨구멍을 막으면 상대 돌을 판에서 들어낸다", () => {
    const board = createBoard(7, { black: [[2, 3], [3, 2], [4, 3]], white: [[3, 3]] });
    const result = play(board, pointAt(7, 3, 4), "black");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.captured).toEqual([pointAt(7, 3, 3)]);
    expect(result.board.cells[pointAt(7, 3, 3)]).toBeNull();
  });

  it("붙어 있는 덩어리는 한꺼번에 따낸다", () => {
    const board = createBoard(7, {
      black: [[2, 3], [5, 3], [3, 2], [4, 2], [3, 4]],
      white: [[3, 3], [4, 3]],
    });
    const result = play(board, pointAt(7, 4, 4), "black");
    expect(result.ok && result.captured).toHaveLength(2);
  });

  it("이미 돌이 있는 자리에는 둘 수 없다", () => {
    const board = createBoard(7, { white: [[3, 3]] });
    expect(play(board, pointAt(7, 3, 3), "black")).toEqual({ ok: false, reason: "occupied" });
  });

  it("숨구멍이 없고 아무것도 따내지 못하는 자리에는 둘 수 없다", () => {
    const board = createBoard(9, { white: [[1, 0], [0, 1]] });
    expect(play(board, pointAt(9, 0, 0), "black")).toEqual({ ok: false, reason: "no-liberties" });
  });

  it("숨구멍이 없는 자리라도 상대 돌을 따내면 둘 수 있다", () => {
    // 흑이 (0,0)에 두면 숨구멍은 없지만 (1,0) 백돌을 따낸다.
    const board = createBoard(9, { black: [[2, 0], [1, 1]], white: [[1, 0], [0, 1]] });
    const result = play(board, pointAt(9, 0, 0), "black");
    expect(result.ok && result.captured).toEqual([pointAt(9, 1, 0)]);
  });

  it("원래 판은 바꾸지 않는다", () => {
    const board = createBoard(7, { black: [[2, 3], [3, 2], [4, 3]], white: [[3, 3]] });
    play(board, pointAt(7, 3, 4), "black");
    expect(board.cells[pointAt(7, 3, 3)]).toBe("white");
  });
});
