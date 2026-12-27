import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { clearAttempts, formatDate, SKILL_LABEL, useAttempts } from "@/lib/storage";
import { QTYPE_LABEL, type QType } from "@/lib/quiz";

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
  const attempts = useAttempts();
  if (attempts === null) return null;
  const byType: Record<string, { c: number; t: number }> = {};
  const byDomain: Record<string, { c: number; t: number }> = {};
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
        Только реальные попытки из этого браузера. Точность практики — не официальный балл.
      </PageIntro>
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
                <p className="font-medium">{QTYPE_LABEL[k as QType]}</p>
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
              <p className="mt-1 text-sm text-muted-foreground">
                Показаны только неверные ответы из сохранённых попыток.
              </p>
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
                        <span className="font-medium">{mistake.userAnswer || "Без ответа"}</span> ·
                        Правильный: <span className="font-medium">{mistake.correctAnswer}</span>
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
            onClick={() => confirm("Удалить всю историю?") && clearAttempts()}
          >
            Очистить историю
          </button>
        </>
      )}
    </div>
  );
}
