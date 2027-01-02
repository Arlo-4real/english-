import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Bookmark, Check, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { useTimer } from "@/hooks/use-timer";
import {
  QTYPE_ADVICE,
  QTYPE_LABEL,
  isCorrect,
  scoreQuiz,
  selectQuestions,
  type AnswerKey,
  type Answers,
  type QType,
  type Question,
} from "@/lib/quiz";
import { formatTime, saveAttempt, type Skill } from "@/lib/storage";
import { getIELTSBandReference, type IELTSSection } from "@/lib/ielts-scoring";
import { cn } from "@/lib/utils";

export interface Mode {
  id: string;
  label: string;
  description: string;
  seconds: number;
  questionCount?: number;
  questionType?: QType;
  immediateFeedback?: boolean;
}

interface Props {
  skill: Skill;
  title: string;
  questions: Question[];
  answerKey: AnswerKey;
  modes: Mode[];
  ieltsSection?: IELTSSection;
  onFinish?: (answers: Answers, seconds: number) => void;
  group?: string;
  /** material panel: passage or audio player */
  material: (submitted: boolean) => ReactNode;
}

type Phase = "setup" | "running" | "done";

interface QuizDraft {
  modeId: string;
  answers: Answers;
  marked: string[];
  current: number;
  elapsed: number;
  paused?: boolean;
  savedAt?: number;
  ids?: string[];
  difficulty?: string;
}

function isAnswerMap(value: unknown): value is Answers {
  return Boolean(
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.values(value).every((answer) => typeof answer === "string"),
  );
}

