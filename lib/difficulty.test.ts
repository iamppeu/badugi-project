import { describe, expect, it } from "vitest";

import { DEFAULT_DIFFICULTY, difficultyNote, parseDifficulty, problemSetOf, type Difficulty } from "@/lib/difficulty";

describe("난이도", () => {
  it("처음 값은 3이다", () => {
    expect(DEFAULT_DIFFICULTY).toBe(3);
  });

  it("1–2는 쉬운 묶음, 3은 보통, 4–5는 어려운 묶음이다", () => {
    const sets = ([1, 2, 3, 4, 5] as Difficulty[]).map(problemSetOf);
    expect(sets).toEqual(["easy", "easy", "normal", "hard", "hard"]);
  });

  it("읽을 수 없는 값은 3으로 본다", () => {
    for (const value of [undefined, null, "4", 0, 6, 2.5, NaN, {}]) {
      expect(parseDifficulty(value)).toBe(3);
    }
    expect(parseDifficulty(1)).toBe(1);
    expect(parseDifficulty(5)).toBe(5);
  });

  it("안내 문구는 AI와 문제를 말하고 이기면 넘어간다는 말을 덧붙인다", () => {
    expect(difficultyNote(1)).toBe(
      "AI가 자주 실수해요. 문제도 쉬운 것으로 나와요. 어느 난이도든 이기면 다음 수업으로 넘어가요.",
    );
    expect(difficultyNote(3)).toContain("문제도 지금까지와 같아요");
    expect(difficultyNote(5)).toContain("문제도 더 어려운 것으로 나와요");
  });
});
