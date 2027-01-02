import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageIntro } from "@/components/site/SiteChrome";
import {
  CEFR_LEVELS,
  CEFR_LEVEL_CODES,
  LEARNING_SKILL_LABEL,
  LEARNING_LESSONS,
  LEARNING_SKILLS,
  type LearningSkill,
  saveLearningProfile,
  type CefrLevel,
} from "@/lib/learning";
import { useLearningProfile } from "@/lib/useLearningProfile";

export const Route = createFileRoute("/learn")({
  head: () => ({ meta: [{ title: "English Learning — BandPilot" }] }),
  component: LearnPage,
});

import { Deck } from "@/components/practice/Deck";
import { Training } from "@/components/practice/Training";
import { Workshop } from "@/components/practice/Workshop";
import { Listen } from "@/components/practice/Voice";
import { useStudy, record } from "@/lib/study";
import {
  BookOpen,
  Headphones,
  Mic,
  PenLine,
  Languages,
  SpellCheck,
  ArrowUpRight,
  Check,
} from "lucide-react";

const icons = [SpellCheck, Languages, BookOpen, Headphones, PenLine, Mic];
function LearnPage() {
  const { profile, setProfile, ready } = useLearningProfile();
  const { data, error, update } = useStudy();
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState("catalog");
  const [run, setRun] = useState(0);
  const [skill, setSkill] = useState("");
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<number[] | undefined>();
  useEffect(() => {
    if (!ready) return;
    function follow() {
      const code = window.location.hash.slice(1);
      let target = "catalog";
      if (!code) return;
      if (code === "placement" || code === "deck") target = code;
      else {
        const desired = CEFR_LEVELS.find((l) => CEFR_LEVEL_CODES[l] === code);
        if (desired) {
          if (desired !== profile.selectedLevel) {
            const nextProfile = { ...profile, selectedLevel: desired };
            setProfile(nextProfile);
            setFailed(!saveLearningProfile(nextProfile));
          }
        } else if (
          LEARNING_LESSONS.some(
            (l) => l.id === code && l.metadata.cefrLevel === profile.selectedLevel,
          )
        )
          target = code;
      }
      setView(target);
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    }
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [ready, profile, setProfile]);
  const level = profile.selectedLevel;
  const ix = CEFR_LEVELS.indexOf(level);
  const current = LEARNING_LESSONS.filter((l) => l.metadata.cefrLevel === level);
  const lesson = current.find((l) => l.id === view);
  function save(p: typeof profile) {
    setProfile(p);
    const ok = saveLearningProfile(p);
    setFailed(!ok);
    return ok;
  }
  function open(id: string, subset?: number[]) {
    setView(id);
    setRun((r) => r + 1);
    setFocus(subset);
    if (LEARNING_LESSONS.some((l) => l.id === id)) update((old) => ({ ...old, recent: id }));
    window.scrollTo({ top: 0 });
  }
  function choose(l: CefrLevel) {
    save({ ...profile, selectedLevel: l });
    setQuery("");
    setSkill("");
  }
  function next(s: LearningSkill, l = level) {
    if (l !== level) choose(l);
    open(LEARNING_LESSONS.find((t) => t.metadata.cefrLevel === l && t.metadata.skill === s)!.id);
  }
  function finish(missed: number[], total: number, seconds: number) {
    if (!lesson) return false;
    const logged = update((old) => record(old, { id: lesson.id, total, missed, seconds }));
    const full = !focus && total === lesson.exercises.length;
    return (
      (full
        ? save({
            ...profile,
            completedLessonIds: [...new Set([...profile.completedLessonIds, lesson.id])],
          })
        : true) && logged
    );
  }
  const list = current.filter(
    (l) =>
      (!skill || skill === l.metadata.skill) &&
      [l.title, ...l.exercises.map((e) => e.topic)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (!ready)
    return (
      <p role="status" className="wrap">
        Загружаем ваши занятия…
      </p>
    );
  return (
    <div className="wrap">
      {(error || failed) && (
        <p className="soft mb-4" role="alert">
          Данные не удалось сохранить. Проверьте доступ к хранилищу браузера.
        </p>
      )}
      {view === "catalog" ? (
        <>
          <div className="spread mb-5">
            <div>
              <p className="eyebrow">English Learning</p>
              <h1>Выберите уровень</h1>
            </div>
            <button className="btn btn-primary" onClick={() => open("placement")}>
              Пройти диагностику <ArrowUpRight />
            </button>
          </div>
          <div className="levels">
            {CEFR_LEVELS.map((l) => (
              <button key={l} aria-pressed={level === l} onClick={() => choose(l)}>
                <strong>{CEFR_LEVEL_CODES[l]}</strong>
                <span>{l}</span>
              </button>
            ))}
          </div>
          <p className="my-4 text-sm text-muted-foreground">
            Завершено на уровне {CEFR_LEVEL_CODES[level]} ·{" "}
            {current.filter((l) => profile.completedLessonIds.includes(l.id)).length} из 6
            {profile.placementLevel &&
              " · Последняя рекомендация " + CEFR_LEVEL_CODES[profile.placementLevel]}
          </p>
          <div className="spread my-6">
            <h2>Занятия</h2>
            <div className="row">
              <input
                type="search"
                placeholder="Найти тему"
                aria-label="Найти тему"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select aria-label="Навык" value={skill} onChange={(e) => setSkill(e.target.value)}>
                <option value="">Все навыки</option>
                {LEARNING_SKILLS.map((s) => (
                  <option key={s} value={s}>
                    {LEARNING_SKILL_LABEL[s]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Сложность"
                value=""
                onChange={(e) => choose(CEFR_LEVELS[Number(e.target.value)]!)}
              >
                <option value="" disabled>
                  Сложность · {current[0]!.metadata.difficulty}/3
                </option>
                {CEFR_LEVELS.map((l, i) => (
                  <option key={l} value={i}>
                    {["Базовая", "Средняя", "Высокая"][Math.floor(i / 2)]} · {CEFR_LEVEL_CODES[l]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="tiles">
            {list.map((l) => {
              const i = LEARNING_SKILLS.indexOf(l.metadata.skill);
              const Icon = icons[i]!;
              const last = data.events.find((e) => e.id === l.id);
              const done = profile.completedLessonIds.includes(l.id);
              return (
                <article className="glass-panel tile" key={l.id}>
                  <div className="spread">
                    <span className={"glyph hue" + i}>
                      <Icon />
                    </span>
                    <span className="eyebrow">
                      {done ? (
                        <Check aria-label="Завершено" />
                      ) : l.exercises.length ? (
                        l.exercises.length + " заданий"
                      ) : (
                        "2 темы"
                      )}
                    </span>
                  </div>
                  <h3>{LEARNING_SKILL_LABEL[l.metadata.skill]}</h3>
                  <p>{l.title}</p>
                  {last && last.total > 0 && (
                    <p className="text-sm">
                      Последний результат · {last.total - last.missed.length}/{last.total}
                    </p>
                  )}
                  <div className="row mt-auto">
                    <button
                      aria-label={"Открыть " + LEARNING_SKILL_LABEL[l.metadata.skill]}
                      className="btn btn-outline"
                      onClick={() => open(l.id)}
                    >
                      {done ? "Повторить" : "Начать"} <ArrowUpRight />
                    </button>
                    {l.metadata.skill === "vocabulary" && (
                      <button className="btn btn-ghost" onClick={() => open("deck")}>
                        Карточки
                      </button>
                    )}
                    {last && last.missed.length > 0 && (
                      <button
                        className="btn btn-ghost"
                        onClick={() =>
                          open(
                            l.id,
                            last.missed.every((x) => x < l.exercises.length)
                              ? last.missed
                              : undefined,
                          )
                        }
                      >
                        Ошибки
                      </button>
                    )}
                  </div>
                  {i === 0 && (
                    <details>
                      <summary>По темам</summary>
                      {l.exercises.map((q, k) => (
                        <button key={k} className="btn btn-ghost" onClick={() => open(l.id, [k])}>
                          {q.topic ?? l.title}
                        </button>
                      ))}
                    </details>
                  )}
                </article>
              );
            })}
          </div>
          {!list.length && (
            <button
              className="btn btn-outline"
              onClick={() => {
                setQuery("");
                setSkill("");
              }}
            >
              Нет совпадений · сбросить фильтры
            </button>
          )}
        </>
      ) : (
        <>
          <button className="btn btn-outline mb-5" onClick={() => open("catalog")}>
            ← К занятиям
          </button>
          {view === "deck" ? (
            <Deck level={ix} />
          ) : view === "placement" ? (
            <section className="glass-panel pad mx-auto max-w-3xl">
              <h1 className="mb-5">Ваш уровень</h1>
              <Training
                complete={() => {}}
                placement={(l) =>
                  save({
                    ...profile,
                    placementDate: new Date().toISOString(),
                    placementLevel: l,
                    selectedLevel: l,
                  })
                }
                next={next}
              />
            </section>
          ) : (
            lesson && (
              <>
                <PageIntro
                  eyebrow={
                    CEFR_LEVEL_CODES[level] + " · " + LEARNING_SKILL_LABEL[lesson.metadata.skill]
                  }
                  title={lesson.title}
                />
                <div className="split" key={run}>
                  <aside className="glass-panel pad space-y-4">
                    <p>{lesson.explanation}</p>
                    {lesson.passage && (
                      <article lang="en" className="soft leading-8">
                        {lesson.passage}
                      </article>
                    )}
                    {lesson.listenScript && <Listen script={lesson.listenScript} />}
                    {lesson.metadata.skill === "vocabulary" && (
                      <button className="btn btn-outline" onClick={() => open("deck")}>
                        Открыть карточки
                      </button>
                    )}
                    {lesson.examples.map((x) => (
                      <p className="text-sm text-muted-foreground" key={x}>
                        {x}
                      </p>
                    ))}
                  </aside>
                  <section className="card-surface pad">
                    {lesson.responsePrompt ? (
                      <Workshop lesson={lesson} level={ix} finish={(sec) => finish([], 0, sec)} />
                    ) : (
                      <Training lesson={lesson} initial={focus} complete={finish} next={next} />
                    )}
                  </section>
                </div>
              </>
            )
          )}
        </>
      )}
    </div>
  );
}
