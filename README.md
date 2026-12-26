# Nanobots and Cancer Cells

An educational website with a real, simplified, seeded nanobot simulation. It has three roles
(User, Doctor, Admin), Arabic and English with RTL, light and dark themes, and a socket for the
team's detection model, which is **not connected yet**.

> Educational project. Not medical advice. No real patient data is collected or stored.

## Features
- Simulation page: a lung CT scan analysis. Press Analyze, watch the scan, and read the cancer type, grade and stage
  (each with its own color scale and a guide to every color), plus the tumor area marked on the image. The image is a
  public-license CT (Yale Rosen, CC BY-SA 2.0, Wikimedia Commons); the credit stays visible as the license requires.
  The marking, grade and stage come from `frontend/public/samples/lung-adenocarcinoma-ct.json`, not from a model.
- Results save automatically to My Results (list with thumbnail, rename, delete, share, PNG export).
- Doctors and Admins see every user's results with the account name and email; Doctors can comment.
- Roles and permissions enforced on the server; Doctor review workflow for medical content; audit and security logs.
- Arabic and English with RTL, light and dark themes, checked on 360px and 390px phones.
- The nanobot simulation and the Learn page were removed on request.


## Site assistant (Nano)
- A floating assistant at the bottom-left of every page (shortcut: `?`). It knows the whole platform, offers questions that
  fit the current page, offers help once when someone stays on a page, and types answers like a person.
- Answers come from `POST /api/chat`. With `CHAT_PROVIDER=sovereign` and `SOVEREIGN_API_KEY` set, an AI model
  (SovereignEG, OpenAI-compatible, default `SovereignEG/Qwen3.8-27B-FP8` on the free Student plan) answers using the full
  platform scenario in `backend/app/services/chat_scenario.py`. It only answers about the site, never gives medical advice
  (those questions are answered by the built-in provider and never sent to the model), and refuses prompt-injection attempts.
- If the model is unavailable, rate limited or the allowance is used up, the built-in keyword provider answers instead,
  so the chat never breaks. Limits: `CHAT_AI_MAX_PER_MINUTE` (Student plan allows 20 requests per minute, shared).
- The key lives only in `backend/.env` (git-ignored) or hosting environment variables; run `set-ai-key.bat` to save it
  without showing it. The assistant name is `CHAT_ASSISTANT_NAME_EN` / `CHAT_ASSISTANT_NAME_AR` and the chat title in the i18n files.

## Folder structure
```
nanobots-site/
  backend/   app/{api,core,models,schemas,services}  tests/  alembic/  run-dev.ps1
  frontend/  src/{app,pages,components,i18n,sim,three,visual,styles,api}  e2e/  run-dev.ps1
  docs/      NANOBOTS_PROJECT_BRIEF.md  model-contract.md  screenshots/
```

## Technologies
Backend: Python 3.11, FastAPI, SQLAlchemy 2 (SQLite, switch by `DATABASE_URL`), Alembic, Pydantic,
Argon2id (`argon2-cffi`). Frontend: React 19, TypeScript, Vite, react-i18next, Motion, Three.js with
`@react-three/fiber` and `drei`, lucide icons (one set), local fonts (Bricolage Grotesque, Readex Pro,
IBM Plex Sans and Plex Sans Arabic). Tests: pytest, Vitest, Playwright.

## Installation
```bash
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python -m pip install -e ".[dev]"
cd ../frontend
npm install
npx playwright install chromium
```
On a machine where `C:` is short on space, set `TEMP`, `TMP`, `npm_config_cache`, `PIP_CACHE_DIR` and
`PLAYWRIGHT_BROWSERS_PATH` to a folder on another drive first (this project was built that way).

## Configuration
Copy `backend/.env.example` to `backend/.env` and fill the `SEED_*` values yourself. Nothing secret is
hard-coded. Main settings: `DATABASE_URL`, `COOKIE_SECURE` (set `true` behind HTTPS), `SESSION_TTL_HOURS`,
`ALLOWED_ORIGINS`, `LOGIN_MAX_FAILURES`, `MODEL_PROVIDER` (only `none` today).

## How to run
```bash
cd backend
.venv\Scripts\python -m alembic upgrade head
.venv\Scripts\python -m app.seed          # creates demo accounts from .env, never prints passwords
.venv\Scripts\python -m uvicorn app.main:get_app --factory --port 8000
cd ../frontend
npm run dev                               # http://localhost:5173 (proxies /api to port 8000)
```
Demo accounts (set in `.env`): Admin, Doctor and User. Seeded medical pages start as
"Draft: awaiting Doctor review"; only the non-medical "About this site" page is published.

## Usage guide
1. Visitor: Home, Learn, sign up or log in.
2. User: Simulation, choose a sample, Start, read the result, Save or Share. Profile has the Doctor request.
3. Doctor: Shared with me (read-only result plus comment), Review queue (mark accurate or needs changes).
4. Admin: Content (publish, medical only after Doctor approval), Accounts (roles, disable, reset, requests),
   Logs, Settings.

## Architecture
- Server is the authority. `current_user` loads the role from the database on every request, so a
  disabled account or removed role takes effect at once. Sessions are server-side rows (token stored
  as SHA-256), httpOnly SameSite=Lax cookie, CSRF header on state-changing requests, Origin check,
  in-memory throttling on login and register. Another user's run answers 404, never confirming it exists.
- The simulation core (`frontend/src/sim`) is pure TypeScript with a seeded generator (mulberry32),
  fixed time step and serializable state. It runs in a Web Worker. Results are posted to the API
  as `RunResult`, the same shape a future detection model would report.
- Detection socket: `backend/app/services/detection.py` and `docs/model-contract.md`.

## Design decisions
- Deep clinical glass: dark teal environment, cool cyan nanobots, warm accents for cancer.
- Server-side sessions instead of JWT so sessions can be revoked immediately.
- The browser runs the simulation; the server validates bounds and stores results. A server model can
  replace or supplement it later without UI changes.
- Reset access issues a one-time token instead of showing any password; Admins can never read passwords.

## API
OpenAPI is served at `/api/docs`. Groups: `/api/auth`, `/api/profile`, `/api/doctor-requests`,
`/api/simulations/prepare`, `/api/runs` (+ shares, comments), `/api/content`, `/api/manage/content`,
`/api/admin/*`, `/api/settings`, `/api/model/status`. Errors: `{"error": {"code", "message"}}`.

## Database schema
`users`, `sessions`, `doctor_requests`, `simulation_runs`, `shares`, `comments`, `content_items`,
`audit_log`, `security_log`, `site_settings`. See `backend/app/models` and `alembic/versions`.

## Quality gates
```bash
cd backend && ruff check . && ruff format . && black . && mypy . && pytest
cd frontend && npm run typecheck && npm run lint && npm test && npm run build && npx playwright test
```
The Playwright run uses an isolated database and random passwords and covers the B10 checklist at UI
level, while `backend/tests` covers it at API level.

## Known limitations
- No multi-factor authentication yet (structure allows adding it for Admin and Doctor).
- Throttling is in memory (per process) and uses the direct client address; behind a proxy configure
  trusted forwarding or move counters to a shared store.
- SQLite for the sample; use PostgreSQL for deployment.
- The simulation is simplified and does not predict real treatment outcomes.
- Arabic text of the seeded medical pages awaits Doctor review like the English text.
- The detection model is not connected.

## Future improvements
Connect the team's model through `DetectionProvider`, add MFA, email-based reset, shared rate-limit
store, server-side replay of runs, more scenarios, and cloud deployment with HTTPS.
