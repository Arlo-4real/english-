import type { AnswerKey, Question } from "@/lib/quiz";

export const LISTENING_TITLE = "Community gardening workshop — original audio practice";

export const LISTENING_AUDIO = {
  src: "/audio/community-gardening-workshop.wav",
  source:
    "Original synthetic narration generated for BandPilot with OpenAI Sound. Created for this practice activity; not an official IELTS recording or a third-party recording.",
} as const;

export interface ScriptLine {
  speaker: "Workshop coordinator";
  text: string;
}

export const LISTENING_SCRIPT: ScriptLine[] = [
  {
    speaker: "Workshop coordinator",
    text: "Welcome to the Riverside Library community gardening workshop. This term, sessions take place on Saturday mornings. The Thursday group is already full, so we cannot offer any more places on that day.",
  },
  {
    speaker: "Workshop coordinator",
    text: "The doors open at nine forty-five, and the session begins at ten fifteen.",
  },
  {
    speaker: "Workshop coordinator",
    text: "We provide all tools and seeds, so you do not need to bring them. Please bring a pair of gloves. A water bottle is optional because there is a drinking fountain beside the garden.",
  },
  {
    speaker: "Workshop coordinator",
    text: "Visitors pay four pounds per session, but library members can attend free of charge.",
  },
  {
    speaker: "Workshop coordinator",
    text: "One final change: the workshop used to be in the basement hall. It has moved to the rooftop garden. Take the lift to the fifth floor and follow the green signs. We look forward to seeing you.",
  },
];

export const LISTENING_QUESTIONS: Question[] = [
  {
    id: "l1",
    type: "mcq",
    prompt: "On which day are the workshop sessions currently held?",
    options: [
      { value: "A", label: "Thursday" },
      { value: "B", label: "Friday" },
      { value: "C", label: "Saturday" },
    ],
  },
  {
    id: "l2",
    type: "completion",
    prompt: "The session begins at ______.",
    hint: "Write the time in numbers, e.g. 9:00",
  },
  {
    id: "l3",
    type: "mcq",
    prompt: "What must participants bring?",
    options: [
      { value: "A", label: "Gardening tools" },
      { value: "B", label: "A pair of gloves" },
      { value: "C", label: "A water bottle" },
    ],
  },
  {
    id: "l4",
    type: "mcq",
    prompt: "How much do library members pay per session?",
    options: [
      { value: "A", label: "Nothing" },
      { value: "B", label: "£4" },
      { value: "C", label: "£5" },
    ],
  },
  {
    id: "l5",
    type: "completion",
    prompt: "The workshop now takes place in the ______ garden.",
    hint: "ONE WORD ONLY",
  },
];

export const LISTENING_KEY: AnswerKey = {
  l1: {
    accepted: ["C"],
    display: "C — Saturday",
    evidence: "“sessions take place on Saturday mornings”",
    explanation:
      "Thursday is mentioned as a tempting alternative, but the speaker says that group is already full.",
  },
  l2: {
    accepted: ["10:15", "10.15", "1015", "ten fifteen"],
    display: "10:15",
    evidence: "“the session begins at ten fifteen”",
    explanation: "The doors open at 9:45, but the session itself begins later, at 10:15.",
  },
  l3: {
    accepted: ["B"],
    display: "B — a pair of gloves",
    evidence: "“Please bring a pair of gloves.”",
    explanation:
      "Tools and seeds are provided. The water bottle is optional, so gloves are the required item.",
  },
  l4: {
    accepted: ["A"],
    display: "A — nothing",
    evidence: "“library members can attend free of charge”",
    explanation:
      "Visitors pay £4, but the speaker explicitly says library members attend free of charge.",
  },
  l5: {
    accepted: ["rooftop"],
    display: "rooftop",
    evidence: "“It has moved to the rooftop garden.”",
    explanation: "The basement hall is the old location; the current venue is the rooftop garden.",
  },
};
