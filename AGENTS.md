<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

# BandPilot contributor instructions

## Architecture

- React 19, TypeScript, TanStack Start, TanStack Router, Vite 8, Tailwind CSS 4.
- File routes are in `src/routes`; `src/routeTree.gen.ts` is generated and must not be edited manually.
- Reusable UI is in `src/components`; question banks and keys are in `src/content`; domain logic is in `src/lib`.
- `src/components/practice/QuizRunner.tsx` is for fixed-answer timed quiz flows. Keep lessons and mastery models outside it when their behavior differs.
- Web server middleware and SSR wrappers are in `src/start.ts` and `src/server.ts`.
- `desktop/` is a separate Tauri companion with separate scripts and tests.
- Read `docs/ARCHITECTURE.md`, `docs/FEATURES.md`, and `docs/DEVELOPMENT.md` for detail.

## Data and assessment conventions

- Keep `bandpilot.attempts.v1` backward compatible. Learning profile is separately stored under `bandpilot.learning-profile.v1`.
- User progress is local to the browser; do not imply cloud sync.
- CEFR learning labels and SAT easy/medium/hard difficulty are independent classifications.
- Short IELTS banks report practice accuracy, not a full exam Band Score. Writing analysis is heuristic, not examiner grading.
- Listening speech synthesis is demo audio and must not be described as official IELTS audio.
- Never add unsupported official scoring claims or fabricate weakness signals.

- CEFR lessons use `Training`, `Workshop` and `Deck`. Retain lesson IDs, exercise order and card IDs or migrate their local references. Keep `bandpilot.study.v1` and `bandpilot.mini.v1` separate from exam attempts. Do not upload voice recordings or writing drafts.

## Coding and verification

- Keep domain logic separate from presentation and use existing Tailwind tokens/components.
- Preserve keyboard support, readable contrast, responsive layouts, and `prefers-reduced-motion` behavior.
- Add focused tests for domain logic and user-visible interaction changes.
- Run `bun run test`, `bunx tsc --noEmit`, and `bun run build`; also run `bun run lint`, `bun run format:check`, `bun run test:companion`, `bun run typecheck:companion` and `bun run test:e2e`. Use `bun install --frozen-lockfile`.
- Do not edit generated files or commit build outputs, `.netlify`, `.output`, local caches, secrets, or credentials.

## Git and deployment

- Use a feature branch and preserve published history. Never force-push, amend, rebase, or squash published commits.
- Do not send changes to Lovable as an implementation executor.
- Netlify target is the existing `bandpilot-ielts` site. Preserve its identity and verify SSR configuration before deploying. Test the draft URL with `BANDPILOT_URL` and Playwright before production, then repeat against the public origin.
- Do not deploy without explicit user authorization and do not claim a deploy until the public build is verified.
