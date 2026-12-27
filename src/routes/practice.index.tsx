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
  component: () => (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Practice hub" title="Разделы практики" />
      <div className="grid gap-4 md:grid-cols-2">
        <Link to="/practice/reading" className="card-surface block p-6 hover:border-teal">
          <h2 className="text-xl font-semibold">Reading</h2>
          <p className="mt-2 text-muted-foreground">
            10 вопросов · режимы 15 / 10 минут или без лимита
          </p>
        </Link>
        <Link to="/practice/listening" className="card-surface block p-6 hover:border-teal">
          <h2 className="text-xl font-semibold">Listening</h2>
          <p className="mt-2 text-muted-foreground">
            5 вопросов · оригинальная аудиозапись, повтор и транскрипт после отправки
          </p>
        </Link>
        <Link to="/practice/writing" className="card-surface block p-6 hover:border-teal">
          <h2 className="text-xl font-semibold">Writing</h2>
          <p className="mt-2 text-muted-foreground">
            Task 1 и Task 2 · таймер, черновик и чек-лист
          </p>
        </Link>
        <Link to="/practice/speaking" className="card-surface block p-6 hover:border-teal">
          <h2 className="text-xl font-semibold">Speaking</h2>
          <p className="mt-2 text-muted-foreground">
            Части 1–3 · prep/response таймеры · self-review без оценки приложения
          </p>
        </Link>
      </div>
      <section aria-labelledby="sat-practice-title" className="mt-12">
        <p className="eyebrow">SAT practice</p>
        <h2 id="sat-practice-title" className="mt-2 mb-6 text-3xl font-semibold">
          Подготовка к SAT
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            to="/practice/sat-reading-writing"
            className="card-surface block p-6 hover:border-teal"
          >
            <h2 className="text-xl font-semibold">SAT Reading and Writing</h2>
            <p className="mt-2 text-muted-foreground">
              Короткий модуль · чтение, лексика и грамматика
            </p>
          </Link>
          <Link to="/practice/sat-math" className="card-surface block p-6 hover:border-teal">
            <h2 className="text-xl font-semibold">SAT Math</h2>
            <p className="mt-2 text-muted-foreground">
              Короткий модуль · алгебра, функции и проценты
            </p>
          </Link>
        </div>
      </section>
    </div>
  ),
});
