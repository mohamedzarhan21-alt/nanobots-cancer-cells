# Nanobots and Cancer Cells: Project Brief and Build Instructions

Read this whole file before doing anything. It has two parts. Part A explains what has happened in this project from the first day until now, so you understand the context and the decisions already made. Part B is the task: build a sample website. Do not start coding until you have finished Part A and written the short confirmation described in section B1.

Owner: Mohamed Alaa Mohamed (ID 2301205). Language of conversation with the owner: Egyptian Arabic or English. All code, comments, commits and documentation: English.

---

# PART A. PROJECT HISTORY AND DECISIONS

## A1. What the project is

- A university group project called **"Nanobots and Cancer Cells"**. The group presents it, and writes a project book. A supervisor (Dr Esraa, to be confirmed by the owner) reviews it.
- The idea: nanobots are tiny devices that carry a drug and aim at cancer cells. Most real results come from laboratory and animal studies, so computer simulation is a safer way to study targeting and drug delivery.
- Roles inside the group (as understood so far):
  - **Mohamed Alaa (the owner): the application / website part.** He researched existing sites and tools, decided website versus application, defined the roles, and now wants a working sample site.
  - **A teammate (Mahmoud Ahmed Fathy, ID 2301220)** wrote a Particular Report for the group-level project. The AI model that detects cancer cells and the simulation behind it belong to the team, and have **not been delivered to Mohamed yet**.
- The project is not a medical product. It is educational. Never present any output as medical advice or a real diagnosis.

## A2. Chronological history of the work so far

1. **Data on real websites and software** about nanobots and cancer cells. Plain English, no AI-sounding wording. Real examples found and studied:
   - caNanoLab (US National Cancer Institute): curated nanotechnology data. Registered users submit through forms, a curator reviews before anything becomes public.
   - nanoHUB, with the PhysiCell cancer biorobots tool (pc4cancerbots) and pc4nanobio: runs in the browser on cloud servers, login required to run a tool.
   - PhysiCell and PhysiCell Studio: an open-source cell simulator. Studio needs installation and a Python command.
   - PhysiBoSS: multi-scale agent-based modelling with cell signalling.
   - NetLogo Web: agent-based simulations that run in the browser with no login.
   - A published reinforcement-learning nanorobot simulation for cancer cell detection and tracking (arXiv:2411.02345).
2. **How a website would work**: what it is, how it runs, how it is used. Delivered as a PDF with light formatting.
3. **Why a website and not an application.** Decision taken: **website**. Reasons: opens in any browser with no installation, one version for everyone, instant updates, works on phones and laptops, easier to demo and share, lower maintenance, and matches how the closest real examples (nanoHUB, NetLogo Web) are delivered.
4. **Research on roles.** First question was whether to build User and Admin roles or a display-only site. The research leaned toward display-only unless the brief requires roles. **The team then decided to build roles.** Final decision: **three roles: User, Doctor, Admin.**
5. **Particular Report** (university template, Word and PDF) filled in for Mohamed. Its content, so that the site stays consistent with it:
   - Problem: cancer burden (about 19.3 million new cases and almost 10.0 million deaths estimated for 2020), chemotherapy harming healthy tissue, nanobot results mostly lab-only, existing simulators hard for students to reach (installation, Python command, login).
   - Mohamed's part: deliver the work as a website with two roles at that time (User, Admin), opening in any browser with no installation.
   - Basic block diagram: User, Login and Roles, Website Content, Simulation, Results and Analysis, with Admin managing content and accounts.
   - Mohamed's 8 tasks over the term: (1) research existing websites and applications, (2) compare website versus application, (3) define roles, requirements and security rules, (4) design the website, (5) build the web application, (6) connect the simulation and project content, (7) test and secure, (8) documentation, progress reports, final demo.
6. **Research PDF on Admin and User permissions**, then **an extended version adding the Doctor role** (six pages). The permission table from that PDF is reproduced in section B4 and is the binding specification for the site.

## A3. Key research findings that must shape the build

