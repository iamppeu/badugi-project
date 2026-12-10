import { createBoard, groupAt, neighbors, pointAt, type Board, type Point } from "@/lib/go/rules";
import { problemSetOf, type Difficulty } from "@/lib/difficulty";
import type { Problem } from "@/lib/lesson/problem";

export { answerProblem, problemMessage, problemView, startProblem } from "@/lib/lesson/problem";
export type { HintLevel, Problem, ProblemState, ProblemView } from "@/lib/lesson/problem";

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

/** 쉬운 묶음(난이도 1–2): 돌이 적고 따낼 백돌이 하나뿐이라 답이 눈에 잘 띈다. */
export const easyProblems: Problem[] = [
  {
    board: createBoard(LESSON_SIZE, { black: [[3, 2], [5, 2], [4, 1]], white: [[4, 2]] }),
    answer: at(4, 3),
    focus: [at(4, 2)],
    firstHint: "백돌 바로 옆(위·아래·왼쪽·오른쪽)을 하나씩 짚어 보세요. 비어 있는 숨구멍이 어디 남았나요?",
  },
  {
    board: createBoard(LESSON_SIZE, { black: [[0, 2], [0, 4]], white: [[0, 3]] }),
    answer: at(1, 3),
    focus: [at(0, 3)],
    firstHint: "판 가장자리에 있는 돌은 바깥쪽에 숨구멍이 없어요. 이 백돌 옆에서 비어 있는 자리를 찾아보세요.",
  },
  {
    board: createBoard(LESSON_SIZE, { black: [[5, 6]], white: [[6, 6]] }),
    answer: at(6, 5),
    focus: [at(6, 6)],
    firstHint: "구석에 있는 돌은 숨구멍이 둘뿐이에요. 하나는 이미 막혀 있으니 남은 하나를 찾아보세요.",
  },
];

/** 어려운 묶음(난이도 4–5): 덩어리가 크고 멀리 숨구멍이 많은 백돌이 섞여 있어, 숨구멍을 더 세어야 답이 보인다. */
export const hardProblems: Problem[] = [
  {
    board: createBoard(LESSON_SIZE, {
      black: [[1, 3], [2, 2], [2, 4], [3, 2], [4, 3], [3, 5]],
      white: [[2, 3], [3, 3], [3, 4], [0, 6]],
    }),
    answer: at(4, 4),
    focus: [at(2, 3)],
    firstHint: "붙어 있는 백돌 세 개는 숨구멍을 함께 써요. 이 덩어리 둘레에서 비어 있는 자리를 모두 세어 보세요.",
  },
  {
    board: createBoard(LESSON_SIZE, {
      black: [[0, 1], [2, 1], [0, 2], [2, 2], [1, 3], [3, 4], [4, 3]],
      white: [[1, 1], [1, 2], [4, 4]],
    }),
    answer: at(1, 0),
    focus: [at(1, 1)],
    firstHint: "백돌이 두 덩어리예요. 숨구멍이 하나만 남은 쪽은 어디인지 각각 세어 보세요. 가장자리도 잊지 마세요.",
  },
  {
    board: createBoard(LESSON_SIZE, {
      black: [[0, 1], [1, 2], [0, 4], [2, 3], [4, 2], [5, 1]],
      white: [[0, 2], [0, 3], [1, 3], [5, 2]],
    }),
    answer: at(1, 4),
    focus: [at(0, 2)],
    firstHint: "판 가장자리에 붙은 백돌 세 개는 한 덩어리예요. 이 덩어리의 남은 숨구멍을 끝까지 세어 보세요.",
  },
];

/** 난이도에 맞는 문제 묶음. 3은 지금까지의 문제다. */
export function problemsAt(level: Difficulty): Problem[] {
  const set = problemSetOf(level);
  return set === "easy" ? easyProblems : set === "hard" ? hardProblems : problems;
}
