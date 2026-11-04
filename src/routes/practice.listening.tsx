import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { QuizRunner } from "@/components/practice/QuizRunner";
import {
  LISTENING_KEY,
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
          "Оригинальный мини-тест IELTS Listening с синтетической демо-озвучкой и разбором ответов.",
      },
      { property: "og:title", content: "Listening мини-тест — BandPilot" },
      {
        property: "og:description",
        content: "Пять вопросов, синтетическая озвучка и объяснения ответов.",
      },
    ],
  }),
  component: ListeningPage,
});

function ListeningPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Неофициальный мини-тест" title="Listening: Community Gardening Workshop">
        Оригинальный диалог и вопросы. Озвучка создаётся браузером и служит демонстрацией, а не
        официальной записью IELTS.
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
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");

  useEffect(
    () => () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window)
        window.speechSynthesis.cancel();
    },
    [],
  );

  function stop() {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  function play() {
    setError("");
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      setError(
        "В этом браузере недоступна синтетическая озвучка. Можно продолжить тест без аудио.",
      );
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      LISTENING_SCRIPT.map(({ speaker, text }) => `${speaker}: ${text}`).join("\n"),
    );
    utterance.lang = "en-GB";
    utterance.rate = 0.92;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => {
      setSpeaking(false);
      setError("Не удалось запустить озвучку. Попробуйте ещё раз или продолжите без аудио.");
    };
    window.speechSynthesis.speak(utterance);
  }

  return (
    <section className="card-surface p-6" aria-labelledby="listening-material-title">
      <p className="eyebrow">Демо-аудио</p>
      <h2 id="listening-material-title" className="mt-2 text-xl font-semibold">
        Community gardening workshop
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Синтетическая озвучка средствами браузера — это демонстрация, не официальное аудио IELTS.
        Транскрипт откроется после сдачи теста.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {speaking ? (
          <button type="button" className="btn btn-outline" onClick={stop}>
            Остановить аудио
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={play}>
            Прослушать / повторить
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {speaking ? "Воспроизводится демо-аудио" : ""}
      </p>
      {error && (
        <p role="status" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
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
