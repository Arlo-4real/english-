import { useEffect, useMemo, useState } from "react";
import { PageIntro } from "@/components/site/SiteChrome";
import { useTimer } from "@/hooks/use-timer";
import { analyseWriting } from "@/lib/writing";
import { formatTime, saveAttempt, useLocalString } from "@/lib/storage";

type Task = "task1" | "task2";
const PROMPTS: Record<Task, { title: string; minimum: number; minutes: number; prompt: string }> = {
  task1: {
    title: "Task 1 · Academic",
    minimum: 150,
    minutes: 20,
    prompt:
      "The table shows household energy use in a city. Gas: 60% in 2000 and 35% in 2020; electricity: 25% and 40%; renewable sources: 15% and 25%. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
  },
  task2: {
    title: "Task 2 · Essay",
    minimum: 250,
    minutes: 40,
    prompt:
      "Some people believe that public transport should be free in all cities. To what extent do you agree or disagree? Give reasons for your answer and include relevant examples from your knowledge or experience.",
  },
};

export function WritingPage() {
  const [task, setTask] = useState<Task>("task2");
  const [draftError, setDraftError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const draft1 = useLocalString("bandpilot.writing.task1");
  const draft2 = useLocalString("bandpilot.writing.task2");
  const { value, setValue, persist, loaded } = task === "task1" ? draft1 : draft2;
  const prompt = PROMPTS[task];
  const timer = useTimer(prompt.minutes * 60);
  const analysis = useMemo(
    () => analyseWriting(value, prompt.minimum, task),
    [value, prompt.minimum, task],
  );

  useEffect(() => {
    if (!loaded) return;
    try {
      // Initialize a missing key only. A stale tab must never write its value on mount or task switch.
      const key = "bandpilot.writing." + task;
      if (localStorage.getItem(key) === null) localStorage.setItem(key, "");
    } catch {
      setDraftError(true);
    }
  }, [loaded, task]);

  function switchTask(next: Task) {
    if (next === task) return;
    timer.reset();
    setTask(next);
    setDraftError(false);
    setSaved(false);
    setSaveError(false);
  }

  function saveWritingPractice() {
    if (!value.trim() || saved) return;
    timer.pause();
    const ok = saveAttempt({
      skill: "writing",
      title: `${prompt.title} · provisional self-review`,
      durationSec: timer.elapsed,
      note: "Saved practice draft; no examiner band score",
    });
    setSaveError(!ok);
    setSaved(ok);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <PageIntro eyebrow="Writing practice" title="Writing: черновик и самоанализ" />
      <p className="mb-6 max-w-3xl text-muted-foreground">
        Черновик сохраняется в этом браузере. Ниже — предварительные сигналы по четырём критериям
        IELTS, а не экспертная оценка или официальный band score.
      </p>
      <div className="mb-6 flex flex-wrap gap-3" aria-label="Выбор задания">
        {(Object.keys(PROMPTS) as Task[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`btn ${task === key ? "btn-primary" : "btn-outline"}`}
            aria-pressed={task === key}
            onClick={() => switchTask(key)}
          >
            {PROMPTS[key].title}
          </button>
        ))}
      </div>
      <section className="card-surface p-6" aria-labelledby="writing-prompt">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="writing-prompt" className="text-xl font-semibold">
            Задание
          </h2>
          <div className="row" aria-label="Таймер">
            <span className="font-mono text-lg" aria-live="polite">
              {formatTime(timer.remaining)} {timer.running ? "осталось" : ""}
            </span>
            {timer.running ? (
              <button className="btn btn-outline" onClick={timer.pause}>
                Пауза
              </button>
            ) : (
              <button className="btn btn-outline" disabled={!timer.remaining} onClick={timer.start}>
                Начать таймер
              </button>
            )}
            <button className="btn btn-ghost" onClick={timer.reset}>
              Сбросить
            </button>
          </div>
        </div>
        <p className="mt-4 leading-relaxed">{prompt.prompt}</p>
        {task === "task1" ? (
          <table className="my-4 w-full text-left">
            <caption>Household energy use (%)</caption>
            <thead>
              <tr>
                <th>Source</th>
                <th>2000</th>
                <th>2020</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Gas", 60, 35],
                ["Electricity", 25, 40],
                ["Renewables", 15, 25],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((cell) => (
                    <td className="border-b p-2" key={cell}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        <details className="soft mt-4">
          <summary>План и самопроверка</summary>
          {(task === "task1"
            ? [
                "Перефразируйте задание. The table compares …",
                "Выделите главную тенденцию. Overall …",
                "Подкрепите два сравнения цифрами без догадок о причинах.",
              ]
            : [
                "Сформулируйте позицию. In my view …",
                "Раскройте причину и пример в каждом абзаце. For instance …",
                "Учтите возражение и вернитесь к тезису. Although …",
              ]
          ).map((x) => (
            <label key={x} className="choice mt-2">
              <input type="checkbox" />
              {x}
            </label>
          ))}
        </details>
        <label htmlFor="writing-draft" className="mt-6 block font-semibold">
          Ваш ответ
        </label>
        <textarea
          id="writing-draft"
          className="mt-2 min-h-72 w-full rounded-lg border bg-background p-4 leading-relaxed"
          placeholder="Напишите ответ на английском языке…"
          disabled={!loaded}
          value={value}
          onChange={(event) => {
            if (!loaded) return;
            setValue(event.target.value);
            setDraftError(!persist(event.target.value));
            setSaved(false);
            setSaveError(false);
          }}
        />
        <div
          className="mt-2 flex flex-wrap justify-between gap-2 text-sm text-muted-foreground"
          aria-live="polite"
        >
          <span>
            {analysis.words} слов · ориентир минимум {prompt.minimum}
          </span>
          <span role="status">
            {draftError
              ? "Ошибка сохранения. Скопируйте свой текст."
              : loaded
                ? "Черновик сохраняется в этом браузере"
                : "Загружаю черновик…"}
          </span>
        </div>
      </section>
      <section className="card-surface mt-6 p-6" aria-labelledby="writing-feedback">
        <h2 id="writing-feedback" className="text-xl font-semibold">
          Предварительная проверка
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Автоматические эвристики не могут надёжно оценить качество аргумента, точность языка или
          соответствие критериям экзаменатора. Используйте их как подсказки для самопроверки.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {analysis.criteria.map((criterion) => (
            <article key={criterion.name} className="rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{criterion.name}</h3>
                <span className="text-xs text-muted-foreground">
                  {criterion.signal === "positive-signal"
                    ? "Положительный формальный сигнал"
                    : criterion.signal === "practice-target"
                      ? "Зона для самопроверки"
                      : "Нужна оценка читателя"}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{criterion.observation}</p>
              {criterion.example && (
                <p className="mt-2 break-words text-sm">Пример: {criterion.example}</p>
              )}
              <p className="mt-2 text-sm">Следующий шаг: {criterion.nextStep}</p>
            </article>
          ))}
        </div>
        <ul className="mt-4 space-y-3">
          {analysis.checks.map((check) => (
            <li key={check.label} className="rounded-md border p-3">
              <p className="font-medium">
                {check.ok ? "✓" : "○"} {check.label}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{check.detail}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            className="btn btn-primary"
            disabled={!value.trim() || saved}
            onClick={saveWritingPractice}
          >
            {saved ? "Попытка сохранена" : "Сохранить попытку"}
          </button>
          <span className="text-sm text-muted-foreground">
            {prompt.title} · ориентир {prompt.minutes} минут · {analysis.words} слов
          </span>
        </div>
        {saveError && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Не удалось сохранить попытку в локальной истории.
          </p>
        )}
      </section>
    </div>
  );
}
