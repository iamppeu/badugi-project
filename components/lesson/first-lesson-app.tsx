"use client";

import { useState } from "react";

import { DoneScreen, GameScreen, HomeScreen, LessonScreen, ProblemsScreen } from "@/components/lesson/lesson-screens";

type Screen = "home" | "lesson" | "problems" | "game" | "done";

/** 첫 수업: 시작 → 규칙 배우기 → 문제 풀기 → 대국 → 수업 완료. 진행은 저장하지 않는다. */
export function FirstLessonApp() {
  const [screen, setScreen] = useState<Screen>("home");

  function go(next: Screen) {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }

  switch (screen) {
    case "home":
      return <HomeScreen onStart={() => go("lesson")} />;
    case "lesson":
      return <LessonScreen onFinish={() => go("problems")} />;
    case "problems":
      return <ProblemsScreen onFinish={() => go("game")} />;
    case "game":
      return <GameScreen onFinish={() => go("done")} />;
    case "done":
      return <DoneScreen onHome={() => go("home")} />;
  }
}
