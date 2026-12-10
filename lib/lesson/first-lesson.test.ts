import { describe, expect, it } from "vitest";

import {
  answerProblem,
  lessonSteps,
  problemView,
  problems,
  startProblem,
} from "@/lib/lesson/first-lesson";
import { groupAt, play } from "@/lib/go/rules";

describe("규칙 배우기 단계", () => {
  it("다섯 단계로 이루어진다", () => {
    expect(lessonSteps).toHaveLength(5);
  });

  it("2·3·4단계는 숨구멍을 각각 4개, 6개, 1개 표시한다", () => {
    expect(lessonSteps.slice(1, 4).map((step) => step.liberties.length)).toEqual([4, 6, 1]);
  });

  it("표시하는 숨구멍은 실제 그 돌의 숨구멍이다", () => {
    for (const step of lessonSteps.slice(1, 4)) {
      const white = step.board.cells.findIndex((cell) => cell === "white");
      expect([...groupAt(step.board, white).liberties].sort()).toEqual([...step.liberties].sort());
    }
  });

  it("1단계는 자유롭게 한 수 두기, 5단계는 직접 따내기를 해야 넘어간다", () => {
    expect(lessonSteps[0].task).toBe("place-any");
    expect(lessonSteps[4].task).toBe("capture");
    expect(lessonSteps.slice(1, 4).every((step) => step.task === null)).toBe(true);
  });
});

describe("문제", () => {
  it("문제는 3개이고, 각 문제의 백돌은 숨구멍이 하나뿐이며 그 자리가 정답이다", () => {
    expect(problems).toHaveLength(3);
    for (const problem of problems) {
      const white = problem.board.cells.findIndex((cell) => cell === "white");
      expect(groupAt(problem.board, white).liberties).toEqual([problem.answer]);
      const result = play(problem.board, problem.answer, "black");
      expect(result.ok && result.captured.length).toBeGreaterThan(0);
    }
  });
});

describe("문제 힌트", () => {
  const problem = problems[0];
  const wrong = problem.board.cells.findIndex((cell, i) => cell === null && i !== problem.answer);

  it("틀릴 때마다 힌트가 한 단계씩 올라가고 3단계에서 멈춘다", () => {
    let state = startProblem(problem);
    const levels: number[] = [];
    for (let i = 0; i < 4; i++) {
      state = answerProblem(state, wrong);
      levels.push(state.hintLevel);
    }
    expect(levels).toEqual([1, 2, 3, 3]);
  });

  it("1단계 힌트는 따낼 돌만 강조하고 정답 자리는 드러내지 않는다", () => {
    const view = problemView(answerProblem(startProblem(problem), wrong));
    expect(view.highlight.length).toBeGreaterThan(0);
    expect(view.area).toEqual([]);
    expect(view.answer).toBeNull();
  });

  it("2단계 힌트는 정답 근처를 강조한다", () => {
    const state = answerProblem(answerProblem(startProblem(problem), wrong), wrong);
    const view = problemView(state);
    expect(view.area).toContain(problem.answer);
    expect(view.answer).toBeNull();
  });

  it("3단계 힌트는 정답 자리를 보여 준다", () => {
    let state = startProblem(problem);
    for (let i = 0; i < 3; i++) state = answerProblem(state, wrong);
    expect(problemView(state).answer).toBe(problem.answer);
  });

  it("틀린 자리는 표시되고 돌은 놓이지 않는다", () => {
    const state = answerProblem(startProblem(problem), wrong);
    expect(state.board.cells[wrong]).toBeNull();
    expect(problemView(state).wrongAt).toBe(wrong);
  });

  it("3단계 뒤에도 정답 자리에 놓으면 백돌을 따내고 문제가 풀린다", () => {
    let state = startProblem(problem);
    for (let i = 0; i < 3; i++) state = answerProblem(state, wrong);
    state = answerProblem(state, problem.answer);
    expect(state.solved).toBe(true);
    expect(state.board.cells.includes("white")).toBe(false);
  });

  it("풀린 문제에서는 더 눌러도 바뀌지 않는다", () => {
    const solved = answerProblem(startProblem(problem), problem.answer);
    expect(answerProblem(solved, wrong)).toBe(solved);
  });
});
