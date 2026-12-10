import { createBoard, groupAt, play, pointAt, type Board, type Point } from "@/lib/go/rules";
import { problemSetOf, type Difficulty } from "@/lib/difficulty";
import { problemsAt as firstProblemsAt } from "@/lib/lesson/first-lesson";
import type { Problem } from "@/lib/lesson/problem";
import { thirdProblemsAt } from "@/lib/lesson/third-lesson";

/** 두 번째 수업 "단수와 살리기"의 내용: 규칙 5단계와 문제 3개. 7줄 판을 쓴다. */
export const SECOND_LESSON_SIZE = 7;
const at = (x: number, y: number) => pointAt(SECOND_LESSON_SIZE, x, y);
const libertiesAt = (board: Board, x: number, y: number) => groupAt(board, at(x, y)).liberties;

export type SecondStep = {
  title: string;
  text: string;
  board: Board;
  /** Liberties drawn on the board to explain the step. */
  liberties: Point[];
  /** watch: 버튼으로 백의 다음 수를 본다. place: 표시된 자리에 직접 놓는다. null: 읽기만 하면 된다. */
  task: "watch" | "place" | null;
  /** place 단계에서 받아 주는 자리. */
  targets: Point[];
  /** place 단계에서 놓은 뒤, 놓은 돌 덩어리의 숨구멍 수로 만드는 안내. */
  success?: (liberties: number) => string;
  /** place 단계에서 놓은 뒤 표시할 숨구멍을 백돌의 것으로 한다(단수 치기). 없으면 놓은 돌의 숨구멍. */
  showWhiteLiberties?: boolean;
};

const make = (black: [number, number][], white: [number, number][]) => createBoard(SECOND_LESSON_SIZE, { black, white });

const atariBoard = make([[0, 3], [1, 2], [1, 4], [5, 3]], [[1, 3], [6, 3], [5, 2], [5, 4]]);
const dangerBoard = make([[3, 3]], [[2, 3], [3, 2], [4, 3]]);
const connectBoard = make([[2, 3], [4, 3]], [[1, 3], [2, 2], [2, 4]]);
const pressBoard = make([[2, 3], [3, 2]], [[3, 3]]);

export const secondSteps: SecondStep[] = [
  {
    title: '숨구멍이 하나 남으면 "단수"예요',
    text: '숨구멍이 하나만 남은 돌을 "단수에 걸렸다"고 해요. 왼쪽 백돌도, 오른쪽 흑돌도 단수예요. 초록 점이 남은 숨구멍이에요.',
    board: atariBoard,
    liberties: [...libertiesAt(atariBoard, 1, 3), ...libertiesAt(atariBoard, 5, 3)],
    task: null,
    targets: [],
  },
  {
    title: "단수에 걸린 돌은 위험해요",
    text: "흑돌이 단수예요. 그냥 두면 백이 마지막 숨구멍을 막아 따내 버려요. 백의 다음 수를 보세요.",
    board: dangerBoard,
    liberties: libertiesAt(dangerBoard, 3, 3),
    task: "watch",
    targets: [],
  },
  {
    title: "달아나서 살려요",
    text: "단수에 걸린 흑돌의 남은 숨구멍 자리에 흑돌을 이어 놓으면, 덩어리가 커지면서 숨구멍이 늘어나요. 초록 점에 놓아 보세요.",
    board: dangerBoard,
    liberties: libertiesAt(dangerBoard, 3, 3),
    task: "place",
    targets: [at(3, 4)],
    success: (n) => `살았어요! 숨구멍이 1개에서 ${n}개로 늘었어요.`,
  },
  {
    title: "내 돌과 이어서 살려요",
    text: "왼쪽 흑돌이 단수예요. 남은 숨구멍에 놓으면 오른쪽 흑돌과 한 덩어리가 되어 숨구멍을 함께 써요. 초록 점에 놓아 보세요.",
    board: connectBoard,
    liberties: libertiesAt(connectBoard, 2, 3),
    task: "place",
    targets: [at(3, 3)],
    success: (n) => `이어졌어요! 세 돌이 숨구멍 ${n}개를 함께 써요.`,
  },
  {
    title: "이번엔 백돌을 단수로 몰아 봐요",
    text: "백돌의 숨구멍이 2개 남았어요. 하나를 막으면 백돌이 단수에 걸려요. 초록 점 중 하나에 놓아 보세요.",
    board: pressBoard,
    liberties: libertiesAt(pressBoard, 3, 3),
    task: "place",
    targets: libertiesAt(pressBoard, 3, 3),
    showWhiteLiberties: true,
    success: () => '단수예요! 이걸 "단수 친다"고 해요. 이제 문제로 연습해 봐요.',
  },
];

