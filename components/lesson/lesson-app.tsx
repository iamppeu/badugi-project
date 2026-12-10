"use client";

import { useState, useSyncExternalStore } from "react";

import {
  DoneScreen,
  GameScreen,
  HomeScreen,
  LessonScreen,
  ProblemsScreen,
} from "@/components/lesson/lesson-screens";
import {
  ComingScreen,
  ReturnScreen,
  SecondDoneScreen,
  SecondLessonScreen,
} from "@/components/lesson/second-lesson-screens";
import { ThirdDoneScreen, ThirdLessonScreen } from "@/components/lesson/third-lesson-screens";
import { PROBLEM_SET_LABELS, problemSetOf, type Difficulty } from "@/lib/difficulty";
import { problemsAt } from "@/lib/lesson/first-lesson";
import { reviewProblems, reviewSummary, secondProblemsAt } from "@/lib/lesson/second-lesson";
import { thirdProblemsAt } from "@/lib/lesson/third-lesson";
import { readDifficulty, readProgress, saveDifficulty, saveProgress, subscribeProgress } from "@/lib/progress";

type Screen =
  | "home"
  | "lesson"
  | "problems"
  | "game"
  | "done"
  | "review"
  | "l2-lesson"
  | "l2-problems"
  | "l2-game"
  | "l2-done"
  | "l3-lesson"
  | "l3-problems"
  | "l3-game"
  | "l3-done"
  | "coming";

const REVIEW_LABELS = {
  1: "복습 · 돌 따내기",
  2: "복습 · 단수와 살리기",
  3: "복습 · 둘 수 없는 자리",
} as const;

/** 서버에서 그릴 때는 진행을 알 수 없으므로 null이다. */
function useProgress() {
  return useSyncExternalStore(subscribeProgress, readProgress, () => null);
}

function useDifficulty() {
  return useSyncExternalStore(subscribeProgress, readDifficulty, () => 3 as Difficulty);
}

/**
 * 수업 흐름. 마친 수업은 브라우저에 기억하고(수업 도중 위치는 기억하지 않는다),
 * 시작 화면은 그에 따라 첫 수업 / 두 번째 수업(복습 후) / 복습만으로 달라진다.
 */
export function LessonApp() {
  const progress = useProgress();
  const difficulty = useDifficulty();
  const [screen, setScreen] = useState<Screen>("home");
  /** 지금 하는 수업의 난이도. 수업을 시작할 때 고른 값으로 정해지고, 수업 도중에는 바뀌지 않는다. */
  const [level, setLevel] = useState<Difficulty>(difficulty);

  function go(next: Screen) {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }

  /** 난이도를 고를 수 있는 화면에서 수업으로 들어간다. 그때 기억된 난이도가 이 수업의 난이도가 된다. */
  function begin(next: Screen) {
    setLevel(difficulty);
    go(next);
  }

  /** 졌을 때 한 단계 낮춰 다시 둔다. 기억된 난이도와 이 수업의 난이도가 함께 낮아진다. */
  function lowerDifficulty(next: Difficulty) {
    setLevel(next);
    saveDifficulty(next);
  }

  if (progress === null) return null;

  switch (screen) {
    case "home":
      if (progress === 0) {
        return <HomeScreen difficulty={difficulty} onDifficultyChange={saveDifficulty} onStart={() => begin("lesson")} />;
      }
      return (
        <ReturnScreen
          completed={progress}
          difficulty={difficulty}
          onDifficultyChange={saveDifficulty}
          onStart={() => begin("review")}
        />
      );
    case "lesson":
      return <LessonScreen onFinish={() => go("problems")} />;
    case "problems":
      return (
        <ProblemsScreen
          problems={problemsAt(level)}
          label={`문제 풀기 · ${PROBLEM_SET_LABELS[problemSetOf(level)]}`}
          onFinish={() => go("game")}
        />
      );
    case "game":
      return (
        <GameScreen
          difficulty={level}
          onLowerDifficulty={lowerDifficulty}
          onFinish={() => {
            saveProgress(1);
            go("done");
          }}
        />
      );
    case "done":
      return (
        <DoneScreen
          difficulty={difficulty}
          onDifficultyChange={saveDifficulty}
          onStartSecond={() => begin("l2-lesson")}
          onLater={() => go("home")}
        />
      );
    case "review": {
      // 마친 수업의 마지막 수업을 복습한다.
      const completed = progress === 0 ? 1 : progress;
      return (
        <ProblemsScreen
          key={completed}
          problems={reviewProblems(completed, level)}
          label={REVIEW_LABELS[completed]}
          summary={reviewSummary[completed]}
          lastLabel={completed === 3 ? "복습 마치기" : completed === 1 ? "두 번째 수업 시작하기" : "세 번째 수업 시작하기"}
          onFinish={() => go(completed === 1 ? "l2-lesson" : completed === 2 ? "l3-lesson" : "coming")}
        />
      );
    }
    case "l2-lesson":
      return <SecondLessonScreen onFinish={() => go("l2-problems")} />;
    case "l2-problems":
      return (
        <ProblemsScreen
          problems={secondProblemsAt(level)}
          label={`문제 풀기 · 단수와 살리기 · ${PROBLEM_SET_LABELS[problemSetOf(level)]}`}
          onFinish={() => go("l2-game")}
        />
      );
    case "l2-game":
      return (
        <GameScreen
          lesson={2}
          difficulty={level}
          onLowerDifficulty={lowerDifficulty}
          onFinish={() => {
            saveProgress(2);
            go("l2-done");
          }}
        />
      );
    case "l2-done":
      return (
        <SecondDoneScreen
          difficulty={difficulty}
          onDifficultyChange={saveDifficulty}
          onStartThird={() => begin("l3-lesson")}
          onLater={() => go("home")}
        />
      );
    case "l3-lesson":
      return <ThirdLessonScreen onFinish={() => go("l3-problems")} />;
    case "l3-problems":
      return (
        <ProblemsScreen
          problems={thirdProblemsAt(level)}
          label={`문제 풀기 · 둘 수 없는 자리 · ${PROBLEM_SET_LABELS[problemSetOf(level)]}`}
          onFinish={() => go("l3-game")}
        />
      );
    case "l3-game":
      return (
        <GameScreen
          lesson={3}
          difficulty={level}
          onLowerDifficulty={lowerDifficulty}
          onFinish={() => {
            saveProgress(3);
            go("l3-done");
          }}
        />
      );
    case "l3-done":
      return <ThirdDoneScreen onHome={() => go("home")} />;
    case "coming":
      return <ComingScreen onHome={() => go("home")} />;
  }
}
