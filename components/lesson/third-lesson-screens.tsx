"use client";

import { useEffect, useState } from "react";

import { GoBoard } from "@/components/go/go-board";
import { Feedback, type FeedbackTone } from "@/components/lesson/feedback";
import { StepHeader } from "@/components/lesson/lesson-screens";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Board, Point } from "@/lib/go/rules";
import {
  WATCH_BLOCKED_MESSAGE,
  WATCH_REPLY_MESSAGE,
  tapStep,
  thirdSteps,
  watchReply,
  type Ghost,
} from "@/lib/lesson/third-lesson";

const WATCH_DELAY_MS = 900;

export function ThirdLessonScreen({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const step = thirdSteps[index];
  const [board, setBoard] = useState<Board>(step.board);
  const [area, setArea] = useState<Point[]>(step.area);
  const [ghosts, setGhosts] = useState<Ghost[]>(step.ghosts);
  const [cross, setCross] = useState<Point | null>(step.cross);
  const [lastMove, setLastMove] = useState<Point | null>(null);
  const [done, setDone] = useState(false);
  /** 4단계에서 백이 두려는 모습을 보여 주는 동안 true. */
  const [watching, setWatching] = useState(false);
  const [message, setMessage] = useState<{ tone: FeedbackTone; text: string } | null>(null);
  const isLast = index === thirdSteps.length - 1;

  useEffect(() => {
    if (!watching) return;
    const timer = setTimeout(() => {
      const reply = watchReply(thirdSteps[index]);
      setBoard(reply.board);
      setLastMove(reply.lastMove);
      setGhosts([]);
      setCross(null);
      setArea([]);
      setWatching(false);
      setDone(true);
      setMessage({ tone: "good", text: WATCH_REPLY_MESSAGE });
    }, WATCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [watching, index]);

  function goTo(next: number) {
    const target = thirdSteps[next];
    setIndex(next);
    setBoard(target.board);
    setArea(target.area);
    setGhosts(target.ghosts);
    setCross(target.cross);
    setLastMove(null);
    setDone(false);
    setWatching(false);
    setMessage(null);
  }

  function watch() {
    setGhosts([{ point: step.area[0], color: "white" }]);
    setCross(step.area[0]);
    setWatching(true);
    setMessage({ tone: "info", text: WATCH_BLOCKED_MESSAGE });
  }

  function handlePlay(point: Point) {
    if (done) return;
    const result = tapStep(step, board, point);
    if (result.kind === "ignored") return;
    if (result.kind === "hint") return setMessage({ tone: "hint", text: result.text });
    if (result.kind === "blocked") {
      setCross(result.cross);
      if (result.done) setDone(true);
      return setMessage({ tone: "warn", text: result.text });
    }
    setBoard(result.board);
    setLastMove(result.lastMove);
    setArea([]);
    setCross(null);
    setDone(true);
    setMessage({ tone: "good", text: result.text });
  }

  const ready = step.task === null || done;

  return (
    <div className="flex flex-col gap-4">
      <StepHeader label="규칙 배우기 · 둘 수 없는 자리" current={index + 1} total={thirdSteps.length} />
      <h2 className="text-lg font-semibold">{step.title}</h2>
      <p className="text-[15px] leading-relaxed">{step.text}</p>
      <GoBoard
        board={board}
        area={area}
        ghosts={ghosts}
        wrongAt={cross}
        lastMove={lastMove}
        onPlay={step.task === "try" || step.task === "place" ? handlePlay : undefined}
      />
      <Feedback tone={message?.tone ?? "info"} text={message?.text ?? null} />
      <div className="sticky bottom-0 flex gap-2 bg-background/95 py-3">
        <Button variant="outline" size="lg" disabled={index === 0 || watching} onClick={() => goTo(index - 1)}>
          이전
        </Button>
        {step.task === "watch" && !done && (
          <Button variant="outline" size="lg" disabled={watching} onClick={watch}>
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

export function ThirdDoneScreen({ onHome }: { onHome: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">세 번째 수업 완료</p>
      <h1 className="text-2xl leading-snug font-bold">둘 수 없는 자리와 따내면서 두기를 배웠어요!</h1>
      <Card size="sm">
        <CardContent>
          <ol className="list-decimal pl-5 text-[15px] leading-8">
            <li>놓자마자 숨구멍이 없는 자리에는 둘 수 없어요.</li>
            <li>그래도 상대 돌을 따내는 자리라면 둘 수 있어요.</li>
            <li>AI와 대국해서 먼저 돌 3개를 따냈어요.</li>
          </ol>
        </CardContent>
      </Card>
      <Feedback tone="good" text="세 번째 수업까지 마쳤어요. 이제 10개 수업 중 3개를 끝냈어요." />
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
            다음 수업: 축과 장문
            <Badge variant="secondary">준비 중</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            네 번째 수업은 아직 준비 중이에요. 다음에 열면 이번 수업을 복습할 수 있어요.
          </p>
        </CardContent>
      </Card>
      <Button variant="outline" size="lg" className="w-full text-[15px]" onClick={onHome}>
        처음으로
      </Button>
    </div>
  );
}
