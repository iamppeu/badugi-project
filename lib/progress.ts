/** 이 기기의 브라우저에 마친 수업 수를 기억한다. 계정은 없다. */
export type Progress = 0 | 1 | 2;

const KEY = "badugi-progress";
const LESSON_COUNT = 2;
const listeners = new Set<() => void>();

/** 비었거나 읽을 수 없는 기록은 마친 수업이 없는 것으로 본다. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return 0;
  try {
    const completed = (JSON.parse(raw) as { completed?: unknown } | null)?.completed;
    if (typeof completed !== "number" || !Number.isInteger(completed) || completed < 0) return 0;
    return Math.min(completed, LESSON_COUNT) as Progress;
  } catch {
    return 0;
  }
}

export function readProgress(): Progress {
  try {
    return parseProgress(window.localStorage.getItem(KEY));
  } catch {
    return 0;
  }
}

/** 수업의 대국에서 이겨 완료 화면에 도달했을 때만 부른다. 이미 더 많이 마쳤다면 줄이지 않는다. */
export function saveProgress(completed: Progress): void {
  const next = Math.max(readProgress(), completed) as Progress;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ completed: next }));
  } catch {
    // 저장할 수 없는 브라우저(예: 저장소 차단)에서는 진행을 기억하지 못하고 첫 수업부터 시작한다.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
