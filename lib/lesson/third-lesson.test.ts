import { describe, expect, it } from "vitest";

import { DIFFICULTIES, type Difficulty } from "@/lib/difficulty";
import { groupAt, legalMoves, neighbors, play, type Board } from "@/lib/go/rules";
import { answerProblem, problemMessage, problemView, startProblem, type Problem } from "@/lib/lesson/problem";
import { reviewProblems, reviewSummary } from "@/lib/lesson/second-lesson";
import {
  tapStep,
  thirdEasyProblems,
  thirdHardProblems,
  thirdProblems,
  thirdProblemsAt,
  thirdSteps,
  watchReply,
} from "@/lib/lesson/third-lesson";

const stoneCount = (problem: Problem) => problem.board.cells.filter((cell) => cell !== null).length;
const mean = (set: Problem[]) => set.reduce((sum, problem) => sum + stoneCount(problem), 0) / set.length;

/** 백돌을 하나라도 따내는 흑의 수. 3강 문제는 이 수가 정답 한 자리뿐이다. */
const capturingMoves = (problem: Problem) =>
  legalMoves(problem.board, "black").filter((point) => {
    const result = play(problem.board, point, "black");
    return result.ok && result.captured.length > 0;
  });

const sets = { 쉬운: thirdEasyProblems, 보통: thirdProblems, 어려운: thirdHardProblems };

/** 흑이 정답을 둔 직후 백이 그 돌을 곧바로 따낼 수 있는지. 패 모양이면 true다. */
function recapturable(problem: Problem): boolean {
  const first = play(problem.board, problem.answer, "black");
  if (!first.ok) return true;
  return legalMoves(first.board, "white").some((point) => {
    const reply = play(first.board, point, "white");
    return reply.ok && reply.board.cells[problem.answer] === null;
  });
}

describe.each(Object.entries(sets))("3강 %s 묶음", (_, set) => {
  it("3문제이고 판이 서로 다르다", () => {
    expect(set).toHaveLength(3);
    expect(new Set(set.map((problem) => JSON.stringify(problem.board.cells))).size).toBe(3);
  });

  it.each([0, 1, 2])("%i번 문제는 백돌을 따낼 수 있는 자리가 정답 한 곳뿐이다", (index) => {
    expect(capturingMoves(set[index])).toEqual([set[index].answer]);
  });

  it.each([0, 1, 2])("%i번 문제는 정답 자리의 위·아래·왼쪽·오른쪽이 모두 백돌이거나 판 끝이다", (index) => {
    const { board, answer } = set[index];
    const around = neighbors(board.size, answer);
    expect(around.length).toBeGreaterThan(0);
    expect(around.every((point) => board.cells[point] === "white")).toBe(true);
    expect(board.cells[answer]).toBeNull();
  });

  it.each([0, 1, 2])("%i번 문제는 정답을 두면 숨구멍이 둘 이상 남아 곧바로 다시 따내이지 않는다(패 모양이 아니다)", (index) => {
    const problem = set[index];
    const result = play(problem.board, problem.answer, "black");
    expect(result.ok && result.captured.length).toBeGreaterThanOrEqual(2);
    expect(recapturable(problem)).toBe(false);
  });

  it("2번 문제는 정답이 아닌 귀퉁이에도 같은 모양이 있지만 둘 수 없는 자리다", () => {
    const problem = set[1];
    const decoys = problem.area!.filter((point) => {
      if (point === problem.answer || problem.board.cells[point] !== null) return false;
      return neighbors(problem.board.size, point).every((n) => problem.board.cells[n] === "white");
    });
    expect(decoys).toHaveLength(1);
    expect(play(problem.board, decoys[0], "black")).toMatchObject({ ok: false, reason: "no-liberties" });
  });

  it.each([0, 1, 2])("%i번 문제는 1, 2, 3회 틀리면 힌트 1, 2, 3단계가 나오고 1단계는 정답 자리를 표시하지 않는다", (index) => {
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
    expect(problemView(state).answer).toBe(problem.answer);
    expect(answerProblem(state, problem.answer).solved).toBe(true);
  });

  it("2번 문제의 1단계·2단계 강조는 두 귀퉁이를 똑같이 다룬다", () => {
    const problem = set[1];
    const wrong = problem.board.cells.findIndex((cell, i) => cell === null && i !== problem.answer);
    const state = answerProblem(startProblem(problem), wrong);
    const ringed = problemView(state).highlight;
    const corners = [problem.answer, ...problem.area!.filter((point) => point !== problem.answer && neighbors(7, point).every((n) => problem.board.cells[n] === "white"))];
    expect(corners).toHaveLength(2);
    for (const corner of corners) {
      expect(neighbors(7, corner).every((n) => ringed.includes(n))).toBe(true);
    }
    const second = answerProblem(state, problem.board.cells.findIndex((cell, i) => cell === null && i !== problem.answer && i !== wrong));
    const area = problemView(second).area;
    for (const corner of corners) expect(area).toContain(corner);
  });

  it("둘 수 없는 자리를 누르면 틀린 횟수가 늘고 힌트 앞에 안내가 붙는다", () => {
    const problem = set[1];
    const decoy = problem.area!.find(
      (point) => point !== problem.answer && problem.board.cells[point] === null && !play(problem.board, point, "black").ok,
    )!;
    const state = answerProblem(startProblem(problem), decoy);
    expect(state.hintLevel).toBe(1);
    expect(problemMessage(state).text).toBe(`그 자리는 둘 수 없는 자리예요. 아쉬워요. 힌트: ${problem.firstHint}`);
    // 놓을 수 있는 틀린 자리에는 붙지 않는다.
    const legalWrong = legalMoves(problem.board, "black").find((point) => point !== problem.answer)!;
    expect(problemMessage(answerProblem(startProblem(problem), legalWrong)).text).not.toContain("둘 수 없는 자리예요");
    // 2·3단계 힌트에도 붙는다.
    const twice = answerProblem(state, decoy);
    expect(problemMessage(twice).text.startsWith("그 자리는 둘 수 없는 자리예요. ")).toBe(true);
    expect(problemMessage(answerProblem(twice, decoy)).text.startsWith("그 자리는 둘 수 없는 자리예요. ")).toBe(true);
  });
});