export function QuizRunner({
  skill,
  title,
  questions,
  answerKey,
  modes,
  material,
  ieltsSection,
  onFinish,
  group,
}: Props) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [mode, setMode] = useState<Mode>(
    modes[0] ?? { id: "free", label: "Без лимита", description: "Секундомер", seconds: 0 },
  );
  const [answers, setAnswers] = useState<Answers>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const submittedRef = useRef(false);
  const [sessionRestored, setSessionRestored] = useState(false);
  const [difficulty, setDifficulty] = useState("");
  const [retry, setRetry] = useState<string[] | null>(null);
  const sessionKey = `bandpilot.quiz.session:${skill}:${title}${group ?? ""}`;

  const activeQuestions = useMemo(() => {
    if (retry) return questions.filter((q) => retry.includes(q.id));
    return selectQuestions(
      questions.filter((q) => !difficulty || q.difficulty === difficulty),
      {
        questionType: mode.questionType,
        questionCount: mode.questionCount,
      },
    );
  }, [mode.questionCount, mode.questionType, questions, difficulty, retry]);
  const result = useMemo(
    () => scoreQuiz(activeQuestions, answers, answerKey),
    [activeQuestions, answers, answerKey],
  );

  const timer = useTimer(mode.seconds, () => submit(true));

  const { restore } = timer;
  const restoredKey = useRef("");
  useEffect(() => {
    if (restoredKey.current === sessionKey) return;
    restoredKey.current = sessionKey;
    try {
      const raw = sessionStorage.getItem(sessionKey);
      if (raw) {
        const draft = JSON.parse(raw) as Partial<QuizDraft>;
        const restoredMode = modes.find((candidate) => candidate.id === draft.modeId);
        const valid =
          restoredMode &&
          isAnswerMap(draft.answers) &&
          Array.isArray(draft.marked) &&
          draft.marked.every((id) => typeof id === "string") &&
          Number.isInteger(draft.current) &&
          typeof draft.elapsed === "number" &&
          Number.isFinite(draft.elapsed) &&
          draft.elapsed >= 0;
        if (valid && restoredMode) {
          const filter = ["easy", "medium", "hard"].includes(draft.difficulty ?? "")
            ? draft.difficulty!
            : "";
          const ids =
            Array.isArray(draft.ids) && draft.ids.every((x) => typeof x === "string")
              ? draft.ids
              : null;
          const restoredQuestions = ids
            ? questions.filter((q) => ids.includes(q.id))
            : selectQuestions(
                questions.filter((q) => !filter || q.difficulty === filter),
                {
                  questionType: restoredMode.questionType,
                  questionCount: restoredMode.questionCount,
                },
              );
          if (restoredQuestions.length > 0) {
            setMode(restoredMode);
            setRetry(ids);
            setDifficulty(filter);
            setAnswers(draft.answers!);
            setMarked(
              new Set(draft.marked!.filter((id) => restoredQuestions.some((q) => q.id === id))),
            );
            setCurrent(Math.min(Math.max(draft.current!, 0), restoredQuestions.length - 1));
            setPhase("running");
            const away =
              !draft.paused && Number.isFinite(draft.savedAt)
                ? Math.max(0, Math.floor((Date.now() - draft.savedAt!) / 1000))
                : 0;
            const elapsed = draft.elapsed! + away;
            restore(
              restoredMode.seconds ? Math.min(elapsed, restoredMode.seconds) : elapsed,
              !draft.paused,
            );
          } else {
            sessionStorage.removeItem(sessionKey);
          }
        } else {
          sessionStorage.removeItem(sessionKey);
        }
      }
    } catch {
      try {
        sessionStorage.removeItem(sessionKey);
      } catch {
        /* storage may be disabled */
      }
    }
    setSessionRestored(true);
  }, [modes, questions, sessionKey, restore]);

  useEffect(() => {
    if (!sessionRestored) return;
    try {
      if (phase !== "running") {
        sessionStorage.removeItem(sessionKey);
        return;
      }
      sessionStorage.setItem(
        sessionKey,
        JSON.stringify({
          modeId: mode.id,
          answers,
          marked: [...marked],
          current,
          elapsed: timer.elapsed,
          paused: !timer.running,
          savedAt: Date.now(),
          difficulty,
          ...(retry ? { ids: retry } : {}),
        } satisfies QuizDraft),
      );
    } catch {
      /* session restore is best-effort */
    }
  }, [
    answers,
    current,
    marked,
    mode.id,
    phase,
    sessionKey,
    sessionRestored,
    timer.elapsed,
    timer.running,
    difficulty,
    retry,
  ]);

  function submit(auto = false) {
    if (submittedRef.current || phase !== "running") return;
    submittedRef.current = true;
    timer.pause();
    setConfirm(false);
    setPhase("done");
    if (onFinish) {
      try {
        sessionStorage.removeItem(sessionKey);
      } catch {
        /* unavailable */
      }
      onFinish(answers, timer.elapsed);
      return;
    }
    const bandReference = ieltsSection
      ? getIELTSBandReference(result.correct, result.total, ieltsSection)
      : null;
    const ok = saveAttempt({
      skill,
      title,
      durationSec: timer.elapsed,
      correct: result.correct,
      total: result.total,
      byType: result.byType,
      byDomain: result.byDomain,
      mistakes: activeQuestions.flatMap((question) => {
        const key = answerKey[question.id];
        const userAnswer = answers[question.id] ?? "";
        if (!key || isCorrect(userAnswer, key)) return [];
        return [
          {
            questionId: question.id,
            prompt: question.prompt,
            userAnswer,
            correctAnswer: key.display,
            explanation: key.explanation,
            evidence: key.evidence,
            type: question.type,
            ...(question.domain ? { domain: question.domain } : {}),
          },
        ];
      }),
      ...(bandReference ? { bandReference: bandReference.label } : {}),
      note: auto ? "Время вышло" : mode.label,
    });
    setSaveError(!ok);
    window.scrollTo(0, 0);
  }

  function restart() {
    submittedRef.current = false;
    setAnswers({});
    setMarked(new Set());
    setCurrent(0);
    timer.reset();
    setRetry(null);
    setSaveError(false);
    setPhase("setup");
  }

  const answeredCount = activeQuestions.filter((q) => answers[q.id]?.trim()).length;

  if (phase === "setup") {
    return (
      <div className="glass-panel pad">
        <h2 className="text-2xl font-semibold">Выберите режим</h2>
        <p className="mt-2 text-muted-foreground">
          {activeQuestions.length} вопросов в выбранном режиме из {questions.length} доступных. Это
          оригинальная практика, не полный официальный экзамен.
        </p>
        {questions.some((q) => q.difficulty) && (
          <div role="group" aria-label="Сложность SAT" className="row mt-5">
            {["", "easy", "medium", "hard"].map((d, i) => (
              <button
                key={d}
                className="btn btn-outline"
                aria-pressed={difficulty === d}
                onClick={() => setDifficulty(d)}
              >
                {["Все уровни", "Easy", "Medium", "Hard"][i]}
              </button>
            ))}
          </div>
        )}
        <div role="radiogroup" aria-label="Режим" className="mt-6 grid gap-3 md:grid-cols-3">
          {modes.map((m) => (
            <button
              key={m.id}
              role="radio"
              aria-checked={mode.id === m.id}
              onClick={() => {
                setMode(m);
                setAnswers({});
                setMarked(new Set());
                setCurrent(0);
                timer.reset();
              }}
              className={cn(
                "rounded-2xl border p-5 text-left transition-colors",
                mode.id === m.id ? "border-teal bg-teal-soft" : "bg-card hover:bg-secondary",
              )}
            >
              <span className="font-semibold">{m.label}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{m.description}</span>
            </button>
          ))}
        </div>
        <button
          className="btn btn-primary mt-6"
          disabled={activeQuestions.length === 0}
          onClick={() => {
            setPhase("running");
            window.scrollTo(0, 0);
            timer.start();
          }}
        >
          Начать
        </button>
      </div>
    );
  }

  if (phase === "done") {
    const incorrect = activeQuestions.filter(
      (q) => !result.unscoredIds.includes(q.id) && !isCorrect(answers[q.id], answerKey[q.id]!),
    );
    const pct = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;
    const weak = (Object.entries(result.byType) as [QType, { c: number; t: number }][]).filter(
      ([, v]) => v.c < v.t,
    );
    const bandReference = ieltsSection
      ? getIELTSBandReference(result.correct, result.total, ieltsSection)
      : null;
    if (onFinish) return <p role="status">Секция завершена</p>;
    return (
      <div className="space-y-8">
        <section className="card-surface p-6 md:p-8" aria-labelledby="res-h">
          <p className="eyebrow">Результат практики · {skill}</p>
          <progress value={pct} max={100} className="meter my-4" aria-label="Точность" />
          <h2 id="res-h" className="mt-2 text-3xl font-semibold">
            {result.correct} из {result.total} верно
          </h2>
          <p className="mt-1 text-muted-foreground">
            Сырая точность: {pct}% · Время: {formatTime(timer.elapsed)}. Это результат практики, не
            официальный экзаменационный балл.
          </p>
          {result.unscoredIds.length > 0 && (
            <p role="status" className="mt-3 rounded-md bg-warning-soft p-3 text-sm">
              Не засчитано вопросов: {result.unscoredIds.length}. В ключе обнаружены отсутствующие
              или некорректные ответы; они исключены из знаменателя.
            </p>
          )}
          {ieltsSection && (
            <div className="mt-4 rounded-lg border p-4 text-sm">
              <p className="font-medium">IELTS Reading / Listening reference</p>
              {result.total < 40 ? (
                <p className="mt-1 text-muted-foreground">
                  Короткая практика: {result.correct}/{result.total}. Band estimate не приводится:
                  упражнение короче 40 scored questions и не калибровано как полный тест.
                </p>
              ) : (
                <p className="mt-1 text-muted-foreground">
                  Сырая оценка: {result.correct}/40. Приблизительная справка по типичным средним
                  порогам IELTS: {bandReference?.label ?? "нет доступного reference"}. Пороги
                  различаются между вариантами теста; это не точная оценка конкретного варианта.
                </p>
              )}
            </div>
          )}
          {saveError && (
            <p className="mt-3 rounded-md bg-danger-soft p-3 text-sm text-destructive">
              Не удалось сохранить попытку в браузере (хранилище недоступно).
            </p>
          )}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {Object.entries(result.byType).map(([t, v]) => (
              <div key={t} className="rounded-lg border p-3">
                <div className="text-sm font-medium">{QTYPE_LABEL[t as QType]}</div>
                <div className="text-sm text-muted-foreground">
                  {v.c} / {v.t}
                </div>
              </div>
            ))}
          </div>
          {Object.keys(result.byDomain).length > 0 && (
            <div className="mt-6" aria-labelledby="domain-results">
              <h3 id="domain-results" className="font-semibold">
                SAT · результат по доменам
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {Object.entries(result.byDomain).map(([domain, value]) => (
                  <div key={domain} className="rounded-lg border p-3">
                    <div className="text-sm font-medium">{domain}</div>
                    <div className="text-sm text-muted-foreground">
                      {value.c} / {value.t}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {incorrect.length > 0 && (
            <p className="soft mt-4">
              Начните с задания {activeQuestions.indexOf(incorrect[0]!) + 1} ·{" "}
              {incorrect[0]!.domain ?? QTYPE_LABEL[incorrect[0]!.type]}.{" "}
              {answerKey[incorrect[0]!.id]?.explanation}
            </p>
          )}
          {weak.length > 0 && (
            <div className="mt-6 rounded-lg bg-teal-soft p-4">
              <h3 className="font-semibold">Советы по навыкам</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {weak.map(([t]) => (
                  <li key={t}>
                    <strong>{QTYPE_LABEL[t]}:</strong>{" "}
                    {skill === "sat-math"
                      ? "Сверьте исходные величины с условием, повторите расчёт и проверьте подстановкой."
                      : skill === "listening"
                        ? "Прослушайте ещё раз и выпишите исправления, числа и время. Сверьте с текстом."
                        : QTYPE_ADVICE[t]}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {incorrect.length > 0 && (
              <button
                className="btn btn-primary"
                onClick={() => {
                  restart();
                  setRetry(incorrect.map((q) => q.id));
                  setMode(modes.find((m) => m.id === "free") ?? mode);
                  setPhase("running");
                  timer.start();
                  window.scrollTo(0, 0);
                }}
              >
                Повторить ошибки · {incorrect.length}
              </button>
            )}
            <button className="btn btn-outline" onClick={restart}>
              Пройти ещё раз
            </button>
            <Link to="/progress" className="btn btn-outline">
              Мой прогресс
            </Link>
          </div>
        </section>

        {material(true)}

        <section aria-labelledby="rev-h">
          <h2 id="rev-h" className="text-2xl font-semibold">
            Разбор ответов
          </h2>
          <ol className="mt-4 space-y-4">
            {activeQuestions.map((q, i) => {
              const k = answerKey[q.id];
              if (!k) {
                return (
                  <li key={q.id} className="card-surface p-5">
                    <p className="font-medium">Вопрос {i + 1}: ключ ответа пока недоступен.</p>
                  </li>
                );
              }
              const ok = isCorrect(answers[q.id], k);
              const given = answers[q.id]?.trim();
              const givenLabel = q.options?.find((o) => o.value === given)?.label;
              return (
                <li key={q.id} className="card-surface p-5">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                        ok ? "bg-success-soft text-success" : "bg-danger-soft text-destructive",
                      )}
                    >
                      {ok ? (
                        <Check size={16} aria-label="Верно" />
                      ) : (
                        <X size={16} aria-label="Неверно" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">
                        Вопрос {i + 1} · {QTYPE_LABEL[q.type]}
                      </p>
                      <p className="mt-1 font-medium">{q.prompt}</p>
                      <p className="mt-2 text-sm">
                        Ваш ответ:{" "}
                        <strong>
                          {given
                            ? `${given}${givenLabel && givenLabel !== given ? ` — ${givenLabel}` : ""}`
                            : "нет ответа"}
                        </strong>
                        {" · "}Правильный: <strong className="text-success">{k.display}</strong>
                      </p>
                      <blockquote className="mt-3 border-l-2 border-teal pl-3 text-sm italic text-muted-foreground">
                        {k.evidence}
                      </blockquote>
                      <p className="mt-2 text-sm">{k.explanation}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  const q = activeQuestions[current];
  if (!q) {
    return (
      <p role="alert" className="card-surface p-6 text-sm text-destructive">
        В этом тесте пока нет вопросов. Попробуйте открыть другой раздел.
      </p>
    );
  }
  const isMarked = marked.has(q.id);
  const lowTime = mode.seconds > 0 && timer.remaining <= 60;
  const liveKey = mode.immediateFeedback && answers[q.id]?.trim() ? answerKey[q.id] : undefined;
  const liveAnswerCorrect = liveKey ? isCorrect(answers[q.id], liveKey) : false;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-6rem)] lg:overflow-auto">
        {material(false)}
      </div>

      <div className="space-y-4">
        <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
          <div
            className={cn(
              "flex items-center gap-2 font-mono text-lg",
              lowTime && "text-destructive",
            )}
            role="timer"
          >
            <Clock size={18} aria-hidden />
            {formatTime(timer.remaining)}
            <span className="sr-only">{mode.seconds > 0 ? "осталось" : "прошло"}</span>
          </div>
          <div className="flex gap-2">
            <button
              className="btn btn-ghost text-sm"
              onClick={timer.running ? timer.pause : timer.start}
            >
              {timer.running ? "Пауза" : "Продолжить"}
            </button>
            <button className="btn btn-primary text-sm" onClick={() => setConfirm(true)}>
              Сдать
            </button>
          </div>
          <div className="w-full">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                Отвечено {answeredCount} из {activeQuestions.length}
              </span>
              <span>На проверку: {marked.size}</span>
            </div>
            <div
              className="mt-1 h-2 overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-valuenow={answeredCount}
              aria-valuemin={0}
              aria-valuemax={activeQuestions.length}
              aria-label="Прогресс ответов"
            >
              <div
                className="h-full bg-teal transition-all"
                style={{ width: `${(answeredCount / activeQuestions.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <nav aria-label="Навигация по вопросам" className="flex flex-wrap gap-2">
          {activeQuestions.map((qq, i) => (
            <button
              key={qq.id}
              onClick={() => setCurrent(i)}
              aria-current={i === current ? "step" : undefined}
              aria-label={`Вопрос ${i + 1}${answers[qq.id] ? ", отвечен" : ""}${marked.has(qq.id) ? ", отмечен" : ""}`}
              className={cn(
                "relative h-10 w-10 rounded-lg border text-sm font-semibold",
                i === current
                  ? "border-primary bg-primary text-primary-foreground"
                  : answers[qq.id]
                    ? "bg-teal-soft"
                    : "bg-card hover:bg-secondary",
              )}
            >
              {i + 1}
              {marked.has(qq.id) && (
                <span
                  className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-warning"
                  aria-hidden
                />
              )}
            </button>
          ))}
        </nav>

        <fieldset disabled={!timer.running} className="card-surface pad">
          <legend className="sr-only">Вопрос {current + 1}</legend>
          <p className="text-xs text-muted-foreground">
            Вопрос {current + 1} · {QTYPE_LABEL[q.type]}
          </p>
          <p className="mt-2 text-lg font-medium">{q.prompt}</p>
          {q.type === "completion" || q.type === "numeric" ? (
            <div className="mt-4">
              <label htmlFor={`a-${q.id}`} className="text-sm text-muted-foreground">
                {q.hint ?? (q.type === "numeric" ? "Введите число" : "Введите ответ")}
              </label>
              <input
                id={`a-${q.id}`}
                className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2"
                value={answers[q.id] ?? ""}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                autoComplete="off"
              />
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {q.options?.map((o) => (
                <label
                  key={o.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border p-3",
                    answers[q.id] === o.value ? "border-teal bg-teal-soft" : "hover:bg-secondary",
                  )}
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={o.value}
                    checked={answers[q.id] === o.value}
                    onChange={() => setAnswers({ ...answers, [q.id]: o.value })}
                    className="mt-1 accent-teal"
                  />
                  <span>
                    {q.type === "mcq" && <strong className="mr-2">{o.value}</strong>}
                    {o.label}
                  </span>
                </label>
              ))}
            </div>
          )}
          {liveKey && (
            <div
              role="status"
              className={cn(
                "mt-4 rounded-lg p-4 text-sm",
                liveAnswerCorrect ? "bg-success-soft" : "bg-danger-soft",
              )}
            >
              <p className="font-semibold">{liveAnswerCorrect ? "Верно" : "Проверьте ответ"}</p>
              <p className="mt-1">{liveKey.explanation}</p>
              <p className="mt-1 text-muted-foreground">{liveKey.evidence}</p>
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <button
              className={cn(
                "btn text-sm",
                isMarked ? "bg-warning-soft text-warning" : "btn-outline",
              )}
              aria-pressed={isMarked}
              onClick={() => {
                const n = new Set(marked);
                if (isMarked) n.delete(q.id);
                else n.add(q.id);
                setMarked(n);
              }}
            >
              <Bookmark size={16} aria-hidden /> {isMarked ? "Отмечено" : "Отметить для проверки"}
            </button>
            <div className="flex gap-2">
              <button
                className="btn btn-outline"
                disabled={current === 0}
                onClick={() => setCurrent(current - 1)}
                aria-label="Предыдущий вопрос"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="btn btn-outline"
                disabled={current === activeQuestions.length - 1}
                onClick={() => setCurrent(current + 1)}
                aria-label="Следующий вопрос"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </fieldset>
      </div>

      {confirm && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          className="fixed m-auto w-full max-w-md rounded-3xl bg-transparent text-foreground backdrop:bg-black/40"
          aria-labelledby="cf-h"
          onCancel={() => setConfirm(false)}
        >
          <div
            aria-labelledby="cf-h"
            className="card-surface w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="cf-h" className="text-xl font-semibold">
              Сдать тест?
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Без ответа: {activeQuestions.length - answeredCount}. Отмечено для проверки:{" "}
              {marked.size}. После сдачи изменить ответы нельзя.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn btn-outline" autoFocus onClick={() => setConfirm(false)}>
                Вернуться
              </button>
              <button className="btn btn-primary" onClick={() => submit()}>
                Сдать
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
