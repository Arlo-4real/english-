import { ListeningMaterial } from "@/components/practice/ListeningMaterial";
import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { QuizRunner } from "@/components/practice/QuizRunner";
import { LISTENING_KEY, LISTENING_QUESTIONS, LISTENING_TITLE } from "@/content/listening";

export const Route = createFileRoute("/practice/listening")({
  head: () => ({
    meta: [
      { title: "Listening мини-тест — BandPilot" },
      {
        name: "description",
        content:
          "Оригинальный тренировочный Listening с аудиозаписью, вопросами, повтором и разбором ответов.",
      },
      { property: "og:title", content: "Listening мини-тест — BandPilot" },
      {
        property: "og:description",
        content: "Пять вопросов по оригинальной записи и объяснения ответов.",
      },
    ],
  }),
  component: ListeningPage,
});

function ListeningPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Неофициальный мини-тест" title="Listening: Community Gardening Workshop">
        Оригинальная аудиозапись, пять вопросов и разбор после ответа. Это самостоятельная практика,
        а не официальная запись IELTS.
      </PageIntro>
      <QuizRunner
        skill="listening"
        title={LISTENING_TITLE}
        questions={LISTENING_QUESTIONS}
        answerKey={LISTENING_KEY}
        ieltsSection="listening"
        modes={[
          { id: "std", label: "Стандарт", description: "10 минут", seconds: 600 },
          { id: "fast", label: "Интенсив", description: "5 минут", seconds: 300 },
          { id: "free", label: "Без лимита", description: "Секундомер", seconds: 0 },
          {
            id: "quick-completion",
            label: "Quick · Completion",
            description: "2 вопроса · немедленный разбор",
            seconds: 240,
            questionCount: 2,
            questionType: "completion",
            immediateFeedback: true,
          },
        ]}
        material={(submitted) => <ListeningMaterial submitted={submitted} />}
      />
    </div>
  );
}
