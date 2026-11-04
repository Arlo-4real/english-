import type { AnswerKey, Question } from "@/lib/quiz";

export const LISTENING_TITLE = "Community gardening workshop — Listening demo";

export interface ScriptLine {
  speaker: "Clerk" | "Caller";
  text: string;
}

export const LISTENING_SCRIPT: ScriptLine[] = [
  { speaker: "Clerk", text: "Good morning, Riverside Library. How can I help?" },
  { speaker: "Caller", text: "Hi. I'd like to sign up for the community gardening workshop, please." },
  { speaker: "Clerk", text: "Of course. We run it on Thursday evenings and Saturday mornings, but the Thursday group is already full, so it would have to be Saturday." },
  { speaker: "Caller", text: "That's fine. What time does it start?" },
  { speaker: "Clerk", text: "The doors open at nine forty-five, and the session itself begins at ten fifteen." },
  { speaker: "Caller", text: "Do I need to bring anything? Tools, perhaps?" },
  { speaker: "Clerk", text: "No, we provide the tools and the seeds. Just bring a pair of gloves. Some people bring a water bottle, but there is a drinking fountain on site." },
  { speaker: "Caller", text: "Great. And is there a fee?" },
  { speaker: "Clerk", text: "For non-members it's four pounds per session. Library members pay nothing at all." },
  { speaker: "Caller", text: "I'm a member, so that's perfect. Where exactly is it held?" },
  { speaker: "Clerk", text: "It used to be in the basement hall, but it has moved to the rooftop garden. Just take the lift to the fifth floor." },
];

export const LISTENING_QUESTIONS: Question[] = [
  {
    id: "l1",
    type: "mcq",
    prompt: "Which day will the caller attend the workshop?",
    options: [
      { value: "A", label: "Thursday" },
      { value: "B", label: "Friday" },
      { value: "C", label: "Saturday" },
    ],
  },
  { id: "l2", type: "completion", prompt: "The session begins at ______.", hint: "Write the time in numbers, e.g. 9:00" },
  {
    id: "l3",
    type: "mcq",
    prompt: "What should the caller bring?",
    options: [
      { value: "A", label: "Gardening tools" },
      { value: "B", label: "A pair of gloves" },
      { value: "C", label: "A water bottle" },
    ],
  },
  {
    id: "l4",
    type: "mcq",
    prompt: "How much will the caller pay per session?",
    options: [
      { value: "A", label: "Nothing" },
      { value: "B", label: "£4" },
      { value: "C", label: "£5" },
    ],
  },
  { id: "l5", type: "completion", prompt: "The workshop now takes place in the ______ garden.", hint: "ONE WORD ONLY" },
];

export const LISTENING_KEY: AnswerKey = {
  l1: { accepted: ["C"], display: "C — Saturday", evidence: "“the Thursday group is already full, so it would have to be Saturday”", explanation: "Четверг упоминается первым — классический отвлекающий вариант, но группа заполнена." },
  l2: { accepted: ["10:15", "10.15", "1015", "ten fifteen"], display: "10:15", evidence: "“The doors open at nine forty-five, and the session itself begins at ten fifteen.”", explanation: "9:45 — время открытия дверей, а вопрос о начале занятия. Слушайте уточняющие слова вроде «the session itself»." },
  l3: { accepted: ["B"], display: "B — a pair of gloves", evidence: "“we provide the tools … Just bring a pair of gloves.”", explanation: "Инструменты выдают на месте, бутылку воду приносят «некоторые», но фонтанчик есть — значит, она не нужна." },
  l4: { accepted: ["A"], display: "A — nothing", evidence: "“Library members pay nothing at all.” … “I'm a member”", explanation: "£4 — цена для не-членов. Ответ требует соединить две реплики: правило и статус звонящего." },
  l5: { accepted: ["rooftop"], display: "rooftop", evidence: "“it has moved to the rooftop garden”", explanation: "Basement hall — старое место («used to be»). Слова о прошлом часто служат ловушкой." },
};

