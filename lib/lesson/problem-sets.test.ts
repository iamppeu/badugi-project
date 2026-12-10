import { describe, expect, it } from "vitest";

import { DIFFICULTIES, type Difficulty } from "@/lib/difficulty";
import { groupAt, groupsOf, legalMoves, play, type Board, type Point } from "@/lib/go/rules";
import { easyProblems, hardProblems, problems as normalProblems, problemsAt } from "@/lib/lesson/first-lesson";
import { answerProblem, problemMessage, problemView, startProblem, type Problem } from "@/lib/lesson/problem";
import {
  reviewProblems,
  secondEasyProblems,
  secondHardProblems,
  secondProblems,
  secondProblemsAt,
} from "@/lib/lesson/second-lesson";

const libertiesOf = (board: Board, point: Point) => groupAt(board, point).liberties.length;
const stoneCount = (problem: Problem) => problem.board.cells.filter((cell) => cell !== null).length;
const mean = (set: Problem[]) => set.reduce((sum, problem) => sum + stoneCount(problem), 0) / set.length;

/** 백돌을 하나라도 따내는 흑의 수. 첫 수업의 문제는 이 수가 정답 한 자리뿐이다. */
const capturingMoves = (problem: Problem) =>
  legalMoves(problem.board, "black").filter((point) => {
    const result = play(problem.board, point, "black");
    return result.ok && result.captured.length > 0;
  });

/** 단수에 걸린 흑돌 덩어리를 숨구멍 둘 이상으로 만드는 흑의 수. 두 번째 수업의 문제는 이 수가 정답 한 자리뿐이다. */
const savingMoves = (problem: Problem) => {
  const endangered = groupsOf(problem.board, "black").filter((group) => group.liberties.length === 1);
  return legalMoves(problem.board, "black").filter((point) => {
    const result = play(problem.board, point, "black");
    if (!result.ok) return false;
    return endangered.some((group) => {
      const stone = group.stones[0];
      return result.board.cells[stone] === "black" && libertiesOf(result.board, stone) >= 2;
    });
  });
};

/** 그 수업까지 배우지 않은 규칙(패, 따내야만 둘 수 있는 자리)에 기대는 문제인지 본다. */
function usesUnlearnedRule(problem: Problem): string | null {
  const raw = [...problem.board.cells];
  raw[problem.answer] = "black";
  if (libertiesOf({ size: problem.board.size, cells: raw }, problem.answer) === 0) return "정답이 따내야만 둘 수 있는 자리";
  const result = play(problem.board, problem.answer, "black");
  if (!result.ok) return "정답을 둘 수 없음";
  const mine = groupAt(result.board, problem.answer);
  if (result.captured.length === 1 && mine.stones.length === 1 && mine.liberties[0] === result.captured[0] && mine.liberties.length === 1) {
    return "패 모양";
  }
  return null;
}

const lessons = [
  { name: "첫 수업", easy: easyProblems, normal: normalProblems, hard: hardProblems, solves: capturingMoves },
  { name: "두 번째 수업", easy: secondEasyProblems, normal: secondProblems, hard: secondHardProblems, solves: savingMoves },
];

