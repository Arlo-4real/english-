import { useState } from "react";
import { Recorder } from "./Voice";
import { workshops } from "@/content/comprehension";
import { formatTime, useLocalString } from "@/lib/storage";
import { useTimer } from "@/hooks/use-timer";
import type { LearningLesson } from "@/lib/learning";

export function Workshop({
  lesson,
  level,
  finish,
}: {
  lesson: LearningLesson;
  level: number;
  finish: (seconds: number) => boolean;
}) {
  const [prompt, setPrompt] = useState(0);
  const spoken = lesson.metadata.skill === "speaking";
  const row = workshops[level]!;
  const options = [lesson.responsePrompt!, row[spoken ? 1 : 0]!];
  return (
    <div className="space-y-5">
      <div className="row">
        {options.map((p, i) => (
          <button
            key={p}
            className="btn btn-outline"
            aria-pressed={i === prompt}
            onClick={() => setPrompt(i)}
          >
            Тема {i + 1}
          </button>
        ))}
      </div>
      <p lang="en" className="text-xl font-semibold">
        {options[prompt]}
      </p>
      <aside className="soft">
        <p className="eyebrow">Пример структуры</p>
        <p className="my-2">{row[2]}</p>
        <p>{row[3]}</p>
      </aside>
      <Response
        key={prompt}
        id={lesson.id + "." + prompt}
        spoken={spoken}
        seconds={spoken ? [30, 45, 60, 60, 90, 120][level]! : 300 * (level + 1)}
        checklist={lesson.reflection}
        finish={finish}
      />
    </div>
  );
}
export function Response({
  id,
  spoken,
  seconds,
  checklist,
  finish,
}: {
  id: string;
  spoken: boolean;
  seconds: number;
  checklist: string[];
  finish: (seconds: number) => boolean;
}) {
  const { value, setValue, loaded, persist } = useLocalString("bandpilot.response." + id);
  const [failed, setFailed] = useState(false);
  const [checks, setChecks] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const time = useTimer(seconds);
  const count = value.trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="space-y-4">
      <div className="row">
        <strong className="text-xl tabular-nums">{formatTime(time.remaining)}</strong>
        <button
          className="btn btn-outline"
          onClick={time.running ? time.pause : time.remaining ? time.start : time.reset}
        >
          {time.running ? "Пауза" : time.remaining ? "Начать таймер" : "Сбросить"}
        </button>
        <span>Таймер по желанию</span>
      </div>
      {spoken && <Recorder />}
      <label className="block">
        {spoken ? "Ключевые фразы (по желанию)" : "Ваш текст"}
        <textarea
          rows={5}
          className="mt-2 w-full border p-4"
          disabled={!loaded}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setFailed(!persist(e.target.value));
            setDone(false);
          }}
        />
      </label>
      <p className="text-sm">
        {count} слов ·{" "}
        {failed
          ? "Не удалось сохранить черновик"
          : loaded
            ? "Черновик в этом браузере"
            : "Загрузка…"}
      </p>
      {!spoken && count > 0 && (
        <p className="soft">
          {!/[.!?]$/.test(value.trim())
            ? "Проверьте знак в конце последнего предложения."
            : count > 60 && !/\n/.test(value)
              ? "Вы написали один абзац. Проверьте, где начинается следующая мысль."
              : "Сравните текст с планом. Подчеркните одну деталь, которая делает ответ конкретным."}
        </p>
      )}
      <fieldset className="space-y-2">
        <legend className="mb-2 font-bold">Самопроверка · без автоматического балла</legend>
        {checklist.map((item) => (
          <label key={item} className="choice">
            <input
              type="checkbox"
              checked={checks.includes(item)}
              onChange={(e) => {
                setChecks(e.target.checked ? [...checks, item] : checks.filter((c) => c !== item));
                setDone(false);
              }}
            />
            {item}
          </label>
        ))}
      </fieldset>
      <button
        className="btn btn-primary"
        disabled={done || !loaded || checks.length !== checklist.length || (!spoken && !count)}
        onClick={() => {
          time.pause();
          setDone(finish(time.elapsed));
        }}
      >
        {done ? "Практика сохранена" : "Завершить практику"}
      </button>
      {done && (
        <p role="status">
          Самопроверка завершена · {formatTime(time.elapsed)} на таймере. Повторите ответ, заменив
          одно общее утверждение конкретным примером.
        </p>
      )}
    </div>
  );
}
