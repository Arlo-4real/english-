import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site/SiteChrome";
import { QuizRunner } from "@/components/practice/QuizRunner";
import { READING_PASSAGE, READING_QUESTIONS, READING_TITLE } from "@/content/reading";
import { READING_KEY } from "@/content/reading-key";

export const Route = createFileRoute("/practice/reading")({
  head: () => ({
    meta: [
      { title: "Reading мини-тест: городские зелёные зоны — BandPilot" },
      {
        name: "description",
        content:
          "Неофициальный мини-тест IELTS Academic Reading на 10 вопросов с разбором ответов.",
      },
      { property: "og:title", content: "Reading мини-тест — BandPilot" },
      {
        property: "og:description",
        content: "10 вопросов, четыре типа заданий, объяснения с цитатами.",
      },
    ],
  }),
  component: ReadingPage,
});

function ReadingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageIntro eyebrow="Неофициальный мини-тест" title="Reading: Urban Green Spaces">
        Оригинальный текст и вопросы. Это короткая практика, а не официальный экзаменационный тест
        IELTS.
      </PageIntro>
      <QuizRunner
        skill="reading"
        title={READING_TITLE}
        questions={READING_QUESTIONS}
        answerKey={READING_KEY}
        ieltsSection="reading-academic"
        modes={[
          { id: "std", label: "Стандарт", description: "15 минут", seconds: 900 },
          { id: "fast", label: "Интенсив", description: "10 минут", seconds: 600 },
          { id: "free", label: "Без лимита", description: "Секундомер", seconds: 0 },
          {
            id: "quick-mcq",
            label: "Quick · Multiple choice",
            description: "2 вопроса · немедленный разбор",
            seconds: 240,
            questionCount: 2,
            questionType: "mcq",
            immediateFeedback: true,
          },
        ]}
        material={() => (
          <article className="card-surface p-6" lang="en">
            <h2 className="text-2xl font-semibold">The Quiet Value of Urban Green Space</h2>
            {READING_PASSAGE.map((p) => (
              <p key={p.id} className="mt-4 leading-relaxed">
                <strong className="mr-2 text-teal">{p.id}</strong>
                {p.text}
              </p>
            ))}
          </article>
        )}
      />
    </div>
  );
}
