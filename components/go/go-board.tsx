import { cn } from "@/lib/utils";
import type { Board, Point, Stone } from "@/lib/go/rules";

const GAP = 40;
const PAD = 22;
const STONE = 17.5;
const STAR_POINTS_9 = [
  [2, 2],
  [6, 2],
  [4, 4],
  [2, 6],
  [6, 6],
];

export type GoBoardMarks = {
  /** Green dots on liberties being explained. */
  liberties?: readonly Point[];
  /** Amber ring around stones the learner should look at. */
  highlight?: readonly Point[];
  /** Red ring around the learner's stones in danger. */
  warn?: readonly Point[];
  /** Shaded "look around here" intersections. */
  area?: readonly Point[];
  /** Dashed circle on the answer intersection. */
  answer?: Point | null;
  /** Cross on an intersection that was a wrong answer. */
  wrongAt?: Point | null;
  lastMove?: Point | null;
  /** Translucent stones that were not really placed (e.g. "you cannot play here"). */
  ghosts?: readonly { point: Point; color: Stone }[];
};

type GoBoardProps = GoBoardMarks & {
  board: Board;
  /** When given, every intersection becomes a button that plays there. */
  onPlay?: (point: Point) => void;
  className?: string;
};

/** Custom core surface (see docs/decisions/ui-composition.md): the board is drawn, not composed from shadcn. */
export function GoBoard({ board, onPlay, className, ...marks }: GoBoardProps) {
  const { size, cells } = board;
  const width = PAD * 2 + GAP * (size - 1);
  const xy = (point: Point) => [PAD + (point % size) * GAP, PAD + Math.floor(point / size) * GAP] as const;
  const padPercent = `${((PAD - GAP / 2) / width) * 100}%`;
  const lines = Array.from({ length: size }, (_, i) => PAD + i * GAP);

  return (
    <div className={cn("relative mx-auto w-full max-w-[420px] select-none", className)}>
      <svg viewBox={`0 0 ${width} ${width}`} className="block h-auto w-full" role="img" aria-label={`${size}줄 바둑판`}>
        <rect width={width} height={width} rx={8} className="fill-[oklch(0.82_0.09_75)]" />
        {marks.area?.map((point) => {
          const [x, y] = xy(point);
          return (
            <rect
              key={`area-${point}`}
              x={x - GAP / 2}
              y={y - GAP / 2}
              width={GAP}
              height={GAP}
              className="fill-[oklch(0.95_0.12_95)] opacity-60"
              data-mark="area"
            />
          );
        })}
        {lines.map((v) => (
          <g key={v} className="stroke-[oklch(0.32_0.04_60)]" strokeWidth={1.2}>
            <line x1={PAD} y1={v} x2={width - PAD} y2={v} />
            <line x1={v} y1={PAD} x2={v} y2={width - PAD} />
          </g>
        ))}
        {size === 9 &&
          STAR_POINTS_9.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={PAD + x * GAP} cy={PAD + y * GAP} r={3.5} className="fill-[oklch(0.32_0.04_60)]" />
          ))}
        {cells.map((cell, point) => {
          if (!cell) return null;
          const [x, y] = xy(point);
          return (
            <circle
              key={`stone-${point}`}
              cx={x}
              cy={y}
              r={STONE}
              data-stone={cell}
              className={cell === "black" ? "fill-[oklch(0.18_0_0)]" : "fill-[oklch(0.98_0_0)] stroke-[oklch(0.45_0_0)]"}
            />
          );
        })}
        {marks.ghosts?.map(({ point, color }) => (
          <circle
            key={`ghost-${point}`}
            cx={xy(point)[0]}
            cy={xy(point)[1]}
            r={STONE}
            data-mark="ghost"
            className={cn(
              "opacity-45",
              color === "black" ? "fill-[oklch(0.18_0_0)]" : "fill-[oklch(0.98_0_0)] stroke-[oklch(0.45_0_0)]",
            )}
          />
        ))}
        {marks.lastMove != null && cells[marks.lastMove] && (
          <circle
            cx={xy(marks.lastMove)[0]}
            cy={xy(marks.lastMove)[1]}
            r={7}
            fill="none"
            strokeWidth={2.5}
            className="stroke-[oklch(0.65_0.2_40)]"
          />
        )}
        {marks.liberties?.map((point) => (
          <circle
            key={`lib-${point}`}
            cx={xy(point)[0]}
            cy={xy(point)[1]}
            r={7}
            data-mark="liberty"
            className="fill-[oklch(0.62_0.17_150)] opacity-85"
          />
        ))}
        {marks.highlight?.map((point) => (
          <circle
            key={`hl-${point}`}
            cx={xy(point)[0]}
            cy={xy(point)[1]}
            r={20}
            fill="none"
            strokeWidth={3.5}
            data-mark="highlight"
            className="stroke-[oklch(0.65_0.2_40)]"
          />
        ))}
        {marks.warn?.map((point) => (
          <circle
            key={`warn-${point}`}
            cx={xy(point)[0]}
            cy={xy(point)[1]}
            r={20}
            fill="none"
            strokeWidth={3.5}
            data-mark="warn"
            className="stroke-destructive"
          />
        ))}
        {marks.answer != null && (
          <circle
            cx={xy(marks.answer)[0]}
            cy={xy(marks.answer)[1]}
            r={16}
            fill="none"
            strokeWidth={3.5}
            strokeDasharray="5 4"
            data-mark="answer"
            className="stroke-[oklch(0.55_0.2_260)]"
          />
        )}
        {marks.wrongAt != null && (
          <path
            d={`M${xy(marks.wrongAt)[0] - 9} ${xy(marks.wrongAt)[1] - 9}l18 18m0 -18l-18 18`}
            strokeWidth={3}
            strokeLinecap="round"
            data-mark="wrong"
            className="stroke-destructive"
          />
        )}
      </svg>
      {onPlay && (
        <div
          className="absolute inset-0 grid"
          style={{
            padding: padPercent,
            gridTemplateColumns: `repeat(${size}, 1fr)`,
            gridTemplateRows: `repeat(${size}, 1fr)`,
          }}
        >
          {cells.map((cell, point) => (
            <button
              key={point}
              type="button"
              aria-label={`${(point % size) + 1}열 ${Math.floor(point / size) + 1}행${cell ? (cell === "black" ? " 흑돌" : " 백돌") : ""}`}
              data-point={point}
              onClick={() => onPlay(point)}
              className="cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            />
          ))}
        </div>
      )}
    </div>
  );
}
