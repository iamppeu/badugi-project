/** 먼저 N개 따내기 대국의 따낸 돌 표시. 판 위에 늘 보인다. */
export function CaptureScore({ mine, theirs, target }: { mine: number; theirs: number; target: number }) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground" aria-live="polite">
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-full bg-[oklch(0.18_0_0)]" />
        내가 따낸 돌{" "}
        <b className="text-foreground" data-score="mine">
          {mine}
        </b>{" "}
        / {target}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-full border border-foreground/40 bg-white" />
        백이 따낸 돌{" "}
        <b className="text-foreground" data-score="theirs">
          {theirs}
        </b>{" "}
        / {target}
      </span>
    </div>
  );
}
