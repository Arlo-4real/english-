import { Recorder } from "@/components/practice/Voice";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageIntro } from "@/components/site/SiteChrome";
import { useTimer } from "@/hooks/use-timer";
import { formatTime, saveAttempt, useLocalString } from "@/lib/storage";

export const Route = createFileRoute("/practice/speaking")({
  head: () => ({
    meta: [
      { title: "Speaking practice — BandPilot" },
      {
        name: "description",
        content: "Оригинальные IELTS Speaking prompts с таймерами и самооценкой.",
      },
    ],
  }),
  component: SpeakingPage,
});

const PARTS = [
  {
    id: "part1",
    label: "Part 1",
    title: "Short questions",
    preparation: 20,
    response: 40,
    prompts: [
      "What do you usually do at the weekend?",
      "Is there a public place in your neighbourhood that you often visit?",
      "Do you prefer to plan your free time or decide what to do spontaneously?",
    ],
  },
  {
    id: "part2",
    label: "Part 2",
    title: "Long turn",
    preparation: 60,
    response: 120,
    prompts: [
      "Describe a public place where you enjoy spending time. You should say where it is, when you go there, what you do there, and explain why you enjoy it.",
    ],
  },
  {
    id: "part3",
    label: "Part 3",
    title: "Discussion",
    preparation: 30,
    response: 90,
    prompts: [
      "Why are parks and other public spaces important in cities?",
      "How should local governments decide which public spaces to improve?",
      "Do you think people use public spaces differently now than they did in the past? Why?",
    ],
  },
] as const;

const SELF_REVIEW = [
  "I answered the prompt directly and stayed on topic.",
  "I developed my answer with reasons or a specific example.",
  "I organised my ideas so a listener could follow them.",
  "I noticed one pronunciation or language point to practise next time.",
];

