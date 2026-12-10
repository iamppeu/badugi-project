import { beforeEach, describe, expect, it } from "vitest";

import { parseProgress, readProgress, saveProgress } from "@/lib/progress";

beforeEach(() => localStorage.clear());

describe("진행 기억", () => {
  it("기록이 없으면 마친 수업이 없다", () => {
    expect(readProgress()).toBe(0);
  });

  it("마친 수업을 저장하고 다시 읽는다", () => {
    saveProgress(1);
    expect(readProgress()).toBe(1);
    saveProgress(2);
    expect(readProgress()).toBe(2);
  });

  it("이미 더 많이 마쳤다면 줄이지 않는다", () => {
    saveProgress(2);
    saveProgress(1);
    expect(readProgress()).toBe(2);
  });

  it("비었거나 읽을 수 없는 기록은 마친 수업이 없는 것으로 본다", () => {
    for (const raw of [null, "", "{", "null", "[]", '{"completed":"x"}', '{"completed":-1}', '{"completed":1.5}']) {
      expect(parseProgress(raw)).toBe(0);
    }
    localStorage.setItem("badugi-progress", "{");
    expect(readProgress()).toBe(0);
  });

  it("두 수업을 넘는 값은 두 수업으로 본다", () => {
    expect(parseProgress('{"completed":9}')).toBe(2);
  });
});
