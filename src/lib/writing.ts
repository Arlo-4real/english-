const STOP = new Set(
  "the a an and or but of to in on at for with by is are was were be been it this that these those as from which who than then there their they them its has have had not can will would also more most such into over between".split(
    " ",
  ),
);

export const LINKERS = [
  "however",
  "moreover",
  "furthermore",
  "in addition",
  "therefore",
  "consequently",
  "as a result",
  "on the other hand",
  "in contrast",
  "whereas",
  "while",
  "for example",
  "for instance",
  "in conclusion",
  "overall",
  "firstly",
  "secondly",
  "finally",
  "although",
  "despite",
  "nevertheless",
  "similarly",
];

export function countWords(text: string): number {
  const m = text.trim().match(/[A-Za-zА-Яа-яЁё0-9'’-]+/g);
  return m ? m.length : 0;
}

export interface WritingAnalysis {
  words: number;
  paragraphs: number;
  sentences: number;
  avgSentenceLength: number;
  repeated: { word: string; count: number }[];
  linkers: string[];
  checks: { label: string; ok: boolean; detail: string }[];
  criteria: WritingCriterionFeedback[];
}

export type WritingCriterionFeedback = {
  name: string;
  signal: "positive-signal" | "practice-target" | "human-review";
  observation: string;
  example?: string;
  nextStep: string;
};

export function analyseWriting(
  text: string,
  minWords: number,
  task: "task1" | "task2" = minWords >= 250 ? "task2" : "task1",
): WritingAnalysis {
  const words = countWords(text);
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
  const avgSentenceLength = sentences ? Math.round(words / sentences) : 0;
  const freq = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[a-z']+/g) ?? []) {
    if (w.length < 4 || STOP.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const repeated = [...freq.entries()]
    .filter(([, c]) => c >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));
  const lower = ` ${text.toLowerCase()} `;
  const linkers = LINKERS.filter((l) => new RegExp(`\\b${l}\\b`).test(lower));
  const sample = text
    .trim()
    .split(/(?<=[.!?])\s+/)[0]
    ?.slice(0, 180);
  const lexicalTokens = (text.toLowerCase().match(/[a-z']+/g) ?? []).filter(
    (word) => word.length > 2,
  );
  const lexicalRange = lexicalTokens.length
    ? new Set(lexicalTokens).size / lexicalTokens.length
    : 0;
  const minParas = minWords >= 250 ? 4 : 3;
  const checks = [
    {
      label: "Объём",
      ok: words >= minWords,
      detail:
        words >= minWords
          ? `${words} слов — минимум ${minWords} выполнен.`
          : `${words} из минимум ${minWords} слов. Короткий ответ ограничивает оценку по критерию Task.`,
    },
    {
      label: "Абзацы",
      ok: paragraphs >= minParas,
      detail: `${paragraphs} абзац(ев). Рекомендуется от ${minParas}: введение, основная часть, вывод. Разделяйте абзацы пустой строкой.`,
    },
    {
      label: "Связки",
      ok: linkers.length >= 3,
      detail: linkers.length
        ? `Найдено: ${linkers.join(", ")}.`
        : "Связки не найдены. Добавьте However, In contrast, Overall и т. п.",
    },
    {
      label: "Повторы",
      ok: repeated.length === 0,
      detail: repeated.length
        ? `Часто повторяются: ${repeated.map((r) => `${r.word} ×${r.count}`).join(", ")}. Подумайте о синонимах.`
        : "Заметных повторов слов не найдено.",
    },
    {
      label: "Длина предложений",
      ok: avgSentenceLength >= 10 && avgSentenceLength <= 28,
      detail: `В среднем ${avgSentenceLength} слов на предложение. Сочетайте простые и сложные предложения.`,
    },
  ];
  const criteria: WritingCriterionFeedback[] = [
    {
      name: task === "task1" ? "Task Achievement" : "Task Response",
      signal: words >= minWords ? "human-review" : "practice-target",
      observation:
        words >= minWords
          ? "Объём достигнут, но выполнение задания, ключевые особенности и полноту ответа автоматическая проверка надёжно определить не может."
          : `Сейчас ${words} слов при рекомендованном минимуме ${minWords}; недостаточный объём может ограничить полноту ответа.`,
      ...(sample ? { example: `Начало ответа: “${sample}”` } : {}),
      nextStep:
        task === "task1"
          ? "Перепроверьте, что выделили основные тенденции/сравнения и не перечисляете каждую цифру без обзора."
          : "Сформулируйте ясную позицию и проверьте, что каждый абзац отвечает именно на вопрос задания.",
    },
    {
      name: "Coherence and Cohesion",
      signal: paragraphs >= minParas && linkers.length > 0 ? "positive-signal" : "practice-target",
      observation: `${paragraphs} абзац(ев); обнаружено связок: ${linkers.length}. Это формальные признаки структуры, а не оценка логики аргумента.`,
      ...(linkers.length
        ? { example: `Найденные связки: ${linkers.slice(0, 4).join(", ")}.` }
        : undefined),
      nextStep:
        "Проверьте последовательность идей внутри абзацев, уместность связок и ясность отсылок между предложениями.",
    },
    {
      name: "Lexical Resource",
      signal: repeated.length === 0 && lexicalRange >= 0.45 ? "positive-signal" : "practice-target",
      observation: repeated.length
        ? `Есть часто повторяющиеся слова: ${repeated.map(({ word, count }) => `${word} ×${count}`).join(", ")}.`
        : `Грубый показатель разнообразия словаря — ${Math.round(lexicalRange * 100)}%; он не оценивает точность, уместность или диапазон лексики.`,
      ...(repeated.length
        ? { example: repeated.map(({ word }) => `“${word}”`).join(", ") }
        : undefined),
      nextStep:
        "Проверьте точность словоупотребления, коллокации и повторы; не заменяйте точные слова случайными синонимами.",
    },
    {
      name: "Grammatical Range and Accuracy",
      signal:
        sentences >= 3 && avgSentenceLength >= 8 && avgSentenceLength <= 30
          ? "positive-signal"
          : "practice-target",
      observation: `Найдено предложений: ${sentences}; средняя длина: ${avgSentenceLength} слов. Эти показатели не проверяют грамматическую корректность.`,
      ...(sample ? { example: `Первое предложение: “${sample}”` } : undefined),
      nextStep:
        "Вычитайте артикли, согласование, времена и пунктуацию; используйте как простые, так и сложные конструкции только если контролируете их.",
    },
  ];
  return { words, paragraphs, sentences, avgSentenceLength, repeated, linkers, checks, criteria };
}
