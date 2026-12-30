import { defineConfig, devices } from "@playwright/test";

const PORT = 4517;

// The tests use the built app: run "pnpm build" first
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node dist/index.js",
    env: { PORT: String(PORT), STOCKFISH: "off" },
    url: `http://localhost:${PORT}`,
  },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "safari", use: devices["iPhone 15"] },
  ],
});
