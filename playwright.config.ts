import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;
const sessionSecret =
  process.env.AUTH_JWT_SECRET && process.env.AUTH_JWT_SECRET.length >= 32
    ? process.env.AUTH_JWT_SECRET
    : "playwright-session-secret-at-least-32";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run build && npm run start:next",
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      PORT: String(port),
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgres://billboard:billboard@127.0.0.1:5432/billboard",
      AUTH_JWT_SECRET: sessionSecret,
    },
  },
});
