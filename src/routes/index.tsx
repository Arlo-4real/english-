import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  GraduationCap,
  BookOpen,
  Calculator,
  Compass,
} from "lucide-react";
import { CEFR_LEVEL_CODES, CEFR_LEVELS } from "@/lib/learning";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "BandPilot — английский от A1 до C2, IELTS и SAT" }] }),
  component: Landing,
});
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
    <div className="wrap home">
      <section className="sky">
        <div>
          <p className="eyebrow inline-flex items-center gap-2">
            <Compass size={18} /> Английский · A1 — C2
          </p>
          <h1>
            Английский
            <br />в своём <em>темпе</em>
          </h1>
          <p className="lead">
            Учите слова, разбирайте грамматику и готовьтесь к IELTS и SAT. Выберите уровень или
            начните с короткой диагностики.
          </p>
          <div className="row">
            <Link className="btn btn-primary" to="/learn">
              Выбрать уровень <ArrowRight />
            </Link>
            <Link className="btn btn-outline" to="/learn" hash="placement">
              Пройти диагностику
            </Link>
          </div>
        </div>
        <img src="/flight.svg" alt="" width="680" height="500" fetchPriority="high" />
      </section>
      <section className="glass-panel levelbar">
        <h2>Мой уровень</h2>
        <div>
          {CEFR_LEVELS.map((l) => (
            <Link key={l} to="/learn" hash={CEFR_LEVEL_CODES[l]!}>
              <b>{CEFR_LEVEL_CODES[l]}</b>
              <span>{l}</span>
            </Link>
          ))}
        </div>
      </section>
      <div className="spread mb-5 mt-10">
        <h2>Что потренируем?</h2>
        <Link to="/dashboard" className="inline-flex items-center gap-2 font-semibold text-teal">
          Мой кабинет <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="tiles">
        {(
          [
            ["/learn", "Общий английский", "36 занятий · 6 навыков", BookOpen, ""],
            ["/practice", "IELTS Academic", "Четыре секции и мини-экзамен", GraduationCap, ""],
            ["/practice", "SAT", "Чтение, письмо и математика", Calculator, "sat"],
          ] as const
        ).map(([to, name, desc, Icon, hash], i) => (
          <Link className="glass-panel tile" to={to} hash={hash} key={name}>
            <div className="spread">
              <span className={"glyph hue" + i}>
                <Icon />
              </span>
              <ArrowUpRight />
            </div>
            <h3>{name}</h3>
            <p>{desc}</p>
          </Link>
        ))}
      </div>
      <section className="mt-12 space-y-3">
        <h2>Вопросы о занятиях</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="glass-panel p-5">
            <summary>{q}</summary>
            <p className="mt-3">{a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}
