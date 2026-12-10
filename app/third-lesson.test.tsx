import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import Home from "@/app/page";
import { startGame, THIRD_RULES, type GameState } from "@/lib/go/game";
import { createBoard, pointAt } from "@/lib/go/rules";
import { secondProblems } from "@/lib/lesson/second-lesson";
import { thirdProblems, thirdSteps } from "@/lib/lesson/third-lesson";
import { readProgress, saveProgress } from "@/lib/progress";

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
const stones = (color: string) => board().querySelectorAll(`[data-stone="${color}"]`).length;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const nextButton = () => screen.getByRole("button", { name: /^다음$|문제 풀러 가기/ });
const p9 = (x: number, y: number) => pointAt(9, x, y);
const C = pointAt(7, 0, 0);

beforeEach(() => {
  localStorage.clear();
  forced.state = null;
  window.scrollTo = vi.fn();
});
afterEach(() => vi.useRealTimers());

function toThirdRules() {
  saveProgress(2);
  render(<Home />);
  click("복습하고 시작하기");
  tap(secondProblems[1].answer);
  click("다음 문제");
  tap(secondProblems[2].answer);
  click("세 번째 수업 시작하기");
}

function runThirdRules() {
  toThirdRules();
  tap(C);
  click("다음");
  click("다음");
  tap(C);
  click("다음");
  click("백의 다음 수 보기");
  act(() => vi.advanceTimersByTime(1000));
  click("다음");
  tap(C);
  click("문제 풀러 가기");
}

