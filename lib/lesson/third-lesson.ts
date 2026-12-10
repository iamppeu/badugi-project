import { createBoard, play, pointAt, type Board, type Point, type Stone } from "@/lib/go/rules";
import { problemSetOf, type Difficulty } from "@/lib/difficulty";
import type { Problem } from "@/lib/lesson/problem";

/** 세 번째 수업 "둘 수 없는 자리와 따내면서 두기"의 내용: 규칙 5단계와 문제 3개. 7줄 판을 쓴다. */
export const THIRD_LESSON_SIZE = 7;
const at = (x: number, y: number) => pointAt(THIRD_LESSON_SIZE, x, y);
const make = (black: [number, number][], white: [number, number][]) => createBoard(THIRD_LESSON_SIZE, { black, white });

/** 판 위에 반투명으로 보여 주는 돌. 실제로 놓이지 않았다는 뜻이다. */
export type Ghost = { point: Point; color: Stone };

export type ThirdStep = {
  title: string;
  text: string;
  board: Board;
  /** 노랗게 칠해 눌러 보라고 알려 주는 자리. */
  area: Point[];
  ghosts: Ghost[];
  /** 처음부터 둘 수 없음 표시를 두는 자리. */
  cross: Point | null;
  /**
   * try: 표시한 자리를 눌러 놓이지 않는 것을 본다. place: 표시한 자리 중 놓을 수 있는 곳에 놓는다.
   * watch: 버튼으로 백의 다음 수를 본다. null: 읽기만 하면 된다.
   */
  task: "try" | "place" | "watch" | null;
  /** try·place 단계에서 눌러 볼 수 있는 자리. 놓을 수 있으면 놓이고, 놓을 수 없으면 놓이지 않는다. */
  targets: Point[];
  /** 표시하지 않은 자리를 눌렀을 때의 안내. */
  wrongTargetText: string;
  /** 놓을 수 없는 자리를 눌렀을 때의 안내. */
  blockedText: string;
  /** 놓은 뒤의 안내. 따낸 돌의 수를 받는다. */
  success?: (captured: number) => string;
};

const C = at(0, 0);
const corner = (black: [number, number][], white: [number, number][]) => make(black, white);

/** 흑돌 셋이 귀퉁이를 둘러싸고 백돌 둘이 그 자리만 숨구멍으로 남은 판. */
const captureBoard = corner([[0, 2], [1, 1], [2, 0]], [[1, 0], [0, 1]]);
/** 백돌 둘이 귀퉁이를 둘러싸고, 두 백돌 모두 다른 곳에 숨구멍이 있는 판. */
const blockedBoard = corner([[4, 4]], [[1, 0], [0, 1]]);

const NOT_TARGET = "노랗게 표시한 귀퉁이 자리를 눌러 보세요.";
const NOT_TARGET_TWO = "노랗게 표시한 두 귀퉁이 중 하나를 눌러 보세요.";

export const thirdSteps: ThirdStep[] = [
  {
    title: "숨구멍이 없는 자리에는 둘 수 없어요",
    text: "귀퉁이의 빈 자리는 백돌 두 개에 둘러싸여 있어요. 표시한 자리에 흑돌을 놓아 보세요.",
    board: blockedBoard,
    area: [C],
    ghosts: [],
    cross: null,
    task: "try",
    targets: [C],
    wrongTargetText: NOT_TARGET,
    blockedText: "놓이지 않아요. 여기는 둘 수 없는 자리예요. 놓자마자 숨구멍이 하나도 없거든요.",
  },
  {
    title: "왜 둘 수 없을까요?",
    text: "여기에 흑돌을 놓으면 위·아래·왼쪽·오른쪽이 모두 백돌이거나 판 끝이라 숨구멍이 0개예요. 숨구멍이 없는 돌은 판에 있을 수 없어서, 바둑에서는 이런 자리에 아예 둘 수 없다고 정해 두었어요.",
    board: blockedBoard,
    area: [],
    ghosts: [{ point: C, color: "black" }],
    cross: C,
    task: null,
    targets: [],
    wrongTargetText: NOT_TARGET,
    blockedText: "",
  },
  {
    title: "예외: 따내면서 두기",
    text: "이번엔 둘러싼 백돌들도 그 빈 자리 하나만 숨구멍으로 남았어요. 이럴 때는 놓는 순간 백돌을 따내서 내 돌이 숨구멍을 얻으니 둘 수 있어요. 귀퉁이에 놓아 보세요.",
    board: captureBoard,
    area: [C],
    ghosts: [],
    cross: null,
    task: "place",
    targets: [C],
    wrongTargetText: NOT_TARGET,
    blockedText: "",
    success: (n) => `백돌 ${n}개를 따내면서 들어갔어요! 이걸 "따내면서 두기"라고 해요.`,
  },
  {
    title: "백도 마찬가지예요",
    text: "이번엔 흑돌 두 개가 귀퉁이의 빈 자리를 둘러쌌어요. 백도 이 자리에는 둘 수 없어요. 백의 다음 수를 보세요.",
    board: make([[1, 0], [0, 1]], [[4, 4]]),
    area: [C],
    ghosts: [],
    cross: null,
    task: "watch",
    targets: [],
    wrongTargetText: NOT_TARGET,
    blockedText: "",
  },
  {
    title: "직접 골라 보세요",
    text: "노랗게 표시한 두 귀퉁이 중 한 곳은 둘 수 없는 자리, 다른 한 곳은 따내면서 둘 수 있는 자리예요. 둘 수 있는 곳에 놓아 보세요.",
    board: make([[0, 2], [1, 1], [2, 0]], [[1, 0], [0, 1], [5, 6], [6, 5]]),
    area: [C, at(6, 6)],
    ghosts: [],
    cross: null,
    task: "place",
    targets: [C, at(6, 6)],
    wrongTargetText: NOT_TARGET_TWO,
    blockedText: "거기는 둘 수 없는 자리예요. 둘러싼 백돌에 다른 숨구멍이 있어서 따낼 수 없거든요.",
    success: () => "맞아요! 백돌을 따내면서 들어갔어요. 이제 문제로 연습해 봐요.",
  },
];

