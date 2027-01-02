import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Headphones,
  Mic,
  PenLine,
  Calculator,
  Text,
  Timer,
} from "lucide-react";
import { Mock } from "@/components/practice/Mock";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";

export const Route = createFileRoute("/practice/")({
  head: () => ({
    meta: [
      { title: "Практика IELTS Academic — BandPilot" },
      { name: "description", content: "Выберите раздел IELTS Academic для практики." },
      { property: "og:title", content: "Практика — BandPilot" },
      { property: "og:description", content: "Разделы Reading, Listening, Writing, Speaking." },
    ],
  }),
  component: Practice,
});
const sections = [
  ["/practice/reading", "Reading", "10 вопросов · городские парки", BookOpen],
  ["/practice/listening", "Listening", "5 вопросов · аудиозапись и текст", Headphones],
  ["/practice/writing", "Writing", "Таблица и эссе · Task 1 и 2", PenLine],
  ["/practice/speaking", "Speaking", "Part 1–3 · запись и самооценка", Mic],
  [
    "/practice/sat-reading-writing",
    "SAT Reading and Writing",
    "30 вопросов · язык и анализ текста",
    Text,
  ],
  ["/practice/sat-math", "SAT Math", "30 заданий · выбор и числовой ответ", Calculator],
] as const;
function Practice() {
  const [mock, setMock] = useState(false);
  if (mock)
    return (
      <div className="wrap">
        <Mock exit={() => setMock(false)} />
      </div>
    );
  return (
    <div className="wrap">
      <PageIntro eyebrow="IELTS Academic · SAT" title="Практика экзаменов">
        Начните с пары вопросов с подсказками или пройдите раздел с таймером и разбором в конце.
      </PageIntro>
      <section className="glass-panel pad spread mb-8">
        <div className="space-y-2">
          <p className="eyebrow">Мини-экзамен · четыре навыка</p>
          <h2>IELTS Mini</h2>
          <p>15 вопросов, абзац и устный ответ. Используются материалы секций IELTS.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setMock(true)}>
          <Timer />
          Открыть мини-экзамен
        </button>
      </section>
      {["IELTS · По разделам", "SAT · По сложности"].map((name, i) => (
        <section key={name} id={i ? "sat" : "ielts"} className="mt-8">
          <h2 className="mb-5">{name}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {sections.slice(i ? 4 : 0, i ? 6 : 4).map(([to, title, desc, Icon], k) => (
              <Link
                key={to}
                to={to}
                className="glass-panel pad flex items-center gap-4 hover:border-teal"
              >
                <span className={"glyph shrink-0 hue" + k}>
                  <Icon />
                </span>
                <div className="flex-1">
                  <h3>{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
                </div>
                <ArrowUpRight className="shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
