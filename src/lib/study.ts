import { useEffect, useState } from "react";
import { z } from "zod";
import { words } from "@/content/words";

const card = z.object({
  saved: z.boolean(),
  stage: z.number().int().min(0).max(6),
  due: z.number().nonnegative(),
  reviews: z.number().int().nonnegative(),
});
export type Card = z.infer<typeof card>;
export const emptyCard: Card = { saved: false, stage: 0, due: 0, reviews: 0 };
const study = z.object({
  goal: z.number().int().min(1).max(20).default(3),
  cards: z.record(card).default({}),
  recent: z.string().default(""),
  events: z
    .array(
      z.object({
        date: z.string().datetime(),
        id: z.string(),
        missed: z.array(z.number().int().nonnegative()),
        total: z.number().int().nonnegative(),
        seconds: z.number().nonnegative(),
      }),
    )
    .default([]),
  placement: z.array(z.string()).default([]),
  levelFilter: z.string().default(""),
});
type Study = z.infer<typeof study>;
type Event = Study["events"][number];
export function reviewCard(previous: Card, known: boolean, now = Date.now()): Card {
  const stage = known ? Math.min(previous.stage + 1, 6) : 0;
  return {
    saved: previous.saved,
    stage,
    reviews: previous.reviews + 1,
    due: now + (stage ? [0, 1, 3, 7, 14, 30, 60][stage]! * 86400000 : 600000),
  };
}
export function dueCards(data: Study, now = Date.now()) {
  return words
    .filter((w) => {
      const c = data.cards[w.id];
      return c && c.reviews > 0 && c.due <= now;
    })
    .sort((a, b) => data.cards[a.id]!.due - data.cards[b.id]!.due);
}
export function record(data: Study, event: Omit<Event, "date">) {
  return {
    ...data,
    events: [{ ...event, date: new Date().toISOString() }, ...data.events].slice(0, 500),
  };
}
const key = "bandpilot.study.v1";
function read() {
  const raw = localStorage.getItem(key);
  return study.strict().parse(raw === null ? {} : JSON.parse(raw));
}
export function useStudy() {
  const [data, set] = useState(() => study.parse({}));
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    function load() {
      try {
        set(read());
        setError(false);
      } catch {
        setError(true);
      }
      setReady(true);
    }
    load();
    window.addEventListener("storage", load);
    window.addEventListener(key, load);
    return () => {
      window.removeEventListener("storage", load);
      window.removeEventListener(key, load);
    };
  }, []);
  function update(change: (previous: Study) => Study) {
    try {
      const next = change(read());
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(key));
      return true;
    } catch {
      setError(true);
      set(change(data));
      return false;
    }
  }
  return { data, update, error, ready };
}
export function todayCount(dates: string[], now = new Date()) {
  return dates.filter((date) => new Date(date).toDateString() === now.toDateString()).length;
}
