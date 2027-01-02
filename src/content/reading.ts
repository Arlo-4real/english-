import { TFNG_OPTIONS, type Question } from "@/lib/quiz";

export const READING_TITLE = "Urban Green Spaces — Reading mini-test";

export const READING_PASSAGE: { id: string; text: string }[] = [
  {
    id: "A",
    text: "In the nineteenth century, reformers in rapidly industrialising cities described public parks as the 'lungs' of the city. Overcrowded housing and smoke-filled air were blamed for widespread illness, and campaigners argued that open, planted ground would improve the health of ordinary workers. Many of the large parks still found in older cities were created during this period, often on land donated by wealthy families who wished to be remembered as public benefactors.",
  },
  {
    id: "B",
    text: "Today, one of the most frequently studied benefits of urban vegetation is its effect on temperature. Trees and plants release water vapour through their leaves, a process known as evapotranspiration, which draws heat from the surrounding air. Shade adds a further cooling effect by preventing pavements and walls from absorbing sunlight. However, measurements taken in several mid-sized cities suggest that the influence of a single park weakens sharply with distance, becoming difficult to detect a few hundred metres beyond its edge. For this reason, some planners now favour a network of smaller green areas rather than one large park.",
  },
  {
    id: "C",
    text: "Researchers have also investigated how green space affects mental well-being. Surveys of city residents consistently associate access to parks with lower reported stress. Interestingly, several studies indicate that the benefit is linked more closely to how often people visit green areas than to how long each visit lasts. A short walk through a park on the way to work, repeated most days, may therefore matter more than an occasional full day spent in the countryside.",
  },
  {
    id: "D",
    text: "Not all residents share these advantages equally. In many cities, wealthier districts have considerably more tree cover than lower-income neighbourhoods. Efforts to correct this imbalance can produce an unexpected problem: when an attractive new park opens, nearby property values and rents may rise, and long-term residents can be forced to move away. Urban geographers refer to this as 'green gentrification', and some local authorities now combine new parks with measures designed to protect affordable housing.",
  },
  {
    id: "E",
    text: "Design choices also shape how well green spaces are used. Small 'pocket parks', built on vacant plots between buildings, have become popular because they can be created quickly and at relatively low cost. Projects in which local people are consulted during planning tend to attract more regular visitors. Yet one expense is frequently underestimated: long-term maintenance. Without a reliable budget for watering, repairs and cleaning, even well-designed spaces can decline within a few years.",
  },
];

const PARAGRAPH_OPTIONS = ["A", "B", "C", "D", "E"].map((v) => ({
  value: v,
  label: `Paragraph ${v}`,
}));

export const READING_QUESTIONS: Question[] = [
  {
    id: "r1",
    type: "mcq",
    prompt: "According to paragraph B, the cooling effect of a single park",
    options: [
      { value: "A", label: "is strongest at a distance of several hundred metres." },
      { value: "B", label: "becomes weaker the further you move from it." },
      { value: "C", label: "depends mainly on the number of visitors." },
      { value: "D", label: "is greater than that of several small parks combined." },
    ],
  },
  {
    id: "r2",
    type: "mcq",
    prompt: "In paragraph C, the mental-health benefit of green space is most closely linked to",
    options: [
      { value: "A", label: "the length of each visit." },
      { value: "B", label: "the size of the park." },
      { value: "C", label: "how frequently people visit." },
      { value: "D", label: "trips to the countryside." },
    ],
  },
  {
    id: "r3",
    type: "tfng",
    prompt: "Nineteenth-century reformers believed that parks could improve the health of workers.",
    options: TFNG_OPTIONS,
  },
  {
    id: "r4",
    type: "tfng",
    prompt: "The cooling effect of trees is greater in winter than in summer.",
    options: TFNG_OPTIONS,
  },
  {
    id: "r5",
    type: "tfng",
    prompt:
      "Long visits to green spaces have been shown to be more beneficial than frequent short ones.",
    options: TFNG_OPTIONS,
  },
  {
    id: "r6",
    type: "matching",
    prompt: "Which paragraph mentions an unintended economic consequence of creating new parks?",
    options: PARAGRAPH_OPTIONS,
  },
  {
    id: "r7",
    type: "matching",
    prompt: "Which paragraph mentions a cost that is often not planned for properly?",
    options: PARAGRAPH_OPTIONS,
  },
  {
    id: "r8",
    type: "matching",
    prompt: "Which paragraph describes the historical origins of many large city parks?",
    options: PARAGRAPH_OPTIONS,
  },
  {
    id: "r9",
    type: "completion",
    prompt: "Small parks created on empty land between buildings are known as ______ parks.",
    hint: "ONE WORD ONLY",
  },
  {
    id: "r10",
    type: "completion",
    prompt: "Plants cool the air by releasing water vapour, a process called ______.",
    hint: "ONE WORD ONLY",
  },
];
