import { groupAt, neighbors, play, type Board, type Point } from "@/lib/go/rules";

/** 문제 풀기의 공통 틀: 수업마다 판과 정답, 힌트 문구만 다르다. */
export type Problem = {
  board: Board;
  answer: Point;
  firstHint: string;
  /** 문제 제목. 없으면 "백돌을 따내려면 어디에 둘까요?". */
  question?: string;
  /** 힌트 1단계에서 고리를 두를 돌. 없으면 백돌. 덩어리 전체를 두른다. */
  focus?: Point[];
  /** 힌트 2단계에서 칠할 근처 영역. 없으면 정답 자리와 그 주변의 빈 교차점. */
  area?: Point[];
  secondHint?: string;
  /** 힌트를 쓰고 푼 뒤의 안내. 없으면 첫 수업 문구. */
  solvedText?: string;
  /** 둘 수 없는 자리를 눌렀을 때 힌트 앞에 "그 자리는 둘 수 없는 자리예요."를 붙인다. */
  explainBlocked?: boolean;
};

export type HintLevel = 0 | 1 | 2 | 3;

export type ProblemState = {
  problem: Problem;
  board: Board;
  hintLevel: HintLevel;
  wrongAt: Point | null;
  /** 마지막으로 틀린 자리가 놓을 수 없는 자리였는지. */
  wrongBlocked: boolean;
  solved: boolean;
};

export function startProblem(problem: Problem): ProblemState {
  return { problem, board: problem.board, hintLevel: 0, wrongAt: null, wrongBlocked: false, solved: false };
}

export function answerProblem(state: ProblemState, point: Point): ProblemState {
  if (state.solved || state.board.cells[point] !== null) return state;
  if (point === state.problem.answer) {
    const result = play(state.board, point, "black");
    if (!result.ok) return state;
    return { ...state, board: result.board, wrongAt: null, wrongBlocked: false, solved: true };
  }
  const hintLevel = Math.min(3, state.hintLevel + 1) as HintLevel;
  return { ...state, hintLevel, wrongAt: point, wrongBlocked: !play(state.board, point, "black").ok };
}

export type ProblemView = {
  /** Stones to ring: the group the hint points at. */
  highlight: Point[];
  /** Intersections shaded as "look around here". */
  area: Point[];
  /** The answer intersection, shown only at the last hint level. */
  answer: Point | null;
  wrongAt: Point | null;
};

export function problemView(state: ProblemState): ProblemView {
  const { problem, hintLevel, solved } = state;
  if (solved) return { highlight: [], area: [], answer: null, wrongAt: null };
  const focus = problem.focus ?? [problem.board.cells.indexOf("white")];
  const highlight = hintLevel >= 1 ? [...new Set(focus.flatMap((point) => groupAt(problem.board, point).stones))] : [];
  const area =
    hintLevel === 2
      ? (problem.area ?? [
          problem.answer,
          ...neighbors(problem.board.size, problem.answer).filter((n) => problem.board.cells[n] === null),
        ])
      : [];
  return { highlight, area, answer: hintLevel === 3 ? problem.answer : null, wrongAt: state.wrongAt };
}

export function problemMessage(state: ProblemState): { tone: "info" | "hint" | "good"; text: string } {
  const { problem } = state;
  if (state.solved) {
    return {
      tone: "good",
      text: state.hintLevel === 0 ? "정답이에요! 한 번에 맞혔어요." : (problem.solvedText ?? "정답이에요! 백돌을 따냈어요."),
    };
  }
  const prefix = problem.explainBlocked && state.wrongBlocked ? "그 자리는 둘 수 없는 자리예요. " : "";
  switch (state.hintLevel) {
    case 0:
      return { tone: "info", text: "빈 교차점을 눌러 흑돌을 놓아 보세요." };
    case 1:
      return { tone: "hint", text: `${prefix}아쉬워요. 힌트: ${problem.firstHint}` };
    case 2:
      return {
        tone: "hint",
        text: prefix + (problem.secondHint ?? "힌트: 빈 숨구멍은 딱 하나예요. 노랗게 표시된 근처를 살펴보세요."),
      };
    case 3:
      return { tone: "hint", text: `${prefix}여기예요. 파란 점선 자리에 직접 놓아 보세요.` };
  }
}
