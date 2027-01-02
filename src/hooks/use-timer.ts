import { useCallback, useEffect, useRef, useState } from "react";

/** Countdown (limit>0) or stopwatch (limit=0). */
export function useTimer(limitSec: number, onExpire?: () => void) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const expireRef = useRef(onExpire);
  expireRef.current = onExpire;

  useEffect(() => {
    if (!running) return;
    let last = Date.now();
    const id = window.setInterval(() => {
      const ticks = Math.floor((Date.now() - last) / 1000);
      if (ticks < 1) return;
      last += ticks * 1000;
      setElapsed((e) => (limitSec > 0 ? Math.min(limitSec, e + ticks) : e + ticks));
    }, 500);
    return () => window.clearInterval(id);
  }, [limitSec, running]);

  useEffect(() => {
    if (limitSec > 0 && running && elapsed >= limitSec) {
      setRunning(false);
      expireRef.current?.();
    }
  }, [elapsed, limitSec, running]);

  const restore = useCallback((elapsedSec: number, resume = true) => {
    setElapsed(Number.isFinite(elapsedSec) ? Math.max(0, Math.floor(elapsedSec)) : 0);
    setRunning(resume);
  }, []);

  return {
    elapsed,
    remaining: limitSec > 0 ? Math.max(0, limitSec - elapsed) : elapsed,
    running,
    start: () => setRunning(true),
    pause: () => setRunning(false),
    restore,
    reset: () => {
      setRunning(false);
      setElapsed(0);
    },
  };
}
