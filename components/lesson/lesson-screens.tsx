"use client";

import { useEffect, useState } from "react";

import { CaptureScore } from "@/components/go/capture-score";
import { GoBoard } from "@/components/go/go-board";
import { DifficultyPicker } from "@/components/lesson/difficulty-picker";
import { Feedback, type FeedbackTone } from "@/components/lesson/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Difficulty } from "@/lib/difficulty";
import {
  FIRST_RULES,
  SECOND_RULES,
  THIRD_RULES,
  gameHint,
  playAiMove,
  playUserMove,
  rulesAt,
  startGame,
  type GameState,
} from "@/lib/go/game";
import { play, type Board, type Point } from "@/lib/go/rules";
import { lessonSteps, whiteReplyTo } from "@/lib/lesson/first-lesson";
import { answerProblem, problemMessage, problemView, startProblem, type Problem } from "@/lib/lesson/problem";

const AI_DELAY_MS = 650;

export function StepHeader({
  label,
  current,
  total,
  completed = current,
}: {
  label: string;
  current: number;
  total: number;
  /** How many items the bar shows as finished; defaults to the current position. */
  completed?: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{label}</span>
        <span>
          {current} / {total}
        </span>
      </div>
      <Progress value={(completed / total) * 100} aria-label={`${label} 진행`} />
    </div>
  );
}

export function HomeScreen({
  difficulty,
  onDifficultyChange,
  onStart,
}: {
  difficulty: Difficulty;
  onDifficultyChange: (level: Difficulty) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">바둑 첫걸음</p>
      <h1 className="text-2xl leading-snug font-bold">
        바둑을 처음 배우시나요?
        <br />
        규칙 하나부터 시작해요.
      </h1>
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
            첫 수업: 돌 따내기
            <Badge variant="secondary">약 10분</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ol className="list-decimal pl-5 text-[15px] leading-8">
            <li>규칙 배우기 · 5단계</li>
            <li>문제 풀기 · 3문제</li>
            <li>AI와 9줄 판 대국 · 먼저 따내면 승리</li>
          </ol>
          <p className="text-sm text-muted-foreground">막히면 언제든 힌트가 나와요.</p>
          <DifficultyPicker value={difficulty} onChange={onDifficultyChange} />
        </CardContent>
      </Card>
      <Button size="lg" className="w-full text-[15px]" onClick={onStart}>
        수업 시작하기
      </Button>
    </div>
  );
}