export type StepTap =
  | { kind: "ignored" }
  | { kind: "hint"; text: string }
  | { kind: "blocked"; cross: Point; text: string; done: boolean }
  | { kind: "placed"; board: Board; lastMove: Point; text: string };

/** 눌러 보는 단계(1·3·5)에서 한 자리를 눌렀을 때의 결과. */
export function tapStep(step: ThirdStep, board: Board, point: Point): StepTap {
  if (board.cells[point] !== null) return { kind: "ignored" };
  if (!step.targets.includes(point)) return { kind: "hint", text: step.wrongTargetText };
  const result = play(board, point, "black");
  if (!result.ok) return { kind: "blocked", cross: point, text: step.blockedText, done: step.task === "try" };
  return {
    kind: "placed",
    board: result.board,
    lastMove: point,
    text: step.success?.(result.captured.length) ?? "",
  };
}

export const WATCH_BLOCKED_MESSAGE = "백이 귀퉁이에 두려 했지만 숨구멍이 없어서 둘 수 없어요…";
export const WATCH_REPLY_MESSAGE =
  '백은 다른 곳에 두었어요. 내 돌로 둘러싼 빈 자리에는 상대가 들어올 수 없어요. 나중에 "두 눈"을 배울 때 다시 나와요.';

/** 4단계: 백이 귀퉁이에 두려다 둘 수 없음을 보인 뒤, 다른 곳에 둔다. */
export function watchReply(step: ThirdStep): { board: Board; lastMove: Point } {
  const target = step.area[0];
  if (play(step.board, target, "white").ok) throw new Error("백도 둘 수 없는 자리여야 합니다");
  const move = at(4, 3);
  const result = play(step.board, move, "white");
  if (!result.ok) throw new Error("백의 다음 수를 둘 수 없습니다");
  return { board: result.board, lastMove: move };
}

const hint2 = "힌트: 노랗게 표시된 근처를 살펴보세요.";
const SOLVED = "정답이에요! 따내면서 두기예요.";
const ENCIRCLED_HINT = "숨구멍이 없어 보이는 자리라도 백돌을 따낸다면 둘 수 있어요.";

/** 정답이 되는 귀퉁이 말고 하나 더 있는 귀퉁이. 둘러싼 백돌에 다른 숨구멍이 있어 둘 수 없다. */
const CHOOSE_HINT =
  "두 귀퉁이 모두 백돌로 둘러싸인 빈 자리가 있어요. 놓으면 백돌을 따내는 쪽은 어디인지, 둘러싼 백돌의 숨구멍을 세어 보세요.";

