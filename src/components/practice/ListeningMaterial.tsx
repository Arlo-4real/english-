import { useRef, useState } from "react";
import { LISTENING_AUDIO, LISTENING_SCRIPT } from "@/content/listening";
export function ListeningMaterial({ submitted }: { submitted: boolean }) {
  const [show, setShow] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState("");

  function replay() {
    const audio = audioRef.current;
    if (!audio) return;
    setError("");
    audio.currentTime = 0;
    void audio.play().catch(() => {
      setError("Не удалось воспроизвести запись. Попробуйте ещё раз или откройте транскрипт.");
    });
  }

  return (
    <section className="card-surface p-6" aria-labelledby="listening-material-title">
      <p className="eyebrow">Аудиозадание</p>
      <h2 id="listening-material-title" className="mt-2 text-xl font-semibold">
        Community gardening workshop
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Синтетическая запись BandPilot. Сначала попробуйте на слух, затем сверьтесь с текстом.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <audio
          ref={audioRef}
          controls
          preload="metadata"
          className="w-full"
          aria-label="Community gardening workshop original listening practice"
          onError={() =>
            setError("Аудиофайл недоступен. Проверьте соединение или откройте транскрипт.")
          }
        >
          <source src={LISTENING_AUDIO.src} type="audio/wav" />
          Ваш браузер не поддерживает встроенное воспроизведение аудио.
        </audio>
        <button type="button" className="btn btn-outline" onClick={replay}>
          Начать сначала
        </button>
      </div>
      {error && (
        <p role="status" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Источник: {LISTENING_AUDIO.source}</p>
      {!submitted && (
        <button
          className="btn btn-outline mt-3"
          aria-expanded={show}
          onClick={() => setShow(!show)}
        >
          {show ? "Скрыть текст" : "Открыть текст"}
        </button>
      )}
      {(submitted || show) && (
        <div className="mt-6 border-t pt-5" aria-labelledby="transcript-title">
          <h3 id="transcript-title" className="font-semibold">
            Текст объявления
          </h3>
          <ol className="mt-3 space-y-3" lang="en">
            {LISTENING_SCRIPT.map(({ speaker, text }, index) => (
              <li key={index} className="text-sm leading-relaxed">
                <strong className="mr-2">{speaker}:</strong>
                {text}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
