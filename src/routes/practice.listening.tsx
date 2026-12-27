import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { QuizRunner } from "@/components/practice/QuizRunner";
import {
  LISTENING_KEY,
  LISTENING_AUDIO,
  LISTENING_QUESTIONS,
  LISTENING_SCRIPT,
  LISTENING_TITLE,
} from "@/content/listening";

export const Route = createFileRoute("/practice/listening")({
  head: () => ({
    meta: [
      { title: "Listening мини-тест — BandPilot" },
      {
        name: "description",
        content:
          "Оригинальный тренировочный Listening с аудиозаписью, вопросами, повтором и разбором ответов.",
      },
      { property: "og:title", content: "Listening мини-тест — BandPilot" },
      {
        property: "og:description",
        content: "Пять вопросов по оригинальной записи и объяснения ответов.",
      },
    ],
  }),
  component: ListeningPage,
});

function ListeningPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Неофициальный мини-тест" title="Listening: Community Gardening Workshop">
        Оригинальная аудиозапись, пять вопросов и разбор после ответа. Это самостоятельная практика,
        а не официальная запись IELTS.
      </PageIntro>
      <QuizRunner
        skill="listening"
        title={LISTENING_TITLE}
        questions={LISTENING_QUESTIONS}
        answerKey={LISTENING_KEY}
        ieltsSection="listening"
        modes={[
          { id: "std", label: "Стандарт", description: "10 минут", seconds: 600 },
          { id: "fast", label: "Интенсив", description: "5 минут", seconds: 300 },
          { id: "free", label: "Без лимита", description: "Секундомер", seconds: 0 },
          {
            id: "quick-completion",
            label: "Quick · Completion",
            description: "2 вопроса · немедленный разбор",
            seconds: 240,
            questionCount: 2,
            questionType: "completion",
            immediateFeedback: true,
          },
        ]}
        material={(submitted) => <ListeningMaterial submitted={submitted} />}
      />
    </div>
  );
}

function ListeningMaterial({ submitted }: { submitted: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState("");

  function replay() {
    const audio = audioRef.current;
    if (!audio) return;
    setError("");
    audio.currentTime = 0;
    void audio.play().catch(() => {
      setError(
        "Не удалось воспроизвести запись. Попробуйте ещё раз или откройте транскрипт после теста.",
      );
    });
  }

  return (
    <section className="card-surface p-6" aria-labelledby="listening-material-title">
      <p className="eyebrow">Аудиозадание</p>
      <h2 id="listening-material-title" className="mt-2 text-xl font-semibold">
        Community gardening workshop
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Запись создана специально для BandPilot и не взята из стороннего источника. Это оригинальный
        синтетический учебный материал, а не официальное аудио IELTS. Транскрипт откроется после
        отправки ответов.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <audio
          ref={audioRef}
          controls
          preload="metadata"
          className="w-full"
          aria-label="Community gardening workshop original listening practice"
          onError={() =>
            setError(
              "Аудиофайл недоступен. Проверьте соединение или откройте транскрипт после теста.",
            )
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
      {submitted && (
        <div className="mt-6 border-t pt-5" aria-labelledby="transcript-title">
          <h3 id="transcript-title" className="font-semibold">
            Транскрипт диалога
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
