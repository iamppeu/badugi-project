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
import { problems as firstProblems } from "@/lib/lesson/first-lesson";
import { reviewProblems, reviewSummary, secondProblems } from "@/lib/lesson/second-lesson";
import { readProgress, saveProgress, subscribeProgress } from "@/lib/progress";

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
  | "coming";

/** 서버에서 그릴 때는 진행을 알 수 없으므로 null이다. */
function useProgress() {
  return useSyncExternalStore(subscribeProgress, readProgress, () => null);
}

/**
 * 수업 흐름. 마친 수업은 브라우저에 기억하고(수업 도중 위치는 기억하지 않는다),
 * 시작 화면은 그에 따라 첫 수업 / 두 번째 수업(복습 후) / 복습만으로 달라진다.
 */
export function LessonApp() {
  const progress = useProgress();
  const [screen, setScreen] = useState<Screen>("home");

  function go(next: Screen) {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }

  if (progress === null) return null;

  switch (screen) {
    case "home":
      if (progress === 0) return <HomeScreen onStart={() => go("lesson")} />;
      return <ReturnScreen completed={progress} onStart={() => go("review")} />;
    case "lesson":
      return <LessonScreen onFinish={() => go("problems")} />;
    case "problems":
      return <ProblemsScreen problems={firstProblems} onFinish={() => go("game")} />;
    case "game":
      return (
        <GameScreen
          onFinish={() => {
            saveProgress(1);
            go("done");
          }}
        />
      );
    case "done":
      return <DoneScreen onStartSecond={() => go("l2-lesson")} onLater={() => go("home")} />;
    case "review": {
      // 마친 수업이 하나면 첫 수업을, 둘이면 두 번째 수업을 복습한다.
      const completed = progress === 2 ? 2 : 1;
      return (
        <ProblemsScreen
          key={completed}
          problems={reviewProblems(completed)}
          label={completed === 1 ? "복습 · 돌 따내기" : "복습 · 단수와 살리기"}
          summary={reviewSummary[completed]}
          lastLabel={completed === 1 ? "두 번째 수업 시작하기" : "복습 마치기"}
          onFinish={() => go(completed === 1 ? "l2-lesson" : "coming")}
        />
      );
    }
    case "l2-lesson":
      return <SecondLessonScreen onFinish={() => go("l2-problems")} />;
    case "l2-problems":
      return (
        <ProblemsScreen
          problems={secondProblems}
          label="문제 풀기 · 단수와 살리기"
          onFinish={() => go("l2-game")}
        />
      );
    case "l2-game":
      return (
        <GameScreen
          lesson={2}
          onFinish={() => {
            saveProgress(2);
            go("l2-done");
          }}
        />
      );
    case "l2-done":
      return <SecondDoneScreen onHome={() => go("home")} />;
    case "coming":
      return <ComingScreen onHome={() => go("home")} />;
  }
}
