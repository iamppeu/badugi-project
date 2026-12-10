import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import Home from "@/app/page";
import { startGame, type GameState } from "@/lib/go/game";
import { createBoard, pointAt } from "@/lib/go/rules";
import { easyProblems, hardProblems, problems as normalProblems } from "@/lib/lesson/first-lesson";
import { thirdEasyProblems } from "@/lib/lesson/third-lesson";
import { secondEasyProblems, secondHardProblems, secondProblems } from "@/lib/lesson/second-lesson";
import { readDifficulty, readProgress, saveDifficulty, saveProgress } from "@/lib/progress";
import type { Difficulty } from "@/lib/difficulty";
import type { Problem } from "@/lib/lesson/problem";

// 대국 화면 검증을 위해, 정해 둔 판으로 한 번만 시작할 수 있게 한다.
const forced = vi.hoisted(() => ({ state: null as unknown }));
vi.mock("@/lib/go/game", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/go/game")>();
  return {
    ...actual,
    startGame: (rules?: Parameters<typeof actual.startGame>[0]) => {
      const state = forced.state as GameState | null;
      forced.state = null;
      return state ?? actual.startGame(rules);
    },
  };
});

const board = () => screen.getByRole("img", { name: /바둑판/ }).parentElement!;
const tap = (point: number) => fireEvent.click(board().querySelector(`button[data-point="${point}"]`)!);
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const picker = () => screen.queryByRole("group", { name: "난이도" });
const pick = (level: Difficulty) => fireEvent.click(within(picker()!).getByRole("button", { name: new RegExp(`^난이도 ${level} `) }));
const pressed = () => within(picker()!).getByRole("button", { pressed: true });
const p9 = (x: number, y: number) => pointAt(9, x, y);
const p7 = (x: number, y: number) => pointAt(7, x, y);

beforeEach(() => {
  localStorage.clear();
  forced.state = null;
  window.scrollTo = vi.fn();
});
afterEach(() => vi.useRealTimers());

/** 첫 수업의 규칙 5단계. 문제 화면까지 간다. */
function runFirstRules() {
  click("수업 시작하기");
  tap(24);
  click("다음");
  click("다음");
  click("다음");
  click("다음");
  tap(normalProblems[0].answer); // 5단계는 문제 1과 같은 판이다
  click("문제 풀러 가기");
}

function solve(problems: Problem[], last: string) {
  problems.forEach((problem, i) => {
    tap(problem.answer);
    click(i === problems.length - 1 ? last : "다음 문제");
  });
}

/** 두 번째 수업 규칙 5단계. */
function runSecondRules() {
  click("다음");
  click("백의 다음 수 보기");
  click("다음");
  tap(p7(3, 4));
  click("다음");
  tap(p7(3, 3));
  click("다음");
  tap(p7(4, 3));
  click("문제 풀러 가기");
}

const WIN_FIRST = () => createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4]] });

