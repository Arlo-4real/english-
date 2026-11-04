export type QType = "mcq" | "tfng" | "matching" | "completion" | "numeric";

export const QTYPE_LABEL: Record<QType, string> = {
  mcq: "Multiple choice",
  tfng: "True / False / Not Given",
  matching: "Matching information",
  completion: "Sentence completion",
  numeric: "Numeric response",
};

export const QTYPE_ADVICE: Record<QType, string> = {
  mcq: "Сначала найдите в тексте фрагмент по ключевым словам вопроса, затем исключайте варианты, которые правдивы, но не отвечают на сам вопрос.",
  tfng: "FALSE — текст прямо противоречит утверждению; NOT GIVEN — информации нет. Не додумывайте: опирайтесь только на написанное.",
  matching:
    "Ищите не совпадающие слова, а смысл: перефразируйте вопрос своими словами и сверяйте с главной идеей каждого абзаца.",
  completion:
    "Проверьте лимит слов и грамматику: ответ должен встроиться в предложение. Копируйте слово из текста без изменений.",
  numeric:
    "Проверьте вычисления, подставив ответ обратно в условие. В числовом поле введите только число.",
};

export interface Option {
  value: string;
  label: string;
}

export interface Question {
  id: string;
  type: QType;
  prompt: string;
  options?: Option[];
  /** Optional curriculum metadata used by the SAT bank. */
  domain?: string;
  difficulty?: "easy" | "medium" | "hard";
  /** shown for completion: e.g. "ONE WORD ONLY" */
  hint?: string;
}

export interface KeyEntry {
  accepted: string[];
  display: string;
  explanation: string;
  evidence: string;
  /** Use numeric equivalence (including reduced fractions and multiples of π). */
  numeric?: boolean;
}

export type AnswerKey = Record<string, KeyEntry>;
export type Answers = Record<string, string>;

export function selectQuestions(
  questions: Question[],
  selection: { questionType?: QType | undefined; questionCount?: number | undefined } = {},
): Question[] {
  const filtered = selection.questionType
    ? questions.filter((question) => question.type === selection.questionType)
    : questions;
  const count = selection.questionCount;
  return count && Number.isInteger(count) && count > 0 ? filtered.slice(0, count) : filtered;
}

export const TFNG_OPTIONS: Option[] = [
  { value: "TRUE", label: "TRUE" },
  { value: "FALSE", label: "FALSE" },
  { value: "NOT GIVEN", label: "NOT GIVEN" },
];

export function normalize(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[\s.:,'"-]+/g, "");
}

export function isCorrect(given: string | undefined, entry: KeyEntry): boolean {
  if (!given || !given.trim()) return false;
  if (entry.numeric) {
    const actual = parseNumericAnswer(given);
    return (
      actual !== null &&
      entry.accepted.some((answer) => {
        const expected = parseNumericAnswer(answer);
        return (
          expected !== null && Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected))
        );
      })
    );
  }
  const g = normalize(given);
  return entry.accepted.some((a) => normalize(a) === g);
}

