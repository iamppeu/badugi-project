import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import Home from "@/app/page";
import { startGame, type GameState } from "@/lib/go/game";
import { createBoard, pointAt } from "@/lib/go/rules";
import { problems as firstProblems } from "@/lib/lesson/first-lesson";
import { secondProblems } from "@/lib/lesson/second-lesson";
import { readProgress, saveProgress } from "@/lib/progress";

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
const marks = (kind: string) => board().querySelectorAll(`[data-mark="${kind}"]`).length;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const nextButton = () => screen.getByRole("button", { name: /^다음$|문제 풀러 가기/ });
const p9 = (x: number, y: number) => pointAt(9, x, y);
const p7 = (x: number, y: number) => pointAt(7, x, y);

beforeEach(() => {
  localStorage.clear();
  forced.state = null;
  window.scrollTo = vi.fn();
});
afterEach(() => vi.useRealTimers());

function openReturning(completed: 1 | 2 | 3) {
  saveProgress(completed);
  render(<Home />);
}

function solveReview() {
  tap(firstProblems[1].answer);
  click("다음 문제");
  tap(firstProblems[2].answer);
}

function finishRules() {
  click("복습하고 시작하기");
  solveReview();
  click("두 번째 수업 시작하기");
}

function runSecondRules() {
  finishRules();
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

function solveSecondProblems() {
  secondProblems.forEach((problem, i) => {
    tap(problem.answer);
    click(i === secondProblems.length - 1 ? "대국하러 가기" : "다음 문제");
  });
}

describe("진행 기억과 시작 화면", () => {
  test("마친 수업이 없으면 첫 수업 시작 화면이 나온다", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("바둑을 처음 배우시나요?");
  });

  test("기록을 읽을 수 없으면 첫 수업 시작 화면이 나온다", () => {
    localStorage.setItem("badugi-progress", "{");
    render(<Home />);
    expect(screen.getByRole("button", { name: "수업 시작하기" })).toBeInTheDocument();
  });

  test("첫 수업까지 마친 사용자는 두 번째 수업 안내와 복습 시작 버튼을 본다", () => {
    openReturning(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("다시 오셨네요!오늘은 두 번째 수업이에요.");
    expect(screen.getByText("지난 수업 복습 · 2문제")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "복습하고 시작하기" })).toBeInTheDocument();
  });

  test("두 수업을 마친 사용자는 세 번째 수업 안내와 복습 시작 버튼을 본다", () => {
    openReturning(2);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("다시 오셨네요!오늘은 세 번째 수업이에요.");
    expect(screen.getByText("세 번째 수업: 둘 수 없는 자리와 따내면서 두기")).toBeInTheDocument();
    expect(screen.getByText("3 / 10")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "복습하고 시작하기" })).toBeInTheDocument();
  });

  test("세 수업을 마친 사용자는 복습 안내와 네 번째 수업 준비 중 문구를 본다", () => {
    openReturning(3);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("다시 오셨네요!지난 수업을 복습해 봐요.");
    expect(screen.getByText("네 번째 수업은 준비 중이에요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "복습하기" })).toBeInTheDocument();
  });
});

describe("복습", () => {
  test("첫 수업 복습은 가장자리·붙은 돌 문제를 풀어야 두 번째 수업을 시작할 수 있다", () => {
    openReturning(1);
    click("복습하고 시작하기");
    expect(screen.getByText("지난 수업: 숨구멍을 모두 막으면 돌을 따내요.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /건너뛰기/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다음 문제" })).not.toBeInTheDocument();

    tap(firstProblems[1].answer);
    click("다음 문제");
    expect(screen.queryByRole("button", { name: "두 번째 수업 시작하기" })).not.toBeInTheDocument();
    tap(firstProblems[2].answer);
    click("두 번째 수업 시작하기");
    expect(screen.getByRole("heading", { name: /숨구멍이 하나 남으면/ })).toBeInTheDocument();
  });

  test("틀리면 힌트가 1, 2, 3단계로 올라가고 3단계 뒤에도 정답으로 풀린다", () => {
    openReturning(1);
    click("복습하고 시작하기");
    tap(0);
    expect(marks("highlight")).toBeGreaterThan(0);
    expect(marks("answer")).toBe(0);
    tap(1);
    expect(marks("area")).toBeGreaterThan(0);
    tap(2);
    expect(marks("answer")).toBe(1);
    tap(3);
    expect(marks("answer")).toBe(1);
    tap(firstProblems[1].answer);
    expect(screen.getByRole("button", { name: "다음 문제" })).toBeInTheDocument();
  });

  test("두 수업을 마친 사용자의 복습은 2번·3번 문제를 풀어야 세 번째 수업을 시작할 수 있다", () => {
    openReturning(2);
    click("복습하고 시작하기");
    expect(screen.getByText("지난 수업: 단수에 걸린 내 돌은 달아나거나 이어서 살려요.")).toBeInTheDocument();
    tap(secondProblems[1].answer);
    click("다음 문제");
    expect(screen.queryByRole("button", { name: "세 번째 수업 시작하기" })).not.toBeInTheDocument();
    tap(secondProblems[2].answer);
    click("세 번째 수업 시작하기");
    expect(screen.getByRole("heading", { name: "숨구멍이 없는 자리에는 둘 수 없어요" })).toBeInTheDocument();
  });
});

