import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BandPilot — практика IELTS Academic с разбором ответов" },
      {
        name: "description",
        content:
          "Оригинальные мини-тесты Reading и Listening, тренажёры Writing и Speaking, локальный прогресс. Независимый инструмент подготовки.",
      },
      { property: "og:title", content: "BandPilot — IELTS Practice Lab" },
      {
        property: "og:description",
        content: "Практика IELTS Academic с объяснениями ответов и отслеживанием прогресса.",
      },
    ],
  }),
  component: Landing,
});

const SKILLS = [
  {
    to: "/practice/reading",
    name: "Reading",
    text: "Мини-тест на 10 вопросов о городских парках: четыре типа заданий и разбор каждого ответа с цитатой из текста.",
  },
  {
    to: "/practice/listening",
    name: "Listening",
    text: "Оригинальная аудиозапись, повтор, comprehension questions и транскрипт после отправки.",
  },
  {
    to: "/practice/writing",
    name: "Writing",
    text: "Task 1 и Task 2: таймер, счётчик слов, черновик и предварительная автоматическая проверка.",
  },
  {
    to: "/practice/speaking",
    name: "Speaking",
    text: "Оригинальные prompts для частей 1–3, таймеры и self-review без автоматической оценки.",
  },
] as const;

const FAQ = [
  [
    "Это официальный тест IELTS?",
    "Нет. BandPilot — независимый инструмент, не связанный с IELTS, British Council, IDP или Cambridge. Все задания оригинальные.",
  ],
  [
    "Вы ставите band score?",
    "Короткие IELTS-упражнения показывают только сырые правильные ответы и точность. Для полного набора из 40 вопросов может быть показана приблизительная справка по типичным средним порогам IELTS; точный порог зависит от версии теста. Writing и Speaking не получают автоматический band score.",
  ],
  ["Где хранится прогресс?", "Только в вашем браузере (localStorage). Регистрация не нужна."],
] as const;

function Landing() {
  return (
    <div>
      <section className="hero-stage hero-bg">
        <div className="hero-card glass-panel mx-auto grid max-w-6xl gap-8 p-6 md:grid-cols-[1.35fr_0.65fr] md:p-10 lg:p-12">
          <div className="relative z-10">
            <p className="eyebrow inline-flex rounded-full bg-teal-soft px-3 py-1.5">
              IELTS Academic · English Learning
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight md:text-5xl lg:text-6xl">
              Учитесь увереннее. Видьте, что стало лучше.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
              Тренируйте IELTS и общий английский в одном спокойном пространстве: короткие задания,
              понятный разбор ответов и прогресс без придуманных баллов.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/learn" className="btn btn-primary">
                Выбрать уровень английского
              </Link>
              <Link to="/practice/reading" className="btn btn-outline">
                Начать IELTS Reading
              </Link>
            </div>
            <div className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["6", "уровней CEFR"],
                ["4", "навыка IELTS"],
                ["36", "учебных занятий"],
              ].map(([value, label]) => (
                <div key={label} className="rounded-xl border border-white/60 bg-white/50 p-3">
                  <p className="font-display text-2xl font-semibold">{value}</p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
          <aside
            className="card-surface relative z-10 self-center p-5 md:p-6"
            aria-label="Быстрый старт"
          >
            <p className="eyebrow">Ваш следующий шаг</p>
            <h2 className="mt-2 text-2xl font-semibold">Выберите короткую сессию</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Можно начать с уровня английского, одного навыка IELTS или отдельного SAT модуля.
            </p>
            <div className="mt-5 grid gap-2">
              <Link to="/learn" className="btn btn-primary w-full justify-between">
                English Learning <span aria-hidden="true">→</span>
              </Link>
              <Link to="/practice/listening" className="btn btn-outline w-full justify-between">
                Listening audio <span aria-hidden="true">→</span>
              </Link>
              <Link to="/practice" className="btn btn-ghost w-full justify-between">
                Все разделы <span aria-hidden="true">→</span>
              </Link>
            </div>
          </aside>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="skills-h">
        <h2 id="skills-h" className="text-3xl font-semibold">
          Четыре навыка экзамена
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {SKILLS.map((s) => (
            <Link key={s.name} to={s.to} className="card-surface block p-6 hover:border-teal">
              <h3 className="text-xl font-semibold">{s.name}</h3>
              <p className="mt-2 text-muted-foreground">{s.text}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-8" aria-labelledby="prog-h">
        <div className="card-surface p-8">
          <h2 id="prog-h" className="text-2xl font-semibold">
            Прогресс без выдуманных цифр
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Серия дней, точность по типам вопросов и сильные/слабые стороны считаются только по
            вашим реальным попыткам.
          </p>
          <Link to="/progress" className="btn btn-outline mt-4">
            Открыть прогресс
          </Link>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 py-16" aria-labelledby="faq-h">
        <h2 id="faq-h" className="text-3xl font-semibold">
          Вопросы
        </h2>
        <div className="mt-6 space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card-surface p-5">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              <p className="mt-2 text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
        <Link to="/practice/reading" className="btn btn-primary mt-8">
          Начать пробный тест
        </Link>
      </section>
    </div>
  );
}
