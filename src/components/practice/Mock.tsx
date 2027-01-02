import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { QuizRunner } from "./QuizRunner";
import { Response } from "./Workshop";
import { ListeningMaterial } from "./ListeningMaterial";
import { READING_KEY } from "@/content/reading-key";
import { READING_PASSAGE, READING_QUESTIONS } from "@/content/reading";
import { LISTENING_KEY, LISTENING_QUESTIONS } from "@/content/listening";
import {
  isCorrect,
  scoreQuiz,
  QTYPE_LABEL,
  QTYPE_ADVICE,
  type QType,
  type Answers,
} from "@/lib/quiz";
import { formatTime, saveAttempt } from "@/lib/storage";

const labels = ["Listening", "Reading", "Writing", "Speaking"];
const sections = [
  { skill: "listening", questions: LISTENING_QUESTIONS, key: LISTENING_KEY, seconds: 300 },
  { skill: "reading", questions: READING_QUESTIONS, key: READING_KEY, seconds: 900 },
] as const;
const key = "bandpilot.mini.v1";
const schema = z
  .array(z.object({ answers: z.record(z.string()), seconds: z.number().finite().nonnegative() }))
  .max(4);
type Results = z.infer<typeof schema>;
export function Mock({ exit }: { exit: () => void }) {
  const [rows, setRows] = useState<Results | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [failed, setFailed] = useState(false);
  const [review, setReview] = useState<number | null>(null);
  useEffect(() => {
    try {
      setRows(schema.parse(JSON.parse(localStorage.getItem(key) ?? "[]")));
    } catch {
      setFailed(true);
      setReadOnly(true);
      setRows([]);
    }
  }, []);
  if (!rows) return <p role="status">Загрузка секций…</p>;
  const step = rows.length;
  const section = sections[step];
  function store(next: Results) {
    setRows(next);
    if (readOnly) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setFailed(true);
    }
  }
  function finish(answers: Answers, seconds: number) {
    const outcome = section ? scoreQuiz(section.questions, answers, section.key) : null;
    const ok = saveAttempt({
      skill: section?.skill ?? (step === 2 ? "writing" : "speaking"),
      title: "IELTS Mini · " + labels[step],
      durationSec: seconds,
      ...(outcome && section
        ? {
            total: outcome.total,
            correct: outcome.correct,
            byType: outcome.byType,
            mistakes: section.questions.flatMap((q) => {
              const entry = section.key[q.id]!;
              return isCorrect(answers[q.id], entry)
                ? []
                : [
                    {
                      questionId: q.id,
                      type: q.type,
                      prompt: q.prompt,
                      userAnswer: answers[q.id] ?? "",
                      correctAnswer: entry.display,
                      explanation: entry.explanation,
                      evidence: entry.evidence,
                    },
                  ];
            }),
          }
        : { note: "Самооценка" }),
    });
    if (!ok) setFailed(true);
    store([...(rows ?? []), { answers, seconds }]);
    window.scrollTo(0, 0);
    return true;
  }
  const retry = review === null ? undefined : sections[review];
  return (
    <div className="space-y-6">
      <div className="spread">
        <h1>IELTS Mini</h1>
        <button className="btn btn-outline" onClick={exit}>
          К разделам
        </button>
      </div>
      <p>
        Сокращённая практика · {step}/4. Разбор после всех секций. Письмо и речь оцениваете
        самостоятельно, без Band Score.
      </p>
      <div className="row">
        {labels.map((label, i) => (
          <span
            className={
              "rounded-full px-4 py-2 text-sm font-bold " +
              (step === i ? "bg-primary text-primary-foreground" : "bg-card")
            }
            key={label}
          >
            {i < step ? "✓ " : ""}
            {label}
          </span>
        ))}
      </div>
      {failed && (
        <p role="alert">
          Не все данные удалось восстановить или сохранить. Результат доступен на странице.
        </p>
      )}
      {section ? (
        <QuizRunner
          key={step}
          group="mini"
          skill={section.skill}
          title={"IELTS Mini " + section.skill}
          modes={[
            {
              id: "timed",
              label: "С таймером",
              seconds: section.seconds,
              description: section.seconds / 60 + " мин",
            },
            { id: "free", label: "Без лимита", seconds: 0, description: "Секундомер" },
          ]}
          questions={section.questions}
          answerKey={section.key}
          onFinish={finish}
          material={(done) => (step === 0 ? <ListeningMaterial submitted={done} /> : <Passage />)}
        />
      ) : step < 4 ? (
        <div className="glass-panel pad space-y-5" key={step}>
          <h2>{labels[step]}</h2>
          <p>
            {step === 2
              ? "Write a short opinion paragraph (80–100 words). Should local libraries lend tools as well as books? Give a reason, a concrete example and a limitation."
              : "Describe a skill you learned outside school. Explain how you practised it and one difficulty. Would you teach it to a friend? Why?"}
          </p>
          <Response
            spoken={step === 3}
            seconds={step === 2 ? 600 : 120}
            id={"mini." + step}
            checklist={
              step === 2
                ? [
                    "Я проверил объём и позицию.",
                    "Есть пример и ограничение.",
                    "Связки отражают логику аргумента.",
                  ]
                : [
                    "Я ответил вслух и описал навык.",
                    "Я привёл пример трудности.",
                    "Я ответил на дополнительный вопрос.",
                  ]
            }
            finish={(seconds) => finish({}, seconds)}
          />
        </div>
      ) : retry && review !== null ? (
        <>
          <button className="btn btn-outline" onClick={() => setReview(null)}>
            Вернуться к отчёту
          </button>
          <QuizRunner
            skill={retry.skill}
            title={"Повтор IELTS Mini " + retry.skill}
            questions={retry.questions.filter(
              (q) => !isCorrect(rows[review]!.answers[q.id], retry.key[q.id]!),
            )}
            answerKey={retry.key}
            modes={[
              { id: "review", label: "Работа над ошибками", seconds: 0, description: "Без лимита" },
            ]}
            material={(done) =>
              review === 0 ? <ListeningMaterial submitted={done} /> : <Passage />
            }
          />
        </>
      ) : (
        <>
          <h2>Итоги мини-экзамена</h2>
          <p>
            По таймерам · {formatTime(rows.reduce((sum, row) => sum + row.seconds, 0))}. Writing и
            Speaking · самопроверка завершена.
          </p>
          {sections.map((part, i) => {
            const row = rows[i]!;
            const score = scoreQuiz(part.questions, row.answers, part.key);
            const weak = Object.entries(score.byType).filter(([, v]) => v.c < v.t);
            return (
              <article className="card-surface pad space-y-4" key={part.skill}>
                <h3>
                  {labels[i]} · {score.correct}/{score.total} ·{" "}
                  {Math.round((score.correct * 100) / score.total)}% · {formatTime(row.seconds)}
                </h3>
                <div className="row">
                  {Object.entries(score.byType).map(([t, v]) => (
                    <span className="soft" key={t}>
                      {QTYPE_LABEL[t as QType]} · {v.c}/{v.t}
                    </span>
                  ))}
                </div>
                {weak.length ? (
                  <>
                    <p>
                      {i === 0
                        ? "Повторите запись и отметьте смену места и времени."
                        : QTYPE_ADVICE[weak[0]![0] as QType]}
                    </p>
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setReview(i);
                        window.scrollTo(0, 0);
                      }}
                    >
                      Повторить ошибки · {labels[i]}
                    </button>
                  </>
                ) : (
                  <p>Все ответы верны. Попробуйте секцию в интенсивном режиме.</p>
                )}
                {part.questions.map((q) => {
                  const e = part.key[q.id]!;
                  return (
                    <details key={q.id} className="border-t pt-4">
                      <summary>
                        {isCorrect(row.answers[q.id], e) ? "Верно" : "Ошибка"} · {q.prompt}
                      </summary>
                      <p>
                        Ваш ответ — {row.answers[q.id] || "пропуск"}. Верный — {e.display}.
                      </p>
                      <blockquote className="my-2 text-teal">{e.evidence}</blockquote>
                      <p>{e.explanation}</p>
                    </details>
                  );
                })}
              </article>
            );
          })}
          <div className="row">
            <Link to="/practice/writing" className="btn btn-outline">
              Развить аргумент в Task 2
            </Link>
            <Link to="/practice/speaking" className="btn btn-outline">
              Тренировать Speaking
            </Link>
            <button
              className="btn btn-primary"
              onClick={() => {
                store([]);
                window.scrollTo(0, 0);
              }}
            >
              Пройти мини-экзамен заново
            </button>
          </div>
        </>
      )}
    </div>
  );
}
function Passage() {
  return (
    <article className="card-surface pad space-y-4" lang="en">
      {READING_PASSAGE.map((p) => (
        <p key={p.id}>
          <b>{p.id}</b> {p.text}
        </p>
      ))}
    </article>
  );
}
