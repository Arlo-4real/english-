import { beforeEach, describe, expect, it } from "vitest";
import {
  CEFR_LEVELS,
  CEFR_LEVEL_CODES,
  LEARNING_SKILLS,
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
    expect(CEFR_LEVELS).toEqual([
      "Beginner",
      "Elementary",
      "Intermediate",
      "Upper-Intermediate",
      "Advanced",
      "Proficient",
    ]);
    expect(CEFR_LEVELS.map((level) => CEFR_LEVEL_CODES[level])).toEqual([
      "A1",
      "A2",
      "B1",
      "B2",
      "C1",
      "C2",
    ]);
  });

  it("provides a complete lesson for every selected level and learning skill", () => {
    expect(LEARNING_LESSONS).toHaveLength(CEFR_LEVELS.length * LEARNING_SKILLS.length);
    for (const level of CEFR_LEVELS) {
      expect(
        LEARNING_LESSONS.filter((lesson) => lesson.metadata.cefrLevel === level)
          .map((lesson) => lesson.metadata.skill)
          .sort(),
      ).toEqual([...LEARNING_SKILLS].sort());
    }
    expect(LEARNING_LESSONS[0]?.id).toBe("present-simple-routine");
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
    expect(result.recommendedLevel).toBe("Proficient");
    expect(result.bySkill["listening"]?.total).toBeGreaterThan(0);
  });

  it("maps bounded accuracy values consistently", () => {
    expect(recommendCefrLevel(0, 12)).toBe("Beginner");
    expect(recommendCefrLevel(4, 12)).toBe("Elementary");
    expect(recommendCefrLevel(5, 12)).toBe("Intermediate");
    expect(recommendCefrLevel(6, 12)).toBe("Upper-Intermediate");
    expect(recommendCefrLevel(9, 12)).toBe("Advanced");
    expect(recommendCefrLevel(12, 12)).toBe("Proficient");
    expect(recommendCefrLevel(1, 0)).toBe("Beginner");
  });

  it("writes version 2 while keeping learning progress separate from IELTS attempts", () => {
    const starterLesson = LEARNING_LESSONS[0]!;
    const profile = {
      selectedLevel: "Beginner" as const,
      completedLessonIds: [starterLesson.id],
    };
    expect(saveLearningProfile(profile)).toBe(true);
    expect(loadLearningProfile()).toEqual({ ...profile, schemaVersion: 2 });
    expect(
      JSON.parse(localStorage.getItem("bandpilot.learning-profile.v1") ?? "{}").schemaVersion,
    ).toBe(2);
    expect(localStorage.getItem("bandpilot.attempts.v1")).toBeNull();
  });

  it("migrates legacy labels and lesson IDs without dropping completions", () => {
    localStorage.setItem(
      "bandpilot.learning-profile.v1",
      JSON.stringify({
        selectedLevel: "Intermediate",
        placementLevel: "Advanced",
        placementDate: "2026-06-12",
        completedLessonIds: [
          "present-simple-routine",
          "pre-intermediate-grammar",
          "intermediate-reading",
          "upper-intermediate-listening",
          "advanced-speaking",
          "custom-legacy-lesson",
        ],
      }),
    );

    expect(loadLearningProfile()).toEqual({
      schemaVersion: 2,
      selectedLevel: "Upper-Intermediate",
      placementLevel: "Proficient",
      placementDate: "2026-06-12",
      completedLessonIds: [
        "present-simple-routine",
        "intermediate-grammar",
        "upper-intermediate-reading",
        "advanced-listening",
        "proficient-speaking",
        "custom-legacy-lesson",
      ],
    });
  });

  it("does not remap current level names on versioned profiles", () => {
    localStorage.setItem(
      "bandpilot.learning-profile.v1",
      JSON.stringify({
        schemaVersion: 2,
        selectedLevel: "Intermediate",
        placementLevel: "Advanced",
        completedLessonIds: ["intermediate-grammar"],
      }),
    );
    expect(loadLearningProfile()).toEqual({
      schemaVersion: 2,
      selectedLevel: "Intermediate",
      placementLevel: "Advanced",
      completedLessonIds: ["intermediate-grammar"],
    });
  });

  it("includes an objective, explanation, examples and graded practice in the starter lesson", () => {
    const lesson = LEARNING_LESSONS[0]!;
    expect(lesson.metadata.objectives.length).toBeGreaterThan(0);
    expect(lesson.explanation.length).toBeGreaterThan(20);
    expect(lesson.examples.length).toBeGreaterThan(0);
    expect(lesson.exercises.length).toBeGreaterThan(0);
    expect(lesson.exercises.every((exercise) => exercise.explanation.length > 0)).toBe(true);
  });

  it("keeps reading and listening materials attached to their comprehension questions", () => {
    const reading = LEARNING_LESSONS.filter((lesson) => lesson.metadata.skill === "reading");
    const listening = LEARNING_LESSONS.filter((lesson) => lesson.metadata.skill === "listening");
    expect(reading.every((lesson) => !!lesson.passage && lesson.exercises.length > 0)).toBe(true);
    expect(listening.every((lesson) => !!lesson.listenScript && lesson.exercises.length > 0)).toBe(
      true,
    );
    expect(
      listening.every((lesson) => lesson.explanation.includes("not an authentic IELTS recording")),
    ).toBe(true);
  });

  it("provides reflective written and spoken response tasks without claiming automated grading", () => {
    for (const skill of ["writing", "speaking"] as const) {
      const lessons = LEARNING_LESSONS.filter((lesson) => lesson.metadata.skill === skill);
      expect(
        lessons.every((lesson) => !!lesson.responsePrompt && lesson.reflection.length >= 3),
      ).toBe(true);
      expect(lessons.every((lesson) => lesson.explanation.includes("does not automatically"))).toBe(
        true,
      );
    }
  });

  it("keeps every multiple-choice answer key within its option list and explains it", () => {
    for (const lesson of LEARNING_LESSONS) {
      for (const exercise of lesson.exercises) {
        expect(exercise.answer).toBeGreaterThanOrEqual(0);
        expect(exercise.answer).toBeLessThan(exercise.options.length);
        expect(exercise.explanation.length).toBeGreaterThan(10);
      }
    }
  });
});
