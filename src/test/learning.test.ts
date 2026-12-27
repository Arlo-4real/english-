import { beforeEach, describe, expect, it } from "vitest";
import {
  CEFR_LEVELS,
  LEARNING_LESSONS,
  PLACEMENT_QUESTIONS,
  loadLearningProfile,
  recommendCefrLevel,
  saveLearningProfile,
  scorePlacement,
} from "@/lib/learning";

describe("English learning foundation", () => {
  beforeEach(() => localStorage.clear());

  it("exposes six CEFR learning levels separately from IELTS bands", () => {
    expect(CEFR_LEVELS).toHaveLength(6);
    expect(CEFR_LEVELS).toContain("Upper-Intermediate");
  });

  it("placement covers four skills and derives a recommendation from actual answers", () => {
    expect(new Set(PLACEMENT_QUESTIONS.map((question) => question.skill))).toEqual(
      new Set(["grammar", "vocabulary", "reading", "listening"]),
    );
    const answers = Object.fromEntries(
      PLACEMENT_QUESTIONS.map((question) => [question.id, question.answer]),
    );
    const result = scorePlacement(answers);
    expect(result.correct).toBe(PLACEMENT_QUESTIONS.length);
    expect(result.recommendedLevel).toBe("Advanced");
    expect(result.bySkill["listening"]?.total).toBeGreaterThan(0);
  });

  it("maps bounded accuracy values consistently", () => {
    expect(recommendCefrLevel(0, 12)).toBe("Beginner");
    expect(recommendCefrLevel(6, 12)).toBe("Intermediate");
    expect(recommendCefrLevel(12, 12)).toBe("Advanced");
    expect(recommendCefrLevel(1, 0)).toBe("Beginner");
  });

  it("persists level and lesson completion in a separate, versioned key", () => {
    const profile = {
      selectedLevel: "Beginner" as const,
      completedLessonIds: [LEARNING_LESSONS[0].id],
    };
    expect(saveLearningProfile(profile)).toBe(true);
    expect(loadLearningProfile()).toEqual(profile);
    expect(localStorage.getItem("bandpilot.attempts.v1")).toBeNull();
  });

  it("includes an objective, explanation, examples and graded practice in the starter lesson", () => {
    const lesson = LEARNING_LESSONS[0];
    expect(lesson.metadata.objectives.length).toBeGreaterThan(0);
    expect(lesson.explanation.length).toBeGreaterThan(20);
    expect(lesson.examples.length).toBeGreaterThan(0);
    expect(lesson.exercises.length).toBeGreaterThan(0);
    expect(lesson.exercises.every((exercise) => exercise.explanation.length > 0)).toBe(true);
  });
});
