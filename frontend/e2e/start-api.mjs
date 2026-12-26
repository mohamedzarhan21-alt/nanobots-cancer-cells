// Starts an isolated API for end-to-end tests: fresh SQLite file, migrations, seed, then uvicorn.
// The chat assistant talks to a local fake of the AI service, never to the internet.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { FAKE_AI_KEY, FAKE_AI_PORT, startFakeAi } from "./fake-ai.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const backend = resolve(here, "..", "..", "backend");
const python = join(backend, ".venv", "Scripts", "python.exe");
const password = process.env.E2E_PASSWORD;
if (!password) throw new Error("E2E_PASSWORD is not set");

const dataDir = join(backend, "data");
mkdirSync(dataDir, { recursive: true });
const dbFile = join(dataDir, "e2e.db");
if (existsSync(dbFile)) rmSync(dbFile);

const fakeAi = startFakeAi();

const env = {
  ...process.env,
  DATABASE_URL: "sqlite:///./data/e2e.db",
  ARGON2_MEMORY_COST_KIB: "1024",
  REGISTER_MAX_PER_HOUR: "1000",
  LOGIN_MAX_FAILURES: "50",
  CHAT_MAX_PER_MINUTE: "200",
  CHAT_AI_MAX_PER_MINUTE: "200",
  CHAT_PROVIDER: "sovereign",
  SOVEREIGN_API_KEY: FAKE_AI_KEY,
  SOVEREIGN_BASE_URL: `http://127.0.0.1:${FAKE_AI_PORT}/v1`,
  SEED_ADMIN_EMAIL: "admin@e2e.example.com",
  SEED_ADMIN_PASSWORD: password,
  SEED_DOCTOR_EMAIL: "doctor@e2e.example.com",
  SEED_DOCTOR_PASSWORD: password,
  SEED_USER_EMAIL: "user@e2e.example.com",
  SEED_USER_PASSWORD: password,
};

const run = (args) => execFileSync(python, args, { cwd: backend, env, stdio: "inherit" });
run(["-m", "alembic", "upgrade", "head"]);
run(["-m", "app.seed"]);

const server = spawn(
  python,
  ["-m", "uvicorn", "app.main:get_app", "--factory", "--host", "127.0.0.1", "--port", process.env.E2E_API_PORT ?? "8100"],
  { cwd: backend, env, stdio: "inherit" },
);
const stop = () => {
  server.kill();
  fakeAi.close();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
server.on("exit", (code) => {
  fakeAi.close();
  process.exit(code ?? 0);
});
