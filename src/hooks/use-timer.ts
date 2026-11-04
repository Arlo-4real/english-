import { useCallback, useEffect, useRef, useState } from "react";

/** Countdown (limit>0) or stopwatch (limit=0). */
export function useTimer(limitSec: number, onExpire?: () => void) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const expireRef = useRef(onExpire);
  expireRef.current = onExpire;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(
      () => setElapsed((e) => (limitSec > 0 ? Math.min(e + 1, limitSec) : e + 1)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [limitSec, running]);

  useEffect(() => {
    if (limitSec > 0 && running && elapsed >= limitSec) {
      setRunning(false);
      expireRef.current?.();
    }
  }, [elapsed, limitSec, running]);

  const restore = useCallback((elapsedSec: number) => {
    setElapsed(Number.isFinite(elapsedSec) ? Math.max(0, Math.floor(elapsedSec)) : 0);
    setRunning(true);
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
