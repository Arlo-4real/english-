# Development

## Prerequisites and commands

Use Node 24 and Bun. Windows PowerShell can use the `.cmd` wrappers without changing execution policy.

```sh
bun install --frozen-lockfile
bunx playwright install chromium
bun run dev
```

CI checks pushes to `codex/full-platform-expansion` and `master` and pull requests targeting the development branch. It uses no deployment secrets.

```sh
bun run test
bunx tsc --noEmit
bun run lint
bun run format:check
bun run test:companion
bun run typecheck:companion
bun run build
bun run test:e2e
```

Playwright starts Vite on 127.0.0.1:8194 with an isolated optimizer cache unless BANDPILOT_URL points at a running site. Use a clean browser context and a simulated microphone. Failed runs retain traces in ignored test-results. On Linux use `bunx playwright install --with-deps chromium`. The desktop checks cover TypeScript and Vitest, not native Rust packaging.

## Project structure

Application routes and UI are in `src/routes` and `src/components`; structured IELTS/SAT content lives in `src/content`; shared domain logic lives in `src/lib`; unit and UI tests are in `src/test`. `src/routeTree.gen.ts` is generated and should not be hand-edited.

## Data and privacy

Attempts, drafts, and learning profile are stored in browser localStorage/sessionStorage. They do not sync across browsers or devices. Do not put credentials or server secrets in client code or localStorage.

## Netlify

The intended target is the existing `bandpilot-ielts` site. Build with `npm run build`; `netlify.toml` publishes `dist/client`, while `@netlify/vite-plugin-tanstack-start` packages SSR. Confirm the linked site with `netlify status`. Verify the generated `.netlify/v1/functions/server.mjs` and `dist/server/server.js` after building. Deploy that build via `netlify deploy --no-build --json`, including the Git SHA in the message. Set BANDPILOT_URL to the returned draft URL and run `bun run test:e2e`. Inspect mobile and desktop screenshots. Only after successful verification and release approval, publish the same build using `netlify deploy --no-build --prod --json`. Check the published deploy ID, release assets and rerun the browser suite against the public site. Do not publish dist/client alone. This app needs the SSR function for direct nested requests.