export const WRONG_TARGET_MESSAGE = "초록 점이 있는 자리를 눌러 보세요.";
const WATCH_MESSAGE = "백이 마지막 숨구멍을 막아서 흑돌이 따내졌어요. 단수가 되면 바로 살려야 해요.";

export type StepResult = { board: Board; lastMove: Point; liberties: Point[]; message: string };

/** 2단계: 백이 단수에 걸린 흑돌의 마지막 숨구멍을 막아 따낸다. */
export function watchReply(step: SecondStep): StepResult {
  const point = step.liberties[0];
  const result = play(step.board, point, "white");
  if (!result.ok) throw new Error("백의 다음 수를 둘 수 없습니다");
  return { board: result.board, lastMove: point, liberties: [], message: WATCH_MESSAGE };
}

/** 3·4·5단계: 표시된 자리에 놓으면 새 판과 놓은 돌의 숨구멍을 돌려주고, 다른 자리는 null이다. */
export function placeStone(step: SecondStep, board: Board, point: Point): StepResult | null {
  if (!step.targets.includes(point)) return null;
  const result = play(board, point, "black");
  if (!result.ok) return null;
  const liberties = groupAt(result.board, point).liberties;
  const shown = step.showWhiteLiberties ? libertiesOfWhite(result.board) : liberties;
  return { board: result.board, lastMove: point, liberties: shown, message: step.success?.(liberties.length) ?? "" };
}

function libertiesOfWhite(board: Board): Point[] {
  return groupAt(board, board.cells.indexOf("white")).liberties;
}

const hint2 = "힌트: 노랗게 표시된 근처를 살펴보세요.";

