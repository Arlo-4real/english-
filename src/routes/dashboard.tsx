import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { ShareButton } from "@/components/site/ShareButton";
import { computeStreak, formatDate, SKILL_LABEL, useAttempts } from "@/lib/storage";
import {
  CEFR_LEVEL_CODES,
  LEARNING_LESSONS,
  LEARNING_SKILLS,
  LEARNING_SKILL_LABEL,
} from "@/lib/learning";
import { useLearningProfile } from "@/lib/useLearningProfile";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Кабинет — BandPilot" },
      {
        name: "description",
        content: "Последние попытки, серия дней и быстрый старт практики IELTS.",
      },
      { property: "og:title", content: "Кабинет — BandPilot" },
      { property: "og:description", content: "Ваша локальная активность и быстрый старт." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const attempts = useAttempts();
  const { profile: learningProfile, ready: learningProfileReady } = useLearningProfile();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Кабинет" title="Продолжайте в своём темпе">
        Выберите следующий навык или вернитесь к уроку на вашем уровне.
      </PageIntro>
      <section className="dashboard-hero glass-panel mb-6 grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
        <div>
          <p className="eyebrow">Текущий учебный уровень</p>
          <h2 className="mt-2 text-3xl font-semibold">
            {learningProfileReady ? (
              <>
                {learningProfile.selectedLevel}{" "}
                <span className="text-teal">
                  · {CEFR_LEVEL_CODES[learningProfile.selectedLevel]}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">Загрузка профиля…</span>
            )}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            CEFR описывает общий учебный прогресс. IELTS practice accuracy хранится отдельно и не
            превращается в официальный band score.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/learn" className="btn btn-primary">
              Открыть учебные занятия
            </Link>
            <Link to="/practice/listening" className="btn btn-outline">
              Послушать аудио
            </Link>
          </div>
        </div>
        <div className="grid min-w-44 grid-cols-2 gap-3 sm:min-w-60">
          <div className="rounded-2xl border border-white/70 bg-white/56 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              CEFR
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">
              {learningProfileReady ? CEFR_LEVEL_CODES[learningProfile.selectedLevel] : "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/70 bg-white/56 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              IELTS / SAT
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{attempts?.length ?? "—"}</p>
          </div>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-6">
          <p className="text-sm text-muted-foreground">Серия дней</p>
          <p className="mt-1 text-3xl font-semibold">{attempts ? computeStreak(attempts) : "—"}</p>
        </div>
        <div className="card-surface p-6">
          <p className="text-sm text-muted-foreground">Всего попыток</p>
          <p className="mt-1 text-3xl font-semibold">{attempts?.length ?? "—"}</p>
        </div>
        <div className="card-surface flex flex-col justify-between gap-3 p-6">
          <div>
            <p className="text-sm text-muted-foreground">Готовы к короткому старту?</p>
            <p className="mt-1 text-lg font-semibold">IELTS Reading</p>
          </div>
          <Link to="/practice/reading" className="btn btn-primary w-full">
            Начать практику
          </Link>
        </div>
      </div>
      <section className="glass-panel mt-8 p-6" aria-labelledby="learning-progress-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">English Learning · CEFR</p>
            <h2 id="learning-progress-title" className="mt-1 text-xl font-semibold">
              Прогресс по учебным навыкам
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">IELTS Band Score здесь не рассчитывается.</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LEARNING_SKILLS.map((skill) => {
            const lesson = LEARNING_LESSONS.find(
              (item) =>
                item.metadata.cefrLevel === learningProfile.selectedLevel &&
                item.metadata.skill === skill,
            );
            const completed = lesson
              ? learningProfile.completedLessonIds.includes(lesson.id)
              : false;
            return (
              <div key={skill} className="rounded-xl border bg-background/60 p-4">
                <p className="font-medium">{LEARNING_SKILL_LABEL[skill]}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {learningProfileReady
                    ? `${completed ? "Урок завершён" : "Урок ещё не завершён"} · ${learningProfile.selectedLevel}`
                    : "Загрузка локального прогресса…"}
                </p>
                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-label={`${LEARNING_SKILL_LABEL[skill]} lesson completion`}
                  aria-valuemin={0}
                  aria-valuemax={1}
                  aria-valuenow={learningProfileReady && completed ? 1 : 0}
                >
                  <div
                    className="h-full rounded-full bg-teal"
                    style={{ width: completed ? "100%" : "0%" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <h2 className="mt-10 text-2xl font-semibold">Последние попытки</h2>
      {attempts && attempts.length === 0 && (
        <p className="mt-3 text-muted-foreground">Пока пусто — пройдите первый мини-тест.</p>
      )}
      <ul className="mt-4 space-y-2">
        {attempts?.slice(0, 5).map((a) => (
          <li key={a.id} className="card-surface flex justify-between p-4 text-sm">
            <span>
              {SKILL_LABEL[a.skill]} · {a.title}
            </span>
            <span className="text-muted-foreground">
              {a.total ? `${a.correct}/${a.total} · ` : ""}
              {formatDate(a.date)}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <ShareButton />
      </div>
      <aside className="mt-10 rounded-2xl border border-white/70 bg-white/45 p-5 text-sm text-muted-foreground backdrop-blur-md">
        Прогресс и черновики сохраняются в этом браузере. Облачная синхронизация и автоматическая
        оценка Writing/Speaking не реализованы.
      </aside>
    </div>
  );
}