- **Broken access control is the number one web risk in the OWASP Top 10** (2021 and 2025). Hiding a button is not protection. Every permission must be enforced on the server on every request.
- **Deny by default.** Public resources are the only exception.
- **Check the record, not only the role.** If `/results/42` opens another user's result when the number changes, the ownership rule is missing.
- **Never trust the browser for the role.** Role comes from the server's own records. Ignore any `role` field sent by a client.
- Use the framework's login system. Hash passwords with Argon2id (or bcrypt/scrypt/PBKDF2 as fallback), never store plain text, HTTPS only in production, same message for every failed login, limit repeated attempts, long passwords preferred over complex ones.
- Multi-factor authentication is recommended for Admin and Doctor accounts. For this sample, build the structure so it can be added, and document it as a known limitation if it is not implemented.
- **Health data is sensitive.** Egyptian Personal Data Protection Law No. 151 of 2020 treats health data as sensitive and requires written explicit consent and a license from the Center. Therefore: **the site must not collect or store any real patient data.** The simulation needs none.
- Separation of duty: the Doctor decides whether medical content is accurate, the Admin publishes it and manages accounts. Neither can do the other's job alone.

---

# PART B. THE TASK: BUILD THE SAMPLE WEBSITE

## B1. First action: confirm understanding

Before coding, reply to the owner with a **short** summary (maximum 12 lines) of: what the project is, the three roles, what the site must do, and what is deliberately left out (the AI detection model). Then list at most three questions, only if something blocks you. If nothing blocks you, say so and continue. Do not wait for approval when the request is clear.

## B2. What the owner wants (translated from his request)

- A **sample website** for "Nanobots and Cancer Cells" with **three roles: Admin, User, Doctor**, using **the same permissions already agreed** (section B4).
- **No AI detection model yet.** The team has not handed it over. The site must be built so the model can be connected later without redesigning anything.
- **The User screens must be easier than easy.** A person who understands nothing about nanobots or medicine must be able to open the site and use it correctly on the first try.
- **Beautiful, easy, consistent, modern.** No generic "AI template" look. **No emojis anywhere.**
- **3D, animation, transitions and a glass look.**
- The sample must include a **simulation**, so the owner can show the Doctor what the result will look like once the model is connected.
- **The result must use several colors** so it is easy to understand, and everything must stay simple for the User.
- **Arabic and English**, both fully supported, with correct right-to-left layout in Arabic.

## B3. Honesty rules for the sample (important)

The owner's standing rule is: never invent data. The sample is explicitly requested, so a simulation is allowed, but keep it honest:

- The simulation is a **real, computed, simplified agent-based simulation** (nanobots move, sense a signal, reach cells, deliver drug). Do not hard-code or fake outputs. Use a seeded random generator so a run can be repeated.
- Label it in the interface, in both languages, as: **"Sample simulation for demonstration. Not a real detection result and not medical advice."** Show this label on the simulation page and on every result view and export.
- Do **not** present the simulation as a prediction of real treatment outcomes. Do not invent statistics, patient cases, hospital names, user reviews or testimonials.
- Medical and scientific text on the site: write only well-established general statements, each backed by a reference from section B9 or by a source you verify through search. Seed all medical text with status **Draft: awaiting Doctor review**, so the Doctor workflow is real. Do not mark anything as approved.
- Demo accounts: create them with a **seed script** that reads passwords from environment variables (`.env`, with a `.env.example` that has no real values). Never hard-code passwords. Print which accounts were created, but never print the passwords.

## B4. Roles and permissions (binding specification)

Four actors exist: Visitor (not logged in), User, Doctor, Admin. "Own" means only records that account created. "Shared" means only runs the User chose to share with a Doctor.

