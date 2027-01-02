import { useState } from "react";
import { Listen } from "./Voice";
import {
  LEARNING_SKILL_LABEL,
  CEFR_LEVEL_CODES,
  scorePlacement,
  PLACEMENT_QUESTIONS,
  type LearningExercise,
  type LearningLesson,
  type LearningSkill,
  type CefrLevel,
} from "@/lib/learning";
import { formatTime } from "@/lib/storage";
import { useTimer } from "@/hooks/use-timer";
import { useStudy } from "@/lib/study";
import { Bookmark } from "lucide-react";

function Input({
  item,
  value,
  disabled,
  onChange,
}: {
  item: LearningExercise;
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  const correct = item.options[item.answer]!;
  if (item.kind === "gap" || item.kind === "fix")
    return (
      <label className="block text-sm">
        {item.kind === "fix" ? "Введите исправленное слово" : "Заполните пропуск"}
        <input
          disabled={disabled}
          autoComplete="off"
          className="mt-2 w-full border p-4"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    );
  if (item.kind === "order")
    return (
      <div className="space-y-3">
        <p className="soft" aria-live="polite">
          {value || "Выбирайте слова по порядку"}
        </p>
        <div className="row">
          {correct
            .split(" ")
            .sort()
            .map((word) => (
              <button
                disabled={disabled || value.split(" ").includes(word)}
                className="btn btn-outline"
                key={word}
                onClick={() => onChange((value + " " + word).trim())}
              >
                {word}
              </button>
            ))}
          <button className="btn btn-ghost" disabled={disabled} onClick={() => onChange("")}>
            Очистить
          </button>
        </div>
      </div>
    );
  return (
    <div className="space-y-2">
      {item.options.map((option, i) => (
        <label key={option} className="choice">
          <input
            type="radio"
            name="answer"
            checked={value === option}
            disabled={disabled}
            onChange={() => onChange(option)}
          />
          <b>{String.fromCharCode(i + 65)}</b> {option}
        </label>
      ))}
    </div>
  );
}
type Item = LearningExercise & { skill?: LearningSkill; sourceText?: string; id?: string };
type Props = {
  lesson?: LearningLesson;
  complete: (missed: number[], total: number, seconds: number) => void;
  placement?: (level: CefrLevel) => void;
  next: (s: LearningSkill, level?: CefrLevel) => void;
  initial?: number[] | undefined;
};
const placementItems: Item[] = PLACEMENT_QUESTIONS.map((q) => ({
  ...q,
  explanation: (
    {
      g1: "She takes a third-person singular verb in a routine.",
      g2: "Use the past continuous for an action in progress at the interruption.",
      g3: "Would learn signals an unreal condition. Use past simple after if.",
      g4: "The report received the action at a finished past time.",
      g5: "Negative fronting requires auxiliary inversion: did + subject + base form.",
      v1: "Reliability concerns trustworthiness, not age or availability.",
      v2: "To undermine a claim is to reduce its credibility.",
      v3: "Reach a conclusion is the conventional verb–noun pair.",
      r1: "Residents’ schedules prompted the change.",
      r2: "Attendance rose, but future funding remains undecided.",
      l1: "Half past two means 2:30. Arrival is ten minutes earlier.",
      l2: "Light rain is why a waterproof jacket matters.",
      "extra-0":
        "The subject is advice, an uncountable noun. The relative clause does not affect agreement.",
      "extra-1": "Keep off means avoid walking or sitting on the grass.",
      "extra-2": "Packed means crowded in this context.",
      "extra-3": "At best sets an upper limit on strength. Circumstantial evidence is indirect.",
      "extra-4": "Next door refers to the neighbouring home.",
      "extra-5": "If introduces Lee’s condition for covering Friday.",
      "extra-6":
        "Seats doubled while sales rose only 10%. The fraction became 1.1/2 of its old value.",
      "extra-7":
        "Recognising the anomaly required preparation even though the observation was unexpected.",
      "extra-8": "Shall we walk replaces the plan to drive.",
      "extra-9": "Materials are covered. At your own expense means you pay for lunch.",
      "extra-10":
        "The speaker doubts whether absent households are represented, not the figures themselves.",
      "extra-11": "I can live with it signals tolerance, tempered by hardly elegant.",
    } as Record<string, string>
  )[q.id]!,
}));
export function Training({ lesson, complete, placement, next, initial }: Props) {
  const items: Item[] = lesson?.exercises ?? placementItems;
  const [ids, setIds] = useState(initial ?? items.map((_, i) => i));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<number[]>([]);
  const [marked, setMarked] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [read, setRead] = useState(false);
  const [hints, setHints] = useState(false);
  const { update } = useStudy();
  const time = useTimer(0);
  const id = ids[index]!;
  const item = items[id]!;
  const value = answers[id] ?? "";
  const right = (i: number) => items[i]!.options[items[i]!.answer]!;
  const correct = (i: number) => answers[i]?.trim().toLowerCase() === right(i).toLowerCase();
  const missed = ids.filter((i) => !correct(i));
  const locked = checked.includes(id);
  const all = ids.every((i) => answers[i]?.trim() && (!lesson || checked.includes(i)));
  const result = scorePlacement(
    Object.fromEntries(items.map((q, i) => [q.id, q.options.indexOf(answers[i] ?? "")])),
  );
  function submit() {
    if (done || !all) return;
    time.pause();
    setDone(true);
    if (placement) {
      placement(result.recommendedLevel);
      update((old) => ({ ...old, placement: missed.map((i) => items[i]!.id!) }));
    }
    complete(missed, ids.length, time.elapsed);
  }
  function retry() {
    setIds(missed);
    setAnswers({});
    setChecked([]);
    setMarked([]);
    setIndex(0);
    setDone(false);
    setHints(false);
    time.reset();
  }
  const feedback = (i: number) => (
    <div
      className={
        "mt-3 space-y-2 rounded-xl p-4 " + (correct(i) ? "bg-success-soft" : "bg-danger-soft")
      }
    >
      <strong>
        {correct(i) ? "Верно" : "Ваш ответ — " + answers[i] + " · Верно — " + right(i)}
      </strong>
      <p>{items[i]!.explanation}</p>
      {items[i]?.sourceText && <p className="italic">{items[i]?.sourceText}</p>}
    </div>
  );
  return (
    <div className="space-y-5">
      {!lesson && (
        <p className="text-sm">
          Диагностика · 24 вопроса, от A1 до C2. Результат — учебная рекомендация. Writing и
          Speaking можно проверить самостоятельно в уроках.
        </p>
      )}
      {done ? (
        <div className="space-y-5">
          <h2>
            {lesson
              ? "Результат · " + lesson.metadata.skill
              : "Рекомендуем начать с " +
                CEFR_LEVEL_CODES[result.recommendedLevel] +
                " · " +
                result.recommendedLevel}
          </h2>
          <p role="status">
            Верно {ids.length - missed.length} из {ids.length} ·{" "}
            {Math.round(((ids.length - missed.length) * 100) / ids.length)}% ·{" "}
            {formatTime(time.elapsed)}
          </p>
          {placement ? (
            <>
              <p>
                Ориентир по короткой практике, без сертификации CEFR.{" "}
                {read &&
                  "Для Listening использовался текст. Этот результат отражает в том числе чтение."}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(result.bySkill)
                  .sort(([, a], [, b]) => a.correct - b.correct)
                  .map(([s, v]) => (
                    <div key={s} className="soft">
                      <b>
                        {s} · {v.correct}/{v.total}
                      </b>
                      <p>{v.correct < v.total ? "Повторите тему" : "Следующий урок"}</p>
                      <button
                        className="btn btn-outline mt-2"
                        onClick={() => next(s as LearningSkill, result.recommendedLevel)}
                      >
                        {LEARNING_SKILL_LABEL[s as LearningSkill]} ·{" "}
                        {CEFR_LEVEL_CODES[result.recommendedLevel]} →
                      </button>
                    </div>
                  ))}
              </div>
            </>
          ) : (
            <>
              {missed.length > 0 ? (
                <button className="btn btn-primary" onClick={retry}>
                  Повторить ошибки · {missed.length}
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => next(lesson!.metadata.skill)}>
                  Ещё раз
                </button>
              )}
              <p>
                {missed.length
                  ? "Повторите по разбору — " +
                    missed.map((i) => items[i]?.topic ?? items[i]?.prompt).join(" · ")
                  : "Все ответы верны. Закрепите материал на другой теме."}
              </p>
            </>
          )}
          {ids.map((i) => (
            <div key={i}>
              <p>{items[i]!.prompt}</p>
              {feedback(i)}
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="spread">
            <strong>
              {item.skill ?? lesson?.metadata.skill} · {index + 1} / {ids.length}
            </strong>
            <span>{formatTime(time.elapsed)}</span>
            <button
              aria-pressed={marked.includes(id)}
              className="btn btn-outline"
              onClick={() =>
                setMarked(marked.includes(id) ? marked.filter((i) => i !== id) : [...marked, id])
              }
            >
              <Bookmark />
              Отметить
            </button>
          </div>
          <progress
            className="meter"
            aria-label="Выполнено"
            value={lesson ? checked.length : Object.values(answers).filter((a) => a.trim()).length}
            max={ids.length}
          />
          <div className="row">
            {ids.map((i, k) => (
              <button
                key={i}
                aria-label={"Задание " + (k + 1)}
                className="step"
                aria-current={index === k ? "step" : undefined}
                data-filled={!!answers[i]}
                onClick={() => {
                  setIndex(k);
                  setHints(false);
                }}
              >
                {k + 1}
                {marked.includes(i) ? "•" : ""}
              </button>
            ))}
          </div>
          {item.sourceText &&
            (item.skill === "listening" ? (
              <Listen key={id} script={item.sourceText} onReveal={() => setRead(true)} />
            ) : (
              <blockquote className="soft">{item.sourceText}</blockquote>
            ))}
          {item.good && (
            <div>
              <button
                className="btn btn-ghost"
                aria-expanded={hints}
                onClick={() => setHints(!hints)}
              >
                Подсказка · {item.topic}
              </button>
              {hints && (
                <p className="soft">
                  ✓ {item.good}
                  <br />✗ {item.bad}
                  <br />
                  {item.explanation}
                </p>
              )}
            </div>
          )}
          <fieldset className="min-w-0">
            <legend className="mb-4 text-xl font-semibold">{item.prompt}</legend>
            <Input
              item={item}
              value={value}
              disabled={locked}
              onChange={(v) => {
                if (!time.running) time.start();
                setAnswers({ ...answers, [id]: v });
              }}
            />
          </fieldset>
          {locked && <div role="status">{feedback(id)}</div>}
          <div className="row">
            {lesson && !locked ? (
              <button
                className="btn btn-primary"
                disabled={!value.trim()}
                onClick={() => setChecked([...checked, id])}
              >
                Проверить
              </button>
            ) : all ? (
              <button className="btn btn-primary" onClick={submit}>
                {lesson ? "Завершить урок" : "Получить рекомендацию"}
              </button>
            ) : (
              <button
                className="btn btn-primary"
                disabled={!value.trim()}
                onClick={() => {
                  setHints(false);
                  setIndex(
                    index + 1 < ids.length
                      ? index + 1
                      : ids.findIndex((i) => (lesson ? !checked.includes(i) : !answers[i]?.trim())),
                  );
                }}
              >
                Дальше →
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
