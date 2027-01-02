import { describe, expect, it, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { words } from "@/content/words";
import { workshops } from "@/content/comprehension";
import {
  LEARNING_LESSONS,
  CEFR_LEVELS,
  PLACEMENT_QUESTIONS,
  scorePlacement,
  saveLearningProfile,
  loadLearningProfile,
} from "@/lib/learning";
import { emptyCard, reviewCard, dueCards, useStudy, todayCount } from "@/lib/study";

afterEach(() => localStorage.clear());
describe("CEFR content", () => {
  it("contains 138 graded tasks, balanced diagnostic and 24 open prompts", () => {
    expect(LEARNING_LESSONS).toHaveLength(36);
    expect(new Set(LEARNING_LESSONS.map((x) => x.id)).size).toBe(36);
    const graded = LEARNING_LESSONS.flatMap((l) => l.exercises);
    expect(graded).toHaveLength(138);
    for (const [i, level] of CEFR_LEVELS.entries()) {
      const row = LEARNING_LESSONS.filter((l) => l.metadata.cefrLevel === level);
      expect(row.map((x) => x.exercises.length)).toEqual([6, 7, 5, 5, 0, 0]);
      for (const lesson of row.slice(0, 4)) {
        expect(new Set(lesson.exercises.map((q) => q.prompt)).size).toBe(lesson.exercises.length);
        expect(new Set(lesson.exercises.map((q) => q.answer)).size).toBeGreaterThan(1);
      }
      expect(
        new Set([...row.slice(4).map((l) => l.responsePrompt), ...workshops[i]!.slice(0, 2)]).size,
      ).toBe(4);
    }
    for (const q of [...graded, ...PLACEMENT_QUESTIONS]) {
      expect(q.options[q.answer], q.prompt).toBeTruthy();
      expect(new Set(q.options).size, q.prompt).toBe(q.options.length);
    }
    for (const q of graded) {
      expect(q.explanation.length).toBeGreaterThan(18);
      if (q.kind === "order") {
        const tokens = q.options[q.answer]!.split(" ");
        expect(new Set(tokens).size).toBe(tokens.length);
      }
    }
    const diagnostic = scorePlacement(
      Object.fromEntries(PLACEMENT_QUESTIONS.map((q) => [q.id, q.answer])),
    );
    expect(diagnostic.correct).toBe(24);
    expect(Object.values(diagnostic.bySkill).map((x) => x.total)).toEqual([6, 6, 6, 6]);
  });
  it("keeps old and future profiles safe", () => {
    const key = "bandpilot.learning-profile.v1";
    localStorage.setItem(
      key,
      JSON.stringify({
        selectedLevel: "Pre-Intermediate",
        completedLessonIds: ["pre-intermediate-reading", "untouched"],
      }),
    );
    expect(loadLearningProfile()).toMatchObject({
      selectedLevel: "Intermediate",
      completedLessonIds: ["intermediate-reading", "untouched"],
    });
    localStorage.setItem(key, '{"schemaVersion":8}');
    expect(saveLearningProfile(loadLearningProfile())).toBe(false);
    expect(localStorage.getItem(key)).toBe('{"schemaVersion":8}');
  });
});
describe("review schedule and history", () => {
  it("reschedules difficult cards and preserves bookmarks", () => {
    expect(new Set(words.map((w) => w.id)).size).toBe(36);
    const id = words[0]!.id;
    const difficult = reviewCard({ ...emptyCard, saved: true }, false, 0);
    const { result } = renderHook(() => useStudy());
    const data = { ...result.current.data, cards: { [id]: difficult } };
    expect(dueCards(data, 599999)).toHaveLength(0);
    expect(dueCards(data, 600000)[0]?.id).toBe(id);
    let card = difficult;
    for (const days of [1, 3, 7, 14, 30, 60, 60]) {
      card = reviewCard(card, true, 0);
      expect(card.due).toBe(days * 86400000);
    }
    expect(reviewCard(card, false, 5)).toEqual({ saved: true, stage: 0, reviews: 9, due: 600005 });
  });
  it("does not overwrite corrupt card data or fail the render", () => {
    localStorage.setItem("bandpilot.study.v1", '{"cards":{"a":null}}');
    const { result } = renderHook(() => useStudy());
    expect(result.current.error).toBe(true);
    act(() => {
      expect(result.current.update((d) => ({ ...d, goal: 1 }))).toBe(false);
    });
    expect(localStorage.getItem("bandpilot.study.v1")).toBe('{"cards":{"a":null}}');
  });
  it("uses the local day at midnight", () => {
    const now = new Date(2026, 1, 2, 0, 1);
    expect(
      todayCount([now.toISOString(), new Date(now.getTime() - 120000).toISOString()], now),
    ).toBe(1);
  });
});
