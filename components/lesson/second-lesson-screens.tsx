"use client";

import { useState } from "react";

import { GoBoard } from "@/components/go/go-board";
import { DifficultyPicker } from "@/components/lesson/difficulty-picker";
import { Feedback, type FeedbackTone } from "@/components/lesson/feedback";
import { StepHeader } from "@/components/lesson/lesson-screens";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Difficulty } from "@/lib/difficulty";
import type { Board, Point } from "@/lib/go/rules";
import {
  WRONG_TARGET_MESSAGE,
  placeStone,
  secondSteps,
  watchReply,
} from "@/lib/lesson/second-lesson";

/** 다시 연 사용자의 시작 화면. completed는 마친 수업 수(1, 2, 3)다. */
export function ReturnScreen({
  completed,
  difficulty,
  onDifficultyChange,
  onStart,
}: {
  completed: 1 | 2 | 3;
  difficulty: Difficulty;
  onDifficultyChange: (level: Difficulty) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">바둑 첫걸음</p>
      {completed === 3 ? (
        <>
          <h1 className="text-2xl leading-snug font-bold">
            다시 오셨네요!
            <br />
            지난 수업을 복습해 봐요.
          </h1>
          <Card size="sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
                복습: 둘 수 없는 자리와 따내면서 두기
                <Badge variant="secondary">2문제</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">네 번째 수업은 준비 중이에요.</p>
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          <h1 className="text-2xl leading-snug font-bold">
            다시 오셨네요!
            <br />
            오늘은 {completed === 1 ? "두" : "세"} 번째 수업이에요.
          </h1>
          <Card size="sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
                {completed === 1 ? "두 번째 수업: 단수와 살리기" : "세 번째 수업: 둘 수 없는 자리와 따내면서 두기"}
                <Badge variant="secondary">{completed + 1} / 10</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ol className="list-decimal pl-5 text-[15px] leading-8">
                <li>지난 수업 복습 · 2문제</li>
                <li>규칙 배우기 · 5단계</li>
                <li>문제 풀기 · 3문제</li>
                <li>AI와 9줄 판 대국 · 먼저 3개 따내면 승리</li>
              </ol>
              <DifficultyPicker value={difficulty} onChange={onDifficultyChange} />
            </CardContent>
          </Card>
        </>
      )}
      <Button size="lg" className="w-full text-[15px]" onClick={onStart}>
        {completed === 3 ? "복습하기" : "복습하고 시작하기"}
      </Button>
    </div>
  );
}

export function SecondLessonScreen({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const step = secondSteps[index];
  const [board, setBoard] = useState<Board>(step.board);
  const [liberties, setLiberties] = useState<Point[]>(step.liberties);
  const [lastMove, setLastMove] = useState<Point | null>(null);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<{ tone: FeedbackTone; text: string } | null>(null);
  const isLast = index === secondSteps.length - 1;

  function goTo(next: number) {
    setIndex(next);
    setBoard(secondSteps[next].board);
    setLiberties(secondSteps[next].liberties);
    setLastMove(null);
    setDone(false);
    setMessage(null);
  }

  function watch() {
    const reply = watchReply(step);
    setBoard(reply.board);
    setLiberties(reply.liberties);
    setLastMove(reply.lastMove);
    setDone(true);
    setMessage({ tone: "warn", text: reply.message });
  }

  function handlePlay(point: Point) {
    if (done || board.cells[point] !== null) return;
    const result = placeStone(step, board, point);
    if (!result) {
      setMessage({ tone: "hint", text: WRONG_TARGET_MESSAGE });
      return;
    }
    setBoard(result.board);
    setLiberties(result.liberties);
    setLastMove(result.lastMove);
    setDone(true);
    setMessage({ tone: "good", text: result.message });
  }

  const ready = step.task === null || done;

  return (
    <div className="flex flex-col gap-4">
      <StepHeader label="규칙 배우기 · 단수와 살리기" current={index + 1} total={secondSteps.length} />
      <h2 className="text-lg font-semibold">{step.title}</h2>
      <p className="text-[15px] leading-relaxed">{step.text}</p>
      <GoBoard
        board={board}
        liberties={liberties}
        lastMove={lastMove}
        onPlay={step.task === "place" ? handlePlay : undefined}
      />
      <Feedback tone={message?.tone ?? "info"} text={message?.text ?? null} />
      <div className="sticky bottom-0 flex gap-2 bg-background/95 py-3">
        <Button variant="outline" size="lg" disabled={index === 0} onClick={() => goTo(index - 1)}>
          이전
        </Button>
        {step.task === "watch" && !done && (
          <Button variant="outline" size="lg" onClick={watch}>
            백의 다음 수 보기
          </Button>
        )}
        <Button size="lg" className="flex-1" disabled={!ready} onClick={() => (isLast ? onFinish() : goTo(index + 1))}>
          {isLast ? "문제 풀러 가기" : "다음"}
        </Button>
      </div>
    </div>
  );
}

export function SecondDoneScreen({
  difficulty,
  onDifficultyChange,
  onStartThird,
  onLater,
}: {
  difficulty: Difficulty;
  onDifficultyChange: (level: Difficulty) => void;
  onStartThird: () => void;
  onLater: () => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">두 번째 수업 완료</p>
      <h1 className="text-2xl leading-snug font-bold">단수와 살리기를 배웠어요!</h1>
      <Card size="sm">
        <CardContent>
          <ol className="list-decimal pl-5 text-[15px] leading-8">
            <li>숨구멍이 하나 남은 돌은 단수에 걸린 거예요.</li>
            <li>단수에 걸린 내 돌은 달아나거나 이어서 살려요.</li>
            <li>AI와 대국해서 먼저 돌 3개를 따냈어요.</li>
          </ol>
        </CardContent>
      </Card>
      <Feedback tone="good" text="두 번째 수업까지 마쳤어요. 이제 10개 수업 중 2개를 끝냈어요." />
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
            다음 수업: 둘 수 없는 자리와 따내면서 두기
            <Badge variant="secondary">3 / 10</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">지금 바로 이어 해도 되고, 다음에 열면 복습부터 시작해요.</p>
          <DifficultyPicker value={difficulty} onChange={onDifficultyChange} />
        </CardContent>
      </Card>
      <Button size="lg" className="w-full text-[15px]" onClick={onStartThird}>
        세 번째 수업 바로 시작
      </Button>
      <Button variant="outline" size="lg" className="w-full text-[15px]" onClick={onLater}>
        다음에 할게요
      </Button>
    </div>
  );
}

export function ComingScreen({ onHome }: { onHome: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">복습 완료</p>
      <h1 className="text-2xl leading-snug font-bold">복습을 마쳤어요!</h1>
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
            네 번째 수업: 축과 장문
            <Badge variant="secondary">준비 중</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">다음 수업이 준비되면 여기서 바로 이어서 시작해요.</p>
        </CardContent>
      </Card>
      <Button variant="outline" size="lg" className="w-full text-[15px]" onClick={onHome}>
        처음으로
      </Button>
    </div>
  );
}
