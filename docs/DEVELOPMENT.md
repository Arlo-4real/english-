# Development

## Prerequisites and commands

Use the committed Bun lockfile with Bun for reproducible dependency installation. The project has been validated in this workspace using the existing Node dependencies as well.

```sh
bun install --frozen-lockfile
bun run dev
bun run test
bunx tsc --noEmit
bun run build
bun run lint
```

The root `lint` script currently scans broadly and can report generated Tauri/Netlify output and repository formatting issues. Run ESLint against changed source files while maintaining a separate task to repair exclusions and source formatting.

## Project structure

Application routes and UI are in `src/routes` and `src/components`; structured IELTS/SAT content lives in `src/content`; shared domain logic lives in `src/lib`; unit and UI tests are in `src/test`. `src/routeTree.gen.ts` is generated and should not be hand-edited.

## Data and privacy

Attempts, drafts, and learning profile are stored in browser localStorage/sessionStorage. They do not sync across browsers or devices. Do not put credentials or server secrets in client code or localStorage.

## Netlify

The intended target is the existing `bandpilot-ielts` site. Build with `npm run build`; `netlify.toml` publishes `dist/client`, while `@netlify/vite-plugin-tanstack-start` packages SSR. Confirm the linked site ID and authenticated CLI status before using `netlify deploy --build`. Test a preview before a production deploy. Never treat a local build or an old public deploy as the new release.
