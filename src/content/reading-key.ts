import type { AnswerKey } from "@/lib/quiz";

/** Answer key kept separate from UI/question content. */
export const READING_KEY: AnswerKey = {
  r1: {
    accepted: ["B"],
    display: "B",
    evidence: "“the influence of a single park weakens sharply with distance” (B)",
    explanation:
      "В абзаце B сказано, что эффект «резко ослабевает с расстоянием». Вариант A — ловушка: «несколько сотен метров» упоминаются как точка, где эффект почти не заметен. D противоречит выводу планировщиков о пользе сети малых парков.",
  },
  r2: {
    accepted: ["C"],
    display: "C",
    evidence:
      "“linked more closely to how often people visit … than to how long each visit lasts” (C)",
    explanation:
      "Текст прямо сравнивает частоту и длительность и выбирает частоту. Вариант A — противоположность. Поездка за город (D) приведена как менее значимый пример.",
  },
  r3: {
    accepted: ["TRUE"],
    display: "TRUE",
    evidence:
      "“campaigners argued that open, planted ground would improve the health of ordinary workers” (A)",
    explanation:
      "«Reformers/campaigners» и «ordinary workers» — прямое перефразирование утверждения, смысл совпадает полностью.",
  },
  r4: {
    accepted: ["NOT GIVEN"],
    display: "NOT GIVEN",
    evidence: "Абзац B описывает охлаждение, но не сравнивает сезоны.",
    explanation:
      "В тексте нет ни слова о зиме или лете. Логично предположить, что летом эффект сильнее, но домысел ≠ информация из текста, поэтому NOT GIVEN.",
  },
  r5: {
    accepted: ["FALSE"],
    display: "FALSE",
    evidence:
      "“the benefit is linked more closely to how often people visit … than to how long each visit lasts” (C)",
    explanation:
      "Утверждение противоречит тексту: исследования указывают на большую значимость частоты, а не длительности. Противоречие = FALSE.",
  },
  r6: {
    accepted: ["D"],
    display: "D",
    evidence:
      "“nearby property values and rents may rise, and long-term residents can be forced to move away” (D)",
    explanation:
      "Рост арендной платы — экономическое последствие, а «unexpected problem» соответствует «unintended». Это «green gentrification».",
  },
  r7: {
    accepted: ["E"],
    display: "E",
    evidence: "“one expense is frequently underestimated: long-term maintenance” (E)",
    explanation:
      "«Frequently underestimated» перефразирует «often not planned for properly». В абзаце E также упоминается низкая стоимость pocket parks — не путайте её с недооценённой статьёй расходов.",
  },
  r8: {
    accepted: ["A"],
    display: "A",
    evidence:
      "“Many of the large parks still found in older cities were created during this period” (A)",
    explanation:
      "Абзац A объясняет, когда и почему появились крупные парки (XIX век, пожертвования земли).",
  },
  r9: {
    accepted: ["pocket"],
    display: "pocket",
    evidence: "“Small 'pocket parks', built on vacant plots between buildings” (E)",
    explanation:
      "«Vacant plots» = «empty land». Нужно одно слово — pocket. Слово «small» уже есть в предложении, его не повторяют.",
  },
  r10: {
    accepted: ["evapotranspiration"],
    display: "evapotranspiration",
    evidence:
      "“release water vapour through their leaves, a process known as evapotranspiration” (B)",
    explanation:
      "Термин нужно скопировать точно: орфографическая ошибка в IELTS засчитывается как неверный ответ.",
  },
};
