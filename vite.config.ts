// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import netlify from "@netlify/vite-plugin-tanstack-start";

export default defineConfig({
  // Netlify's TanStack Start plugin owns the server bundle and function entry.
  // The Lovable wrapper's default Nitro build targets Cloudflare, so disable it
  // for this self-hosted Netlify deployment.
  nitro: false,
  vite: {
    // Prebundle schema validation before opening a lazy lesson route.
    optimizeDeps: { include: ["zod"] },
    cacheDir: process.env["BANDPILOT_E2E"]
      ? "node_modules/.vite-bandpilot-e2e"
      : "node_modules/.vite",
    plugins: [netlify()],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
