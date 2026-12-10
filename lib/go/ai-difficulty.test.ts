import { describe, expect, it } from "vitest";

import { DIFFICULTIES, type Difficulty } from "@/lib/difficulty";
import { chooseAiMove, FIRST_RULES, rulesAt, SECOND_RULES, THIRD_RULES, type GameRules } from "@/lib/go/game";
import { createBoard, pointAt } from "@/lib/go/rules";

const p = (x: number, y: number) => pointAt(9, x, y);
const TRIALS = 1000;

/** 첫 호출에는 u를, 이후에는 rest를 준다. 첫 호출이 곧 그 수의 판단(따내기·살리기·몰기)이다. */
const draws = (u: number, rest = 0) => {
  let first = true;
  return () => {
    if (!first) return rest;
    first = false;
    return u;
  };
};

/** u를 0..1에 고르게 깔아 이 판에서 move를 두는 비율을 센다. */
function rate(rules: GameRules, board: ReturnType<typeof createBoard>, moves: number[]): number {
  let hits = 0;
  for (let i = 0; i < TRIALS; i++) {
    const move = chooseAiMove(board, draws((i + 0.5) / TRIALS), rules);
    if (move !== null && moves.includes(move)) hits++;
  }
  return hits / TRIALS;
}

// 흑 (4,4) 하나가 숨구멍 (4,5)만 남았다: 백이 따낼 수 있다.
const captureBoard = createBoard(9, { black: [[4, 4]], white: [[4, 3], [3, 4], [5, 4]] });
// 백 (4,4) 하나가 숨구멍 (4,5)만 남았다: 백이 자기 돌을 살릴 수 있다.
const saveBoard = createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4]] });
// 흑 (4,4) 하나의 숨구멍이 (5,4), (4,5) 둘이다: 백이 단수로 몰 수 있다.
const pressBoard = createBoard(9, { black: [[4, 4]], white: [[4, 3], [3, 4]] });

const levels = DIFFICULTIES as readonly Difficulty[];

describe("난이도별 AI 확률표", () => {
  it("따낼 수 있을 때 따내는 비율은 1은 60%, 2는 85%, 3–5는 항상이다", () => {
    expect(levels.map((level) => rulesAt(FIRST_RULES, level).captureChance)).toEqual([0.6, 0.85, 1, 1, 1]);
  });

  it("단수 걸린 자기 돌을 살리는 비율은 1강은 10/30/50/65/70%, 2강은 35/55/75/90/95%다", () => {
    expect(levels.map((level) => rulesAt(FIRST_RULES, level).saveChance)).toEqual([0.1, 0.3, 0.5, 0.65, 0.7]);
    expect(levels.map((level) => rulesAt(SECOND_RULES, level).saveChance)).toEqual([0.35, 0.55, 0.75, 0.9, 0.95]);
  });

  it("사용자 돌을 모는 비율은 30/50/70/85/95%다", () => {
    expect(levels.map((level) => rulesAt(FIRST_RULES, level).pressChance)).toEqual([0.3, 0.5, 0.7, 0.85, 0.95]);
    expect(levels.map((level) => rulesAt(SECOND_RULES, level).pressChance)).toEqual([0.3, 0.5, 0.7, 0.85, 0.95]);
  });

  it("난이도 3은 지금까지의 AI와 같고 승리 조건은 난이도와 상관없다", () => {
    expect(rulesAt(FIRST_RULES, 3)).toEqual(FIRST_RULES);
    expect(rulesAt(SECOND_RULES, 3)).toEqual(SECOND_RULES);
    for (const level of levels) {
      expect(rulesAt(FIRST_RULES, level).target).toBe(1);
      expect(rulesAt(SECOND_RULES, level).target).toBe(3);
    }
  });
});