describe("두 번째 수업 규칙과 문제", () => {
  test("규칙 5단계는 표시된 숨구멍을 보여 주고 직접 놓기 전에는 넘어가지 못한다", () => {
    openReturning(1);
    finishRules();
    expect(marks("liberty")).toBe(2);
    click("다음");

    expect(nextButton()).toBeDisabled();
    expect(marks("liberty")).toBe(1);
    click("백의 다음 수 보기");
    expect(board().querySelectorAll('[data-stone="black"]')).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "백의 다음 수 보기" })).not.toBeInTheDocument();
    click("다음");

    expect(nextButton()).toBeDisabled();
    tap(p7(0, 0));
    expect(screen.getByText("초록 점이 있는 자리를 눌러 보세요.")).toBeInTheDocument();
    expect(nextButton()).toBeDisabled();
    tap(p7(3, 4));
    expect(marks("liberty")).toBe(3);
    click("다음");

    expect(marks("liberty")).toBe(1);
    expect(nextButton()).toBeDisabled();
    tap(p7(3, 3));
    expect(marks("liberty")).toBe(5);
    click("다음");

    expect(marks("liberty")).toBe(2);
    expect(nextButton()).toBeDisabled();
    tap(p7(4, 3));
    expect(marks("liberty")).toBe(1);
    expect(screen.getByRole("button", { name: "문제 풀러 가기" })).toBeEnabled();
  });

  test("이전 단계로 돌아가면 그 단계가 처음 상태로 돌아간다", () => {
    openReturning(1);
    finishRules();
    click("다음");
    click("백의 다음 수 보기");
    click("이전");
    expect(marks("liberty")).toBe(2);
    click("다음");
    expect(screen.getByRole("button", { name: "백의 다음 수 보기" })).toBeInTheDocument();
    expect(board().querySelectorAll('[data-stone="black"]')).toHaveLength(1);
  });

  test("문제 3개는 정해진 자리에서만 풀리고 마지막에 대국으로 간다", () => {
    openReturning(1);
    runSecondRules();
    for (const [i, problem] of secondProblems.entries()) {
      expect(screen.getByRole("heading", { name: problem.question })).toBeInTheDocument();
      tap(problem.answer === p7(0, 0) ? p7(6, 6) : p7(0, 0));
      expect(marks("answer")).toBe(0);
      expect(screen.queryByRole("button", { name: /다음 문제|대국하러 가기/ })).not.toBeInTheDocument();
      tap(problem.answer);
      click(i === secondProblems.length - 1 ? "대국하러 가기" : "다음 문제");
    }
    expect(screen.getByText(/먼저 3개 따내면 승리/)).toBeInTheDocument();
  });

  test("2번 문제의 힌트 1단계는 두 흑돌을 모두 강조한다", () => {
    openReturning(1);
    runSecondRules();
    tap(secondProblems[0].answer);
    click("다음 문제");
    tap(p7(0, 0));
    expect(marks("highlight")).toBe(2);
  });
});

