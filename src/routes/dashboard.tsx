import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { ShareButton } from "@/components/site/ShareButton";
import { computeStreak, formatDate, SKILL_LABEL, useAttempts } from "@/lib/storage";
import { loadLearningProfile } from "@/lib/learning";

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
  const learningProfile = loadLearningProfile();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Кабинет" title="Ваша практика" />
      <div className="mb-6 rounded-xl bg-teal-soft p-4 text-sm">
        Первый тест — короткий мини-тест, а не полноценный официальный экзамен.
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <div className="glass-panel p-6">
          <p className="text-sm text-muted-foreground">Уровень английского</p>
          <p className="mt-1 text-2xl font-semibold">{learningProfile.selectedLevel}</p>
          <Link to="/learn" className="mt-3 inline-block text-sm font-semibold text-teal">
            Управлять уровнем →
          </Link>
        </div>
        <div className="card-surface p-6">
          <p className="text-sm text-muted-foreground">Серия дней</p>
          <p className="mt-1 text-3xl font-semibold">{attempts ? computeStreak(attempts) : "—"}</p>
        </div>
        <div className="card-surface p-6">
          <p className="text-sm text-muted-foreground">Всего попыток</p>
          <p className="mt-1 text-3xl font-semibold">{attempts?.length ?? "—"}</p>
        </div>
        <div className="card-surface p-6">
          <Link to="/practice/reading" className="btn btn-primary w-full">
            Быстрый старт: Reading
          </Link>
        </div>
      </div>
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
      <aside className="mt-10 rounded-xl border p-5 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">План запуска</p>
        <p className="mt-1">
          Позже: авторизация и облачная синхронизация, лицензированный банк вопросов, записи аудио,
          экспертная проверка Writing, аналитика и SEO.
        </p>
      </aside>
    </div>
  );
}
