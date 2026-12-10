import { describe, expect, it } from "vitest";

import { groupAt, groupsOf, legalMoves, play, pointAt, type Board } from "@/lib/go/rules";
import { problems as firstProblems } from "@/lib/lesson/first-lesson";
import { answerProblem, problemMessage, problemView, startProblem } from "@/lib/lesson/problem";
import { placeStone, reviewProblems, secondProblems, secondSteps, watchReply } from "@/lib/lesson/second-lesson";

const at = (x: number, y: number) => pointAt(7, x, y);
const libertiesOf = (board: Board, point: number) => groupAt(board, point).liberties.length;

describe("규칙 배우기 · 단수와 살리기", () => {
  it("다섯 단계이고 1·4단계는 숨구멍을 직접 보여 준다", () => {
    expect(secondSteps).toHaveLength(5);
    expect(secondSteps.map((s) => s.task)).toEqual([null, "watch", "place", "place", "place"]);
    expect(secondSteps[0].liberties).toHaveLength(2);
  });

  it("1단계에 표시한 숨구멍은 단수에 걸린 흑돌과 백돌의 남은 숨구멍이다", () => {
    const step = secondSteps[0];
    const white = groupAt(step.board, at(1, 3)).liberties;
    const black = groupAt(step.board, at(5, 3)).liberties;
    expect(white).toHaveLength(1);
    expect(black).toHaveLength(1);
    expect([...step.liberties].sort()).toEqual([...white, ...black].sort());
  });

  it("2단계에서 백의 다음 수를 보면 흑돌이 판에서 사라진다", () => {
    const step = secondSteps[1];
    expect(step.board.cells.filter((c) => c === "black")).toHaveLength(1);
    const reply = watchReply(step);
    expect(reply.board.cells.filter((c) => c === "black")).toHaveLength(0);
    expect(reply.liberties).toEqual([]);
  });

  it("3단계는 달아나면 숨구멍 3개가 되고 다른 자리는 받아 주지 않는다", () => {
    const step = secondSteps[2];
    expect(libertiesOf(step.board, at(3, 3))).toBe(1);
    expect(placeStone(step, step.board, at(0, 0))).toBeNull();
    const done = placeStone(step, step.board, step.liberties[0])!;
    expect(done.liberties).toHaveLength(3);
    expect(done.message).toBe("살았어요! 숨구멍이 1개에서 3개로 늘었어요.");
  });

  it("4단계는 옆 흑돌과 이어 숨구멍 5개를 함께 쓴다", () => {
    const step = secondSteps[3];
    const done = placeStone(step, step.board, step.liberties[0])!;
    expect(done.liberties).toHaveLength(5);
    expect(done.board.cells.filter((c) => c === "black")).toHaveLength(3);
    expect(groupsOf(done.board, "black")).toHaveLength(1);
  });

  it("5단계는 숨구멍 2개인 백돌의 숨구멍 하나를 막아 단수로 만든다", () => {
    const step = secondSteps[4];
    expect(step.liberties).toHaveLength(2);
    for (const point of step.liberties) {
      const done = placeStone(step, step.board, point)!;
      expect(done.liberties).toHaveLength(1);
      expect(done.liberties[0]).not.toBe(point);
    }
    expect(placeStone(step, step.board, at(0, 0))).toBeNull();
  });
});

describe("문제 · 단수와 살리기", () => {
  it("세 문제 모두 정해진 한 자리에서만 풀린다", () => {
    expect(secondProblems).toHaveLength(3);
    for (const problem of secondProblems) {
      const endangered = groupsOf(problem.board, "black").filter((g) => g.liberties.length === 1);
      expect(endangered.length).toBeGreaterThan(0);
      const solves = legalMoves(problem.board, "black").filter((point) => {
        const result = play(problem.board, point, "black");
        if (!result.ok) return false;
        return endangered.some((g) => {
          const stone = g.stones[0];
          return result.board.cells[stone] === "black" && libertiesOf(result.board, stone) >= 2;
        });
      });
      expect(solves).toEqual([problem.answer]);
    }
  });

  it("3번 문제의 정답은 백돌을 따내며 흑돌을 살린다", () => {
    const problem = secondProblems[2];
    const result = play(problem.board, problem.answer, "black");
    expect(result.ok && result.captured.length).toBeGreaterThan(0);
  });

  it("2번 문제의 힌트 1단계는 두 흑돌을 모두 강조하고 정답 자리는 표시하지 않는다", () => {
    const state = answerProblem(startProblem(secondProblems[1]), at(0, 0));
    const view = problemView(state);
    expect(state.hintLevel).toBe(1);
    expect(view.highlight).toHaveLength(2);
    expect(view.answer).toBeNull();
    expect(view.area).toEqual([]);
  });

  it("1, 2, 3회 틀리면 힌트가 1, 2, 3단계로 올라가고 3단계 뒤에도 정답으로 풀린다", () => {
    let state = startProblem(secondProblems[0]);
    for (const [tries, wrong] of [at(0, 0), at(0, 1), at(0, 2), at(0, 4)].entries()) {
      state = answerProblem(state, wrong);
      expect(state.hintLevel).toBe(Math.min(tries + 1, 3));
    }
    expect(problemView(state).answer).toBe(secondProblems[0].answer);
    expect(problemMessage(state).text).toContain("파란 점선");
    state = answerProblem(state, secondProblems[0].answer);
    expect(state.solved).toBe(true);
  });
});

describe("복습 문제", () => {
  it("첫 수업 복습은 가장자리 돌 문제와 붙은 돌 문제다", () => {
    expect(reviewProblems(1)).toEqual([firstProblems[1], firstProblems[2]]);
  });

  it("두 번째 수업 복습은 2번(두 갈래)과 3번(따내서 살리기) 문제다", () => {
    expect(reviewProblems(2)).toEqual([secondProblems[1], secondProblems[2]]);
  });
});
