import { useStudy } from "@/lib/study";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { clearAttempts, formatDate, SKILL_LABEL, useAttempts } from "@/lib/storage";
import { QTYPE_LABEL, type QType } from "@/lib/quiz";
import {
  CEFR_LEVEL_CODES,
  LEARNING_LESSONS,
  LEARNING_SKILLS,
  LEARNING_SKILL_LABEL,
} from "@/lib/learning";
import { useLearningProfile } from "@/lib/useLearningProfile";

export const Route = createFileRoute("/progress")({
  head: () => ({
    meta: [
      { title: "Прогресс — BandPilot" },
      { name: "description", content: "История попыток IELTS и SAT и точность по типам вопросов." },
      { property: "og:title", content: "Прогресс — BandPilot" },
      { property: "og:description", content: "Сильные и слабые стороны по вашим попыткам." },
    ],
  }),
  component: Progress,
});

function Progress() {
  const { data } = useStudy();
  const attempts = useAttempts();
  const { profile: learning, ready: learningProfileReady } = useLearningProfile();
  if (attempts === null || !learningProfileReady)
    return (
      <div className="wrap" role="status">
        Загрузка истории…
      </div>
    );
  const currentLevelLessons = LEARNING_LESSONS.filter(
    (lesson) => lesson.metadata.cefrLevel === learning.selectedLevel,
  );
  const completedAtLevel = currentLevelLessons.filter((lesson) =>
    learning.completedLessonIds.includes(lesson.id),
  ).length;
  const byType: Record<string, { c: number; t: number }> = Object.create(null);
  const byDomain: Record<string, { c: number; t: number }> = Object.create(null);
  for (const a of attempts)
    for (const [k, v] of Object.entries(a.byType ?? {})) {
      byType[k] ??= { c: 0, t: 0 };
      byType[k].c += v.c;
      byType[k].t += v.t;
    }
  for (const a of attempts)
    for (const [k, v] of Object.entries(a.byDomain ?? {})) {
      byDomain[k] ??= { c: 0, t: 0 };
      byDomain[k].c += v.c;
      byDomain[k].t += v.t;
    }
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Прогресс" title="Ваша история практики">
        Учебный уровень CEFR и попытки IELTS/SAT показаны раздельно. Данные хранятся в этом
        браузере.
      </PageIntro>
      <section className="glass-panel mb-8 p-6 md:p-8" aria-labelledby="cefr-progress-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">English Learning · CEFR</p>
            <h2 id="cefr-progress-title" className="mt-2 text-2xl font-semibold">
              {learning.selectedLevel} · {CEFR_LEVEL_CODES[learning.selectedLevel]}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Завершено {completedAtLevel} из {currentLevelLessons.length} занятий этого уровня.
            </p>
          </div>
          <Link to="/learn" className="btn btn-outline">
            Продолжить обучение
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LEARNING_SKILLS.map((skill) => {
            const lesson = currentLevelLessons.find((item) => item.metadata.skill === skill);
            const completed = !!lesson && learning.completedLessonIds.includes(lesson.id);
            return (
              <div key={skill} className="rounded-xl border border-white/70 bg-white/45 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{LEARNING_SKILL_LABEL[skill]}</p>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {completed ? "Готово" : "В процессе"}
                  </span>
                </div>
                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-label={`${LEARNING_SKILL_LABEL[skill]} learning completion`}
                  aria-valuemin={0}
                  aria-valuemax={1}
                  aria-valuenow={completed ? 1 : 0}
                >
                  <div
                    className="h-full rounded-full bg-teal transition-[width]"
                    style={{ width: completed ? "100%" : "0%" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="card-surface pad mb-8 space-y-3">
        <h2>История занятий</h2>
        {!data.events.length && <p>Здесь появятся результаты новых уроков.</p>}
        {data.events.slice(0, 10).map((row, i) => {
          const lesson = LEARNING_LESSONS.find((l) => l.id === row.id);
          return lesson ? (
            <div key={i} className="spread border-t pt-3">
              <b>
                {CEFR_LEVEL_CODES[lesson.metadata.cefrLevel]} · {lesson.title}
              </b>
              <span>
                {row.total ? row.total - row.missed.length + "/" + row.total : "Самооценка"} ·{" "}
                {formatDate(row.date)}
              </span>
            </div>
          ) : null;
        })}
        <Link to="/learn" hash="deck" className="btn btn-outline">
          Словарь · знакомых слов {Object.values(data.cards).filter((c) => c.stage > 0).length}
        </Link>
      </section>
      <section aria-labelledby="practice-progress-title">
        <div className="mb-5">
          <p className="eyebrow">IELTS + SAT</p>
          <h2 id="practice-progress-title" className="mt-1 text-2xl font-semibold">
            Точность практики
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Сырые ответы и статистика по сохранённым попыткам. Это не официальный IELTS band score
            или SAT scaled score.
          </p>
        </div>
        {attempts.length === 0 ? (
          <div className="card-surface p-8 text-center">
            <p className="text-muted-foreground">Здесь появится статистика после первой попытки.</p>
            <Link to="/practice/reading" className="btn btn-primary mt-4">
              Начать пробный тест
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(byType).map(([k, v]) => (
                <div key={k} className="card-surface p-4">
                  <p className="font-medium">
                    {Object.hasOwn(QTYPE_LABEL, k) ? QTYPE_LABEL[k as QType] : k}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {Math.round((v.c / v.t) * 100)}% · {v.c}/{v.t}{" "}
                    {v.c / v.t >= 0.7 ? "— сильная сторона" : "— стоит потренировать"}
                  </p>
                </div>
              ))}
            </div>
            {Object.keys(byDomain).length > 0 && (
              <section className="mt-4" aria-labelledby="sat-domain-progress">
                <h2 id="sat-domain-progress" className="text-lg font-semibold">
                  SAT · точность по доменам
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {Object.entries(byDomain).map(([domain, value]) => (
                    <div key={domain} className="card-surface p-4">
                      <p className="font-medium">{domain}</p>
                      <p className="text-sm text-muted-foreground">
                        {value.t > 0 ? Math.round((value.c / value.t) * 100) : 0}% · {value.c}/
                        {value.t}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <ul className="mt-8 space-y-2">
              {attempts.map((a) => (
                <li key={a.id} className="card-surface flex justify-between p-4 text-sm">
                  <span>
                    {SKILL_LABEL[a.skill]} · {a.title}
                  </span>
                  <span className="text-right text-muted-foreground">
                    {a.total !== undefined ? `${a.correct ?? 0}/${a.total} · ` : ""}
                    {a.bandReference ? `${a.bandReference} · ` : ""}
                    {formatDate(a.date)}
                  </span>
                </li>
              ))}
            </ul>
            {attempts.some((attempt) => (attempt.mistakes?.length ?? 0) > 0) && (
              <section className="mt-8" aria-labelledby="mistake-review-title">
                <h2 id="mistake-review-title" className="text-xl font-semibold">
                  Разбор ошибок
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">Неверные и пропущенные ответы.</p>
                <div className="mt-3 space-y-3">
                  {attempts.flatMap((attempt) =>
                    (attempt.mistakes ?? []).map((mistake) => (
                      <article
                        className="card-surface p-4"
                        key={`${attempt.id}-${mistake.questionId}`}
                      >
                        <p className="text-sm text-muted-foreground">
                          {SKILL_LABEL[attempt.skill]} · {attempt.title}
                          {mistake.domain ? ` · ${mistake.domain}` : ""}
                        </p>
                        <h3 className="mt-2 font-semibold">{mistake.prompt}</h3>
                        <p className="mt-2 text-sm">
                          Ваш ответ:{" "}
                          <span className="font-medium">{mistake.userAnswer || "Без ответа"}</span>{" "}
                          · Правильный: <span className="font-medium">{mistake.correctAnswer}</span>
                        </p>
                        <p className="mt-2 text-sm">{mistake.explanation}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Основание: {mistake.evidence}
                        </p>
                      </article>
                    )),
                  )}
                </div>
              </section>
            )}
            <button
              className="btn btn-outline mt-6"
              onClick={() =>
                confirm("Очистить историю попыток IELTS и SAT? Уроки и черновики останутся.") &&
                clearAttempts()
              }
            >
              Очистить историю IELTS и SAT
            </button>
          </>
        )}
      </section>
    </div>
  );
}
