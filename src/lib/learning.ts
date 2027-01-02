import { grammar } from "@/content/grammar";
import { wordQuiz } from "@/content/words";
import { comprehension, themes } from "@/content/comprehension";
import { extraPlacement } from "@/content/diagnostic";
export const CEFR_LEVELS = [
  "Beginner",
  "Elementary",
  "Intermediate",
  "Upper-Intermediate",
  "Advanced",
  "Proficient",
] as const;

export const CEFR_LEVEL_CODES: Record<(typeof CEFR_LEVELS)[number], string> = {
  Beginner: "A1",
  Elementary: "A2",
  Intermediate: "B1",
  "Upper-Intermediate": "B2",
  Advanced: "C1",
  Proficient: "C2",
};

export type CefrLevel = (typeof CEFR_LEVELS)[number];
type LessonContentLevel =
  | "Beginner"
  | "Elementary"
  | "Pre-Intermediate"
  | "Intermediate"
  | "Upper-Intermediate"
  | "Advanced";

const LEGACY_PROFILE_LEVELS: Record<string, CefrLevel> = {
  Beginner: "Beginner",
  Elementary: "Elementary",
  "Pre-Intermediate": "Intermediate",
  Intermediate: "Upper-Intermediate",
  "Upper-Intermediate": "Advanced",
  Advanced: "Proficient",
};

const LESSON_CONTENT_LEVEL: Record<CefrLevel, LessonContentLevel> = {
  Beginner: "Beginner",
  Elementary: "Elementary",
  Intermediate: "Pre-Intermediate",
  "Upper-Intermediate": "Intermediate",
  Advanced: "Upper-Intermediate",
  Proficient: "Advanced",
};
export type LearningSkill =
  "grammar" | "vocabulary" | "reading" | "listening" | "writing" | "speaking";

export const LEARNING_SKILLS: LearningSkill[] = [
  "grammar",
  "vocabulary",
  "reading",
  "listening",
  "writing",
  "speaking",
];

export const LEARNING_SKILL_LABEL: Record<LearningSkill, string> = {
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
  speaking: "Speaking",
};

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

