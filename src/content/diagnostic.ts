import type { PlacementQuestion } from "@/lib/learning";
export const extraPlacement: PlacementQuestion[] = [
  {
    skill: "grammar",
    prompt: "The advice she gave me ___ useful.",
    options: ["was", "were", "have been"],
    answer: 0,
  },
  {
    skill: "vocabulary",
    prompt: "A sign says ‘Keep off the grass’. Which action is allowed?",
    options: ["Playing on the lawn", "Using the path", "Sitting on the grass"],
    answer: 1,
  },
  {
    skill: "vocabulary",
    prompt: "The bus is packed. There is…",
    options: ["a delay", "a lost bag", "very little space"],
    answer: 2,
  },
  {
    skill: "vocabulary",
    prompt: "The testimony was at best circumstantial. How does the author assess it?",
    options: [
      "Indirect, even on a favourable reading",
      "Decisive proof",
      "Unrelated to circumstances",
    ],
    answer: 0,
  },
  {
    skill: "reading",
    sourceText: "Back at two. Keys next door. — Jo",
    prompt: "Where can you get the keys now?",
    options: ["From Jo at work", "From a neighbour", "Under the mat"],
    answer: 1,
  },
  {
    skill: "reading",
    sourceText: "From: Lee. I can cover Friday if you take my Monday shift. Let me know by lunch.",
    prompt: "What does Lee propose?",
    options: ["Two days off", "A lunch meeting", "Exchanging work days"],
    answer: 2,
  },
  {
    skill: "reading",
    sourceText:
      "The headline hailed an attendance record. The footnote, less triumphantly, noted that the venue had doubled its capacity while ticket sales had risen by a tenth.",
    prompt: "What happened to the share of seats sold?",
    options: ["It fell", "It rose by a tenth", "It was unchanged"],
    answer: 0,
  },
  {
    skill: "reading",
    sourceText:
      "To call the discovery accidental is to mistake an unplanned observation for an unprepared observer. It took decades of work to recognise the anomaly.",
    prompt: "What assumption does the writer challenge?",
    options: [
      "Expertise can take decades",
      "Chance alone explains discovery",
      "Anomalies may be unexpected",
    ],
    answer: 1,
  },
  {
    skill: "listening",
    sourceText: "I was going to drive you, but the car is in the garage. Shall we walk instead?",
    prompt: "How does the speaker suggest going?",
    options: ["By train", "By car", "On foot"],
    answer: 2,
  },
  {
    skill: "listening",
    sourceText: "The fee covers materials. Lunch, on the other hand, is at your own expense.",
    prompt: "What is included?",
    options: ["Supplies", "Meals", "Transport"],
    answer: 0,
  },
  {
    skill: "listening",
    sourceText:
      "It’s not that I doubt the figures. I question whether they tell us anything about households that never responded.",
    prompt: "Which concern is raised?",
    options: ["Calculation errors", "Deliberate fraud", "Representation"],
    answer: 2,
  },
  {
    skill: "listening",
    sourceText:
      "I would hardly call the compromise elegant. Still, given the alternative was to abandon negotiations, I can live with it.",
    prompt: "How does the speaker feel?",
    options: ["Reluctantly accepting", "Entirely opposed", "Enthusiastic"],
    answer: 0,
  },
].map((q, i) => ({ ...q, skill: q.skill as PlacementQuestion["skill"], id: "extra-" + i }));