describe("난이도 선택", () => {
  test("기록이 없으면 첫 수업 카드의 난이도는 3이고, 그대로 시작하면 지금의 첫 수업이 나온다", () => {
    render(<Home />);
    expect(pressed()).toHaveAccessibleName("난이도 3 보통");
    expect(screen.getByText("3 · 보통")).toBeInTheDocument();
    expect(screen.getByText(/지금까지와 같은 세기예요\. 문제도 지금까지와 같아요\./)).toBeInTheDocument();
    expect(screen.getByText(/어느 난이도든 이기면 다음 수업으로 넘어가요\./)).toBeInTheDocument();

    runFirstRules();
    expect(screen.getByText(/문제 풀기 · 보통 문제/)).toBeInTheDocument();
    tap(normalProblems[0].answer);
    expect(screen.getByRole("button", { name: "다음 문제" })).toBeInTheDocument();
  });

  test("난이도 버튼은 다섯 개이고 단계 이름과 한 줄 안내가 바뀐다", () => {
    render(<Home />);
    expect(within(picker()!).getAllByRole("button")).toHaveLength(5);
    pick(1);
    expect(screen.getByText("1 · 아주 쉬움")).toBeInTheDocument();
    expect(screen.getByText(/AI가 자주 실수해요\. 문제도 쉬운 것으로 나와요\./)).toBeInTheDocument();
    pick(5);
    expect(screen.getByText("5 · 아주 어려움")).toBeInTheDocument();
    expect(screen.getByText(/AI가 거의 실수하지 않아요\. 문제도 더 어려운 것으로 나와요\./)).toBeInTheDocument();
  });

  test("고른 난이도는 기억되어 다시 열어도 그대로이고 진행 기록을 해치지 않는다", () => {
    saveProgress(1);
    const first = render(<Home />);
    pick(2);
    expect(readDifficulty()).toBe(2);
    first.unmount();
    render(<Home />);
    expect(pressed()).toHaveAccessibleName("난이도 2 쉬움");
    expect(readProgress()).toBe(1);
  });

  test("난이도에 따라 문제 묶음 이름과 문제가 달라진다", () => {
    const cases: [Difficulty, string, Problem[]][] = [
      [1, "쉬운 문제", easyProblems],
      [2, "쉬운 문제", easyProblems],
      [3, "보통 문제", normalProblems],
      [4, "어려운 문제", hardProblems],
      [5, "어려운 문제", hardProblems],
    ];
    for (const [level, name, set] of cases) {
      localStorage.clear();
      const view = render(<Home />);
      pick(level);
      runFirstRules();
      expect(screen.getByText(new RegExp(`문제 풀기 · ${name}`))).toBeInTheDocument();
      solve(set, "대국하러 가기");
      expect(screen.getByText(/먼저 하나 따내면 승리/)).toBeInTheDocument();
      expect(screen.getByText(`난이도 ${level}`)).toBeInTheDocument();
      view.unmount();
    }
  });

  test("수업 도중(규칙, 문제, 대국)에는 난이도를 바꿀 곳이 없다", () => {
    vi.useFakeTimers();
    render(<Home />);
    click("수업 시작하기");
    expect(picker()).toBeNull();
    tap(24);
    click("다음");
    click("다음");
    click("다음");
    click("다음");
    tap(normalProblems[0].answer);
    click("문제 풀러 가기");
    expect(picker()).toBeNull();
    tap(normalProblems[0].answer);
    expect(picker()).toBeNull();
    click("다음 문제");
    tap(normalProblems[1].answer);
    click("다음 문제");
    tap(normalProblems[2].answer);
    click("대국하러 가기");
    expect(picker()).toBeNull();
    tap(p9(4, 4));
    act(() => vi.advanceTimersByTime(1000));
    expect(picker()).toBeNull();
  });

  test("첫 수업을 마친 화면의 다음 수업 카드에서 바꾼 난이도가 두 번째 수업에 쓰인다", () => {
    vi.useFakeTimers();
    forced.state = { ...startGame(), board: WIN_FIRST() };
    render(<Home />);
    pick(4);
    runFirstRules();
    solve(hardProblems, "대국하러 가기");
    expect(screen.getByText("난이도 4")).toBeInTheDocument();
    tap(p9(4, 5));
    click("수업 마치기");

    expect(pressed()).toHaveAccessibleName("난이도 4 어려움");
    pick(1);
    expect(readDifficulty()).toBe(1);
    click("두 번째 수업 바로 시작");
    expect(picker()).toBeNull();
    runSecondRules();
    expect(screen.getByText(/문제 풀기 · 단수와 살리기 · 쉬운 문제/)).toBeInTheDocument();
    solve(secondEasyProblems, "대국하러 가기");
    expect(screen.getByText("난이도 1")).toBeInTheDocument();
  });

  test("다시 온 사용자의 두 번째 수업 카드에서 고른 난이도가 복습 문제와 두 번째 수업에 쓰인다", () => {
    saveProgress(1);
    render(<Home />);
    pick(5);
    click("복습하고 시작하기");
    // 복습은 기억된 난이도(어려운 묶음)의 2번·3번 문제다.
    solve(hardProblems.slice(1), "두 번째 수업 시작하기");
    runSecondRules();
    expect(screen.getByText(/문제 풀기 · 단수와 살리기 · 어려운 문제/)).toBeInTheDocument();
    solve(secondHardProblems, "대국하러 가기");
    expect(screen.getByText("난이도 5")).toBeInTheDocument();
  });

  test("세 수업을 마친 사용자의 복습 화면에는 선택이 없고 기억된 난이도 묶음의 복습 문제가 나온다", () => {
    saveProgress(3);
    saveDifficulty(1);
    render(<Home />);
    expect(picker()).toBeNull();
    click("복습하기");
    solve(thirdEasyProblems.slice(1), "복습 마치기");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("복습을 마쳤어요!");
  });

  test("저장소를 쓸 수 없어도 난이도 버튼이 동작하고 고른 값으로 수업이 시작된다", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<Home />);
    pick(1);
    expect(pressed()).toHaveAccessibleName("난이도 1 아주 쉬움");
    runFirstRules();
    expect(screen.getByText(/문제 풀기 · 쉬운 문제/)).toBeInTheDocument();
    // 모듈에 남은 임시 기록을 지운다.
    setItem.mockRestore();
    saveDifficulty(3);
  });

  test("난이도 기록이 읽을 수 없는 값이면 3으로 보인다", () => {
    localStorage.setItem("badugi-progress", '{"completed":1,"difficulty":"x"}');
    render(<Home />);
    expect(pressed()).toHaveAccessibleName("난이도 3 보통");
  });
});

