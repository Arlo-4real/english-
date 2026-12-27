# Copilot instructions for BandPilot

- Keep the existing React 19, TypeScript, TanStack Start/Router, Vite, and Tailwind CSS architecture.
- Routes are file-based in `src/routes`; `src/routeTree.gen.ts` is generated. Do not hand-edit the generated route tree.
- Keep structured questions and answer keys in `src/content`, domain logic in `src/lib`, and presentation in components/routes.
- Preserve `bandpilot.attempts.v1` compatibility. Learning profile data is separate under `bandpilot.learning-profile.v1`.
- CEFR learning level and SAT easy/medium/hard difficulty are different concepts. Do not infer one from the other.
- IELTS short practice accuracy is not a full exam Band Score. Writing observations are heuristic and not examiner grades. Do not add unsupported score claims.
- Reuse `QuizRunner` for compatible fixed-answer quizzes, but do not force lessons or mastery tracking into its exam model.
- Use the existing Tailwind tokens and glass panel utility. Maintain contrast, keyboard focus, responsive layouts, and reduced-motion support.
- Add tests for new domain calculations and user flows. Run tests, TypeScript checks, build, and lint on relevant source.
- Netlify is the web deployment target. Keep the Netlify Start plugin and do not re-enable the wrapper's Cloudflare-targeted Nitro output without verifying the deployment architecture.
- Do not commit `.npm-cache`, `.netlify`, `.output`, `dist`, credentials, or environment secrets. Do not deploy without explicit user authorization.