describe("3강 문제 묶음 선택", () => {
  it("쉬운 묶음은 돌이 가장 적고 어려운 묶음은 가장 많다", () => {
    expect(mean(thirdEasyProblems)).toBeLessThan(mean(thirdProblems));
    expect(mean(thirdProblems)).toBeLessThan(mean(thirdHardProblems));
  });

  it("난이도 1·2는 쉬운 묶음, 3은 보통, 4·5는 어려운 묶음이다", () => {
    expect(([1, 2, 3, 4, 5] as Difficulty[]).map(thirdProblemsAt)).toEqual([
      thirdEasyProblems,
      thirdEasyProblems,
      thirdProblems,
      thirdHardProblems,
      thirdHardProblems,
    ]);
  });

  it("복습은 기억된 난이도 묶음의 2번·3번 문제이고 요약 문구가 있다", () => {
    for (const level of DIFFICULTIES) {
      expect(reviewProblems(3, level)).toEqual([thirdProblemsAt(level)[1], thirdProblemsAt(level)[2]]);
    }
    expect(reviewSummary[3]).toBe("지난 수업: 숨구멍이 없는 자리에는 둘 수 없지만, 상대 돌을 따내는 자리라면 둘 수 있어요.");
  });
});

describe("3강 규칙 단계", () => {
  const tap = (index: number, point: number, board?: Board) => tapStep(thirdSteps[index], board ?? thirdSteps[index].board, point);
  const target = (index: number) => thirdSteps[index].targets[0];

  it("5단계로 되어 있다", () => {
    expect(thirdSteps).toHaveLength(5);
  });

  it("1단계: 표시한 귀퉁이를 누르면 돌이 놓이지 않고 둘 수 없음 안내가 나온다", () => {
    const result = tap(0, target(0));
    expect(result).toMatchObject({ kind: "blocked", cross: target(0), done: true });
    expect(play(thirdSteps[0].board, target(0), "black").ok).toBe(false);
  });

  it("1단계: 다른 자리를 누르면 강조한 자리를 누르라고 안내하고 완료되지 않는다", () => {
    expect(tap(0, 40)).toEqual({ kind: "hint", text: "노랗게 표시한 귀퉁이 자리를 눌러 보세요." });
  });

  it("2단계: 반투명 흑돌과 둘 수 없음 표시를 보여 주고 할 일은 없다", () => {
    expect(thirdSteps[1].ghosts).toEqual([{ point: target(0), color: "black" }]);
    expect(thirdSteps[1].cross).toBe(target(0));
    expect(thirdSteps[1].task).toBeNull();
  });

  it("3단계: 귀퉁이에 놓으면 백돌 2개가 사라지고 흑돌이 남는다", () => {
    const result = tap(2, target(2));
    if (result.kind !== "placed") throw new Error("놓여야 합니다");
    expect(result.board.cells.filter((cell) => cell === "white")).toHaveLength(0);
    expect(result.board.cells[target(2)]).toBe("black");
    expect(result.text).toBe('백돌 2개를 따내면서 들어갔어요! 이걸 "따내면서 두기"라고 해요.');
  });

  it("4단계: 백도 귀퉁이에 둘 수 없고, 백은 귀퉁이가 아닌 곳에 둔다", () => {
    const step = thirdSteps[3];
    expect(play(step.board, step.area[0], "white")).toMatchObject({ ok: false });
    const reply = watchReply(step);
    expect(reply.lastMove).not.toBe(step.area[0]);
    expect(reply.board.cells[reply.lastMove]).toBe("white");
    expect(reply.board.cells[step.area[0]]).toBeNull();
  });

  it("5단계: 둘 수 없는 귀퉁이는 놓이지 않고 이유가 나오며, 따낼 수 있는 귀퉁이에 놓아야 한다", () => {
    const [good, bad] = thirdSteps[4].targets;
    const blocked = tap(4, bad);
    expect(blocked).toMatchObject({ kind: "blocked", cross: bad, done: false });
    expect(blocked.kind === "blocked" && blocked.text).toContain("다른 숨구멍");
    expect(tap(4, good).kind).toBe("placed");
    expect(tap(4, 24)).toEqual({ kind: "hint", text: "노랗게 표시한 두 귀퉁이 중 하나를 눌러 보세요." });
  });

  it("규칙 단계의 판에는 곧바로 다시 따낼 수 있는 모양이 없다", () => {
    for (const index of [2, 4]) {
      const step = thirdSteps[index];
      const result = play(step.board, step.targets[0], "black");
      if (!result.ok) throw new Error("놓여야 합니다");
      expect(result.captured.length).toBeGreaterThanOrEqual(2);
      expect(groupAt(result.board, step.targets[0]).liberties.length).toBeGreaterThanOrEqual(2);
    }
  });
});