describe("대국의 난이도 배지와 졌을 때", () => {
  /** 두 번째 수업 대국까지 간다. 흑이 한 수 두면 백이 세 번째 흑돌을 따내서 지는 판이다. */
  function toSecondGame(level: Difficulty) {
    vi.useFakeTimers();
    forced.state = {
      ...startGame(),
      rules: { ...startGame().rules, target: 3 },
      captured: { user: 0, ai: 2 },
      board: createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] }),
    };
    saveProgress(1);
    saveDifficulty(level);
    render(<Home />);
    click("복습하고 시작하기");
    const set = level <= 2 ? easyProblems : level === 3 ? normalProblems : hardProblems;
    solve(set.slice(1), "두 번째 수업 시작하기");
    runSecondRules();
    solve(level <= 2 ? secondEasyProblems : level === 3 ? secondProblems : secondHardProblems, "대국하러 가기");
  }

  function lose() {
    tap(p9(0, 0));
    act(() => vi.advanceTimersByTime(1000));
  }

  test("대국 위쪽에 난이도 배지가 보이고 줄바꿈되지 않는다", () => {
    toSecondGame(4);
    const badge = screen.getByText("난이도 4");
    expect(badge).toBeVisible();
    expect(badge.className).toContain("whitespace-nowrap");
  });

  test("지면 같은 난이도로 다시 두거나 한 단계 낮춰 다시 둘 수 있다", () => {
    toSecondGame(4);
    lose();
    expect(screen.getByText("흑돌 3개가 따내졌어요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "같은 난이도로 다시 두기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "난이도 낮춰서 다시 두기 (4 → 3)" })).toBeInTheDocument();
  });

  test("낮춰서 다시 두면 난이도가 하나 낮아진 채 빈 판에서 새 대국이 시작되고 기억된 값도 낮아진다", () => {
    toSecondGame(4);
    lose();
    click("난이도 낮춰서 다시 두기 (4 → 3)");
    expect(screen.getByText("난이도 3")).toBeInTheDocument();
    expect(readDifficulty()).toBe(3);
    expect(screen.getByText("내 차례예요 (흑)")).toBeInTheDocument();
    expect(screen.getByText(/백이 따낸 돌/)).toHaveTextContent("백이 따낸 돌 0 / 3");
    expect(board().querySelectorAll("[data-stone]")).toHaveLength(0);
    // 이미 푼 문제를 다시 풀지 않는다: 문제 화면이 아니라 대국 화면이다.
    expect(screen.getByText(/먼저 3개 따내면 승리/)).toBeInTheDocument();
    expect(screen.queryByText(/문제 풀기/)).not.toBeInTheDocument();
  });

  test("같은 난이도로 다시 두면 난이도는 그대로이고 빈 판에서 시작한다", () => {
    toSecondGame(2);
    lose();
    click("같은 난이도로 다시 두기");
    expect(screen.getByText("난이도 2")).toBeInTheDocument();
    expect(readDifficulty()).toBe(2);
    expect(board().querySelectorAll("[data-stone]")).toHaveLength(0);
  });

  test("난이도 1에서는 낮추는 버튼이 없다", () => {
    toSecondGame(1);
    lose();
    expect(screen.getByRole("button", { name: "같은 난이도로 다시 두기" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /난이도 낮춰서/ })).not.toBeInTheDocument();
  });

  test("어느 난이도에서든 이기면 그 수업을 마친 것으로 기억된다", () => {
    for (const level of [1, 3, 5] as Difficulty[]) {
      localStorage.clear();
      forced.state = null;
      vi.useFakeTimers();
      forced.state = { ...startGame(), board: WIN_FIRST() };
      const view = render(<Home />);
      pick(level);
      runFirstRules();
      solve(level <= 2 ? easyProblems : level === 3 ? normalProblems : hardProblems, "대국하러 가기");
      tap(p9(4, 5));
      click("수업 마치기");
      expect(readProgress()).toBe(1);
      expect(readDifficulty()).toBe(level);
      view.unmount();
    }
  });
});
