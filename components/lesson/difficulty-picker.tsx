import { Button } from "@/components/ui/button";
import { DIFFICULTIES, DIFFICULTY_NAMES, difficultyNote, type Difficulty } from "@/lib/difficulty";

/** 수업 시작 전에 난이도 1–5를 고르는 버튼 줄. 고른 단계 이름과 그 단계가 바꾸는 것을 한 줄로 알려 준다. */
export function DifficultyPicker({
  value,
  onChange,
}: {
  value: Difficulty;
  onChange: (level: Difficulty) => void;
}) {
  return (
    <div className="flex flex-col gap-2 border-t pt-3">
      <div className="flex items-center justify-between">
        <span className="text-[15px] font-semibold">난이도</span>
        <span className="text-sm text-muted-foreground">
          {value} · {DIFFICULTY_NAMES[value]}
        </span>
      </div>
      <div role="group" aria-label="난이도" className="grid grid-cols-5 gap-1 rounded-lg bg-muted p-1">
        {DIFFICULTIES.map((level) => (
          <Button
            key={level}
            type="button"
            size="lg"
            variant={level === value ? "default" : "ghost"}
            aria-pressed={level === value}
            aria-label={`난이도 ${level} ${DIFFICULTY_NAMES[level]}`}
            className="text-[15px]"
            onClick={() => onChange(level)}
          >
            {level}
          </Button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>쉬움</span>
        <span>어려움</span>
      </div>
      <p className="text-sm text-muted-foreground">{difficultyNote(value)}</p>
    </div>
  );
}
