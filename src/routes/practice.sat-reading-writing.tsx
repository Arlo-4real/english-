import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { QuizRunner } from "@/components/practice/QuizRunner";
import { SAT_RW_KEY, SAT_RW_QUESTIONS, SAT_RW_TITLE } from "@/content/sat";

export const Route = createFileRoute("/practice/sat-reading-writing")({
  head: () => ({
    meta: [
      { title: "SAT Reading and Writing practice — BandPilot" },
      {
        name: "description",
        content:
          "Оригинальный тренировочный SAT Reading and Writing модуль с ответами и объяснениями.",
      },
    ],
  }),
  component: SatReadingWritingPage,
});

function SatReadingWritingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro
        eyebrow="SAT · Reading and Writing"
        title="Практический модуль Reading and Writing"
      >
        30 оригинальных заданий по чтению, словарному запасу и стандартам письменного английского.
        Тренировочный материал не связан с College Board и не оценивается в официальные баллы.
      </PageIntro>
      <QuizRunner
        skill="sat-reading-writing"
        title={SAT_RW_TITLE}
        questions={SAT_RW_QUESTIONS}
        answerKey={SAT_RW_KEY}
        modes={[
          { id: "module", label: "Набор заданий", description: "35 минут", seconds: 2100 },
          { id: "extended", label: "Спокойный темп", description: "50 минут", seconds: 3000 },
          { id: "free", label: "Без лимита", description: "Секундомер", seconds: 0 },
        ]}
        material={() => (
          <aside className="card-surface p-6">
            <h2 className="text-xl font-semibold">Как проходить модуль</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              30 коротких заданий на понимание текста, значение слова в контексте, связность и
              грамматические нормы.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Выберите один вариант ответа на каждый вопрос. После сдачи откроются правильные ответы
              и разбор.
            </p>
          </aside>
        )}
      />
    </div>
  );
}
