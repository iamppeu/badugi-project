import { createBoard, groupAt, neighbors, play, pointAt, type Board, type Point } from "@/lib/go/rules";

/** 첫 수업 "돌 따내기"의 내용: 규칙 5단계와 문제 3개. 7줄 판을 쓴다. */
export const LESSON_SIZE = 7;
const at = (x: number, y: number) => pointAt(LESSON_SIZE, x, y);

export type LessonStep = {
  title: string;
  text: string;
  board: Board;
  /** Liberties drawn on the board to explain the step. */
  liberties: Point[];
  /** What the learner must do before moving on; null means reading is enough. */
  task: "place-any" | "capture" | null;
};

function libertiesOfWhite(board: Board): Point[] {
  return groupAt(board, board.cells.indexOf("white")).liberties;
}

const libertiesBoard = createBoard(LESSON_SIZE, { white: [[3, 3]] });
const connectedBoard = createBoard(LESSON_SIZE, { white: [[3, 3], [4, 3]] });
const blockedBoard = createBoard(LESSON_SIZE, { black: [[2, 3], [3, 2], [4, 3]], white: [[3, 3]] });

export const lessonSteps: LessonStep[] = [
  {
    title: "흑과 백이 번갈아 둬요",
    text: "바둑은 선이 만나는 자리(교차점)에 돌을 하나씩 번갈아 놓아요. 나는 흑이에요. 아무 교차점이나 눌러 보세요.",
    board: createBoard(LESSON_SIZE),
    liberties: [],
    task: "place-any",
  },
  {
    title: "돌 옆의 빈 자리가 숨구멍이에요",
    text: "돌 바로 위·아래·왼쪽·오른쪽의 빈 교차점을 숨구멍이라고 해요. 초록 점이 이 백돌의 숨구멍 4개예요.",
    board: libertiesBoard,
    liberties: libertiesOfWhite(libertiesBoard),
    task: null,
  },
  {
    title: "붙어 있는 돌은 숨구멍을 함께 써요",
    text: "같은 색 돌이 선을 따라 붙어 있으면 한 덩어리예요. 이 백돌 두 개는 숨구멍 6개를 함께 써요.",
    board: connectedBoard,
    liberties: libertiesOfWhite(connectedBoard),
    task: null,
  },
  {
    title: "상대가 숨구멍을 막으면 줄어들어요",
    text: "흑돌이 숨구멍 3개를 막았어요. 이제 백돌에게 남은 숨구멍은 초록 점 하나뿐이에요.",
    board: blockedBoard,
    liberties: libertiesOfWhite(blockedBoard),
    task: null,
  },
  {
    title: "마지막 숨구멍을 막으면 따내요",
    text: '숨구멍이 모두 막힌 돌은 판에서 들어내요. 이걸 "따낸다"고 해요. 마지막 숨구멍에 흑돌을 놓아 보세요.',
    board: blockedBoard,
    liberties: libertiesOfWhite(blockedBoard),
    task: "capture",
  },
];

/** Where white answers the learner's first stone in step 1: the first empty neighbor. */
export function whiteReplyTo(board: Board, point: Point): Point {
  return neighbors(board.size, point).find((n) => board.cells[n] === null) ?? point;
}

export type Problem = { board: Board; answer: Point; firstHint: string };

export const problems: Problem[] = [
  {
    board: createBoard(LESSON_SIZE, { black: [[2, 3], [3, 2], [4, 3]], white: [[3, 3]] }),
    answer: at(3, 4),
    firstHint: "백돌 바로 옆(위·아래·왼쪽·오른쪽)을 하나씩 짚어 보세요. 비어 있는 숨구멍이 몇 개 남았나요?",
  },
  {
    board: createBoard(LESSON_SIZE, { black: [[0, 2], [1, 3]], white: [[0, 3]] }),
    answer: at(0, 4),
    firstHint: "판 가장자리에 있는 돌은 바깥쪽에 숨구멍이 없어요. 이 백돌에게 남은 빈 숨구멍을 세어 보세요.",
  },
  {
    board: createBoard(LESSON_SIZE, {
      black: [[2, 3], [5, 3], [3, 2], [4, 2], [3, 4]],
      white: [[3, 3], [4, 3]],
    }),
    answer: at(4, 4),
    firstHint: "붙어 있는 백돌 두 개는 숨구멍을 함께 써요. 두 돌 둘레에서 비어 있는 자리를 세어 보세요.",
  },
];

export type HintLevel = 0 | 1 | 2 | 3;

export type ProblemState = {
  problem: Problem;
  board: Board;
  hintLevel: HintLevel;
  wrongAt: Point | null;
  solved: boolean;
};

export function startProblem(problem: Problem): ProblemState {
  return { problem, board: problem.board, hintLevel: 0, wrongAt: null, solved: false };
}

export function answerProblem(state: ProblemState, point: Point): ProblemState {
  if (state.solved || state.board.cells[point] !== null) return state;
  if (point === state.problem.answer) {
    const result = play(state.board, point, "black");
    if (!result.ok) return state;
    return { ...state, board: result.board, wrongAt: null, solved: true };
  }
  const hintLevel = Math.min(3, state.hintLevel + 1) as HintLevel;
  return { ...state, hintLevel, wrongAt: point };
}

export type ProblemView = {
  /** Stones to ring: the group to capture. */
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
  const target = problem.board.cells.indexOf("white");
  const highlight = hintLevel >= 1 ? groupAt(problem.board, target).stones : [];
  const area =
    hintLevel === 2
      ? [problem.answer, ...neighbors(problem.board.size, problem.answer).filter((n) => problem.board.cells[n] === null)]
      : [];
  return { highlight, area, answer: hintLevel === 3 ? problem.answer : null, wrongAt: state.wrongAt };
}

export function problemMessage(state: ProblemState): { tone: "info" | "hint" | "good"; text: string } {
  if (state.solved) {
    return { tone: "good", text: state.hintLevel === 0 ? "정답이에요! 한 번에 맞혔어요." : "정답이에요! 백돌을 따냈어요." };
  }
  switch (state.hintLevel) {
    case 0:
      return { tone: "info", text: "빈 교차점을 눌러 흑돌을 놓아 보세요." };
    case 1:
      return { tone: "hint", text: `아쉬워요. 힌트: ${state.problem.firstHint}` };
    case 2:
      return { tone: "hint", text: "힌트: 빈 숨구멍은 딱 하나예요. 노랗게 표시된 근처를 살펴보세요." };
    case 3:
      return { tone: "hint", text: "여기예요. 파란 점선 자리에 직접 놓아 보세요." };
  }
}