| Action | Visitor | User | Doctor | Admin |
|---|---|---|---|---|
| View home, project, nanobot and cancer cell pages | Yes | Yes | Yes | Yes |
| Create an account and log in | Yes | - | - | - |
| Request the Doctor role | No | Yes | - | - |
| Run the simulation | No | Yes | Yes | Yes |
| See reports and graphs from runs | No | Own | Own | Own |
| Save, rename and delete saved results | No | Own | Own | Own |
| Edit own profile and change own password | No | Own | Own | Own |
| Delete own account | No | Own | Own | Own |
| View another user's results | No | No | Shared | Yes |
| Review medical content, mark accurate or needs changes | No | No | Yes | No |
| Write and edit drafts of medical content | No | No | Yes | Yes |
| Write and edit drafts of other website content | No | No | No | Yes |
| Publish medical content | No | No | No | Yes, only after Doctor approval |
| Publish other website content | No | No | No | Yes |
| Delete website content | No | No | No | Yes |
| See the list of accounts | No | No | No | Yes |
| Verify, give, remove or disable the Doctor role | No | No | No | Yes |
| Disable, delete or reset another account | No | No | No | Yes |
| Give the Admin role to another account | No | No | No | Yes |
| View all users' activity and the security log | No | No | No | Yes |
| Change site settings | No | No | No | Yes |

Additional rules:

- The Doctor role is **never chosen at registration**. A User sends a request, an Admin checks credentials outside the system and grants the role. Show a "pending" state to the User meanwhile, with no Doctor access.
- Admin accounts are never created through public registration. The first Admin comes from the seed script. Only an existing Admin can grant the role.
- The last remaining Admin cannot be deleted or demoted.
- An Admin cannot mark content as Doctor-approved. A Doctor cannot publish medical content, manage accounts, or change settings. A Doctor cannot approve their own edits.
- A Doctor sees another user's result only if that user shared it with that Doctor. Sharing is revocable by the User at any time.
- Admins cannot read passwords (salted hashes only).
- Every Admin and Doctor action that changes content, accounts or roles is written to an audit log (who, what, when, result). Failed logins and denied requests go to the security log.
- Authentication failures and unknown accounts return the same message. Throttle repeated attempts.

## B5. Technology (defaults, change only with a stated reason)

Follow the owner's global engineering rules (clean architecture, type hints, small files, logging not print, no TODOs, no placeholder code, tests, README).

- **Backend:** Python 3.11+, FastAPI, SQLAlchemy 2 with SQLite for the sample (structured so switching to PostgreSQL is a config change), Alembic migrations, Pydantic validation, Argon2id via `argon2-cffi`, secure httpOnly SameSite cookie sessions (or short-lived signed tokens in httpOnly cookies), CSRF protection for state-changing requests, rate limiting on auth routes, parameterized queries only.
- **Frontend:** React with TypeScript on Vite. `react-i18next` for Arabic and English. Three.js (via `@react-three/fiber` and `drei`) for 3D. The Motion library for animation and page transitions. Plain CSS with CSS variables (or CSS modules). No Bootstrap, no stock component kit look.
- **Simulation:** runs in the browser in a Web Worker (Canvas 2D or WebGL) for the sample. Put the simulation core in a pure TypeScript module with no UI imports, so it can be unit tested and later replaced or supplemented by a server-side model.
- **Quality gates before you say "done":** `ruff check .`, `ruff format .`, `black .`, `mypy .`, `pytest` for the backend; `tsc --noEmit`, lint and unit tests for the frontend; Playwright end-to-end tests that cover the permission checklist in B8. Run the whole project and verify it starts. Fix errors and rerun until it passes or an external dependency blocks you.
- Suggested layout (adjust if needed):

```
nanobots-site/
  backend/  app/{api,core,models,schemas,services}  tests/  alembic/
  frontend/ src/{app,pages,components,features,i18n,styles,sim,three}  tests/
  docs/     (put the earlier research PDFs and the particular report here)
  README.md  .env.example
```

## B6. Detection model: leave a clean socket, build no model

Do **not** build or train any detection model, and do not imitate one with random numbers.

Create an adapter interface so the team's model can be plugged in later:

- Backend: `DetectionProvider` protocol with one method that takes an image or simulation snapshot and returns a typed `DetectionResult`. Ship **no** provider that claims to detect anything. The sample uses the simulation page only, and the result view reads from the simulation's own computed state through the same `DetectionResult`-shaped structure.
- Define the proposed contract in `docs/model-contract.md` and mark it clearly as a **proposal for the team to confirm**: input (image or snapshot), output (list of regions with a class, a confidence from 0 to 1, and a bounding box or mask), model version string, and processing time. Do not state facts about the team's model, because they have not shared any.
- A feature flag `MODEL_PROVIDER=none` is the default. The UI shows a calm, clear message where the model will plug in: "Model not connected yet" in both languages.

## B7. Design direction

Choose one bold direction and commit to it. Recommended: **deep clinical glass**. A dark deep-blue and teal environment lit from within, large frosted-glass panels, thin luminous edges, soft depth. Cancer cells are the warm accent, nanobots are cool cyan light. A matching light theme (pale frosted surfaces, same accents) is required. Support light and dark, and follow the system setting by default with a visible switch.

Rules:

- **No emojis anywhere**: not in text, buttons, headings, tooltips, empty states, commit messages or docs. Use a consistent custom or open-source SVG icon set instead (one set only).
- **Typography:** a distinctive display font plus a refined body font, with an Arabic pairing that looks designed, not default. Do not use Inter, Roboto, Arial, Space Grotesk or system fonts. Suggestions to evaluate: Bricolage Grotesque or Instrument Serif for display, IBM Plex Sans Arabic or Readex Pro for Arabic. Load fonts locally or from Google Fonts, with proper fallbacks.
- **Color:** CSS variables, one dominant palette and sharp accents. No purple-on-white gradients. No evenly distributed safe palette.
- **Glass:** real backdrop blur, translucent fills, subtle inner highlight, hairline border, soft shadow. Make sure text contrast stays at WCAG AA on top of the blur. Provide a solid fallback where `backdrop-filter` is unsupported.
- **3D:** a hero scene on the home page (a cell field with nanobots drifting and reacting gently to the pointer or scroll), and a 3D view option on the simulation page. Keep it light: cap pixel ratio, pause when the tab is hidden, lazy-load Three.js, and degrade to a still image on weak devices or when `prefers-reduced-motion` is set.
- **Motion:** one strong page-load reveal with staggered entrance, smooth route transitions (shared-element transitions where it helps), meaningful micro-interactions. Avoid scattering many weak hover effects. Honor `prefers-reduced-motion`.
- **Layout:** break the default centered stack. Use asymmetry, overlap, generous negative space. Avoid standard card grids that look like a template.
- **Spacing and consistency:** one spacing scale, one radius scale, one elevation scale, all as tokens.
- **Responsive and accessible:** works from small phones to wide desktops. Keyboard navigation, visible focus, ARIA labels, semantic HTML, and never rely on color alone.

## B8. Pages and behaviour

### Shared
- Language switch (Arabic / English) always visible. Default from the browser language, remembered after the first choice. Arabic uses `dir="rtl"` and mirrored layout, including icons that imply direction and the 3D and chart orientation where relevant. Numbers format correctly per language. All strings in translation files, no hard-coded text. Dates and units localized.
- Navigation is short: Home, Simulation, My Results, Learn, and a role menu. Admin and Doctor items appear only for those roles (and are also enforced on the server).

### Visitor
- **Home:** one clear sentence on what the site does, one big button "Try the simulation" (it leads to login or sign-up if needed), the 3D hero, and a three-step explainer: Choose a sample, Press start, Read the result.
- **Learn:** short plain-language pages on cancer cells and nanobots. Only published content is visible. If none is published yet, show an honest empty state, not filler text.
- **Sign up / Log in:** minimal fields, inline validation in the user's language, clear error text, show-password control, same message for every failed login.

### User (the most important screens: make them effortless)
- **Simulation page, built for a first-time user:**
  1. A single guided strip at the top: **1 Choose a sample, 2 Press Start, 3 Read the result.** The current step is highlighted.
  2. Three ready-made scenario cards with plain names and one-line descriptions (for example small tumor, large tumor, scattered cells). One is preselected so the user can simply press Start.
  3. One large **Start** button, plus Pause and Reset. Advanced settings (number of nanobots, speed, random seed) are hidden behind a clearly labelled "More options" drawer.
  4. A live view of the simulation (2D by default, 3D switch).
  5. A **live plain-language caption** under the view that says what is happening now, for example "The nanobots are moving toward the cancer cells." No jargon.
  6. A "What do the colors mean?" legend always visible next to the view, with each color, a shape or pattern, and a short label.
  7. Short tooltips on every control. An optional first-visit tour that can be skipped and replayed from a help button.
