import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageIntro } from "@/components/site/SiteChrome";
import {
  CEFR_LEVELS,
  CEFR_LEVEL_CODES,
  LEARNING_SKILL_LABEL,
  LEARNING_LESSONS,
  PLACEMENT_QUESTIONS,
  saveLearningProfile,
  scorePlacement,
  type CefrLevel,
} from "@/lib/learning";
import { useLearningProfile } from "@/lib/useLearningProfile";

export const Route = createFileRoute("/learn")({
  head: () => ({ meta: [{ title: "English Learning — BandPilot" }] }),
  component: LearnPage,
});

function LearnPage() {
  const { profile, setProfile, ready: profileReady } = useLearningProfile();
  const [placementOpen, setPlacementOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<ReturnType<typeof scorePlacement> | null>(null);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [lessonAnswers, setLessonAnswers] = useState<Record<number, number>>({});
  const [lessonResult, setLessonResult] = useState(false);
  const [response, setResponse] = useState("");
  const [reflectionChecked, setReflectionChecked] = useState<boolean[]>([]);
  const [transcriptVisible, setTranscriptVisible] = useState(false);

  function updateProfile(next: typeof profile) {
    if (profileReady && saveLearningProfile(next)) setProfile(next);
  }

  function completePlacement() {
    const score = scorePlacement(answers);
    setResult(score);
    updateProfile({
      ...profile,
      selectedLevel: score.recommendedLevel,
      placementLevel: score.recommendedLevel,
      placementDate: new Date().toISOString(),
    });
  }

  const lesson = LEARNING_LESSONS.find((item) => item.id === lessonId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="English Learning" title="Учитесь английскому по своему уровню">
        Уровень CEFR здесь — учебная рекомендация по короткой диагностике, а не сертификация и не
        эквивалент IELTS Band Score. Можно выбрать любую точку старта и менять её в любой момент.
      </PageIntro>
      <section className="glass-panel mb-8 grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="eyebrow">Ваш учебный уровень</p>
          <p className="mt-2 text-3xl font-semibold">
            {profile.selectedLevel}{" "}
            <span className="text-lg text-muted-foreground">
              · {CEFR_LEVEL_CODES[profile.selectedLevel]}
            </span>
          </p>
          {profile.placementLevel && (
            <p className="mt-2 text-sm text-muted-foreground">
              Последняя короткая диагностика: {profile.placementLevel} ·{" "}
              {CEFR_LEVEL_CODES[profile.placementLevel]}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="level-select">
            Выбрать уровень
          </label>
          <select
            id="level-select"
            className="rounded-lg border bg-background px-3 py-2"
            value={profile.selectedLevel}
            disabled={!profileReady}
            onChange={(event) =>
              updateProfile({ ...profile, selectedLevel: event.target.value as CefrLevel })
            }
          >
            {CEFR_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level} · {CEFR_LEVEL_CODES[level]}
              </option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            disabled={!profileReady}
            onClick={() => {
              setPlacementOpen(true);
              setResult(null);
              setAnswers({});
            }}
          >
            Пройти диагностику
          </button>
        </div>
      </section>

      {placementOpen && (
        <section className="card-surface mb-8 p-6" aria-labelledby="placement-title">
          <h2 id="placement-title" className="text-2xl font-semibold">
            Короткая диагностика уровня
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            12 вопросов: grammar, vocabulary, reading и listening. Для listening предлагается текст
            скрипта: здесь нет аудио-оценки, поэтому это только знакомство с форматом задания.
          </p>
          {!result ? (
            <div className="mt-6 space-y-5">
              {PLACEMENT_QUESTIONS.map((question, index) => (
                <fieldset key={question.id} className="rounded-xl border p-4">
                  <legend className="px-1 font-medium">
                    {index + 1}. {question.prompt}
                  </legend>
                  {question.sourceText && (
                    <p className="my-3 rounded-lg bg-secondary p-3 text-sm">
                      {question.skill === "listening"
                        ? `Listening script: ${question.sourceText}`
                        : question.sourceText}
                    </p>
                  )}
                  <div className="mt-3 grid gap-2">
                    {question.options.map((option, optionIndex) => (
                      <label
                        key={option}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 hover:bg-secondary"
                      >
                        <input
                          type="radio"
                          name={question.id}
                          checked={answers[question.id] === optionIndex}
                          onChange={() => setAnswers({ ...answers, [question.id]: optionIndex })}
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              <button
                className="btn btn-primary"
                disabled={
                  !profileReady || Object.keys(answers).length !== PLACEMENT_QUESTIONS.length
                }
                onClick={completePlacement}
              >
                Получить рекомендацию
              </button>
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-teal-soft p-5">
              <h3 className="text-xl font-semibold">
                Рекомендованный старт: {result.recommendedLevel} ·{" "}
                {CEFR_LEVEL_CODES[result.recommendedLevel]}
              </h3>
              <p className="mt-2">
                Верно {result.correct} из {result.total}. Результат — ориентир короткой практики, не
                официальная CEFR-оценка.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                {Object.entries(result.bySkill).map(([skill, score]) => (
                  <div key={skill} className="rounded-lg bg-background p-3">
                    <dt className="text-sm capitalize">{skill}</dt>
                    <dd className="font-semibold">
                      {score.correct}/{score.total}
                    </dd>
                  </div>
                ))}
              </dl>
              <button
                className="btn btn-outline mt-4"
                onClick={() => {
                  setPlacementOpen(false);
                  setResult(null);
                }}
              >
                Готово
              </button>
            </div>
          )}
        </section>
      )}

      {lesson ? (
        <section className="card-surface p-6" aria-labelledby="lesson-title">
          <button
            className="btn btn-ghost mb-4"
            onClick={() => {
              setLessonId(null);
              setLessonResult(false);
            }}
          >
            ← К урокам
          </button>
          <p className="eyebrow">
            {lesson.metadata.cefrLevel} · {CEFR_LEVEL_CODES[lesson.metadata.cefrLevel]} ·{" "}
            {LEARNING_SKILL_LABEL[lesson.metadata.skill]} · {lesson.metadata.topic}
          </p>
          <h2 id="lesson-title" className="mt-2 text-2xl font-semibold">
            {lesson.title}
          </h2>
          <p className="mt-4 max-w-3xl">{lesson.explanation}</p>
          {lesson.metadata.skill === "listening" && lesson.listenScript && (
            <div className="mt-5 rounded-xl border p-4" aria-label="Listening audio activity">
              <p className="font-medium">Оригинальный текст, озвученный браузером</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Синтез речи зависит от устройства и не является записью IELTS.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="btn btn-primary"
                  disabled={typeof window === "undefined" || !("speechSynthesis" in window)}
                  onClick={() => {
                    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
                    window.speechSynthesis.cancel();
                    const utterance = new SpeechSynthesisUtterance(lesson.listenScript);
                    utterance.lang = "en-GB";
                    utterance.rate = 0.88;
                    window.speechSynthesis.speak(utterance);
                  }}
                >
                  ▶ Воспроизвести / повторить
                </button>
                <button
                  className="btn btn-outline"
                  disabled={typeof window === "undefined" || !("speechSynthesis" in window)}
                  onClick={() => window.speechSynthesis?.cancel()}
                >
                  Остановить
                </button>
                <button
                  className="btn btn-ghost"
                  aria-expanded={transcriptVisible}
                  onClick={() => setTranscriptVisible(!transcriptVisible)}
                >
                  {transcriptVisible ? "Скрыть скрипт" : "Показать скрипт"}
                </button>
              </div>
              {transcriptVisible && (
                <p className="mt-3 rounded-lg bg-secondary p-3">{lesson.listenScript}</p>
              )}
              {typeof window !== "undefined" && !("speechSynthesis" in window) && (
                <p className="mt-2 text-sm text-muted-foreground">
                  В этом браузере синтез речи недоступен; скрипт можно открыть кнопкой выше.
                </p>
              )}
            </div>
          )}
          {lesson.passage && (
            <div className="mt-5 rounded-xl bg-secondary p-4">
              <p className="eyebrow">Read the passage</p>
              <p className="mt-2 leading-7">{lesson.passage}</p>
            </div>
          )}
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {lesson.examples.map((example) => (
              <p className="rounded-xl bg-secondary p-4" key={example}>
                {example}
              </p>
            ))}
          </div>
          <h3 className="mt-7 text-xl font-semibold">Самостоятельная практика</h3>
          {lesson.exercises.map((exercise, index) => (
            <fieldset key={exercise.prompt} className="mt-4 rounded-xl border p-4">
              <legend className="px-1">{exercise.prompt}</legend>
              <div className="mt-2 grid gap-2">
                {exercise.options.map((option, optionIndex) => (
                  <label key={option} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`lesson-${index}`}
                      checked={lessonAnswers[index] === optionIndex}
                      onChange={() => setLessonAnswers({ ...lessonAnswers, [index]: optionIndex })}
                    />
                    {option}
                  </label>
                ))}
              </div>
              {lessonResult && (
                <p className="mt-3 text-sm">
                  {lessonAnswers[index] === exercise.answer ? "Верно. " : "Разберём: "}
                  {exercise.explanation}
                </p>
              )}
            </fieldset>
          ))}
          {lesson.responsePrompt && (
            <div className="mt-5 rounded-xl border p-4">
              <label htmlFor="learning-response" className="font-medium">
                {lesson.responsePrompt}
              </label>
              <textarea
                id="learning-response"
                value={response}
                onChange={(event) => setResponse(event.target.value)}
                rows={6}
                className="mt-3 w-full rounded-lg border bg-background p-3"
                placeholder={
                  lesson.metadata.skill === "speaking"
                    ? "После устного ответа можно записать здесь ключевые тезисы…"
                    : "Напишите свой ответ здесь…"
                }
              />
              {lesson.metadata.skill === "speaking" && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Можно ответить вслух и записать краткие тезисы для самоанализа. Запись и
                  автоматическая оценка речи не выполняются.
                </p>
              )}
              <fieldset className="mt-4 space-y-2">
                <legend className="font-medium">Проверьте себя перед завершением</legend>
                {lesson.reflection.map((item, index) => (
                  <label
                    key={item}
                    className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={reflectionChecked[index] ?? false}
                      onChange={(event) =>
                        setReflectionChecked((current) =>
                          lesson.reflection.map((_, currentIndex) =>
                            currentIndex === index
                              ? event.target.checked
                              : (current[currentIndex] ?? false),
                          ),
                        )
                      }
                    />
                    {item}
                  </label>
                ))}
              </fieldset>
            </div>
          )}
          {!lessonResult ? (
            <button
              className="btn btn-primary mt-5"
              disabled={
                Object.keys(lessonAnswers).length !== lesson.exercises.length ||
                (!!lesson.responsePrompt &&
                  (response.trim().length < 20 ||
                    reflectionChecked.length !== lesson.reflection.length ||
                    !reflectionChecked.every(Boolean)))
              }
              onClick={() => setLessonResult(true)}
            >
              Проверить ответы
            </button>
          ) : (
            <button
              className="btn btn-primary mt-5"
              onClick={() => {
                const next = {
                  ...profile,
                  completedLessonIds: [...new Set([...profile.completedLessonIds, lesson.id])],
                };
                updateProfile(next);
                setLessonId(null);
                setLessonResult(false);
                setResponse("");
                setReflectionChecked([]);
                setTranscriptVisible(false);
              }}
            >
              Завершить урок
            </button>
          )}
        </section>
      ) : (
        <section aria-labelledby="lessons-title">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Lessons</p>
              <h2 id="lessons-title" className="mt-1 text-2xl font-semibold">
                Учебные материалы
              </h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Завершено уроков: {profile.completedLessonIds.length}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {LEARNING_LESSONS.filter(
              (item) => item.metadata.cefrLevel === profile.selectedLevel,
            ).map((item) => (
              <article key={item.id} className="glass-panel p-5">
                <p className="eyebrow">
                  {item.metadata.cefrLevel} · {CEFR_LEVEL_CODES[item.metadata.cefrLevel]} ·{" "}
                  {LEARNING_SKILL_LABEL[item.metadata.skill]}
                </p>
                <h3 className="mt-2 text-xl font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Сложность {item.metadata.difficulty}/3 · Цель:{" "}
                  {item.metadata.objectives.join("; ")}
                </p>
                <button
                  className="btn btn-outline mt-4"
                  disabled={!profileReady}
                  onClick={() => {
                    setLessonId(item.id);
                    setLessonAnswers({});
                    setLessonResult(false);
                    setResponse("");
                    setReflectionChecked([]);
                    setTranscriptVisible(false);
                  }}
                >
                  {profile.completedLessonIds.includes(item.id) ? "Повторить урок" : "Начать урок"}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
