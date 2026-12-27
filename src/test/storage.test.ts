import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAttempts, saveAttempt } from "@/lib/storage";

const KEY = "bandpilot.attempts.v1";

function validAttempt(overrides: Record<string, unknown> = {}) {
  return {
    id: "attempt-1",
    skill: "reading",
    title: "Practice",
    date: "2025-01-01T00:00:00.000Z",
    durationSec: 60,
    ...overrides,
  };
}

function storeAttempts(value: unknown) {
  localStorage.setItem(KEY, JSON.stringify(value));
}

describe("attempt storage", () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("returns no attempts when the versioned key is absent", () => {
    expect(loadAttempts()).toEqual([]);
  });

  it("safely returns no attempts for malformed JSON or a non-array root", () => {
    localStorage.setItem(KEY, "{invalid");
    expect(loadAttempts()).toEqual([]);

    storeAttempts({ attempts: [validAttempt()] });
    expect(loadAttempts()).toEqual([]);
  });

  it("preserves valid legacy attempts and does not invent optional score fields", () => {
    storeAttempts([
      validAttempt({
        id: "legacy-1",
        correct: 4,
        total: 10,
        byType: { mcq: { c: 2, t: 5 } },
      }),
    ]);

    expect(loadAttempts()).toEqual([
      {
        ...validAttempt({ id: "legacy-1" }),
        correct: 4,
        total: 10,
        byType: { mcq: { c: 2, t: 5 } },
      },
    ]);

    storeAttempts([validAttempt()]);
    expect(loadAttempts()[0]).not.toHaveProperty("correct");
    expect(loadAttempts()[0]).not.toHaveProperty("total");
    expect(loadAttempts()[0]).not.toHaveProperty("bandReference");
  });

  it("drops malformed rows without losing valid attempts from the same history", () => {
    storeAttempts([validAttempt(), null, "bad row", { ...validAttempt(), id: "" }]);

    expect(loadAttempts()).toEqual([validAttempt()]);
  });

  it("rejects attempts with invalid required fields", () => {
    const invalidRows = [
      validAttempt({ id: "" }),
      validAttempt({ skill: "grammar" }),
      validAttempt({ title: "  " }),
      validAttempt({ date: "not a date" }),
      validAttempt({ durationSec: -1 }),
      validAttempt({ durationSec: Number.POSITIVE_INFINITY }),
    ];
    storeAttempts([validAttempt(), ...invalidRows]);

    expect(loadAttempts()).toEqual([validAttempt()]);
  });

  it("removes inconsistent optional scores without fabricating or changing other data", () => {
    storeAttempts([
      validAttempt({
        correct: 8,
        total: 5,
        bandReference: "typical Band 6 reference",
        note: "practice",
      }),
    ]);

    expect(loadAttempts()).toEqual([
      { ...validAttempt(), bandReference: "typical Band 6 reference", note: "practice" },
    ]);
  });

  it("keeps valid type and domain breakdowns and filters malformed buckets", () => {
    storeAttempts([
      validAttempt({
        byType: {
          tfng: { c: 2, t: 3 },
          invalidCount: { c: -1, t: 3 },
          invalidTotal: { c: 1, t: 0 },
          invalidPair: { c: 4, t: 3 },
        },
        byDomain: { algebra: { c: 3, t: 4 }, invalid: { c: 2, t: "4" } },
      }),
    ]);

    expect(loadAttempts()[0]?.byType).toEqual({ tfng: { c: 2, t: 3 } });
    expect(loadAttempts()[0]?.byDomain).toEqual({ algebra: { c: 3, t: 4 } });
  });

  it("filters malformed mistake entries while preserving valid legacy details", () => {
    const validMistake = {
      questionId: "q1",
      prompt: "Question?",
      userAnswer: "A",
      correctAnswer: "B",
      explanation: "Because",
      evidence: "Line 2",
      type: "mcq",
      domain: "algebra",
    };
    storeAttempts([
      validAttempt({
        mistakes: [validMistake, { ...validMistake, explanation: 1 }, null],
      }),
    ]);

    expect(loadAttempts()[0]?.mistakes).toEqual([validMistake]);
  });

  it("limits normalized history to the newest 200 entries", () => {
    storeAttempts(
      Array.from({ length: 201 }, (_, index) =>
        validAttempt({
          id: `attempt-${index}`,
          date: `2025-01-${String((index % 28) + 1).padStart(2, "0")}T00:00:00.000Z`,
        }),
      ),
    );

    const attempts = loadAttempts();
    expect(attempts).toHaveLength(200);
    expect(attempts[0]?.id).toBe("attempt-0");
    expect(attempts.at(-1)?.id).toBe("attempt-199");
  });

  it("does not overwrite unreadable history and reports storage read errors", () => {
    localStorage.setItem(KEY, "{invalid");
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    expect(loadAttempts()).toEqual([]);
    expect(saveAttempt({ skill: "writing", title: "Task 2", durationSec: 10 })).toBe(false);
    expect(setItem).not.toHaveBeenCalled();

    vi.restoreAllMocks();
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage read denied");
    });
    const writeItem = vi.spyOn(Storage.prototype, "setItem");
    expect(loadAttempts()).toEqual([]);
    expect(saveAttempt({ skill: "writing", title: "Task 2", durationSec: 10 })).toBe(false);
    expect(getItem).toHaveBeenCalled();
    expect(writeItem).not.toHaveBeenCalled();
  });

  it("reports storage write errors without broadcasting a successful save", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage write denied");
    });
    const dispatchEvent = vi.spyOn(window, "dispatchEvent");

    expect(saveAttempt({ skill: "writing", title: "Task 2", durationSec: 10 })).toBe(false);
    expect(setItem).toHaveBeenCalled();
    expect(dispatchEvent).not.toHaveBeenCalled();
  });
});