export function LessonScreen({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const step = lessonSteps[index];
  const [board, setBoard] = useState<Board>(step.board);
  const [lastMove, setLastMove] = useState<Point | null>(null);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<{ tone: FeedbackTone; text: string } | null>(null);
  const isLast = index === lessonSteps.length - 1;

  function goTo(next: number) {
    setIndex(next);
    setBoard(lessonSteps[next].board);
    setLastMove(null);
    setDone(false);
    setMessage(null);
  }

  function handlePlay(point: Point) {
    if (done || board.cells[point] !== null) return;
    if (step.task === "place-any") {
      const placed = play(board, point, "black");
      if (!placed.ok) return;
      const reply = whiteReplyTo(placed.board, point);
      const answered = play(placed.board, reply, "white");
      setBoard(answered.ok ? answered.board : placed.board);
      setLastMove(reply);
      setDone(true);
      setMessage({ tone: "good", text: "백이 이어서 두었어요. 이렇게 한 번씩 번갈아 둬요." });
      return;
    }
    if (step.task === "capture") {
      if (!step.liberties.includes(point)) {
        setMessage({ tone: "hint", text: "초록 점이 있는 자리를 눌러 보세요." });
        return;
      }
      const result = play(board, point, "black");
      if (!result.ok) return;
      setBoard(result.board);
      setLastMove(point);
      setDone(true);
      setMessage({ tone: "good", text: "따냈어요! 백돌이 판에서 사라졌어요. 이제 문제로 연습해 봐요." });
    }
  }

  const ready = step.task === null || done;
  const shownLiberties = step.task === "capture" && done ? [] : step.liberties;

  return (
    <div className="flex flex-col gap-4">
      <StepHeader label="규칙 배우기 · 돌 따내기" current={index + 1} total={lessonSteps.length} />
      <h2 className="text-lg font-semibold">{step.title}</h2>
      <p className="text-[15px] leading-relaxed">{step.text}</p>
      <GoBoard
        board={board}
        liberties={shownLiberties}
        lastMove={lastMove}
        onPlay={step.task ? handlePlay : undefined}
      />
      <Feedback tone={message?.tone ?? "info"} text={message?.text ?? null} />
      <div className="sticky bottom-0 flex gap-2 bg-background/95 py-3">
        <Button variant="outline" size="lg" disabled={index === 0} onClick={() => goTo(index - 1)}>
          이전
        </Button>
        <Button size="lg" className="flex-1" disabled={!ready} onClick={() => (isLast ? onFinish() : goTo(index + 1))}>
          {isLast ? "문제 풀러 가기" : "다음"}
        </Button>
      </div>
    </div>
  );
}

const DEFAULT_QUESTION = "백돌을 따내려면 어디에 둘까요?";

/** 문제 풀기와 복습이 함께 쓴다. 문제 묶음이 바뀌면 호출하는 쪽이 key로 새로 시작한다. */
export function ProblemsScreen({
  problems,
  label = "문제 풀기",
  lastLabel = "대국하러 가기",
  summary,
  onFinish,
}: {
  problems: Problem[];
  label?: string;
  lastLabel?: string;
  /** 맨 위에 보여 줄 한 줄 안내(복습의 지난 수업 요약). */
  summary?: string;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [state, setState] = useState(() => startProblem(problems[0]));
  const isLast = index === problems.length - 1;
  const view = problemView(state);
  const message = problemMessage(state);

  function next() {
    if (isLast) return onFinish();
    setIndex(index + 1);
    setState(startProblem(problems[index + 1]));
  }

  return (
    <div className="flex flex-col gap-4">
      <StepHeader label={label} current={index + 1} total={problems.length} completed={index + (state.solved ? 1 : 0)} />
      <Feedback tone="info" text={summary ?? null} />
      <h2 className="text-lg font-semibold">{state.problem.question ?? DEFAULT_QUESTION}</h2>
      <GoBoard
        board={state.board}
        highlight={view.highlight}
        area={view.area}
        answer={view.answer}
        wrongAt={view.wrongAt}
        lastMove={state.solved ? state.problem.answer : null}
        onPlay={state.solved ? undefined : (point) => setState((s) => answerProblem(s, point))}
      />
      <Feedback tone={message.tone} text={message.text} />
      {state.solved && (
        <div className="sticky bottom-0 bg-background/95 py-3">
          <Button size="lg" className="w-full" onClick={next}>
            {isLast ? lastLabel : "다음 문제"}
          </Button>
        </div>
      )}
    </div>
  );
}

type GameMarks = { highlight?: Point[]; warn?: Point[] };

type GameLesson = 1 | 2 | 3;

const GAME_COPY = {
  1: {
    base: FIRST_RULES,
    eyebrow: "9줄 판 따내기 대국 · 먼저 하나 따내면 승리",
    start: "흑인 내가 먼저 둬요. 백돌을 먼저 하나 따내면 이겨요.",
    won: "먼저 따냈어요!",
    lost: "흑돌이 따내졌어요.",
    winTitle: "백돌을 따냈어요! 첫 대국에서 이겼어요.",
    winText: "숨구멍을 세고 하나씩 막아 가는 것, 그게 바로 돌 따내기예요. 정말 잘했어요.",
    loseTitle: "백이 먼저 흑돌을 따냈어요.",
    loseText: "숨구멍이 하나 남은 내 돌은 이어서 살릴 수 있어요. 헷갈리면 힌트를 눌러 보세요.",
    captureReady: "힌트: 숨구멍이 하나 남은 백돌이 있어요. 표시한 돌을 살펴보세요.",
    inDanger: "힌트: 이 흑돌은 숨구멍이 하나뿐이에요. 백이 막으면 따내져요.",
    reduce: (liberties: number) => `힌트: 이 백돌은 숨구멍이 ${liberties}개예요. 숨구멍을 하나씩 줄여 보세요.`,
  },
  2: {
    base: SECOND_RULES,
    eyebrow: "9줄 판 따내기 대국 · 먼저 3개 따내면 승리",
    start: "흑인 내가 먼저 둬요. 백돌을 먼저 3개 따내면 이겨요.",
    won: "3개를 먼저 따냈어요!",
    lost: "흑돌 3개가 따내졌어요.",
    winTitle: "백돌을 먼저 3개 따냈어요! 두 번째 수업을 통과했어요.",
    winText: "단수를 치고, 위험한 돌은 살리면서 이겼어요. 정말 잘했어요.",
    loseTitle: "백이 먼저 흑돌을 3개 따냈어요.",
    loseText: "단수에 걸린 내 돌은 달아나거나 이어서 살릴 수 있어요. 헷갈리면 힌트를 눌러 보세요.",
    captureReady: "힌트: 단수에 걸린 백돌이 있어요. 표시한 돌을 살펴보세요.",
    inDanger: "힌트: 이 흑돌이 단수예요. 달아나거나 이어서 살려 보세요.",
    reduce: (liberties: number) => `힌트: 이 백돌은 숨구멍이 ${liberties}개예요. 하나씩 줄여 단수로 몰아 보세요.`,
  },
  3: {
    base: THIRD_RULES,
    eyebrow: "9줄 판 따내기 대국 · 먼저 3개 따내면 승리",
    start: "흑인 내가 먼저 둬요. 백돌을 먼저 3개 따내면 이겨요.",
    won: "3개를 먼저 따냈어요!",
    lost: "흑돌 3개가 따내졌어요.",
    winTitle: "백돌을 먼저 3개 따냈어요! 세 번째 수업을 통과했어요.",
    winText: "둘 수 없는 자리는 피하고, 따낼 수 있을 때는 과감하게 들어가서 이겼어요. 정말 잘했어요.",
    loseTitle: "백이 먼저 흑돌을 3개 따냈어요.",
    loseText:
      "단수에 걸린 내 돌은 먼저 살리고, 숨구멍이 없어 보여도 백돌을 따낼 수 있는 자리는 둘 수 있어요. 헷갈리면 힌트를 눌러 보세요.",
    captureReady: "힌트: 단수에 걸린 백돌이 있어요. 마지막 숨구멍이 둘러싸인 자리여도 따낼 수 있다면 둘 수 있어요.",
    inDanger: "힌트: 이 흑돌이 단수예요. 달아나거나 이어서 살려 보세요.",
    reduce: (liberties: number) => `힌트: 이 백돌은 숨구멍이 ${liberties}개예요. 하나씩 줄여 단수로 몰아 보세요.`,
  },
} as const;

function hintFor(state: GameState, lesson: GameLesson): { marks: GameMarks; tone: FeedbackTone; text: string } {
  const copy = GAME_COPY[lesson];
  const hint = gameHint(state.board);
  switch (hint.kind) {
    case "capture-ready":
      return { marks: { highlight: hint.stones }, tone: "hint", text: copy.captureReady };
    case "in-danger":
      return { marks: { warn: hint.stones }, tone: "warn", text: copy.inDanger };
    case "reduce":
      return { marks: { highlight: hint.stones }, tone: "hint", text: copy.reduce(hint.liberties) };
    case "opening":
      return { marks: {}, tone: "hint", text: "힌트: 먼저 판 가운데쯤 아무 곳에나 한 수 두어 보세요." };
  }
}

const FEEDBACK_TONE = { praise: "good", blocked: "warn", captured: "info", "lost-stones": "warn" } as const;

export function GameScreen({
  lesson = 1,
  difficulty,
  onLowerDifficulty,
  onFinish,
}: {
  lesson?: GameLesson;
  /** 이 대국의 난이도. 대국을 시작할 때 정해지고, 졌을 때 낮춰서 다시 둘 때만 바뀐다. */
  difficulty: Difficulty;
  /** 졌을 때 "난이도 낮춰서 다시 두기"를 누르면 낮춘 값으로 부른다. */
  onLowerDifficulty: (level: Difficulty) => void;
  onFinish: () => void;
}) {
  const copy = GAME_COPY[lesson];
  const [level, setLevel] = useState(difficulty);
  const rules = rulesAt(copy.base, level);
  const [state, setState] = useState<GameState>(() => startGame(rules));
  const [hint, setHint] = useState<ReturnType<typeof hintFor> | null>(null);
  const thinking = state.status === "playing" && state.turn === "white";

  useEffect(() => {
    if (!thinking) return;
    const timer = setTimeout(() => setState((s) => playAiMove(s)), AI_DELAY_MS);
    return () => clearTimeout(timer);
  }, [thinking]);

  function handlePlay(point: Point) {
    setHint(null);
    setState((s) => playUserMove(s, point));
  }

  function restart(next: Difficulty = level) {
    setHint(null);
    setLevel(next);
    setState(startGame(rulesAt(copy.base, next)));
  }

  function restartLower() {
    const next = (level - 1) as Difficulty;
    onLowerDifficulty(next);
    restart(next);
  }

  let message: { tone: FeedbackTone; text: string } | null = null;
  if (state.status === "won") message = { tone: "good", text: copy.won };
  else if (state.status === "lost") message = { tone: "warn", text: copy.lost };
  else if (hint) message = hint;
  else if (state.feedback) message = { tone: FEEDBACK_TONE[state.feedback.kind], text: state.feedback.message };
  else if (state.userMoves === 0) message = { tone: "info", text: copy.start };

  const playing = state.status === "playing";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{copy.eyebrow}</p>
        <Badge variant="secondary">난이도 {level}</Badge>
      </div>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-semibold" aria-live="polite">
          {!playing ? (
            "대국 끝"
          ) : thinking ? (
            <>
              <span className="size-3 rounded-full border border-foreground/40 bg-white" />
              백(AI)이 생각 중…
            </>
          ) : (
            <>
              <span className="size-3 rounded-full bg-[oklch(0.18_0_0)]" />
              내 차례예요 (흑)
            </>
          )}
        </span>
        <Button variant="outline" size="lg" disabled={!playing || thinking} onClick={() => setHint(hintFor(state, lesson))}>
          힌트
        </Button>
      </div>
      {rules.target > 1 && (
        <CaptureScore mine={state.captured.user} theirs={state.captured.ai} target={rules.target} />
      )}
      <GoBoard
        board={state.board}
        lastMove={state.lastMove}
        highlight={hint?.marks.highlight}
        warn={hint?.marks.warn}
        wrongAt={lesson === 3 ? state.blockedAt : null}
        onPlay={playing && !thinking ? handlePlay : undefined}
      />
      <Feedback tone={message?.tone ?? "info"} text={message?.text ?? null} />
      {state.status === "won" && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">{copy.winTitle}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-[15px] leading-relaxed">{copy.winText}</p>
            <Button size="lg" className="w-full" onClick={onFinish}>
              수업 마치기
            </Button>
          </CardContent>
        </Card>
      )}
      {state.status === "lost" && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">{copy.loseTitle}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{copy.loseText}</p>
            <Button size="lg" className="w-full" onClick={() => restart()}>
              같은 난이도로 다시 두기
            </Button>
            {level > 1 && (
              <Button variant="outline" size="lg" className="w-full" onClick={restartLower}>
                난이도 낮춰서 다시 두기 ({level} → {level - 1})
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function DoneScreen({
  difficulty,
  onDifficultyChange,
  onStartSecond,
  onLater,
}: {
  difficulty: Difficulty;
  onDifficultyChange: (level: Difficulty) => void;
  onStartSecond: () => void;
  onLater: () => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">첫 수업 완료</p>
      <h1 className="text-2xl leading-snug font-bold">돌 따내기를 배웠어요!</h1>
      <Card size="sm">
        <CardContent>
          <ol className="list-decimal pl-5 text-[15px] leading-8">
            <li>돌 옆의 빈 자리가 숨구멍이에요.</li>
            <li>숨구멍을 모두 막으면 돌을 따내요.</li>
            <li>AI와 대국해서 먼저 돌을 따냈어요.</li>
          </ol>
        </CardContent>
      </Card>
      <Feedback tone="good" text="오늘 10분, 바둑 9줄 판에서 첫 승리를 거뒀어요." />
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
            다음 수업: 단수와 살리기
            <Badge variant="secondary">2 / 10</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">지금 바로 이어 해도 되고, 다음에 열면 복습부터 시작해요.</p>
          <DifficultyPicker value={difficulty} onChange={onDifficultyChange} />
        </CardContent>
      </Card>
      <Button size="lg" className="w-full text-[15px]" onClick={onStartSecond}>
        두 번째 수업 바로 시작
      </Button>
      <Button variant="outline" size="lg" className="w-full text-[15px]" onClick={onLater}>
        다음에 할게요
      </Button>
    </div>
  );
}
