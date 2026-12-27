import { describe, expect, it } from "vitest";
import {
  isCorrect,
  parseNumericAnswer,
  scoreQuiz,
  selectQuestions,
  validateQuestionBank,
} from "@/lib/quiz";
import { READING_QUESTIONS } from "@/content/reading";
import { READING_KEY } from "@/content/reading-key";
import { LISTENING_KEY, LISTENING_QUESTIONS } from "@/content/listening";
import { SAT_MATH_KEY, SAT_MATH_QUESTIONS, SAT_RW_KEY, SAT_RW_QUESTIONS } from "@/content/sat";
import { computeStreak, loadAttempts, saveAttempt } from "@/lib/storage";
import { analyseWriting } from "@/lib/writing";
import { getIELTSBandReference, IELTS_BAND_ANCHORS } from "@/lib/ielts-scoring";
import { LISTENING_AUDIO, LISTENING_SCRIPT } from "@/content/listening";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

describe("rules", () => {
  it("reading mini-test has 10 questions, all keyed", () => {
    expect(READING_QUESTIONS).toHaveLength(10);
    for (const q of READING_QUESTIONS) expect(READING_KEY[q.id]).toBeDefined();
  });
  it("completion answers ignore case/spaces and accept time formats", () => {
    expect(isCorrect(" Pocket ", READING_KEY["r9"]!)).toBe(true);
    expect(isCorrect("10.15", LISTENING_KEY["l2"]!)).toBe(true);
    expect(isCorrect("9:45", LISTENING_KEY["l2"]!)).toBe(false);
  });
  it("listening demo has five questions and every question has an answer key", () => {
    expect(LISTENING_QUESTIONS).toHaveLength(5);
    for (const q of LISTENING_QUESTIONS) expect(LISTENING_KEY[q.id]).toBeDefined();
  });
  it("listening practice has a local original audio asset and matching answer evidence", () => {
    const audioPath = resolve(process.cwd(), "public", LISTENING_AUDIO.src.slice(1));
    expect(existsSync(audioPath)).toBe(true);
    expect(statSync(audioPath).size).toBeGreaterThan(1_000_000);
    expect(LISTENING_AUDIO.source).toContain("OpenAI Sound");
    const script = LISTENING_SCRIPT.map(({ text }) => text)
      .join(" ")
      .toLowerCase();
    for (const key of Object.values(LISTENING_KEY)) {
      expect(script).toContain(key.evidence.replace(/[“”]/g, "").toLowerCase());
      expect(key.explanation.length).toBeGreaterThan(20);
    }
  });
  it("SAT Reading and Writing bank has 30 unique, keyed questions across all domains and levels", () => {
    expect(SAT_RW_QUESTIONS).toHaveLength(30);
    expect(new Set(SAT_RW_QUESTIONS.map((q) => q.id)).size).toBe(30);
    expect(new Set(SAT_RW_QUESTIONS.map((q) => q.prompt)).size).toBe(30);
    expect(Object.keys(SAT_RW_KEY).sort()).toEqual(SAT_RW_QUESTIONS.map((q) => q.id).sort());
    for (const q of SAT_RW_QUESTIONS) {
      expect(SAT_RW_KEY[q.id]?.explanation.length).toBeGreaterThan(20);
      expect(SAT_RW_KEY[q.id]?.evidence.length).toBeGreaterThan(10);
      if (q.type === "mcq")
        expect(q.options?.some((o) => SAT_RW_KEY[q.id]?.accepted.includes(o.value))).toBe(true);
    }
    for (const domain of [
      "Information and Ideas",
      "Craft and Structure",
      "Expression of Ideas",
      "Standard English Conventions",
    ]) {
      expect(SAT_RW_QUESTIONS.filter((q) => q.domain === domain).length).toBeGreaterThanOrEqual(4);
    }
    for (const level of ["easy", "medium", "hard"]) {
      expect(SAT_RW_QUESTIONS.filter((q) => q.difficulty === level)).toHaveLength(10);
    }
    expect(
      scoreQuiz(SAT_RW_QUESTIONS, { "sat-rw-1": "B", "sat-rw-2": "A" }, SAT_RW_KEY).correct,
    ).toBe(2);
  });
  it("SAT Math bank has 30 unique, keyed questions across all domains and levels", () => {
    expect(SAT_MATH_QUESTIONS).toHaveLength(30);
    expect(new Set(SAT_MATH_QUESTIONS.map((q) => q.id)).size).toBe(30);
    expect(new Set(SAT_MATH_QUESTIONS.map((q) => q.prompt)).size).toBe(30);
    expect(Object.keys(SAT_MATH_KEY).sort()).toEqual(SAT_MATH_QUESTIONS.map((q) => q.id).sort());
    for (const q of SAT_MATH_QUESTIONS) {
      expect(SAT_MATH_KEY[q.id]?.explanation.length).toBeGreaterThan(20);
      expect(SAT_MATH_KEY[q.id]?.evidence.length).toBeGreaterThan(10);
      expect(SAT_MATH_KEY[q.id]?.numeric).toBe(q.type === "numeric");
      if (q.type === "mcq")
        expect(q.options?.some((o) => SAT_MATH_KEY[q.id]?.accepted.includes(o.value))).toBe(true);
    }
    for (const domain of [
      "Algebra",
      "Advanced Math",
      "Problem-Solving and Data Analysis",
      "Geometry and Trigonometry",
    ]) {
      expect(SAT_MATH_QUESTIONS.filter((q) => q.domain === domain).length).toBeGreaterThanOrEqual(
        4,
      );
    }
    for (const level of ["easy", "medium", "hard"]) {
      expect(SAT_MATH_QUESTIONS.filter((q) => q.difficulty === level)).toHaveLength(10);
    }
    expect(isCorrect("4", SAT_MATH_KEY["sat-math-1"]!)).toBe(true);
    expect(isCorrect("5", SAT_MATH_KEY["sat-math-1"]!)).toBe(false);
    expect(isCorrect("1.3333333333", SAT_MATH_KEY["sat-math-2"]!)).toBe(true);
    expect(isCorrect("3.5", SAT_MATH_KEY["sat-math-18"]!)).toBe(true);
    expect(isCorrect("14π", SAT_MATH_KEY["sat-math-27"]!)).toBe(true);
    expect(isCorrect("−8", SAT_MATH_KEY["sat-math-14"]!)).toBe(true);
    expect(isCorrect("113", SAT_MATH_KEY["sat-math-30"]!)).toBe(false);
    expect(parseNumericAnswer("2/0")).toBeNull();
    expect(parseNumericAnswer("not a number")).toBeNull();
    expect(
      scoreQuiz(SAT_MATH_QUESTIONS, { "sat-math-1": "4", "sat-math-4": "B" }, SAT_MATH_KEY).correct,
    ).toBe(2);
  });
  it("scores correct count", () => {
    const r = scoreQuiz(READING_QUESTIONS, { r1: "B", r2: "A" }, READING_KEY);
    expect(r.correct).toBe(1);
    expect(r.total).toBe(10);
    expect(r.byType["mcq"]).toEqual({ c: 1, t: 2 });
  });
  it("selects a quick practice set by question type and counts its actual items", () => {
    const quick = selectQuestions(READING_QUESTIONS, { questionType: "mcq", questionCount: 2 });
    expect(quick.map(({ id }) => id)).toEqual(["r1", "r2"]);
    expect(scoreQuiz(quick, { r1: "B" }, READING_KEY)).toMatchObject({
      correct: 1,
      total: 2,
      byType: { mcq: { c: 1, t: 2 } },
    });
    const satDomains = scoreQuiz(SAT_RW_QUESTIONS.slice(0, 1), { "sat-rw-1": "B" }, SAT_RW_KEY);
    expect(Object.values(satDomains.byDomain).reduce((sum, domain) => sum + domain.t, 0)).toBe(1);
  });
  it("excludes unanswered responses from correct answers and safely ignores invalid or duplicate keys", () => {
    const q = {
      id: "one",
      type: "mcq" as const,
      prompt: "Choose",
      options: [{ value: "A", label: "A" }],
    };
    const missing = { id: "missing", type: "completion" as const, prompt: "Complete" };
    const invalid = { id: "bad", type: "completion" as const, prompt: "Complete" };
    const score = scoreQuiz(
      [q, missing, invalid, q],
      {},
      {
        one: { accepted: ["A"], display: "A", evidence: "line", explanation: "because" },
        bad: { accepted: [], display: "", evidence: "", explanation: "" },
      },
    );
    expect(score).toMatchObject({ correct: 0, total: 1, byType: { mcq: { c: 0, t: 1 } } });
    expect(score.unscoredIds).toEqual(["missing", "bad", "one"]);
  });
  it("validates real banks and identifies malformed or orphaned answer keys", () => {
    expect(validateQuestionBank(READING_QUESTIONS, READING_KEY)).toEqual([]);
    expect(validateQuestionBank(LISTENING_QUESTIONS, LISTENING_KEY)).toEqual([]);
    expect(validateQuestionBank(SAT_RW_QUESTIONS, SAT_RW_KEY)).toEqual([]);
    expect(validateQuestionBank(SAT_MATH_QUESTIONS, SAT_MATH_KEY)).toEqual([]);
    const issues = validateQuestionBank(
      [
        { id: "x", type: "mcq", prompt: "Choose", options: [{ value: "A", label: "A" }] },
        { id: "y", type: "completion", prompt: "Complete" },
      ],
      {
        x: { accepted: ["Z"], display: "Z", evidence: "evidence", explanation: "explanation" },
        y: { accepted: [], display: "", evidence: "", explanation: "" },
        extra: { accepted: ["A"], display: "A", evidence: "e", explanation: "e" },
      },
    );
    expect(issues.map(({ issue }) => issue)).toEqual([
      "invalid-options",
      "invalid-key",
      "orphan-key",
    ]);
  });
  it("uses distinct IELTS public reference anchors and withholds bands for short practice", () => {
    expect(IELTS_BAND_ANCHORS.listening.find((anchor) => anchor.band === 7)?.correct).toBe(30);
    expect(
      IELTS_BAND_ANCHORS["reading-academic"].find((anchor) => anchor.band === 5)?.correct,
    ).toBe(15);
    expect(IELTS_BAND_ANCHORS["reading-general"].find((anchor) => anchor.band === 5)?.correct).toBe(
      23,
    );
    expect(getIELTSBandReference(23, 40, "listening")?.label).toBe("typical Band 6 reference");
    expect(getIELTSBandReference(27, 40, "listening")?.label).toContain("Band 6 and Band 7");
    expect(getIELTSBandReference(8, 10, "reading-academic")).toBeNull();
    expect(getIELTSBandReference(30, 39, "reading-general")).toBeNull();
  });
  it("saves a writing practice attempt without inventing a correctness score", () => {
    localStorage.clear();
    expect(
      saveAttempt({ skill: "writing", title: "Task 2", durationSec: 120, note: "provisional" }),
    ).toBe(true);
    expect(loadAttempts()).toMatchObject([{ skill: "writing", title: "Task 2", durationSec: 120 }]);
    expect(loadAttempts()[0]?.correct).toBeUndefined();
    localStorage.clear();
  });
  it("continues reading legacy local attempts with no new domain or band fields", () => {
    localStorage.setItem(
      "bandpilot.attempts.v1",
      JSON.stringify([
        {
          id: "legacy-1",
          skill: "reading",
          title: "Legacy practice",
          date: "2025-01-01T00:00:00.000Z",
          durationSec: 60,
          correct: 4,
          total: 10,
          byType: { mcq: { c: 2, t: 5 } },
        },
      ]),
    );
    expect(loadAttempts()).toMatchObject([
      { id: "legacy-1", correct: 4, total: 10, byType: { mcq: { c: 2, t: 5 } } },
    ]);
    expect(loadAttempts()[0]?.byDomain).toBeUndefined();
    expect(loadAttempts()[0]?.bandReference).toBeUndefined();
    localStorage.clear();
  });
  it("streak counts only consecutive days", () => {
    const today = new Date(2026, 9, 22, 12);
    const d = (n: number) => new Date(2026, 9, 22 - n, 10).toISOString();
    expect(computeStreak([{ date: d(0) }, { date: d(1) }, { date: d(3) }], today)).toBe(2);
    expect(computeStreak([], today)).toBe(0);
  });
  it("writing check flags under-length task 2", () => {
    expect(analyseWriting("Short essay.", 250).checks[0]?.ok).toBe(false);
    expect(analyseWriting("Short essay.", 250).criteria).toHaveLength(4);
    expect(analyseWriting("Short essay.", 250).criteria[0]?.signal).toBe("practice-target");
  });
});
