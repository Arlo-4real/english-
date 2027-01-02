import { defineConfig } from "@playwright/test";
const remote = process.env["BANDPILOT_URL"];
const baseURL = remote || "http://127.0.0.1:8194";
export default defineConfig({
  testDir: "e2e",
  timeout: 90000,
  expect: { timeout: 15000 },
  workers: 1,
  use: {
    actionTimeout: 15000,
    baseURL,
    viewport: { width: 1420, height: 960 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    },
  },
  ...(!remote
    ? {
        webServer: {
          command: "bun run dev --host 127.0.0.1 --port 8194 --strictPort",
          env: { BANDPILOT_E2E: "1" },
          url: baseURL,
          reuseExistingServer: !process.env["CI"],
          timeout: 120000,
        },
      }
    : {}),
});