describe("난이도별 AI의 실제 선택 비율", () => {
  it("따낼 수 있는 판에서 난이도 1·2는 따내지 않는 경우가 생기고 3–5는 항상 따낸다", () => {
    const rates = levels.map((level) => rate(rulesAt(FIRST_RULES, level), captureBoard, [p(4, 5)]));
    expect(rates[0]).toBeCloseTo(0.6, 2);
    expect(rates[1]).toBeCloseTo(0.85, 2);
    expect(rates.slice(2)).toEqual([1, 1, 1]);
  });

  it("따낼 수 있으면 어떤 난이도에서도 난수가 가장 나빠도 3–5는 따낸다", () => {
    for (const level of [3, 4, 5] as Difficulty[]) {
      expect(chooseAiMove(captureBoard, () => 0.9999, rulesAt(FIRST_RULES, level))).toBe(p(4, 5));
    }
    expect(chooseAiMove(captureBoard, () => 0.9999, rulesAt(FIRST_RULES, 1))).not.toBe(p(4, 5));
  });

  it("단수 걸린 자기 돌을 살리는 비율이 표와 맞는다", () => {
    for (const level of levels) {
      expect(rate(rulesAt(FIRST_RULES, level), saveBoard, [p(4, 5)])).toBeCloseTo(rulesAt(FIRST_RULES, level).saveChance, 2);
      expect(rate(rulesAt(SECOND_RULES, level), saveBoard, [p(4, 5)])).toBeCloseTo(rulesAt(SECOND_RULES, level).saveChance, 2);
    }
  });

  it("같은 난이도에서 2강 AI가 1강 AI보다 단수 걸린 돌을 더 자주 살린다", () => {
    for (const level of levels) {
      expect(rate(rulesAt(SECOND_RULES, level), saveBoard, [p(4, 5)])).toBeGreaterThan(
        rate(rulesAt(FIRST_RULES, level), saveBoard, [p(4, 5)]),
      );
    }
  });

  it("사용자 돌을 단수로 모는 비율이 표와 맞는다", () => {
    for (const level of levels) {
      const rules = rulesAt(FIRST_RULES, level);
      expect(rate(rules, pressBoard, [p(5, 4), p(4, 5)])).toBeCloseTo(rules.pressChance, 2);
    }
  });

  it("난이도가 높을수록 살리기와 몰기 비율이 올라간다", () => {
    const save = levels.map((level) => rate(rulesAt(SECOND_RULES, level), saveBoard, [p(4, 5)]));
    const press = levels.map((level) => rate(rulesAt(SECOND_RULES, level), pressBoard, [p(5, 4), p(4, 5)]));
    expect([...save].sort((a, b) => a - b)).toEqual(save);
    expect([...press].sort((a, b) => a - b)).toEqual(press);
    expect(new Set(save).size).toBe(5);
    expect(new Set(press).size).toBe(5);
  });
});

describe("3강 AI의 확률표", () => {
  it("따내기는 1강·2강과 같고, 살리기는 40/60/80/95/100%, 몰기는 35/55/75/90/100%다", () => {
    expect(levels.map((level) => rulesAt(THIRD_RULES, level).captureChance)).toEqual([0.6, 0.85, 1, 1, 1]);
    expect(levels.map((level) => rulesAt(THIRD_RULES, level).saveChance)).toEqual([0.4, 0.6, 0.8, 0.95, 1]);
    expect(levels.map((level) => rulesAt(THIRD_RULES, level).pressChance)).toEqual([0.35, 0.55, 0.75, 0.9, 1]);
  });

  it("난이도 3의 3강 AI는 기본 규칙 그대로이고 승리 조건은 먼저 3개다", () => {
    expect(rulesAt(THIRD_RULES, 3)).toEqual(THIRD_RULES);
    for (const level of levels) expect(rulesAt(THIRD_RULES, level).target).toBe(3);
  });

  it("실제로 살리는 비율과 모는 비율이 표와 맞는다", () => {
    for (const level of levels) {
      const rules = rulesAt(THIRD_RULES, level);
      expect(rate(rules, saveBoard, [p(4, 5)])).toBeCloseTo(rules.saveChance, 2);
      expect(rate(rules, pressBoard, [p(5, 4), p(4, 5)])).toBeCloseTo(rules.pressChance, 2);
    }
  });

  it("따낼 수 있으면 난이도 3–5는 항상 따내고 1·2는 표의 비율로 따낸다", () => {
    const rates = levels.map((level) => rate(rulesAt(THIRD_RULES, level), captureBoard, [p(4, 5)]));
    expect(rates[0]).toBeCloseTo(0.6, 2);
    expect(rates[1]).toBeCloseTo(0.85, 2);
    expect(rates.slice(2)).toEqual([1, 1, 1]);
  });

  it("같은 난이도에서 3강 AI가 2강 AI보다 자주 살리고 자주 모른다", () => {
    for (const level of levels) {
      expect(rate(rulesAt(THIRD_RULES, level), saveBoard, [p(4, 5)])).toBeGreaterThan(
        rate(rulesAt(SECOND_RULES, level), saveBoard, [p(4, 5)]),
      );
      expect(rate(rulesAt(THIRD_RULES, level), pressBoard, [p(5, 4), p(4, 5)])).toBeGreaterThan(
        rate(rulesAt(SECOND_RULES, level), pressBoard, [p(5, 4), p(4, 5)]),
      );
    }
  });
});
