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

export function loadAttempts(): Attempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Attempt[]) : [];
  } catch {
    return [];
  }
}

export function saveAttempt(a: Omit<Attempt, "id" | "date">): boolean {
  try {
    const list = loadAttempts();
    list.unshift({
      ...a,
      id: `${Date.now()}-${Math.floor(performance.now())}`,
      date: new Date().toISOString(),
    });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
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
