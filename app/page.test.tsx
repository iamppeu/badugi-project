import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import Home from "@/app/page";
import { problems } from "@/lib/lesson/first-lesson";

const board = () => screen.getByRole("img", { name: /바둑판/ }).parentElement!;
const tap = (point: number) =>
  fireEvent.click(board().querySelector(`button[data-point="${point}"]`)!);
const next = () => screen.getByRole("button", { name: /다음|문제 풀러 가기|대국하러 가기/ });
const marks = (kind: string) => board().querySelectorAll(`[data-mark="${kind}"]`).length;

afterEach(() => vi.useRealTimers());
beforeEach(() => localStorage.clear());

function startLesson() {
  vi.useFakeTimers();
  window.scrollTo = vi.fn();
  render(<Home />);
  fireEvent.click(screen.getByRole("button", { name: "수업 시작하기" }));
}

function finishLesson() {
  tap(24);
  fireEvent.click(next());
  fireEvent.click(next());
  fireEvent.click(next());
  fireEvent.click(next());
  tap(problems[0].answer); // step 5 uses the same position as problem 1
  fireEvent.click(next());
}

describe("첫 수업 흐름", () => {
  test("시작 화면은 첫 수업 구성과 시작 버튼을 보여 준다", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("바둑을 처음 배우시나요?");
    expect(screen.getByText("약 10분")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "수업 시작하기" })).toBeInTheDocument();
  });

  test("규칙 1단계는 한 수를 두어야, 5단계는 따내야 다음으로 넘어간다", () => {
    startLesson();
    expect(next()).toBeDisabled();
    tap(24);
    expect(next()).toBeEnabled();
    expect(screen.getByText(/번갈아 둬요\./)).toBeInTheDocument();

    fireEvent.click(next());
    expect(marks("liberty")).toBe(4);
    fireEvent.click(next());
    expect(marks("liberty")).toBe(6);
    fireEvent.click(next());
    expect(marks("liberty")).toBe(1);
    fireEvent.click(next());

    expect(next()).toBeDisabled();
    tap(0);
    expect(screen.getByText("초록 점이 있는 자리를 눌러 보세요.")).toBeInTheDocument();
    expect(next()).toBeDisabled();
    tap(problems[0].answer);
    expect(board().querySelectorAll('[data-stone="white"]')).toHaveLength(0);
    expect(next()).toBeEnabled();
  });

  test("문제에서 세 번 틀려도 힌트를 따라 정답을 놓고 대국까지 간다", () => {
    startLesson();
    finishLesson();
    expect(screen.getByRole("heading", { name: "백돌을 따내려면 어디에 둘까요?" })).toBeInTheDocument();

    tap(0);
    expect(screen.getByText(/아쉬워요\. 힌트:/)).toBeInTheDocument();
    expect(marks("highlight")).toBeGreaterThan(0);
    expect(marks("answer")).toBe(0);
    tap(0 + 1);
    expect(marks("area")).toBeGreaterThan(0);
    tap(0 + 2);
    expect(marks("answer")).toBe(1);
    expect(screen.queryByRole("button", { name: "다음 문제" })).not.toBeInTheDocument();

    tap(problems[0].answer);
    expect(screen.getByText("정답이에요! 백돌을 따냈어요.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));

    tap(problems[1].answer);
    expect(screen.getByText("정답이에요! 한 번에 맞혔어요.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    tap(problems[2].answer);
    fireEvent.click(screen.getByRole("button", { name: "대국하러 가기" }));

    expect(screen.getByText(/9줄 판 따내기 대국/)).toBeInTheDocument();
    expect(screen.getByText("내 차례예요 (흑)")).toBeInTheDocument();
  });

  test("대국에서 힌트는 돌만 짚고, 두면 AI가 이어서 둔다", () => {
    startLesson();
    finishLesson();
    for (const p of problems) {
      tap(p.answer);
      fireEvent.click(screen.getByRole("button", { name: /다음 문제|대국하러 가기/ }));
    }

    fireEvent.click(screen.getByRole("button", { name: "힌트" }));
    expect(screen.getByText("힌트: 먼저 판 가운데쯤 아무 곳에나 한 수 두어 보세요.")).toBeInTheDocument();

    tap(40);
    expect(screen.getByText("백(AI)이 생각 중…")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("내 차례예요 (흑)")).toBeInTheDocument();
    expect(board().querySelectorAll('[data-stone="white"]')).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "힌트" }));
    expect(within(board()).queryAllByRole("button").length).toBe(81);
    expect(marks("highlight")).toBe(1);
    expect(marks("answer")).toBe(0);
  });
});