function SpeakingPage() {
  const [partIndex, setPartIndex] = useState(0);
  const [promptIndex, setPromptIndex] = useState(0);
  const [checked, setChecked] = useState<boolean[]>([]);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const {
    value: noteValue,
    setValue: setNoteValue,
    persist: persistNotes,
    loaded: notesLoaded,
  } = useLocalString("bandpilot.speaking.notes");
  const part = PARTS[partIndex]!;
  const prepTimer = useTimer(part.preparation);
  const responseTimer = useTimer(part.response);
  const prompt = part.prompts[promptIndex]!;
  const reviewComplete = checked.length === SELF_REVIEW.length && checked.every(Boolean);

  const [noteError, setNoteError] = useState(false);

  function selectPart(index: number) {
    setPartIndex(index);
    setPromptIndex(0);
    setChecked([]);
    setSaved(false);
    setSaveError(false);
    prepTimer.reset();
    responseTimer.reset();
  }

  function completeReview() {
    if (saved || !reviewComplete) return;
    prepTimer.pause();
    responseTimer.pause();
    const ok = saveAttempt({
      skill: "speaking",
      title: `Speaking · ${part.label} self-review`,
      durationSec: prepTimer.elapsed + responseTimer.elapsed,
      note: "Self-review completed; no automatic speaking score or recording",
    });
    setSaveError(!ok);
    setSaved(ok);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <PageIntro
        eyebrow="IELTS Speaking practice"
        title="Говорите, записывайте идеи, замечайте прогресс"
      >
        Три части, таймеры и самооценка. Можно записать ответ для себя, автоматической оценки речи
        нет.
      </PageIntro>

      <div className="mb-6 flex flex-wrap gap-2" aria-label="Выбор части Speaking">
        {PARTS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={`btn ${partIndex === index ? "btn-primary" : "btn-outline"}`}
            aria-pressed={partIndex === index}
            onClick={() => selectPart(index)}
          >
            {item.label} · {item.title}
          </button>
        ))}
      </div>

      <section className="glass-panel p-6 md:p-8" aria-labelledby="speaking-prompt-title">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{part.label} · оригинальный prompt</p>
            <h2 id="speaking-prompt-title" className="mt-2 text-2xl font-semibold">
              Prompt {promptIndex + 1} of {part.prompts.length}
            </h2>
          </div>
          {part.prompts.length > 1 && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setPromptIndex((current) => (current + 1) % part.prompts.length);
                setChecked([]);
                setSaved(false);
                setSaveError(false);
                prepTimer.reset();
                responseTimer.reset();
              }}
            >
              Другой prompt
            </button>
          )}
        </div>
        <p className="mt-5 rounded-2xl border border-white/70 bg-white/55 p-5 text-lg leading-8">
          {prompt}
        </p>

        <p className="mt-3">
          {
            [
              "Ответ → причина → личный пример. I usually … because …",
              "Место → случай → впечатление. What stands out is … • Would you take a visitor there?",
              "Позиция → пример → оговорка. On balance … although … • Who benefits most?",
            ][partIndex]
          }
        </p>
        <Recorder key={part.id + promptIndex} />
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <TimerCard
            title="Подготовка"
            timer={prepTimer}
            seconds={part.preparation}
            onStart={() => {
              responseTimer.pause();
              prepTimer.start();
            }}
            onPause={prepTimer.pause}
            onReset={prepTimer.reset}
          />
          <TimerCard
            title="Устный ответ"
            timer={responseTimer}
            seconds={part.response}
            onStart={() => {
              prepTimer.pause();
              responseTimer.start();
            }}
            onPause={responseTimer.pause}
            onReset={responseTimer.reset}
          />
        </div>

        <label htmlFor="speaking-notes" className="mt-6 block font-semibold">
          Заметки после устного ответа
        </label>
        <textarea
          id="speaking-notes"
          className="mt-2 min-h-36 w-full border p-4 leading-relaxed"
          placeholder="Запишите ключевые идеи или фразу, которую хотите улучшить…"
          disabled={!notesLoaded}
          value={noteValue}
          onChange={(event) => {
            setNoteValue(event.target.value);
            setNoteError(!persistNotes(event.target.value));
            setSaved(false);
            setSaveError(false);
          }}
        />
        <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
          {noteError
            ? "Не удалось сохранить заметки. Скопируйте текст."
            : notesLoaded
              ? "Заметки сохраняются в этом браузере."
              : "Загружаю заметки…"}
        </p>

        <fieldset className="mt-7 space-y-2">
          <legend className="font-semibold">Самооценка после ответа</legend>
          {SELF_REVIEW.map((item, index) => (
            <label
              key={item}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/70 bg-white/50 p-3"
            >
              <input
                type="checkbox"
                className="mt-1"
                checked={checked[index] ?? false}
                onChange={(event) =>
                  setChecked((current) =>
                    SELF_REVIEW.map((_, currentIndex) =>
                      currentIndex === index
                        ? event.target.checked
                        : (current[currentIndex] ?? false),
                    ),
                  )
                }
              />
              <span className="text-sm">{item}</span>
            </label>
          ))}
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!reviewComplete || saved}
            onClick={completeReview}
          >
            {saved ? "Практика сохранена" : "Сохранить self-review"}
          </button>
          <span className="text-sm text-muted-foreground">
            Сохранится факт практики, без оценки произношения или fluency.
          </span>
        </div>
        {saveError && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Не удалось сохранить Speaking practice в локальной истории.
          </p>
        )}
      </section>
    </div>
  );
}

function TimerCard({
  title,
  timer,
  seconds,
  onStart,
  onPause,
  onReset,
}: {
  title: string;
  timer: ReturnType<typeof useTimer>;
  seconds: number;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}) {
  return (
    <div className="card-surface p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 font-mono text-3xl font-semibold" aria-live="polite">
        {formatTime(timer.remaining)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Ориентир · {formatTime(seconds)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {timer.running ? (
          <button type="button" className="btn btn-outline" onClick={onPause}>
            Пауза
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-outline"
            onClick={onStart}
            disabled={!timer.remaining}
          >
            Запустить
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          Сбросить
        </button>
      </div>
    </div>
  );
}