/** Parse the compact numeric forms accepted in student-produced Math responses. */
export function parseNumericAnswer(raw: string): number | null {
  const value = raw
    .trim()
    .toLowerCase()
    .replace(/[−–]/g, "-")
    .replace(/[$,\s]/g, "")
    .replace(/π/g, "pi");
  if (/^-?\d+(?:\.\d+)?\/-?\d+(?:\.\d+)?$/.test(value)) {
    const [numerator, denominator] = value.split("/").map(Number);
    if (denominator === 0) return null;
    return numerator! / denominator!;
  }
  const piMatch = value.match(/^(-?\d*(?:\.\d+)?)\*?pi$/);
  if (piMatch) {
    const coefficient = piMatch[1] === "" || piMatch[1] === "-" ? `${piMatch[1]}1` : piMatch[1]!;
    return Number(coefficient) * Math.PI;
  }
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

export interface ScoreResult {
  correct: number;
  total: number;
  byType: Record<string, { c: number; t: number }>;
  byDomain: Record<string, { c: number; t: number }>;
  unscoredIds: string[];
}

const QUESTION_TYPES = new Set<QType>(["mcq", "tfng", "matching", "completion", "numeric"]);

function hasValidKeyEntry(entry: KeyEntry | undefined): entry is KeyEntry {
  return Boolean(
    entry &&
    Array.isArray(entry.accepted) &&
    entry.accepted.length > 0 &&
    entry.accepted.every((answer) => typeof answer === "string" && answer.trim().length > 0) &&
    typeof entry.display === "string" &&
    entry.display.trim().length > 0 &&
    typeof entry.explanation === "string" &&
    entry.explanation.trim().length > 0 &&
    typeof entry.evidence === "string" &&
    entry.evidence.trim().length > 0,
  );
}

function hasValidQuestionOptions(question: Question, entry: KeyEntry): boolean {
  if (question.type !== "mcq" && question.type !== "matching" && question.type !== "tfng")
    return true;
  const options = question.options ?? [];
  const optionValues = new Set(options.map((option) => option.value));
  return (
    options.length > 0 &&
    optionValues.size === options.length &&
    entry.accepted.length === 1 &&
    entry.accepted.every((answer) => optionValues.has(answer))
  );
}

export type QuestionBankIssue = {
  id: string;
  issue:
    | "duplicate-id"
    | "invalid-type"
    | "missing-key"
    | "invalid-key"
    | "invalid-options"
    | "orphan-key";
};

/** Runtime integrity checks protect scoring from malformed or mismatched bank data. */
export function validateQuestionBank(questions: Question[], key: AnswerKey): QuestionBankIssue[] {
  const issues: QuestionBankIssue[] = [];
  const seenIds = new Set<string>();
  const questionIds = new Set(questions.map((question) => question.id));

  for (const question of questions) {
    if (seenIds.has(question.id)) issues.push({ id: question.id, issue: "duplicate-id" });
    seenIds.add(question.id);

    if (!question.id.trim() || !QUESTION_TYPES.has(question.type)) {
      issues.push({ id: question.id, issue: "invalid-type" });
    }

    const entry = key[question.id];
    if (!entry) {
      issues.push({ id: question.id, issue: "missing-key" });
      continue;
    }

    if (!hasValidKeyEntry(entry)) {
      issues.push({ id: question.id, issue: "invalid-key" });
      continue;
    }

    if (!hasValidQuestionOptions(question, entry)) {
      issues.push({ id: question.id, issue: "invalid-options" });
    }
  }

  for (const id of Object.keys(key)) {
    if (!questionIds.has(id)) issues.push({ id, issue: "orphan-key" });
  }

  return issues;
}

export function scoreQuiz(questions: Question[], answers: Answers, key: AnswerKey): ScoreResult {
  const byType: ScoreResult["byType"] = {};
  const byDomain: ScoreResult["byDomain"] = {};
  let correct = 0;
  let total = 0;
  const seenIds = new Set<string>();
  const unscoredIds: string[] = [];
  for (const q of questions) {
    if (seenIds.has(q.id)) {
      unscoredIds.push(q.id);
      continue;
    }
    seenIds.add(q.id);
    const entry = key[q.id];
    if (
      !QUESTION_TYPES.has(q.type) ||
      !hasValidKeyEntry(entry) ||
      !hasValidQuestionOptions(q, entry)
    ) {
      unscoredIds.push(q.id);
      continue;
    }
    const ok = isCorrect(answers[q.id], entry);
    const typeResult = (byType[q.type] ??= { c: 0, t: 0 });
    typeResult.t++;
    total++;
    if (q.domain) {
      const domainResult = (byDomain[q.domain] ??= { c: 0, t: 0 });
      domainResult.t++;
      if (ok) domainResult.c++;
    }
    if (ok) {
      typeResult.c++;
      correct++;
    }
  }
  return { correct, total, byType, byDomain, unscoredIds };
}
