import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// One random password per run for the three demo accounts. It never leaves the process environment.
process.env.E2E_PASSWORD ??= randomBytes(12).toString("hex");

const API_PORT = 8100;
const WEB_PORT = 5273;
const origins = JSON.stringify([`http://127.0.0.1:${WEB_PORT}`, `http://localhost:${WEB_PORT}`]);

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    locale: "en-US",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node e2e/start-api.mjs",
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { E2E_API_PORT: String(API_PORT), ALLOWED_ORIGINS: origins },
    },
    {
      command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${WEB_PORT} --strictPort`,
      url: `http://127.0.0.1:${WEB_PORT}`,
      reuseExistingServer: false,
      timeout: 240_000,
      env: { VITE_API_TARGET: `http://127.0.0.1:${API_PORT}` },
    },
  ],
});