describe.each(lessons)("$name 문제 묶음", ({ easy, normal, hard, solves }) => {
  const sets = { 쉬운: easy, 지금: normal, 어려운: hard };

  it("쉬운 묶음과 어려운 묶음은 각각 3문제이고 지금 문제와 판이 겹치지 않는다", () => {
    expect(easy).toHaveLength(3);
    expect(hard).toHaveLength(3);
    const boards = [...easy, ...normal, ...hard].map((problem) => JSON.stringify(problem.board.cells));
    expect(new Set(boards).size).toBe(9);
  });

  it("쉬운 묶음은 돌이 가장 적고 어려운 묶음은 가장 많다", () => {
    expect(mean(easy)).toBeLessThan(mean(normal));
    expect(mean(normal)).toBeLessThan(mean(hard));
  });

  for (const [label, set] of Object.entries(sets)) {
    describe(`${label} 묶음`, () => {
      it.each([0, 1, 2])("%i번 문제는 정답이 정확히 한 자리이고 그 수업 규칙으로 풀린다", (index) => {
        const problem = set[index];
        expect(solves(problem)).toEqual([problem.answer]);
        expect(usesUnlearnedRule(problem)).toBeNull();
      });

      it.each([0, 1, 2])("%i번 문제는 1, 2, 3회 틀릴 때 힌트 1, 2, 3단계가 차례로 나오고 1단계는 정답 자리를 드러내지 않는다", (index) => {
        const problem = set[index];
        const wrongs = problem.board.cells.flatMap((cell, i) => (cell === null && i !== problem.answer ? [i] : []));
        let state = startProblem(problem);

        state = answerProblem(state, wrongs[0]);
        let view = problemView(state);
        expect(state.hintLevel).toBe(1);
        expect(problemMessage(state).text).toContain(problem.firstHint);
        expect(view.highlight.length).toBeGreaterThan(0);
        expect(view.highlight).not.toContain(problem.answer);
        expect(view.area).toEqual([]);
        expect(view.answer).toBeNull();

        state = answerProblem(state, wrongs[1]);
        view = problemView(state);
        expect(state.hintLevel).toBe(2);
        expect(view.area).toContain(problem.answer);
        expect(view.answer).toBeNull();

        state = answerProblem(state, wrongs[2]);
        expect(state.hintLevel).toBe(3);
        expect(problemView(state).answer).toBe(problem.answer);

        expect(answerProblem(state, problem.answer).solved).toBe(true);
      });
    });
  }
});

describe("첫 수업 쉬운 묶음", () => {
  it("따낼 백돌이 하나뿐이다", () => {
    for (const problem of easyProblems) {
      expect(problem.board.cells.filter((cell) => cell === "white")).toHaveLength(1);
    }
  });
});

describe("첫 수업 어려운 묶음", () => {
  it("덩어리가 크거나 숨구멍이 여럿인 다른 백돌이 섞여 있다", () => {
    for (const problem of hardProblems) {
      const whites = groupsOf(problem.board, "white");
      expect(whites.length > 1 || whites[0].stones.length >= 3).toBe(true);
      expect(Math.max(...whites.map((group) => group.stones.length))).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("두 번째 수업 문제는 모두 단수에 걸린 흑돌에서 시작한다", () => {
  it("쉬운 묶음은 단수에 걸린 흑돌이 하나뿐이다", () => {
    for (const problem of secondEasyProblems) {
      expect(groupsOf(problem.board, "black").filter((group) => group.liberties.length === 1)).toHaveLength(1);
    }
  });

  it("어려운 묶음에도 단수에 걸린 흑돌이 있다", () => {
    for (const problem of secondHardProblems) {
      expect(groupsOf(problem.board, "black").some((group) => group.liberties.length === 1)).toBe(true);
    }
  });
});

describe("난이도에 맞는 묶음", () => {
  it("난이도 1·2는 쉬운 묶음, 3은 지금 문제, 4·5는 어려운 묶음이다", () => {
    const pick = (level: Difficulty) => [problemsAt(level), secondProblemsAt(level)];
    expect(([1, 2] as Difficulty[]).map(pick)).toEqual([
      [easyProblems, secondEasyProblems],
      [easyProblems, secondEasyProblems],
    ]);
    expect(pick(3)).toEqual([normalProblems, secondProblems]);
    expect(([4, 5] as Difficulty[]).map(pick)).toEqual([
      [hardProblems, secondHardProblems],
      [hardProblems, secondHardProblems],
    ]);
  });

  it("복습은 기억된 난이도 묶음의 2번·3번 문제다", () => {
    for (const level of DIFFICULTIES) {
      expect(reviewProblems(1, level)).toEqual([problemsAt(level)[1], problemsAt(level)[2]]);
      expect(reviewProblems(2, level)).toEqual([secondProblemsAt(level)[1], secondProblemsAt(level)[2]]);
    }
  });

  it("난이도를 주지 않으면 지금 문제의 2번·3번이다", () => {
    expect(reviewProblems(1)).toEqual([normalProblems[1], normalProblems[2]]);
    expect(reviewProblems(2)).toEqual([secondProblems[1], secondProblems[2]]);
  });
});
