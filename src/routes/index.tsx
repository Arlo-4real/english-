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
    text: "Короткий диалог с синтетической демо-озвучкой браузера, повтор и транскрипт после сдачи.",
  },
  {
    to: "/practice/writing",
    name: "Writing",
    text: "Task 1 и Task 2: таймер, счётчик слов, черновик и предварительная автоматическая проверка.",
  },
  {
    to: "/practice",
    name: "Speaking",
    text: "Части 1–3, карточка с таймерами подготовки и ответа, рубрика самооценки.",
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
      <section className="hero-bg">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <p className="eyebrow">IELTS Academic · практика</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">
            Готовьтесь к IELTS спокойно — с объяснением каждого ответа
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            Короткие оригинальные задания по всем четырём навыкам, честная статистика по вашим
            попыткам и ссылки на официальные бесплатные материалы.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/practice/reading" className="btn btn-primary">
              Начать пробный тест
            </Link>
            <Link to="/resources" className="btn btn-outline">
              Официальные материалы
            </Link>
          </div>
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