const initialPlacement: PlacementQuestion[] = [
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
    options: ["was having", "have", "were having"],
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

const progression = [
  "extra-1",
  "g1",
  "extra-4",
  "l1",
  "extra-2",
  "g2",
  "extra-5",
  "l2",
  "g3",
  "v1",
  "r1",
  "extra-8",
  "g4",
  "v3",
  "r2",
  "extra-9",
  "extra-0",
  "v2",
  "extra-6",
  "extra-10",
  "g5",
  "extra-3",
  "extra-7",
  "extra-11",
];
export const PLACEMENT_QUESTIONS = progression.map((id) =>
  [...initialPlacement, ...extraPlacement].find((item) => item.id === id)!,
);
export interface LearningExercise {
  kind?: "gap" | "fix" | "choice" | "order" | undefined;
  topic?: string;
  good?: string;
  bad?: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface LearningLesson {
  id: string;
  title: string;
  metadata: LearningItemMetadata;
  explanation: string;
  examples: string[];
  exercises: LearningExercise[];
  passage?: string;
  listenScript?: string;
  responsePrompt?: string;
  reflection: string[];
}

const levelContent: Record<
  LessonContentLevel,
  {
    grammar: LearningExercise;
    vocabulary: LearningExercise;
    reading: LearningExercise;
    listening: LearningExercise;
    writing: string;
    speaking: string;
  }
> = {
  Beginner: {
    grammar: {
      prompt: "Mia ___ breakfast at seven every day.",
      options: ["have", "has", "having"],
      answer: 1,
      explanation: "Mia — she, поэтому в Present Simple используем has.",
    },
    vocabulary: {
      prompt: "Choose the word closest to ‘quiet’.",
      options: ["not noisy", "very busy", "far away"],
      answer: 0,
      explanation: "Quiet means making little or no noise.",
    },
    reading: {
      prompt: "Where does Sam study on Tuesdays?",
      options: ["At the library", "At the station", "At home"],
      answer: 0,
      explanation: "The passage says that Sam studies at the library every Tuesday.",
    },
    listening: {
      prompt: "What time does the class begin?",
      options: ["At 8:30", "At 9:00", "At 9:30"],
      answer: 1,
      explanation: "The announcement gives the start time as nine o’clock.",
    },
    writing:
      "Write 4–5 sentences introducing yourself. Include your name, where you live, and one English-learning goal.",
    speaking:
      "Speak for about 30 seconds: introduce yourself and say why you are learning English.",
  },
  Elementary: {
    grammar: {
      prompt: "We ___ to the coast last weekend.",
      options: ["go", "went", "have go"],
      answer: 1,
      explanation: "Last weekend обозначает завершённое прошлое; go → went.",
    },
    vocabulary: {
      prompt: "A ‘convenient’ meeting time is…",
      options: ["easy and suitable for people", "very expensive", "difficult to remember"],
      answer: 0,
      explanation: "Convenient means suitable and causing little difficulty.",
    },
    reading: {
      prompt: "What changed before Lina started cycling?",
      options: ["The bus route changed", "Her working hours changed", "Her office moved"],
      answer: 0,
      explanation:
        "‘After the route changed’ gives the sequence. Exercise is a benefit of cycling.",
    },
    listening: {
      prompt: "Which room is the appointment in?",
      options: ["Room 12", "Room 20", "Room 22"],
      answer: 2,
      explanation: "The recorded-style announcement says Room 22.",
    },
    writing:
      "Write a short email (60–80 words) inviting a friend to a local event. Give the time, place, and one reason to come.",
    speaking:
      "Describe a place in your town that you enjoy. Say where it is and what you do there.",
  },
  "Pre-Intermediate": {
    grammar: {
      prompt: "If the train ___ late, we’ll take a taxi.",
      options: ["arrives", "will arrive", "arrived"],
      answer: 0,
      explanation: "В первом условном типе после if используем Present Simple.",
    },
    vocabulary: {
      prompt: "The council will ‘allocate’ more funds to parks. It will…",
      options: ["set aside resources", "cancel every project", "publish a complaint"],
      answer: 0,
      explanation: "Allocate means to distribute or set aside resources for a purpose.",
    },
    reading: {
      prompt: "Which opportunity does the market provide?",
      options: [
        "It creates a place for local producers",
        "It replaces the town library",
        "It guarantees lower prices",
      ],
      answer: 0,
      explanation:
        "The passage highlights direct access to local producers; it makes no price guarantee.",
    },
    listening: {
      prompt: "What changed about the workshop venue?",
      options: ["It moved to the east hall", "It was cancelled", "It starts an hour later"],
      answer: 0,
      explanation: "The organizer says the venue changed to the east hall.",
    },
    writing:
      "Write 100–120 words describing a useful change in your neighbourhood. Explain one benefit and one possible drawback.",
    speaking:
      "Talk for one minute about a skill you learned. Explain how you learned it and what was challenging.",
  },
  Intermediate: {
    grammar: {
      prompt: "By the time the survey closed, 400 responses ___.",
      options: ["had arrived", "have arrived", "are arriving"],
      answer: 0,
      explanation: "Past perfect показывает завершённость до другого момента в прошлом.",
    },
    vocabulary: {
      prompt: "The findings ‘corroborate’ the earlier report. They…",
      options: ["provide support for it", "make it impossible to read", "replace its subject"],
      answer: 0,
      explanation: "Corroborate means to confirm or support with additional evidence.",
    },
    reading: {
      prompt: "What limitation do the authors acknowledge?",
      options: [
        "The sample came from one region",
        "No measurements were collected",
        "The study lasted ten years",
      ],
      answer: 0,
      explanation:
        "The text explicitly identifies the single-region sample as a limit on generalisation.",
    },
    listening: {
      prompt: "Why will the forum end earlier?",
      options: ["A speaker had to leave early", "The equipment failed", "Attendance was too low"],
      answer: 0,
      explanation: "The coordinator explains that one speaker had an early departure.",
    },
    writing:
      "Write 140–170 words evaluating whether cities should charge drivers to enter busy centres. Present a clear position and support it with reasons.",
    speaking:
      "Give a one-minute response: should public transport be free? State your view, support it, and acknowledge one counterargument.",
  },
  "Upper-Intermediate": {
    grammar: {
      prompt: "Were the data ___ independently, the conclusion would be more convincing.",
      options: ["to verify", "verified", "verifying"],
      answer: 1,
      explanation:
        "В инверсивном условном обороте Were + subject + past participle соответствует If the data were verified.",
    },
    vocabulary: {
      prompt: "The policy had an ‘unintended’ consequence. The consequence was…",
      options: ["not planned", "widely advertised", "carefully measured"],
      answer: 0,
      explanation: "Unintended describes an outcome that was not planned or expected.",
    },
    reading: {
      prompt: "Which conclusion is best supported by the passage?",
      options: [
        "The intervention may help, but evidence is preliminary",
        "The intervention works for every group",
        "The researchers reject further trials",
      ],
      answer: 0,
      explanation:
        "The passage reports a promising association but selection effects prevent a causal claim.",
    },
    listening: {
      prompt: "What is the speaker’s main reservation?",
      options: [
        "The cost estimate excludes maintenance",
        "The project has no public support",
        "The timetable is already final",
      ],
      answer: 0,
      explanation:
        "The speaker accepts the proposal in principle but notes that maintenance was omitted from the estimate.",
    },
    writing:
      "Write 180–220 words comparing two approaches to reducing food waste. Weigh evidence and make a qualified recommendation.",
    speaking:
      "Compare two ways universities can support student wellbeing. Explain which is more sustainable and why.",
  },
  Advanced: {
    grammar: {
      prompt: "The committee recommended that the proposal ___ revised before publication.",
      options: ["be", "is", "was"],
      answer: 0,
      explanation:
        "После recommend that в формальном английском используется base form/subjunctive: be revised.",
    },
    vocabulary: {
      prompt: "The article ‘qualifies’ its initial claim. It…",
      options: [
        "limits it with conditions",
        "repeats it word for word",
        "removes all supporting evidence",
      ],
      answer: 0,
      explanation: "To qualify a claim is to make its scope or conditions more precise.",
    },
    reading: {
      prompt: "How does the author interpret the variation in gains?",
      options: [
        "As evidence that context mediates the effect",
        "As proof that both measures are invalid",
        "As a detail unrelated to the argument",
      ],
      answer: 0,
      explanation:
        "The phrase ‘varied with existing support systems’ ties differences to local context.",
    },
    listening: {
      prompt: "What distinction does the lecturer make?",
      options: [
        "Correlation is informative but does not establish causation",
        "A large sample removes every source of bias",
        "Replication makes theory unnecessary",
      ],
      answer: 0,
      explanation:
        "The lecturer distinguishes evidence of association from evidence that one variable causes another.",
    },
    writing:
      "Write 220–260 words assessing the trade-off between algorithmic efficiency and human oversight in public services. Define your criteria and qualify your conclusion.",
    speaking:
      "Present a two-minute argument about when expert judgement should override a data-driven recommendation. Address a serious counterargument.",
  },
};

const levelDetails: Record<
  LessonContentLevel,
  {
    grammarTitle: string;
    grammarExplain: string;
    vocabTitle: string;
    readingPassage: string;
    listeningScript: string;
  }
> = {
  Beginner: {
    grammarTitle: "Present simple: routines",
    grammarExplain: "Use the present simple for routines and facts. Add -s with he, she and it.",
    vocabTitle: "Describing everyday things",
    readingPassage:
      "Sam works near the town library. On Tuesdays, he studies there after work because it is quiet. He usually stays for an hour and borrows one easy English book.",
    listeningScript:
      "Hello everyone. The English class begins at nine o’clock in Room 14. Please bring your notebook. The doors open at half past eight.",
  },
  Elementary: {
    grammarTitle: "Past simple: finished events",
    grammarExplain:
      "Use the past simple for completed events at a finished time. Many common verbs have an irregular past form.",
    vocabTitle: "Useful everyday collocations",
    readingPassage:
      "To: Marta — My new journey. Hi Marta! I used to take the bus to my office. After the route changed, I began cycling. The journey takes about the same time, and the ride gives me exercise before work. See you on Friday! Lina",
    listeningScript:
      "A quick update about your appointment: the clinic is still open at three thirty, but please go to Room 22 instead of Room 12. Check in at reception when you arrive.",
  },
  "Pre-Intermediate": {
    grammarTitle: "First conditional",
    grammarExplain:
      "Use if + present simple for a realistic condition, then will + base verb for its likely result.",
    vocabTitle: "Academic verbs in context",
    readingPassage:
      "A weekly market opened beside the old station. Local growers can sell directly to residents, while visitors have asked for clearer signs and covered stalls. The council will review feedback after a three-month trial.",
    listeningScript:
      "The community workshop is still happening on Saturday. Because the main room is being repaired, we have moved it to the east hall. The start time remains ten o’clock; follow the green signs from reception.",
  },
  Intermediate: {
    grammarTitle: "Past perfect for sequence",
    grammarExplain: "Use past perfect for an event completed before another past reference point.",
    vocabTitle: "Precise academic vocabulary",
    readingPassage:
      "A pilot study linked shaded walking routes with higher pedestrian counts. The authors caution that their sample came from one coastal region, where heat is a frequent concern. They recommend testing the approach in colder and denser cities.",
    listeningScript:
      "We will finish today’s forum at four rather than five. Dr Chen, who was due to lead the final session, has an early train. Her summary will be circulated online, and the question period before it will remain unchanged.",
  },
  "Upper-Intermediate": {
    grammarTitle: "Formal conditional inversion",
    grammarExplain:
      "In formal writing, Were + subject + past participle can replace If the subject were + past participle.",
    vocabTitle: "Nuance and stance",
    readingPassage:
      "An eight-week trial of shared workspaces coincided with fewer reported absences. However, the sites volunteered to participate and differed in management practices. The authors describe the pattern as promising, while warning that selection effects prevent a causal claim.",
    listeningScript:
      "The proposal is attractive, particularly because it reduces the initial construction cost. My reservation is that the estimate excludes ongoing maintenance. Before we compare it with the alternative, I would ask the team to publish a whole-life cost calculation.",
  },
  Advanced: {
    grammarTitle: "Mandative subjunctive",
    grammarExplain:
      "In formal English, verbs such as recommend can take that + subject + base verb: that it be reviewed.",
    vocabTitle: "Qualifying claims precisely",
    readingPassage:
      "Across three institutions, automated reminders improved submission rates, but the magnitude varied with existing support systems. The authors argue that automation can complement human advising; they do not claim that it can replace contextual judgement. A preregistered replication is underway.",
    listeningScript:
      "The correlation is informative: it tells us the variables move together in this sample. It does not, by itself, establish that one caused the other. A larger sample may improve precision, but causal interpretation still depends on design, measurement, and plausible alternative explanations.",
  },
};

const exerciseTitle: Record<LearningSkill, string> = {
  grammar: "Grammar in context",
  vocabulary: "Vocabulary in context",
  reading: "Read for meaning",
  listening: "Listen for key information",
  writing: "Writing workshop",
  speaking: "Speaking workshop",
};

export const LEARNING_LESSONS: LearningLesson[] = CEFR_LEVELS.flatMap((level, levelIndex) => {
  const sourceLevel = LESSON_CONTENT_LEVEL[level];
  const content = levelContent[sourceLevel];
  const details = levelDetails[sourceLevel];
  return LEARNING_SKILLS.map((skill) => {
    const exercise =
      skill === "grammar"
        ? content.grammar
        : skill === "vocabulary"
          ? content.vocabulary
          : skill === "reading"
            ? content.reading
            : skill === "listening"
              ? content.listening
              : undefined;
    const title =
      skill === "grammar"
        ? details.grammarTitle
        : skill === "vocabulary"
          ? details.vocabTitle
          : (themes[levelIndex]?.[LEARNING_SKILLS.indexOf(skill) - 2] ?? exerciseTitle[skill]);
    const skillGoals: Record<LearningSkill, string> = {
      grammar: "Notice and use the target structure in a meaningful sentence.",
      vocabulary: "Infer meaning from context and choose precise wording.",
      reading: "Locate evidence and distinguish a supported answer from a plausible distractor.",
      listening: "Identify key details from a short spoken announcement or explanation.",
      writing: "Organise a response for purpose, audience, clarity, and accurate language.",
      speaking: "Develop a clear spoken response with relevant support and useful signposting.",
    };
    return {
      // Keep the original lesson identifier so previously saved local completions remain valid.
      id:
        level === "Beginner" && skill === "grammar"
          ? "present-simple-routine"
          : `${level.toLowerCase().replaceAll(" ", "-")}-${skill}`,
      title,
      metadata: {
        cefrLevel: level,
        skill,
        topic: title,
        difficulty: (levelIndex < 2 ? 1 : levelIndex < 4 ? 2 : 3) as 1 | 2 | 3,
        objectives: [skillGoals[skill]],
        prerequisites: [],
      },
      explanation:
        skill === "grammar"
          ? details.grammarExplain
          : skill === "vocabulary"
            ? "Use the surrounding sentence to infer meaning, then check whether the option fits the writer’s purpose and tone."
            : skill === "reading"
              ? "Read once for the central idea, then return to the exact sentence that supports your answer. Avoid adding information the text does not state."
              : skill === "listening"
                ? "Listen once for the situation and speakers, then again for names, times, and changes. The audio is browser-generated from original practice text, not an authentic IELTS recording."
                : skill === "writing"
                  ? "Plan one clear purpose, organise ideas into a beginning, development, and ending, then review sentence boundaries and specific examples. This tool does not automatically grade writing."
                  : "Use a direct opening, develop one or two relevant points, and finish clearly. This tool does not automatically assess pronunciation or fluency.",
      examples:
        skill === "grammar"
          ? [
              "Notice the time reference before choosing a tense.",
              "Check the subject before selecting the verb form.",
            ]
          : skill === "vocabulary"
            ? [
                "Read the whole sentence before judging a word.",
                "Test whether your choice preserves the original meaning.",
              ]
            : skill === "reading"
              ? [
                  "Underline the phrase that supports your answer.",
                  "Reject choices that make claims broader than the passage.",
                ]
              : skill === "listening"
                ? [
                    "Listen for the correction after ‘instead’ or ‘rather than’.",
                    "Write down numbers and names as you hear them.",
                  ]
                : skill === "writing"
                  ? [
                      "Topic sentence → reason → specific example.",
                      "Replace vague words with precise nouns and verbs.",
                    ]
                  : [
                      "Answer the question in your first sentence.",
                      "Add a reason and a concrete example before concluding.",
                    ],
      exercises: exercise
        ? [
            exercise,
            ...(skill === "grammar"
              ? grammar[levelIndex]!
              : skill === "vocabulary"
                ? wordQuiz(levelIndex)
                : comprehension(levelIndex, skill === "listening")),
          ].map((item: LearningExercise, index) => {
            const choices = item.options.filter((_, i) => i !== item.answer);
            const answer = [2, 0, 1, 1, 2, 0, 2, 1, 0, 0, 2, 1, 0][
              (index + levelIndex * 3 + LEARNING_SKILLS.indexOf(skill) * 5) % 13
            ]!;
            choices.splice(answer, 0, item.options[item.answer]!);
            return { ...item, answer, options: choices };
          })
        : [],
      ...(skill === "reading" ? { passage: details.readingPassage } : {}),
      ...(skill === "listening" ? { listenScript: details.listeningScript } : {}),
      ...(skill === "writing" ? { responsePrompt: content.writing } : {}),
      ...(skill === "speaking" ? { responsePrompt: content.speaking } : {}),
      reflection:
        skill === "writing"
          ? [
              "I answered every part of the prompt.",
              "My ideas are organised and supported with an example.",
              "I checked grammar, punctuation, and word choice.",
            ]
          : [
              "I answered the prompt directly.",
              "I developed my idea with a relevant reason or example.",
              "I reviewed clarity and language accuracy.",
            ],
    } satisfies LearningLesson;
  });
});

export interface LearningProfile {
  schemaVersion?: 2;
  selectedLevel: CefrLevel;
  placementLevel?: CefrLevel;
  placementDate?: string;
  completedLessonIds: string[];
}

const PROFILE_KEY = "bandpilot.learning-profile.v1";

export function loadLearningProfile(): LearningProfile {
  const fallback: LearningProfile = {
    schemaVersion: 2,
    selectedLevel: "Beginner",
    completedLessonIds: [],
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LearningProfile> & { schemaVersion?: number };
    const usesCurrentLevels = typeof parsed.schemaVersion === "number" && parsed.schemaVersion >= 2;
    const resolveLevel = (value: unknown): CefrLevel | undefined => {
      if (typeof value !== "string") return undefined;
      if (usesCurrentLevels) {
        return CEFR_LEVELS.includes(value as CefrLevel) ? (value as CefrLevel) : undefined;
      }
      return Object.hasOwn(LEGACY_PROFILE_LEVELS, value) ? LEGACY_PROFILE_LEVELS[value] : undefined;
    };
    const placementLevel = resolveLevel(parsed.placementLevel);
    const placementDate =
      typeof parsed.placementDate === "string" ? parsed.placementDate : undefined;
    const completedLessonIds = Array.isArray(parsed.completedLessonIds)
      ? parsed.completedLessonIds
          .filter((id): id is string => typeof id === "string")
          .map((id) => (usesCurrentLevels ? id : migrateLegacyLessonId(id)))
      : [];
    return {
      schemaVersion: 2,
      selectedLevel: resolveLevel(parsed.selectedLevel) ?? "Beginner",
      ...(placementLevel ? { placementLevel } : {}),
      ...(placementDate ? { placementDate } : {}),
      completedLessonIds: [...new Set(completedLessonIds)],
    };
  } catch {
    return fallback;
  }
}

export function saveLearningProfile(profile: LearningProfile): boolean {
  if (typeof window === "undefined") return false;
  try {
    const existing = localStorage.getItem(PROFILE_KEY);
    if (existing !== null) {
      const raw = JSON.parse(existing);
      if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.schemaVersion > 2)
        return false;
    }
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...profile, schemaVersion: 2 }));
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
  if (ratio < 0.5) return "Intermediate";
  if (ratio < 0.68) return "Upper-Intermediate";
  if (ratio < 0.84) return "Advanced";
  return "Proficient";
}

function migrateLegacyLessonId(id: string): string {
  if (id === "present-simple-routine") return id;
  const prefixes: Array<[legacy: string, current: string]> = [
    ["pre-intermediate-", "intermediate-"],
    ["intermediate-", "upper-intermediate-"],
    ["upper-intermediate-", "advanced-"],
    ["advanced-", "proficient-"],
  ];
  const match = prefixes.find(([legacy]) => id.startsWith(legacy));
  return match ? `${match[1]}${id.slice(match[0].length)}` : id;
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