describe("세 번째 수업 규칙", () => {
  test("1단계: 귀퉁이를 눌러도 돌이 놓이지 않고 안내가 나오며, 누르기 전에는 다음으로 갈 수 없다", () => {
    toThirdRules();
    expect(screen.getByRole("heading", { name: "숨구멍이 없는 자리에는 둘 수 없어요" })).toBeInTheDocument();
    expect(nextButton()).toBeDisabled();
    tap(40 % 49);
    expect(screen.getByText("노랗게 표시한 귀퉁이 자리를 눌러 보세요.")).toBeInTheDocument();
    expect(nextButton()).toBeDisabled();
    const before = stones("black") + stones("white");
    tap(C);
    expect(stones("black") + stones("white")).toBe(before);
    expect(marks("wrong")).toBe(1);
    expect(screen.getByText(/여기는 둘 수 없는 자리예요/)).toBeInTheDocument();
    expect(nextButton()).toBeEnabled();
  });

  test("3단계는 놓기 전에 다음으로 갈 수 없고, 놓으면 백돌 2개가 사라진다", () => {
    vi.useFakeTimers();
    toThirdRules();
    tap(C);
    click("다음");
    expect(marks("ghost")).toBe(1);
    click("다음");
    expect(nextButton()).toBeDisabled();
    expect(stones("white")).toBe(2);
    tap(C);
    expect(stones("white")).toBe(0);
    expect(board().querySelector(`[data-stone="black"]`)).not.toBeNull();
    expect(screen.getByText(/따내면서 두기"라고 해요/)).toBeInTheDocument();
    expect(nextButton()).toBeEnabled();
  });

  test("4단계는 보기 전에 다음으로 갈 수 없고, 백은 귀퉁이가 아닌 곳에 둔다", () => {
    vi.useFakeTimers();
    toThirdRules();
    tap(C);
    click("다음");
    click("다음");
    tap(C);
    click("다음");
    expect(nextButton()).toBeDisabled();
    click("백의 다음 수 보기");
    expect(screen.getByText(/둘 수 없어요…/)).toBeInTheDocument();
    expect(nextButton()).toBeDisabled();
    act(() => vi.advanceTimersByTime(1000));
    expect(stones("white")).toBe(2);
    expect(stones("black")).toBe(2);
    expect(screen.queryByRole("button", { name: "백의 다음 수 보기" })).not.toBeInTheDocument();
    expect(nextButton()).toBeEnabled();
  });

  test("5단계는 둘 수 없는 귀퉁이를 누르면 이유가 나오고, 따낼 수 있는 귀퉁이에 놓아야 열린다", () => {
    vi.useFakeTimers();
    toThirdRules();
    tap(C);
    click("다음");
    click("다음");
    tap(C);
    click("다음");
    click("백의 다음 수 보기");
    act(() => vi.advanceTimersByTime(1000));
    click("다음");
    const [good, bad] = thirdSteps[4].targets;
    expect(marks("wrong")).toBe(0);
    tap(bad);
    expect(marks("wrong")).toBe(1);
    expect(screen.getByText(/다른 숨구멍이 있어서 따낼 수 없거든요/)).toBeInTheDocument();
    expect(nextButton()).toBeDisabled();
    tap(good);
    expect(nextButton()).toBeEnabled();
    click("문제 풀러 가기");
    expect(screen.getByText(/문제 풀기 · 둘 수 없는 자리 · 보통 문제/)).toBeInTheDocument();
  });
});

function solveThirdProblems() {
  thirdProblems.forEach((problem, i) => {
    tap(problem.answer);
    click(i === thirdProblems.length - 1 ? "대국하러 가기" : "다음 문제");
  });
}

/** 규칙과 문제를 마치고 3강 대국 화면까지 간다. */
function toGame() {
  vi.useFakeTimers();
  runThirdRules();
  solveThirdProblems();
}

describe("세 번째 수업 문제", () => {
  test("둘 수 없는 자리를 누르면 틀린 횟수가 늘고 힌트 앞에 안내가 붙는다", () => {
    vi.useFakeTimers();
    runThirdRules();
    tap(thirdProblems[0].answer);
    click("다음 문제");
    const decoy = pointAt(7, 6, 6);
    tap(decoy);
    expect(screen.getByText(/^그 자리는 둘 수 없는 자리예요\. 아쉬워요\. 힌트:/)).toBeInTheDocument();
    expect(marks("wrong")).toBe(1);
    expect(marks("highlight")).toBe(4);
    expect(marks("answer")).toBe(0);
    tap(decoy);
    expect(marks("area")).toBeGreaterThan(0);
    tap(decoy);
    expect(marks("answer")).toBe(1);
  });
});

describe("세 번째 수업 대국", () => {
  const encircledBoard = () =>
    createBoard(9, { white: [[1, 0], [0, 1], [8, 8]], black: [[2, 0], [1, 1], [0, 2]] });

  test("둘 수 없는 자리를 누르면 놓이지 않고 차례가 그대로이며 안내와 표시가 나온다", () => {
    forced.state = {
      ...startGame(THIRD_RULES),
      board: createBoard(9, { white: [[1, 0], [0, 1]], black: [[4, 4]] }),
    };
    toGame();
    tap(p9(0, 0));
    expect(screen.getByText("여기는 둘 수 없는 자리예요. 숨구멍이 없고 따낼 백돌도 없어요.")).toBeInTheDocument();
    expect(marks("wrong")).toBe(1);
    expect(screen.getByText("내 차례예요 (흑)")).toBeInTheDocument();
    expect(stones("black")).toBe(1);
  });

  test("사방이 백돌인 자리에 두어 따내면 따낸 돌이 늘고 따내면서 두기를 칭찬한다", () => {
    forced.state = { ...startGame(THIRD_RULES), board: encircledBoard() };
    toGame();
    tap(p9(0, 0));
    expect(screen.getByText(/따내면서 두기를 썼어요!/)).toBeInTheDocument();
    expect(screen.getByText(/내가 따낸 돌/)).toHaveTextContent("내가 따낸 돌 2 / 3");
  });

  test("대국에서 힌트는 따내면서 두기 안내를 덧붙이고 자리는 알려 주지 않는다", () => {
    forced.state = {
      ...startGame(THIRD_RULES),
      board: createBoard(9, { white: [[1, 0], [0, 1]], black: [[2, 0], [1, 1], [0, 2]] }),
    };
    toGame();
    click("힌트");
    expect(screen.getByText(/마지막 숨구멍이 둘러싸인 자리여도 따낼 수 있다면 둘 수 있어요/)).toBeInTheDocument();
    expect(marks("highlight")).toBe(1);
    expect(marks("answer")).toBe(0);
  });

  test("이기면 진행이 3으로 남고, 다시 열면 3강 복습 후 네 번째 수업 준비 중 화면이 나온다", () => {
    forced.state = {
      ...startGame(THIRD_RULES),
      captured: { user: 1, ai: 0 },
      board: encircledBoard(),
    };
    toGame();
    expect(readProgress()).toBe(2);
    tap(p9(0, 0));
    expect(readProgress()).toBe(2);
    click("수업 마치기");
    expect(readProgress()).toBe(3);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("둘 수 없는 자리와 따내면서 두기를 배웠어요!");
    expect(screen.getByText("세 번째 수업까지 마쳤어요. 이제 10개 수업 중 3개를 끝냈어요.")).toBeInTheDocument();
    expect(screen.getByText("다음 수업: 축과 장문")).toBeInTheDocument();

    click("처음으로");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("지난 수업을 복습해 봐요.");
    click("복습하기");
    expect(screen.getByText(/지난 수업: 숨구멍이 없는 자리에는 둘 수 없지만/)).toBeInTheDocument();
    tap(thirdProblems[1].answer);
    click("다음 문제");
    tap(thirdProblems[2].answer);
    click("복습 마치기");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("복습을 마쳤어요!");
    expect(screen.getByText("네 번째 수업: 축과 장문")).toBeInTheDocument();
  });

  test("3강 도중에 다시 열면 두 수업까지 마친 사용자의 시작 화면이 나온다", () => {
    toGame();
    tap(p9(4, 4));
    expect(readProgress()).toBe(2);
    document.body.innerHTML = "";
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("오늘은 세 번째 수업이에요.");
  });

  test("지면 같은 난이도로 다시 두거나 한 단계 낮춰 다시 둘 수 있다", () => {
    forced.state = {
      ...startGame(THIRD_RULES),
      captured: { user: 0, ai: 2 },
      board: createBoard(9, { white: [[4, 3], [3, 4], [5, 4]], black: [[4, 4]] }),
    };
    toGame();
    tap(p9(0, 0));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("흑돌 3개가 따내졌어요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "같은 난이도로 다시 두기" })).toBeInTheDocument();
    click(/난이도 낮춰서 다시 두기 \(3 → 2\)/);
    expect(screen.getByText("난이도 2")).toBeInTheDocument();
    expect(screen.getByText(/백이 따낸 돌/)).toHaveTextContent("백이 따낸 돌 0 / 3");
  });
});
