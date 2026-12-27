import { useCallback, useEffect, useState } from "react";

export type Skill =
  "reading" | "listening" | "writing" | "speaking" | "sat-reading-writing" | "sat-math";

export const SKILL_LABEL: Record<Skill, string> = {
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
  speaking: "Speaking",
  "sat-reading-writing": "SAT Reading and Writing",
  "sat-math": "SAT Math",
};

export interface Attempt {
  id: string;
  skill: Skill;
  title: string;
  date: string; // ISO
  durationSec: number;
  correct?: number;
  total?: number;
  /** per question-type results, e.g. { tfng: { c: 2, t: 3 } } */
  byType?: Record<string, { c: number; t: number }>;
  /** SAT skill-domain results; optional to keep existing v1 attempts readable. */
  byDomain?: Record<string, { c: number; t: number }>;
  /** Approximate public IELTS reference text, not an official score. */
  bandReference?: string;
  note?: string;
  mistakes?: Array<{
    questionId: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    explanation: string;
    evidence: string;
    type: string;
    domain?: string;
  }>;
}

const KEY = "bandpilot.attempts.v1";
const EVT = "bandpilot:attempts";
const MAX_ATTEMPTS = 200;
const SKILLS: readonly Skill[] = [
  "reading",
  "listening",
  "writing",
  "speaking",
  "sat-reading-writing",
  "sat-math",
];

function isSkill(value: unknown): value is Skill {
  return SKILLS.some((skill) => skill === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function normalizeBreakdown(value: unknown): Record<string, { c: number; t: number }> | undefined {
  if (!isRecord(value)) return undefined;

  const normalized = Object.fromEntries(
    Object.entries(value).flatMap(([key, entry]) => {
      if (!isNonEmptyString(key) || !isRecord(entry)) return [];
      const { c, t } = entry;
      return isCount(c) && isCount(t) && t > 0 && c <= t ? [[key, { c, t }]] : [];
    }),
  );
  return normalized;
}

function normalizeMistakes(value: unknown): Attempt["mistakes"] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((mistake) => {
    if (!isRecord(mistake)) return [];
    const { questionId, prompt, userAnswer, correctAnswer, explanation, evidence, type, domain } =
      mistake;
    if (
      !isNonEmptyString(questionId) ||
      !isNonEmptyString(prompt) ||
      typeof userAnswer !== "string" ||
      !isNonEmptyString(correctAnswer) ||
      !isNonEmptyString(explanation) ||
      !isNonEmptyString(evidence) ||
      !isNonEmptyString(type)
    ) {
      return [];
    }

    return [
      {
        questionId,
        prompt,
        userAnswer,
        correctAnswer,
        explanation,
        evidence,
        type,
        ...(isNonEmptyString(domain) ? { domain } : {}),
      },
    ];
  });
}

function normalizeAttempt(value: unknown): Attempt | null {
  if (!isRecord(value)) return null;
  const { id, skill, title, date, durationSec } = value;
  if (
    !isNonEmptyString(id) ||
    !isSkill(skill) ||
    !isNonEmptyString(title) ||
    typeof date !== "string" ||
    !Number.isFinite(Date.parse(date)) ||
    typeof durationSec !== "number" ||
    !Number.isFinite(durationSec) ||
    durationSec < 0
  ) {
    return null;
  }

  const normalized: Attempt = { id, skill, title, date, durationSec };
  const correct = value["correct"];
  const total = value["total"];
  const correctIsValid = isCount(correct);
  const totalIsValid = isCount(total) && total > 0;
  if (!(correctIsValid && totalIsValid && correct > total)) {
    if (correctIsValid) normalized.correct = correct;
    if (totalIsValid) normalized.total = total;
  }

  const byType = normalizeBreakdown(value["byType"]);
  if (byType) normalized.byType = byType;
  const byDomain = normalizeBreakdown(value["byDomain"]);
  if (byDomain) normalized.byDomain = byDomain;
  if (typeof value["bandReference"] === "string" && value["bandReference"].trim()) {
    normalized.bandReference = value["bandReference"];
  }
  if (typeof value["note"] === "string") normalized.note = value["note"];

  const mistakes = normalizeMistakes(value["mistakes"]);
  if (mistakes) normalized.mistakes = mistakes;
  return normalized;
}

function readAttempts(): { ok: boolean; attempts: Attempt[] } {
  if (typeof window === "undefined") return { ok: true, attempts: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return { ok: true, attempts: [] };
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { ok: false, attempts: [] };

    return {
      ok: true,
      attempts: parsed
        .map(normalizeAttempt)
        .filter((attempt): attempt is Attempt => attempt !== null)
        .slice(0, MAX_ATTEMPTS),
    };
  } catch {
    return { ok: false, attempts: [] };
  }
}

export function loadAttempts(): Attempt[] {
  return readAttempts().attempts;
}

export function saveAttempt(a: Omit<Attempt, "id" | "date">): boolean {
  try {
    const stored = readAttempts();
    if (!stored.ok) return false;

    const attempt = normalizeAttempt({
      ...a,
      id: `${Date.now()}-${Math.floor(performance.now())}`,
      date: new Date().toISOString(),
    });
    if (!attempt) return false;

    localStorage.setItem(KEY, JSON.stringify([attempt, ...stored.attempts].slice(0, MAX_ATTEMPTS)));
    window.dispatchEvent(new Event(EVT));
    return true;
  } catch {
    return false;
  }
}

export function clearAttempts() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVT));
  } catch {
    /* ignore */
  }
}

export function useAttempts(): Attempt[] | null {
  const [list, setList] = useState<Attempt[] | null>(null);
  useEffect(() => {
    const sync = () => setList(loadAttempts());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return list;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Consecutive days with at least one attempt, ending today or yesterday. */
export function computeStreak(attempts: Pick<Attempt, "date">[], today = new Date()): number {
  const days = new Set(attempts.map((a) => dayKey(new Date(a.date))));
  const cursor = new Date(today);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function useLocalString(key: string, initial = "") {
  const [value, setValue] = useState(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const v = localStorage.getItem(key);
      setValue(v ?? initial);
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, [key, initial]);
  const persist = useCallback(
    (v: string) => {
      try {
        localStorage.setItem(key, v);
        return true;
      } catch {
        return false;
      }
    },
    [key],
  );
  return { value, setValue, persist, loaded };
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
