import { useEffect, useRef, useState } from "react";
import { Mic, Play, RotateCcw, Square } from "lucide-react";
export function Listen({ script, onReveal }: { script: string; onReveal?: () => void }) {
  const [status, setStatus] = useState("idle");
  const [open, setOpen] = useState(false);
  const [slow, setSlow] = useState(false);
  const [position, setPosition] = useState(0);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(
    () => () => {
      if (current.current) {
        current.current = null;
        window.speechSynthesis?.cancel();
      }
    },
    [],
  );
  function play() {
    try {
      const engine = window.speechSynthesis;
      current.current = null;
      engine.cancel();
      const u = new SpeechSynthesisUtterance(script);
      current.current = u;
      u.lang = "en-US";
      u.rate = slow ? 0.73 : 0.94;
      u.onend = () => {
        if (current.current === u) {
          setStatus("idle");
          setPosition(script.length);
        }
      };
      u.onboundary = (e) => {
        if (current.current === u) setPosition(e.charIndex);
      };
      u.onerror = () => {
        if (current.current === u) setStatus("error");
      };
      setPosition(0);
      setStatus("playing");
      engine.speak(u);
    } catch {
      setStatus("error");
    }
  }
  return (
    <div className="soft space-y-3">
      <p className="eyebrow">Синтез речи в браузере</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={play}>
          {status === "idle" ? <Play /> : <RotateCcw />}Прослушать
        </button>
        {["paused", "playing"].includes(status) && (
          <button
            className="btn btn-outline"
            onClick={() => {
              if (status === "paused") {
                speechSynthesis.resume();
                setStatus("playing");
              } else {
                speechSynthesis.pause();
                setStatus("paused");
              }
            }}
          >
            {status === "paused" ? "Продолжить" : "Пауза"}
          </button>
        )}
        <button className="btn btn-outline" aria-pressed={slow} onClick={() => setSlow(!slow)}>
          {slow ? "Медленно" : "Обычная скорость"}
        </button>
        <button
          className="btn btn-ghost"
          aria-expanded={open}
          onClick={() => {
            if (!open) onReveal?.();
            setOpen(!open);
          }}
        >
          {open ? "Скрыть текст" : "Открыть текст"}
        </button>
      </div>
      <progress
        className="meter"
        aria-label="Позиция в тексте"
        max={script.length}
        value={position}
      />
      {status === "error" && (
        <p role="status">Озвучка недоступна. Откройте текст, чтобы выполнить задание.</p>
      )}
      {open && <p lang="en">{script}</p>}
    </div>
  );
}

export function Recorder() {
  const live = useRef<MediaRecorder | null>(null);
  const active = useRef(true);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      live.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function start() {
    setBusy(true);
    setError("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      const parts: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        if (active.current) {
          setRecording(false);
          if (parts.length)
            setUrl(URL.createObjectURL(new Blob(parts, { type: recorder.mimeType })));
          else setError("Запись пуста. Проверьте микрофон.");
        }
      };
      recorder.start();
      live.current = recorder;
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setError("Микрофон недоступен. Проверьте разрешение или ответьте вслух без записи.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="soft my-4 space-y-3">
      <p className="text-sm">
        Запись по желанию. Скачайте её до выхода из задания. Голос остаётся на устройстве.
      </p>
      <div className="flex flex-wrap gap-2">
        {recording ? (
          <button className="btn btn-primary" onClick={() => live.current?.stop()}>
            <Square />
            Остановить запись
          </button>
        ) : !url ? (
          <button className="btn btn-outline" onClick={start} disabled={busy}>
            <Mic />
            {busy ? "Доступ к микрофону…" : "Записать ответ"}
          </button>
        ) : (
          <>
            <audio controls src={url} aria-label="Ваша запись" />
            <a
              download={
                "BandPilot." +
                (live.current?.mimeType.includes("mp4")
                  ? "m4a"
                  : live.current?.mimeType.includes("ogg")
                    ? "ogg"
                    : "webm")
              }
              href={url}
              className="btn btn-primary"
            >
              Скачать
            </a>
            <button className="btn btn-outline" onClick={() => setUrl("")}>
              Удалить запись
            </button>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
