import { createFileRoute } from "@tanstack/react-router";
import { WritingPage } from "@/components/practice/WritingPage";
export const Route = createFileRoute("/practice/writing")({
  head: () => ({
    meta: [
      { title: "Writing Task 1 и 2 — BandPilot" },
      {
        name: "description",
        content: "Практика IELTS Academic Writing с таймером, черновиком и чек-листом.",
      },
    ],
  }),
  component: WritingPage,
});
