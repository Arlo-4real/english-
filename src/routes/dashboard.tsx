import { useStudy, dueCards, todayCount } from "@/lib/study";
import { ArrowRight, Flame, Layers, Target } from "lucide-react";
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
  const { data, ready, update, error } = useStudy();
  const recent = LEARNING_LESSONS.find(
    (l) => l.metadata.cefrLevel === learningProfile.selectedLevel && l.id === data.recent,
  );
  const dates = [...data.events, ...(attempts ?? [])];
  const today = todayCount(dates.map((row) => row.date));
  const due = dueCards(data).length;
  const latest = attempts?.find((a) => a.total);
  const lastMistake = latest?.mistakes?.[0];
  const ids = LEARNING_LESSONS.filter(
    (l) => l.metadata.cefrLevel === learningProfile.selectedLevel,
  );
  const complete = ids.filter((l) => learningProfile.completedLessonIds.includes(l.id)).length;
  const level = CEFR_LEVEL_CODES[learningProfile.selectedLevel];
  if (!ready || !learningProfileReady || !attempts)
    return (
      <p role="status" className="wrap">
        Загрузка кабинета…
      </p>
    );
  return (
    <div className="wrap">
      <PageIntro eyebrow="Кабинет" title="План на сегодня" />
      <div className="split mb-5">
        <section className="glass-panel pad space-y-4">
          <p className="eyebrow inline-flex items-center gap-2">
            <Target size={18} />
            Цель на день
          </p>
          <h2>
            {today} из {data.goal} занятий
          </h2>
          <progress
            className="meter"
            aria-label="Цель на день"
            max={data.goal}
            value={Math.min(data.goal, today)}
          />
          <p>
            {today >= data.goal
              ? "Цель достигнута"
              : "Засчитываются выполненные упражнения и сохранённые попытки."}
          </p>
          <div className="spread">
            <label>
              Цель{" "}
              <select
                value={data.goal}
                onChange={(e) => update((old) => ({ ...old, goal: Number(e.target.value) }))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <span className="row">
              <Flame size={20} />
              Серия дней · {computeStreak(dates)}
            </span>
          </div>
          {error && <p role="alert">Локальная история занятий недоступна.</p>}
        </section>
        <section className="card-surface pad space-y-4">
          <p className="eyebrow">English Learning · {complete}/6 уроков</p>
          <h2>
            {level} · {learningProfile.selectedLevel}
          </h2>
          <p>
            {recent
              ? "Последний урок — " + recent.title
              : "Начните с любой темы или уточните свой уровень."}
          </p>
          <div className="row">
            <Link to="/learn" hash={recent?.id ?? ""} className="btn btn-primary">
              {recent ? "Вернуться к уроку" : "Выбрать урок"} <ArrowRight />
            </Link>
            <Link to="/learn" hash="deck" className="btn btn-outline">
              <Layers />
              Карточки · к повторению {due}
            </Link>
          </div>
          <div className="row">
            <Link className="btn btn-outline" to="/practice">
              IELTS Academic
            </Link>
            <Link to="/practice" hash="sat" className="btn btn-outline">
              SAT
            </Link>
          </div>
        </section>
      </div>
      {lastMistake && latest && (
        <section className="soft spread">
          <div>
            <b>Повторить · {lastMistake.domain ?? SKILL_LABEL[latest.skill]}</b>
            <p className="max-w-2xl">{lastMistake.explanation}</p>
          </div>
          <Link className="btn btn-outline" to="/progress" hash="mistake-review-title">
            Разбор ошибок
          </Link>
        </section>
      )}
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
