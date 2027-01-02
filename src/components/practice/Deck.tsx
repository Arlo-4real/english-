import { useState } from "react";
import { Bookmark, RotateCcw } from "lucide-react";
import { words } from "@/content/words";
import { useStudy, emptyCard, reviewCard, dueCards } from "@/lib/study";
import { CEFR_LEVEL_CODES, CEFR_LEVELS } from "@/lib/learning";
export function Deck({ level }: { level: number }) {
  const { data, update, error } = useStudy();
  const [queue, setQueue] = useState(() => words.filter((w) => w.level === level));
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const w = queue[index];
  const state = (id: string) => data.cards[id] ?? emptyCard;
  const due = dueCards(data);
  const group = words.filter((w) => w.level === level);
  const lists: [string, typeof words][] = [
    ["Уровень", group],
    ["Пора повторить", due],
    ["Сохранённые", words.filter((w) => state(w.id).saved)],
    ["Трудные", words.filter((w) => state(w.id).reviews > 0 && !state(w.id).stage)],
  ];
  function rate(ok: boolean) {
    if (!w) return;
    update((old) => ({
      ...old,
      cards: { ...old.cards, [w.id]: reviewCard(old.cards[w.id] ?? emptyCard, ok) },
    }));
    setIndex(index + 1);
    setVisible(false);
  }
  return (
    <section className="glass-panel pad space-y-5">
      <div className="spread">
        <h2>Карточки слов</h2>
        <p>
          Знаю на этом уровне · {group.filter((x) => state(x.id).stage).length} / {group.length}
        </p>
      </div>
      <div className="row">
        {lists.map(([label, list]) => (
          <button
            key={label}
            className="btn btn-outline"
            disabled={!list.length}
            onClick={() => {
              setIndex(0);
              setQueue(list);
              setVisible(false);
            }}
          >
            {label} · {list.length}
          </button>
        ))}
      </div>
      {w ? (
        <div className="soft space-y-4 text-center">
          <div className="spread">
            <span className="eyebrow">
              {CEFR_LEVEL_CODES[CEFR_LEVELS[w.level]!]} · {w.topic} · {index + 1}/{queue.length}
            </span>
            <button
              className="btn btn-outline"
              aria-pressed={state(w.id).saved}
              onClick={() =>
                update((old) => {
                  const c = old.cards[w.id] ?? emptyCard;
                  return { ...old, cards: { ...old.cards, [w.id]: { ...c, saved: !c.saved } } };
                })
              }
            >
              <Bookmark fill={state(w.id).saved ? "currentColor" : "none"} />
              {state(w.id).saved ? "Сохранено" : "Сохранить слово"}
            </button>
          </div>
          <h3 className="text-4xl">{w.term}</h3>
          <p>{w.example.replace("___", w.term)}</p>
          {visible ? (
            <>
              <p className="font-bold">
                {w.ru} · {w.meaning}
              </p>
              <p>{w.note}</p>
              <div className="row justify-center">
                <button className="btn btn-outline" onClick={() => rate(false)}>
                  <RotateCcw />
                  Ещё учу · 10 мин
                </button>
                <button className="btn btn-primary" onClick={() => rate(true)}>
                  Знаю · {Math.round(reviewCard(state(w.id), true, 0).due / 86400000)} дн.
                </button>
              </div>
            </>
          ) : (
            <button className="btn btn-primary" onClick={() => setVisible(true)}>
              Показать перевод
            </button>
          )}
        </div>
      ) : (
        <p role="status">
          Сессия завершена. Трудные слова можно повторить сразу или вернуться по расписанию.
        </p>
      )}
      {error && <p role="alert">Сохранение слов недоступно.</p>}
    </section>
  );
}