- **Result screen (after the run):**
  - A headline sentence in plain words, then a color-coded summary.
  - **Multi-color cell map** of the final state, a legend, and three to four large numbers (for example cancer cells reached, cancer cells treated, healthy cells affected, time taken) with simple bars. A single timeline chart showing how treatment progressed, using the same colors.
  - Buttons: Save result, Run again, Share with a Doctor (opens a picker of verified Doctors), Download image.
  - The sample label from B3 is always visible.
- **Result color system** (use a colorblind-safe palette, derived from Okabe-Ito, and add shapes or patterns so color is never the only cue). Required states:
  - Healthy cell: green
  - Suspected cell: amber
  - Cancer cell, not yet reached: red
  - Cancer cell targeted by a nanobot: magenta
  - Cancer cell treated (drug delivered): blue
  - Healthy cell affected: orange with a hatch pattern
  - Nanobot: bright cyan glow
  Keep the same mapping in the map, legend, bars, timeline, exported image and 3D view.
- **My Results:** list of saved runs with a thumbnail, date, scenario, rename and delete. Opening one shows the same result screen.
- **Profile:** edit name and language, change password, delete account, and **Request Doctor role** (shows pending, approved or declined).

### Doctor
- Everything a User has, plus:
  - **Shared with me:** list of results Users shared with this Doctor, opened in a read-only result view with a place for a short written comment visible to the owner.
  - **Review queue:** medical content items waiting for review, with Accurate or Needs changes and a required comment when changes are needed. Cannot approve own edits. Write and edit drafts of medical content.
- The Doctor never sees a result that was not shared.

### Admin
- **Content:** create and edit drafts, see Doctor review status, publish (medical content only after Doctor approval), unpublish, delete. Every content item has English and Arabic fields. An item cannot be published unless both languages are filled.
- **Accounts:** list, search, disable, reset access, delete, verify or remove the Doctor role, grant Admin. Doctor-role requests appear in a queue. Enforce the last-Admin rule.
- **Logs:** audit log and security log with filters.
- **Settings:** site name and language defaults.

### Data model (starting point)
`users` (id, email, name, password_hash, role, status, language, created_at), `doctor_requests`, `simulation_runs` (id, owner_id, scenario, seed, parameters, result_json, created_at), `shares` (run_id, doctor_id, created_at, revoked_at), `comments`, `content_items` (id, slug, title_en, title_ar, body_en, body_ar, is_medical, status, author_id, reviewed_by, reviewed_at), `audit_log`, `security_log`. Add indexes, use transactions, avoid N+1 queries.

### Simulation core (real, simplified, deterministic)
- A 2D field with healthy cells, cancer cells, and nanobots. Cancer cells emit a diffusing chemical signal field. Nanobots move with a biased random walk up the signal gradient, collide with cells, and on contact with a cancer cell deliver a drug dose that moves the cell from "not reached" to "targeted" to "treated". Contact with a healthy cell applies a small, configurable chance of "affected". Seeded PRNG (for example mulberry32 or sfc32), fixed time step, and a serializable state so a run can be saved and replayed.
- Expose a typed state snapshot per tick and a final summary. Unit-test determinism: the same seed and parameters give the same result.

## B9. References to use for medical and scientific text (verified earlier)

