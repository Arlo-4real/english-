# Development

## Prerequisites and commands

Use Bun for the project commands below. The committed `bun.lock` is currently stale: it predates the `@tauri-apps/cli` dependency in `package.json`, so a frozen install fails until that lockfile is refreshed.

```sh
bun install --no-save
bun run dev
bun run test
bunx tsc --noEmit
bun run build
bun run lint
```

The root `lint` script currently scans broadly and can report generated Tauri/Netlify output and repository formatting issues. Run ESLint against changed source files while maintaining a separate task to repair exclusions and source formatting.

To keep this storage/CI change scoped, local setup and CI use `bun install --no-save` and leave the lockfile untouched; the cache key includes both dependency manifests. Refresh the dependency lockfile separately to restore frozen, reproducible installs.

GitHub Actions runs tests, TypeScript, focused ESLint for storage code, and the production build on pull requests targeting `codex/full-platform-expansion` and on pushes to that branch or `master`. It caches Bun's package cache and does not deploy or use deployment secrets.

## Project structure

Application routes and UI are in `src/routes` and `src/components`; structured IELTS/SAT content lives in `src/content`; shared domain logic lives in `src/lib`; unit and UI tests are in `src/test`. `src/routeTree.gen.ts` is generated and should not be hand-edited.

## Data and privacy

Attempts, drafts, and learning profile are stored in browser localStorage/sessionStorage. They do not sync across browsers or devices. Do not put credentials or server secrets in client code or localStorage.

## Netlify

The intended target is the existing `bandpilot-ielts` site. Build with `npm run build`; `netlify.toml` publishes `dist/client`, while `@netlify/vite-plugin-tanstack-start` packages SSR. Confirm the linked site ID and authenticated CLI status before using `netlify deploy --build`. Test a preview before a production deploy. Never treat a local build or an old public deploy as the new release.
