/** 수업마다 사용자가 고르는 난이도 1–5. AI 세기와 문제 묶음을 함께 바꾼다. */
export type Difficulty = 1 | 2 | 3 | 4 | 5;

export const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3, 4, 5];

/** 처음 값. 난이도를 고르지 않은 사용자가 겪는 지금까지의 수업이다. */
export const DEFAULT_DIFFICULTY: Difficulty = 3;

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  1: "아주 쉬움",
  2: "쉬움",
  3: "보통",
  4: "어려움",
  5: "아주 어려움",
};

/** 난이도 1–2는 쉬운 묶음, 3은 지금의 문제, 4–5는 어려운 묶음이다. */
export type ProblemSet = "easy" | "normal" | "hard";

export function problemSetOf(level: Difficulty): ProblemSet {
  if (level <= 2) return "easy";
  return level === 3 ? "normal" : "hard";
}

export const PROBLEM_SET_LABELS: Record<ProblemSet, string> = {
  easy: "쉬운 문제",
  normal: "보통 문제",
  hard: "어려운 문제",
};

const AI_NOTES: Record<Difficulty, string> = {
  1: "AI가 자주 실수해요",
  2: "AI가 가끔 실수해요",
  3: "지금까지와 같은 세기예요",
  4: "AI가 위험한 돌을 잘 살려요",
  5: "AI가 거의 실수하지 않아요",
};

const PROBLEM_NOTES: Record<ProblemSet, string> = {
  easy: "문제도 쉬운 것으로 나와요",
  normal: "문제도 지금까지와 같아요",
  hard: "문제도 더 어려운 것으로 나와요",
};

/** 고른 단계가 무엇을 바꾸는지 알려 주는 한 줄 안내. */
export function difficultyNote(level: Difficulty): string {
  return `${AI_NOTES[level]}. ${PROBLEM_NOTES[problemSetOf(level)]}. 어느 난이도든 이기면 다음 수업으로 넘어가요.`;
}

/** 기록이 없거나 읽을 수 없으면 3으로 본다. */
export function parseDifficulty(value: unknown): Difficulty {
  return typeof value === "number" && DIFFICULTIES.includes(value as Difficulty) ? (value as Difficulty) : DEFAULT_DIFFICULTY;
}
