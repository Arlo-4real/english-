export const CEFR_LEVELS = [
  "Beginner",
  "Elementary",
  "Pre-Intermediate",
  "Intermediate",
  "Upper-Intermediate",
  "Advanced",
] as const;

export type CefrLevel = (typeof CEFR_LEVELS)[number];
export type LearningSkill = "grammar" | "vocabulary" | "reading" | "listening";

export interface LearningItemMetadata {
  cefrLevel: CefrLevel;
  skill: LearningSkill;
  topic: string;
  difficulty: 1 | 2 | 3;
  objectives: string[];
  prerequisites: string[];
}

export interface PlacementQuestion {
  id: string;
  skill: LearningSkill;
  prompt: string;
  options: string[];
  answer: number;
  sourceText?: string;
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: "g1",
    skill: "grammar",
    prompt: "She ___ coffee every morning.",
    options: ["drink", "drinks", "drinking"],
    answer: 1,
  },
  {
    id: "g2",
    skill: "grammar",
    prompt: "We ___ dinner when the lights went out.",
    options: ["had", "have", "were having"],
    answer: 2,
  },
  {
    id: "g3",
    skill: "grammar",
    prompt: "If I ___ more time, I would learn another language.",
    options: ["have", "had", "will have"],
    answer: 1,
  },
  {
    id: "g4",
    skill: "grammar",
    prompt: "The report ___ by the research team last week.",
    options: ["published", "was published", "has publish"],
    answer: 1,
  },
  {
    id: "g5",
    skill: "grammar",
    prompt: "Not only ___ the deadline, but she also improved the final draft.",
    options: ["she met", "did she meet", "met she"],
    answer: 1,
  },
  {
    id: "v1",
    skill: "vocabulary",
    prompt: "A 'reliable' source is one that is…",
    options: ["easy to find", "likely to be accurate", "written recently"],
    answer: 1,
  },
  {
    id: "v2",
    skill: "vocabulary",
    prompt: "The new evidence 'undermines' the claim. It…",
    options: ["weakens it", "repeats it", "explains it"],
    answer: 0,
  },
  {
    id: "v3",
    skill: "vocabulary",
    prompt: "Choose the natural collocation: ___ a conclusion.",
    options: ["do", "make", "reach"],
    answer: 2,
  },
  {
    id: "r1",
    skill: "reading",
    prompt: "Why did the town extend library opening hours?",
    sourceText:
      "After a survey showed that many residents could not visit before work, the town extended library opening hours on weekdays.",
    options: [
      "To respond to residents' schedules",
      "To reduce the book collection",
      "To replace weekend service",
    ],
    answer: 0,
  },
  {
    id: "r2",
    skill: "reading",
    prompt: "What can be inferred about the trial?",
    sourceText:
      "During the six-week trial, evening attendance rose. The council has not yet decided whether to fund the change permanently.",
    options: [
      "The change is already permanent",
      "The trial attracted more evening visitors",
      "The library will close earlier",
    ],
    answer: 1,
  },
  {
    id: "l1",
    skill: "listening",
    prompt: "Listen to the short announcement, then choose the correct detail.",
    sourceText:
      "The museum tour starts at half past two at the main entrance. Please arrive ten minutes early.",
    options: ["The tour starts at 2:20", "The tour starts at 2:30", "The tour starts at 3:00"],
    answer: 1,
  },
  {
    id: "l2",
    skill: "listening",
    prompt: "What should visitors bring?",
    sourceText:
      "The outdoor workshop will continue in light rain, so bring a waterproof jacket. In severe weather it will move indoors.",
    options: ["A waterproof jacket", "A printed ticket", "A notebook"],
    answer: 0,
  },
];

export const LEARNING_LESSONS = [
  {
    id: "present-simple-routine",
    title: "Present simple для привычек",
    metadata: {
      cefrLevel: "Beginner",
      skill: "grammar",
      topic: "Present simple",
      difficulty: 1,
      objectives: [
        "Говорить о привычках и регулярных действиях",
        "Правильно добавлять -s в he/she/it",
      ],
      prerequisites: [],
    } satisfies LearningItemMetadata,
    explanation:
      "Present simple описывает привычки, расписания и общие факты. С he, she и it к глаголу обычно добавляется -s: I study, but she studies.",
    examples: ["I review vocabulary every day.", "Maya studies English after work."],
    exercises: [
      {
        prompt: "He ___ the bus to work.",
        options: ["take", "takes", "taking"],
        answer: 1,
        explanation: "С he в Present Simple используем форму takes.",
      },
      {
        prompt: "They ___ their notes on Fridays.",
        options: ["review", "reviews", "reviewing"],
        answer: 0,
        explanation: "С they используется базовая форма review.",
      },
      {
        prompt: "My class ___ at nine.",
        options: ["start", "starts", "starting"],
        answer: 1,
        explanation: "My class — третье лицо единственного числа, поэтому starts.",
      },
    ],
  },
] as const;

export interface LearningProfile {
  selectedLevel: CefrLevel;
  placementLevel?: CefrLevel;
  placementDate?: string;
  completedLessonIds: string[];
}

const PROFILE_KEY = "bandpilot.learning-profile.v1";

export function loadLearningProfile(): LearningProfile {
  const fallback: LearningProfile = { selectedLevel: "Beginner", completedLessonIds: [] };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LearningProfile>;
    const placementLevel = CEFR_LEVELS.includes(parsed.placementLevel as CefrLevel)
      ? (parsed.placementLevel as CefrLevel)
      : undefined;
    const placementDate =
      typeof parsed.placementDate === "string" ? parsed.placementDate : undefined;
    return {
      selectedLevel: CEFR_LEVELS.includes(parsed.selectedLevel as CefrLevel)
        ? (parsed.selectedLevel as CefrLevel)
        : "Beginner",
      ...(placementLevel ? { placementLevel } : {}),
      ...(placementDate ? { placementDate } : {}),
      completedLessonIds: Array.isArray(parsed.completedLessonIds)
        ? parsed.completedLessonIds.filter((id): id is string => typeof id === "string")
        : [],
    };
  } catch {
    return fallback;
  }
}

export function saveLearningProfile(profile: LearningProfile): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new Event("bandpilot:learning-profile"));
    return true;
  } catch {
    return false;
  }
}

export function recommendCefrLevel(correct: number, total: number): CefrLevel {
  const ratio = total > 0 ? correct / total : 0;
  if (ratio < 0.2) return "Beginner";
  if (ratio < 0.35) return "Elementary";
  if (ratio < 0.5) return "Pre-Intermediate";
  if (ratio < 0.68) return "Intermediate";
  if (ratio < 0.84) return "Upper-Intermediate";
  return "Advanced";
}

export function scorePlacement(answers: Record<string, number>) {
  const correct = PLACEMENT_QUESTIONS.filter(
    (question) => answers[question.id] === question.answer,
  ).length;
  const bySkill = Object.fromEntries(
    (["grammar", "vocabulary", "reading", "listening"] as const).map((skill) => {
      const items = PLACEMENT_QUESTIONS.filter((question) => question.skill === skill);
      return [
        skill,
        {
          correct: items.filter((question) => answers[question.id] === question.answer).length,
          total: items.length,
        },
      ];
    }),
  );
  return {
    correct,
    total: PLACEMENT_QUESTIONS.length,
    bySkill,
    recommendedLevel: recommendCefrLevel(correct, PLACEMENT_QUESTIONS.length),
  };
}