- Sung, H., et al. (2021). Global Cancer Statistics 2020: GLOBOCAN estimates of incidence and mortality worldwide for 36 cancers in 185 countries. CA: A Cancer Journal for Clinicians, 71(3), 209-249.
- Fu, B., et al. (2025). Advances in micro-/nanorobots for cancer diagnosis and treatment. Frontiers in Chemistry, 13, 1537917. https://doi.org/10.3389/fchem.2025.1537917
- Gao, Z., et al. (2025). Injectable nanorobots for precision cancer therapy: motion-enhanced drug delivery. Chemical Society Reviews, 54(22), 10487-10530. https://doi.org/10.1039/d5cs00596e
- Kavousinejad, S. (2024). Simulation of nanorobots with artificial intelligence and reinforcement learning for advanced cancer cell detection and tracking. arXiv:2411.02345.
- Ghaffarizadeh, A., et al. (2018). PhysiCell. PLOS Computational Biology, 14(2), e1005991.
- Letort, G., et al. (2019). PhysiBoSS. Bioinformatics, 35(7), 1188-1196.
- Morris, S. A., et al. (2015). caNanoLab. Beilstein Journal of Nanotechnology, 6, 1580-1593. https://doi.org/10.3762/bjnano.6.161
- OWASP Top 10:2025, A01 Broken Access Control. https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/index.html
- Egyptian Personal Data Protection Law No. 151 of 2020.

Show a visible References section on the Learn pages. If you cite anything else, verify it by search first and never invent a citation.

## B10. Permission test checklist (turn each line into an automated Playwright or API test)

1. A visitor opens an Admin page by typing its address: redirected to login or refused.
2. A logged-in User opens the same Admin address: refused (403).
3. A User calls an Admin action directly (create, edit, delete content, list accounts): refused (403), nothing changes.
4. A User changes the number in a results address to another person's result: refused or not found, no data shown.
5. A logged-out visitor calls the results or run-simulation action directly: refused (401).
6. A User edits a profile request and adds a role field such as "admin" or "doctor": field ignored, role unchanged.
7. An Admin disables a User account: that User's open sessions stop working.
8. An Admin tries to demote or delete the last Admin: refused.
9. A login with a wrong password and with an unknown email: same message in both cases.
10. A User requests the Doctor role: pending, no Doctor access until an Admin approves.
11. A Doctor opens an Admin page or calls an Admin action (accounts, settings, security log): refused (403).
12. A Doctor opens a result that the User did not share: refused or not found, no data shown.
13. A Doctor approves their own edit, or publishes medical content directly: refused.
14. An Admin removes the Doctor role: Doctor-only actions stop working at once.
15. An Admin publishes medical content that has no Doctor approval: refused.
16. A User revokes a share: the Doctor loses access immediately.

## B11. Definition of done

Do not report completion until all of these are true:

- All three roles work exactly as in B4, enforced on the server, with all B10 tests passing.
- The site runs in Arabic (RTL) and English with no untranslated strings and no layout breaks in either direction.
- The simulation runs, is deterministic by seed, shows the multi-color result in 2D and 3D, and carries the sample label everywhere.
- The model socket exists, defaults to "not connected", and documents its proposed contract.
- No emojis, no placeholder text, no fake data, no TODOs, no hard-coded secrets.
- Light and dark themes, responsive down to a small phone, keyboard accessible, reduced-motion respected.
- Lint, type checks, unit tests and end-to-end tests pass. The project was started and checked in a real browser with Playwright, including screenshots in both languages and both themes.
- `README.md` generated with: Project Overview, Features, Folder Structure, Technologies Used, Installation, Configuration, How to Run, Usage Guide, Architecture, Design Decisions, API Documentation, Database Schema, Known Limitations, Future Improvements.
- Final message to the owner: short, in Arabic, saying what was built, how to run it, the demo account names (never passwords), what is still missing (the model), and the one next step.

## B12. Work plan

1. Write the B1 confirmation.
2. Plan and create the task list. Scaffold backend and frontend, tokens, i18n and RTL first.
3. Build auth, roles and the permission layer with tests before any feature screens.
4. Build the simulation core with tests, then the 2D view, then the result screen and color system, then the 3D view.
5. Build User, Doctor and Admin screens.
6. Design polish: glass, 3D hero, motion, transitions. Check contrast and reduced motion.
7. Run every quality gate, run the app, test in a browser in both languages and themes, fix everything found, run again.
8. Write the documentation and give the final message.
