import { beforeEach, describe, expect, it, vi } from "vitest";

import { parseProgress, readDifficulty, readProgress, saveDifficulty, saveProgress } from "@/lib/progress";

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

  it("세 수업을 넘는 값은 세 수업으로 보고, 예전에 저장한 값은 그대로 읽는다", () => {
    expect(parseProgress('{"completed":9}')).toBe(3);
    expect(parseProgress('{"completed":2}')).toBe(2);
    expect(parseProgress('{"completed":1,"difficulty":2}')).toBe(1);
  });
});

describe("난이도 기억", () => {
  it("기록이 없으면 3이다", () => {
    expect(readDifficulty()).toBe(3);
  });

  it("고른 난이도를 저장하고 다시 읽는다", () => {
    saveDifficulty(1);
    expect(readDifficulty()).toBe(1);
    saveDifficulty(5);
    expect(readDifficulty()).toBe(5);
  });

  it("난이도를 고쳐도 마친 수업은 그대로이고, 수업을 마쳐도 난이도는 그대로다", () => {
    saveProgress(1);
    saveDifficulty(4);
    expect(readProgress()).toBe(1);
    saveProgress(2);
    expect(readDifficulty()).toBe(4);
    expect(readProgress()).toBe(2);
  });

  it("난이도 없이 저장된 예전 기록은 진행을 그대로 읽고 난이도는 3으로 본다", () => {
    localStorage.setItem("badugi-progress", '{"completed":2}');
    expect(readProgress()).toBe(2);
    expect(readDifficulty()).toBe(3);
  });

  it("읽을 수 없는 난이도 기록은 3으로 보고, 진행은 해치지 않는다", () => {
    for (const raw of ['{"completed":1,"difficulty":9}', '{"completed":1,"difficulty":"2"}', '{"difficulty":0}', "{"]) {
      localStorage.setItem("badugi-progress", raw);
      expect(readDifficulty()).toBe(3);
    }
    localStorage.setItem("badugi-progress", '{"completed":1,"difficulty":9}');
    expect(readProgress()).toBe(1);
  });

  it("저장소를 쓸 수 없어도 이번 방문 동안은 고른 난이도가 유지된다", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    saveDifficulty(2);
    expect(readDifficulty()).toBe(2);
    setItem.mockRestore();
    saveDifficulty(3);
    expect(readDifficulty()).toBe(3);
  });
});