describe("두 번째 수업 대국", () => {
  function toGame() {
    vi.useFakeTimers();
    openReturning(1);
    runSecondRules();
    solveSecondProblems();
  }

  test("따낸 돌 표시가 0 / 3으로 시작하고 힌트는 돌만 짚는다", () => {
    toGame();
    expect(screen.getByText("내 차례예요 (흑)")).toBeInTheDocument();
    expect(screen.getByText(/내가 따낸 돌/)).toHaveTextContent("내가 따낸 돌 0 / 3");
    expect(screen.getByText(/백이 따낸 돌/)).toHaveTextContent("백이 따낸 돌 0 / 3");
    tap(p9(4, 4));
    act(() => vi.advanceTimersByTime(1000));
    click("힌트");
    expect(marks("highlight")).toBe(1);
    expect(marks("answer")).toBe(0);
  });

  test("3개째를 따내면 이기고, 수업 마치기로 진행이 남는다", () => {
    forced.state = {
      ...startGame(),
      rules: { ...startGame().rules, target: 3 },
      captured: { user: 2, ai: 0 },
      board: createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4], [8, 8]] }),
    };
    toGame();
    expect(screen.getByText(/내가 따낸 돌/)).toHaveTextContent("내가 따낸 돌 2 / 3");
    tap(p9(4, 5));
    expect(screen.getByText(/내가 따낸 돌/)).toHaveTextContent("내가 따낸 돌 3 / 3");
    expect(readProgress()).toBe(1);
    click("수업 마치기");
    expect(readProgress()).toBe(2);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("단수와 살리기를 배웠어요!");
    expect(screen.getByText("두 번째 수업까지 마쳤어요. 이제 10개 수업 중 2개를 끝냈어요.")).toBeInTheDocument();
    expect(screen.getByText("다음 수업: 둘 수 없는 자리와 따내면서 두기")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "세 번째 수업 바로 시작" })).toBeInTheDocument();
    click("다음에 할게요");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("오늘은 세 번째 수업이에요.");
  });

  test("세 번째 수업 바로 시작은 복습 없이 규칙 1단계로 간다", () => {
    forced.state = {
      ...startGame(),
      rules: { ...startGame().rules, target: 3 },
      captured: { user: 2, ai: 0 },
      board: createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4], [8, 8]] }),
    };
    toGame();
    tap(p9(4, 5));
    click("수업 마치기");
    click("세 번째 수업 바로 시작");
    expect(screen.getByRole("heading", { name: "숨구멍이 없는 자리에는 둘 수 없어요" })).toBeInTheDocument();
    expect(screen.queryByText(/^지난 수업:/)).not.toBeInTheDocument();
  });

  test("지면 다시 두기로 빈 판과 0 / 3에서 새로 시작한다", () => {
    forced.state = {
      ...startGame(),
      rules: { ...startGame().rules, target: 3 },
      captured: { user: 0, ai: 2 },
      board: createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] }),
    };
    toGame();
    tap(p9(0, 0));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("흑돌 3개가 따내졌어요.")).toBeInTheDocument();
    expect(readProgress()).toBe(1);
    click("같은 난이도로 다시 두기");
    expect(screen.getByText("내 차례예요 (흑)")).toBeInTheDocument();
    expect(screen.getByText(/백이 따낸 돌/)).toHaveTextContent("백이 따낸 돌 0 / 3");
    expect(board().querySelectorAll("[data-stone]")).toHaveLength(0);
  });

  test("대국 도중에 다시 열면 첫 수업까지 마친 사용자의 시작 화면이 나온다", () => {
    toGame();
    tap(p9(4, 4));
    expect(readProgress()).toBe(1);
    document.body.innerHTML = "";
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("오늘은 두 번째 수업이에요.");
  });
});

describe("첫 수업 완료 화면", () => {
  function finishFirstLesson() {
    vi.useFakeTimers();
    render(<Home />);
    click("수업 시작하기");
    tap(24);
    click("다음");
    click("다음");
    click("다음");
    click("다음");
    tap(firstProblems[0].answer);
    click("문제 풀러 가기");
    for (const p of firstProblems) {
      tap(p.answer);
      click(/다음 문제|대국하러 가기/);
    }
    // 흑 하나로 따낼 수 있게 정해 둔 판에서 한 수로 이긴다.
    return () => undefined;
  }

  test("첫 대국에서 이기면 완료 화면에서 두 번째 수업으로 바로 가거나 미룰 수 있다", () => {
    forced.state = {
      ...startGame(),
      board: createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4]] }),
    };
    finishFirstLesson();
    expect(readProgress()).toBe(0);
    tap(p9(4, 5));
    click("수업 마치기");
    expect(readProgress()).toBe(1);
    expect(screen.getByText("다음 수업: 단수와 살리기")).toBeInTheDocument();

    click("다음에 할게요");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("오늘은 두 번째 수업이에요.");
  });

  test("두 번째 수업 바로 시작은 복습 없이 규칙 1단계로 간다", () => {
    forced.state = {
      ...startGame(),
      board: createBoard(9, { black: [[4, 3], [3, 4], [5, 4]], white: [[4, 4]] }),
    };
    finishFirstLesson();
    tap(p9(4, 5));
    click("수업 마치기");
    click("두 번째 수업 바로 시작");
    expect(screen.getByRole("heading", { name: /숨구멍이 하나 남으면/ })).toBeInTheDocument();
  });
});
