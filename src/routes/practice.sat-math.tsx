import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { QuizRunner } from "@/components/practice/QuizRunner";
import { SAT_MATH_KEY, SAT_MATH_QUESTIONS, SAT_MATH_TITLE } from "@/content/sat";

export const Route = createFileRoute("/practice/sat-math")({
  head: () => ({
    meta: [
      { title: "SAT Math practice — BandPilot" },
      {
        name: "description",
        content: "Оригинальный тренировочный SAT Math модуль с числовыми ответами и объяснениями.",
      },
    ],
  }),
  component: SatMathPage,
});

function SatMathPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="SAT · Math" title="Практический модуль Math">
        30 авторских задач по четырём математическим доменам с числовыми ответами и пошаговыми
        пояснениями. Это самостоятельная практика, не официальный материал College Board.
      </PageIntro>
      <QuizRunner
        skill="sat-math"
        title={SAT_MATH_TITLE}
        questions={SAT_MATH_QUESTIONS}
        answerKey={SAT_MATH_KEY}
        modes={[
          { id: "module", label: "Набор заданий", description: "45 минут", seconds: 2700 },
          { id: "extended", label: "Спокойный темп", description: "60 минут", seconds: 3600 },
          { id: "free", label: "Без лимита", description: "Секундомер", seconds: 0 },
        ]}
        material={() => (
          <aside className="card-surface p-6">
            <h2 className="text-xl font-semibold">Как проходить модуль</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Задачи охватывают алгебру, функции, статистику, вероятности, геометрию и
              тригонометрию.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              В числовые поля вводите число. Для заданий с выбором ответа нажмите один вариант.
              Разбор появится после сдачи.
            </p>
          </aside>
        )}
      />
    </div>
  );
}
