import { DEFAULT_DIFFICULTY, parseDifficulty, type Difficulty } from "@/lib/difficulty";

/** 이 기기의 브라우저에 마친 수업 수를 기억한다. 계정은 없다. */
export type Progress = 0 | 1 | 2 | 3;

type Saved = { completed: Progress; difficulty: Difficulty };

const KEY = "badugi-progress";
const LESSON_COUNT = 3;
const listeners = new Set<() => void>();
/** 저장소에 쓸 수 없을 때만 쓴다. 이번 방문 동안 고른 값을 잃지 않게 한다. */
let unsaved: Saved | null = null;

/** 비었거나 읽을 수 없는 기록은 마친 수업이 없는 것으로 본다. */
export function parseProgress(raw: string | null): Progress {
  return parseRecord(raw).completed;
}

function parseRecord(raw: string | null): Saved {
  const empty: Saved = { completed: 0, difficulty: DEFAULT_DIFFICULTY };
  if (!raw) return empty;
  try {
    const value = JSON.parse(raw) as { completed?: unknown; difficulty?: unknown } | null;
    const completed = value?.completed;
    const valid = typeof completed === "number" && Number.isInteger(completed) && completed >= 0;
    return {
      completed: valid ? (Math.min(completed, LESSON_COUNT) as Progress) : 0,
      difficulty: parseDifficulty(value?.difficulty),
    };
  } catch {
    return empty;
  }
}

function readRecord(): Saved {
  if (unsaved) return unsaved;
  try {
    return parseRecord(window.localStorage.getItem(KEY));
  } catch {
    return parseRecord(null);
  }
}

function writeRecord(record: Saved): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(record));
    unsaved = null;
  } catch {
    // 저장할 수 없는 브라우저(예: 저장소 차단)에서는 이번 방문 동안만 기억하고, 다시 열면 첫 수업부터 시작한다.
    unsaved = record;
  }
  listeners.forEach((listener) => listener());
}

export function readProgress(): Progress {
  return readRecord().completed;
}

/** 수업의 대국에서 이겨 완료 화면에 도달했을 때만 부른다. 이미 더 많이 마쳤다면 줄이지 않는다. */
export function saveProgress(completed: Progress): void {
  const record = readRecord();
  writeRecord({ ...record, completed: Math.max(record.completed, completed) as Progress });
}

/** 사용자가 고른 난이도. 모든 수업에 같은 값을 쓴다. */
export function readDifficulty(): Difficulty {
  return readRecord().difficulty;
}

export function saveDifficulty(difficulty: Difficulty): void {
  writeRecord({ ...readRecord(), difficulty });
}

export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