export const thirdProblems: Problem[] = [
  {
    board: make([[4, 0], [5, 1], [6, 2], [2, 3]], [[5, 0], [6, 1], [2, 4]]),
    answer: at(6, 0),
    focus: [at(5, 0), at(6, 1)],
    firstHint: `표시한 백돌의 남은 숨구멍을 세어 보세요. ${ENCIRCLED_HINT}`,
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
  {
    question: "백돌을 따낼 수 있는 자리는 어디일까요?",
    board: make([[2, 6], [1, 5], [0, 4], [3, 3]], [[1, 6], [0, 5], [5, 6], [6, 5]]),
    answer: at(0, 6),
    focus: [at(1, 6), at(0, 5), at(5, 6), at(6, 5)],
    area: [at(0, 6), at(6, 6), at(0, 3), at(6, 4)],
    firstHint: CHOOSE_HINT,
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
  {
    question: "붙은 백돌 두 개를 따내려면 어디에 둘까요?",
    board: make(
      [[1, 0], [2, 1], [4, 1], [2, 2], [4, 2], [3, 3]],
      [[2, 0], [4, 0], [3, 1], [3, 2]],
    ),
    answer: at(3, 0),
    focus: [at(3, 1)],
    firstHint: "붙은 백돌 두 개는 숨구멍을 함께 써요. 두 돌 둘레에서 남은 빈 자리를 세어 보세요.",
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
];

/** 쉬운 묶음(난이도 1–2): 돌이 적고 따낼 곳이 귀퉁이 한 군데뿐이라 답이 눈에 잘 띈다. */
export const thirdEasyProblems: Problem[] = [
  {
    board: make([[2, 0], [1, 1], [0, 2]], [[1, 0], [0, 1]]),
    answer: at(0, 0),
    focus: [at(1, 0), at(0, 1)],
    firstHint: `표시한 백돌 둘의 남은 숨구멍을 세어 보세요. ${ENCIRCLED_HINT}`,
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
  {
    question: "백돌을 따낼 수 있는 자리는 어디일까요?",
    board: make([[4, 6], [5, 5], [6, 4]], [[5, 6], [6, 5], [1, 6], [0, 5]]),
    answer: at(6, 6),
    focus: [at(5, 6), at(6, 5), at(1, 6), at(0, 5)],
    area: [at(6, 6), at(0, 6), at(0, 4), at(6, 3)],
    firstHint: CHOOSE_HINT,
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
  {
    question: "붙은 백돌을 따내려면 어디에 둘까요?",
    board: make([[4, 0], [4, 1], [5, 2], [6, 2]], [[5, 0], [5, 1], [6, 1]]),
    answer: at(6, 0),
    focus: [at(5, 0)],
    firstHint: "붙은 백돌 셋은 숨구멍을 함께 써요. 세 돌 둘레에서 남은 빈 자리를 세어 보세요.",
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
];

/** 어려운 묶음(난이도 4–5): 헷갈리게 하는 돌이 섞이거나 덩어리가 커서, 숨구멍을 더 세어야 답이 보인다. */
export const thirdHardProblems: Problem[] = [
  {
    board: make(
      [[2, 0], [2, 1], [2, 2], [0, 2], [1, 3], [4, 4]],
      [[1, 0], [1, 1], [0, 1], [1, 2], [5, 6], [6, 5]],
    ),
    answer: at(0, 0),
    focus: [at(1, 0)],
    firstHint: "붙은 백돌 덩어리가 커요. 덩어리 둘레의 빈 자리를 모두 세어 보세요. 멀리 있는 백돌은 따낼 수 있는지도 따져 보세요.",
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
  {
    question: "백돌을 따낼 수 있는 자리는 어디일까요?",
    board: make(
      [[2, 6], [2, 5], [1, 4], [0, 4], [3, 3], [4, 3]],
      [[1, 6], [1, 5], [0, 5], [5, 0], [6, 1]],
    ),
    answer: at(0, 6),
    focus: [at(1, 6), at(6, 1), at(5, 0)],
    area: [at(0, 6), at(6, 0), at(0, 3), at(6, 3)],
    firstHint: CHOOSE_HINT,
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
  {
    question: "백돌을 따낼 수 있는 자리는 어디일까요?",
    board: make(
      [[1, 0], [2, 1], [5, 0], [4, 1], [3, 2], [4, 4], [5, 3], [6, 4], [4, 5]],
      [[2, 0], [4, 0], [3, 1], [5, 4], [5, 5]],
    ),
    answer: at(3, 0),
    focus: [at(3, 1), at(2, 0), at(4, 0)],
    firstHint: "위쪽 빈 자리를 둘러싼 백돌들의 숨구멍을 각각 세어 보세요. 아래쪽 백돌 덩어리는 숨구멍이 몇 개 남았나요?",
    secondHint: hint2,
    solvedText: SOLVED,
    explainBlocked: true,
  },
];

/** 난이도에 맞는 문제 묶음. 3은 보통 묶음이다. */
export function thirdProblemsAt(level: Difficulty): Problem[] {
  const set = problemSetOf(level);
  return set === "easy" ? thirdEasyProblems : set === "hard" ? thirdHardProblems : thirdProblems;
}
