import type { AnswerKey, Option, Question } from "@/lib/quiz";

export type SatDifficulty = "easy" | "medium" | "hard";
export type SatQuestion = Question & { domain: string; difficulty: SatDifficulty };
export type SatKeyData = readonly [
  id: string,
  accepted: readonly string[],
  display: string,
  evidence: string,
  explanation: string,
];

export function satMcq(
  id: string,
  domain: string,
  difficulty: SatDifficulty,
  prompt: string,
  choices: readonly [string, string, string, string],
): SatQuestion {
  const letters = ["A", "B", "C", "D"];
  const options: Option[] = choices.map((label, index) => ({ value: letters[index]!, label }));
  return { id, type: "mcq", domain, difficulty, prompt, options };
}

export function satNumeric(
  id: string,
  domain: string,
  difficulty: SatDifficulty,
  prompt: string,
): SatQuestion {
  return { id, type: "numeric", domain, difficulty, prompt, hint: "Введите число" };
}

export function makeSatKey(
  rows: readonly SatKeyData[],
  numericIds: readonly string[] = [],
): AnswerKey {
  return Object.fromEntries(
    rows.map(([id, accepted, display, evidence, explanation]) => [
      id,
      { accepted: [...accepted], display, evidence, explanation, numeric: numericIds.includes(id) },
    ]),
  );
}
