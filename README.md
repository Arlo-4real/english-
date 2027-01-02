# BandPilot IELTS Practice Lab

BandPilot is an independent English-learning and IELTS/SAT practice app. It uses original practice material and keeps progress in the browser. It is not affiliated with IELTS, British Council, IDP, Cambridge, or College Board.

[BandPilot](https://bandpilot-ielts.netlify.app/) · [Choose A1–C2](https://bandpilot-ielts.netlify.app/learn) · [Exams](https://bandpilot-ielts.netlify.app/practice)

## What is in the MVP

- IELTS Reading and Listening practice with timers, answer validation, explanations, and local attempt history. The Listening module includes an original synthetic narration, replay, five comprehension questions, and an optional transcript. IELTS Mini combines these questions with Reading, a paragraph and a speaking response.
- IELTS Writing prompts, saved drafts, a word count, and heuristic feedback. Writing and Speaking are not automatically given an IELTS band score.
- SAT Reading and Writing and SAT Math practice banks with 30 original questions each. Scores are raw practice accuracy, not College Board scaled scores.
- English Learning with six selectable CEFR-referenced levels, a 24-question diagnostic, 36 lessons, 138 graded exercises and 24 open prompts. Save and review 36 flashcards with increasing intervals. The placement activity is not CEFR certification.
- Dashboard and progress views that keep CEFR learning completion separate from IELTS/SAT practice attempts.

## Stack

React 19, TypeScript, TanStack Start and Router, Vite 8, Tailwind CSS 4, Vitest, and the Netlify TanStack Start plugin. The `desktop/` directory contains a separate Tauri companion.

## Local development

Use Bun and the existing `bun.lock` file:

```sh
bun install --frozen-lockfile
bun run dev
```

Verification commands:

```sh
bun run test
bunx tsc --noEmit
bun run lint
bun run format:check
bun run test:companion
bun run typecheck:companion
bun run build
bunx playwright install chromium
bun run test:e2e
```

## Data and limitations

Quiz attempts and learning progress are stored in browser `localStorage`; in-progress quiz state uses `sessionStorage`. There is no account system, server-side application database, or cloud progress sync. Short practice sets are not full IELTS or Digital SAT exams. The original Listening narration is not official IELTS audio.

See [development](docs/DEVELOPMENT.md) for the SSR release checks, [architecture](docs/ARCHITECTURE.md) for data ownership, and [features](docs/FEATURES.md) for the assessment and audio boundaries.