export const secondProblems: Problem[] = [
  {
    question: "단수에 걸린 흑돌을 살리려면 어디에 둘까요?",
    board: make([[3, 3]], [[2, 3], [4, 3], [3, 2], [3, 5]]),
    answer: at(3, 4),
    focus: [at(3, 3)],
    firstHint: "표시한 흑돌은 숨구멍이 하나뿐이에요. 남은 숨구멍 쪽으로 달아나면 숨구멍이 늘어나요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
  {
    question: "흑돌 하나를 살릴 수 있어요. 어디에 둘까요?",
    board: make(
      [[1, 1], [5, 5]],
      [[0, 1], [1, 0], [2, 1], [6, 5], [5, 6], [4, 5], [4, 4], [6, 4]],
    ),
    answer: at(1, 2),
    focus: [at(1, 1), at(5, 5)],
    area: [at(1, 2), at(0, 2), at(2, 2), at(1, 3)],
    firstHint: "두 흑돌 모두 단수예요. 달아난 뒤에도 숨구멍이 둘 이상 남는 쪽은 어디인지 세어 보세요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
  {
    question: "흑돌이 단수예요. 어떻게 살릴까요?",
    board: make([[3, 3], [5, 3], [4, 2]], [[2, 3], [3, 2], [4, 3], [2, 4], [3, 5]]),
    answer: at(4, 4),
    focus: [at(4, 3)],
    firstHint: "달아나도 다시 단수가 돼요. 흑돌 옆의 백돌도 숨구멍이 몇 개인지 살펴보세요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
];

/** 쉬운 묶음(난이도 1–2): 돌이 적고 살릴 돌이 하나뿐이라 답이 눈에 잘 띈다. */
export const secondEasyProblems: Problem[] = [
  {
    question: "단수에 걸린 흑돌을 살리려면 어디에 둘까요?",
    board: make([[3, 3]], [[2, 3], [3, 4], [4, 3]]),
    answer: at(3, 2),
    focus: [at(3, 3)],
    firstHint: "표시한 흑돌은 숨구멍이 하나뿐이에요. 남은 숨구멍 쪽으로 달아나면 숨구멍이 늘어나요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
  {
    question: "단수에 걸린 흑돌을 살리려면 어디에 둘까요?",
    board: make([[0, 3]], [[0, 2], [0, 4]]),
    answer: at(1, 3),
    focus: [at(0, 3)],
    firstHint: "가장자리의 흑돌도 숨구멍이 하나뿐이면 단수예요. 남은 숨구멍 쪽으로 달아나 보세요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
  {
    question: "흑돌이 단수예요. 어떻게 살릴까요?",
    board: make([[3, 2], [5, 2]], [[2, 2], [3, 1], [3, 3]]),
    answer: at(4, 2),
    focus: [at(3, 2)],
    firstHint: "표시한 흑돌은 숨구멍이 하나뿐이에요. 남은 숨구멍에 두면 옆의 내 흑돌과 이어져요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
];

/** 어려운 묶음(난이도 4–5): 헷갈리게 하는 돌이 섞이거나, 달아나도 다시 단수가 되어 숨구멍을 더 세어야 한다. */
export const secondHardProblems: Problem[] = [
  {
    question: "단수에 걸린 흑돌을 살리려면 어디에 둘까요?",
    board: make(
      [[2, 4], [3, 4], [5, 1]],
      [[1, 4], [4, 4], [2, 3], [3, 3], [2, 5], [5, 0], [6, 1]],
    ),
    answer: at(3, 5),
    focus: [at(2, 4)],
    firstHint: "두 흑돌이 한 덩어리예요. 덩어리의 숨구멍이 하나뿐인지 세어 보고, 멀리 있는 흑돌은 위험한지 따져 보세요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
  {
    question: "흑돌이 단수예요. 어떻게 살릴까요?",
    board: make(
      [[3, 3], [2, 2], [4, 2]],
      [[2, 3], [3, 2], [4, 3], [2, 4], [4, 4]],
    ),
    answer: at(3, 1),
    focus: [at(3, 3)],
    firstHint: "달아나도 다시 단수가 돼요. 흑돌 옆의 백돌 중 숨구멍이 적은 돌이 있는지 살펴보세요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
  {
    question: "흑돌 하나를 살릴 수 있어요. 어디에 둘까요?",
    board: make(
      [[1, 1], [6, 3]],
      [[0, 1], [1, 0], [2, 1], [6, 2], [6, 4], [5, 2], [5, 4]],
    ),
    answer: at(1, 2),
    focus: [at(1, 1), at(6, 3)],
    firstHint: "두 흑돌 모두 단수예요. 달아난 뒤에도 숨구멍이 둘 이상 남는 쪽은 어디인지 세어 보세요.",
    secondHint: hint2,
    solvedText: "정답이에요!",
  },
];

/** 난이도에 맞는 문제 묶음. 3은 지금까지의 문제다. */
export function secondProblemsAt(level: Difficulty): Problem[] {
  const set = problemSetOf(level);
  return set === "easy" ? secondEasyProblems : set === "hard" ? secondHardProblems : secondProblems;
}

/** 복습 2문제. 마친 수업의 2번·3번 문제를 기억된 난이도의 묶음에서 가져온다. */
export function reviewProblems(completedLesson: 1 | 2 | 3, level: Difficulty = 3): Problem[] {
  const set =
    completedLesson === 1 ? firstProblemsAt(level) : completedLesson === 2 ? secondProblemsAt(level) : thirdProblemsAt(level);
  return [set[1], set[2]];
}

export const reviewSummary = {
  1: "지난 수업: 숨구멍을 모두 막으면 돌을 따내요.",
  2: "지난 수업: 단수에 걸린 내 돌은 달아나거나 이어서 살려요.",
  3: "지난 수업: 숨구멍이 없는 자리에는 둘 수 없지만, 상대 돌을 따내는 자리라면 둘 수 있어요.",
} as const;
