"""Builds docs/Website_Description_and_References.pdf (the website only)."""

from __future__ import annotations

from pathlib import Path

from build_guide import (
    BODY,
    BUL,
    CAP,
    COVER_S,
    COVER_T,
    DARK,
    H1,
    H2,
    LINE,
    LIVE_URL,
    NOTE,
    SMALL,
    GuideDoc,
    bullets,
    p,
    shot,
    table,
)
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import NextPageTemplate, PageBreak, Paragraph, Spacer
from reportlab.platypus.tableofcontents import TableOfContents

DOCS = Path(__file__).resolve().parent.parent
OUTPUT = DOCS / "Website_Description_and_References.pdf"
TITLE = "Nanobots and Cancer Cells - Website Description and References"
REF = ParagraphStyle("Ref", parent=BODY, leftIndent=20, bulletIndent=0, spaceAfter=7)
TOC_STYLES = [
    ParagraphStyle("Toc1", parent=BODY, fontName="Helvetica-Bold", fontSize=10, leading=13, spaceBefore=2, spaceAfter=0),
    ParagraphStyle("Toc2", parent=SMALL, leftIndent=16, leading=10, spaceAfter=0),
]


class DescriptionDoc(GuideDoc):
    def __init__(self, filename: str) -> None:
        super().__init__(filename)
        self.title = TITLE

    def _page(self, canvas, doc) -> None:  # noqa: ANN001
        canvas.saveState()
        canvas.setStrokeColor(LINE)
        canvas.line(2 * cm, 1.5 * cm, A4[0] - 2 * cm, 1.5 * cm)
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(DARK)
        canvas.drawString(2 * cm, 1.0 * cm, TITLE)
        canvas.drawRightString(A4[0] - 2 * cm, 1.0 * cm, f"Page {doc.page}")
        canvas.restoreState()


def link(url: str) -> str:
    return f'<a href="{url}" color="#0b6b78">{url}</a>'


def numbered(items: list[str], start: int) -> list[Paragraph]:
    return [Paragraph(item, REF, bulletText=f"[{start + i}]") for i, item in enumerate(items)]


def image(name: str, caption: str, **kwargs):  # noqa: ANN003, ANN201
    """A screenshot from docs/guide-shots or docs/nano-images."""
    return shot(name, caption, **kwargs)


def cover() -> list:
    return [
        Spacer(1, 7 * cm),
        p("Nanobots and Cancer Cells", COVER_T),
        p("Website description and references", COVER_S),
        Spacer(1, 0.6 * cm),
        p(f"Live website: {LIVE_URL}", COVER_S),
        p("Graduation project. Educational use only. Not medical advice.", COVER_S),
        NextPageTemplate("body"),
        PageBreak(),
    ]


def overview(width: float) -> list:
    return [
        p("1. Overview", H1),
        p(
            "Nanobots and Cancer Cells is a bilingual (Arabic and English) educational website about cancer "
            "and nanobots. A visitor can create an account, look at a lung CT scan, press Analyze and read the "
            "cancer type, grade and stage with the tumor area marked on the image. Results are saved to the "
            "account, can be shared with a doctor, and can be downloaded as an image. The site has three roles "
            "(User, Doctor and Admin), a built-in assistant called Nano, light and dark themes, and can be "
            "installed on a phone as a web app."
        ),
        p(
            "<b>What is real and what is not:</b> the website, its accounts, permissions, database and assistant "
            "are real and working. The cancer detection model is <b>not connected</b>. The scan result is read "
            "from a fixed sample file prepared for one example image: the marked areas, grade 2 and stage IIIA "
            "are values stored in that file. They are not produced by a model, and the image source does not "
            "state a grade or a stage. They must not be presented as a diagnosis.",
            NOTE,
        ),
        image("home", "Home page (English, dark theme).", max_h_cm=7),
        p("2. Goals", H1),
        *bullets(
            [
                "Show in a simple, visual way where a tumor is on a lung scan and what type, grade and stage mean.",
                "Give users, doctors and administrators separate, safe areas with rules enforced on the server.",
                "Work equally well in Arabic (right to left) and English, on computers and phones.",
                "Prepare a clear connection point where the team's detection model can be plugged in later.",
            ]
        ),
        p("3. Users and permissions", H1),
        table(
            [
                ["Role", "What this role can do"],
                ["Visitor", "Open the home page, change language and theme, talk to Nano, register or log in."],
                ["User", "Analyze the sample scan, keep results (list, rename, delete), share a result with a doctor and revoke the share, download it as PNG, edit the profile, ask for the Doctor role, delete the account."],
                ["Doctor", "Everything a User can do, plus see results with the owner's name and email, comment on them, and review medical content (accurate or needs changes). Cannot approve their own edits."],
                ["Admin", "Manage accounts (roles, disable, reset access, delete), decide Doctor requests, manage and publish content (medical content only after Doctor approval), read audit and security logs, change site settings. The last Admin cannot be removed."],
            ],
            [3 * cm, width - 3 * cm],
        ),
    ]


def pages(width: float) -> list:
    return [
        PageBreak(),
        p("4. Pages and features", H1),
        table(
            [
                ["Page", "Description"],
                ["Home", "Introduction with an animated 3D scene of cells and nanobots and a button to the simulation."],
                ["Register and Log in", "Email and password accounts with validation and protection against repeated attempts."],
                ["Simulation", "The lung CT scan. Analyze plays a scanning animation, then shows the finding, the marked tumor area, a guide to every color, and grade and stage color scales."],
                ["My Results", "Saved results with thumbnails: open, rename, delete, share, download."],
                ["Result", "One saved result with the picture, the findings and the doctors' comments."],
                ["Profile", "Name, language, password, Doctor role request and account deletion."],
                ["All results (staff)", "Doctors and Admins see users' results with account name and email."],
                ["Content management", "Create and edit bilingual content, send it for Doctor review, publish."],
                ["Accounts, Logs, Settings", "Admin pages for people, audit and security events, and site settings."],
            ],
            [4 * cm, width - 4 * cm],
        ),
        p("4.1 The lung scan", H2),
        image("sim-ready", "The scan before analysis.", max_h_cm=8),
        image("sim-result", "The result: marked area, color guide, grade and stage scales (sample values).", max_h_cm=16),
        PageBreak(),
        p("4.2 Saved results and sharing", H2),
        image("my-results", "My Results.", max_h_cm=10),
        image("share-dialog", "Sharing a result with a doctor.", max_h_cm=8),
        image("doctor-view-result", "The doctor's view of a result, with a comment.", max_h_cm=12),
        p("4.3 Administration", H2),
        image("accounts", "Account management.", max_h_cm=9),
        image("content-editor", "Bilingual content editor.", max_h_cm=10),
    ]


def assistant() -> list:
    return [
        PageBreak(),
        p("5. Nano, the site assistant", H1),
        p(
            "Nano is a small companion robot drawn for this project in SVG and animated with CSS. It lives on "
            "every page, explains how to use the site in Arabic and English, and only talks about this website."
        ),
        *bullets(
            [
                "<b>Answers:</b> an AI model reached through the SovereignEG service (OpenAI-compatible). If it is unavailable or its allowance is used up, built-in answers reply instead.",
                "<b>Safety:</b> medical questions are answered by the built-in provider with a careful message and are not sent to the model; attempts to change its instructions are refused.",
                "<b>Character:</b> expressions, small tricks, sounds, and roaming around the page. A pin button keeps it in the corner.",
                "<b>Reactions:</b> it is sad when a scan result shows a marked tumor and happy when it shows none.",
                "<b>Input:</b> typing or voice, and it offers help when someone stays on a page.",
            ]
        ),
        image("../nano-images/03-expressions", "Nano's expressions.", max_h_cm=10),
        image("../nano-images/07-chat-window-closeup", "The chat window.", max_h_cm=11),
        image("../nano-images/19-sad-after-scan-with-tumor", "Nano reacting to a result with a marked tumor.", max_h_cm=9),
        p("A separate detailed document about the assistant is docs/Nano_Guide.pdf.", SMALL),
    ]


def design() -> list:
    return [
        PageBreak(),
        p("6. Design", H1),
        *bullets(
            [
                "<b>Look:</b> a clinical glass style: a deep teal environment, cool cyan for nanobots and actions, warm colors for tumor areas.",
                "<b>Fonts:</b> Bricolage Grotesque and Readex Pro for headings, IBM Plex Sans and IBM Plex Sans Arabic for text, bundled with the site.",
                "<b>Themes and languages:</b> light and dark; Arabic layout is mirrored right to left.",
                "<b>Motion:</b> page and scan animations; reduced for people who ask their device for less motion.",
                "<b>Phones:</b> responsive layout checked at 360 and 390 pixels; installable web app with its own icon.",
            ]
        ),
        image("mobile-home", "Home page on a phone.", max_h_cm=10),
        image("../nano-images/12-chat-arabic", "The assistant in Arabic.", max_h_cm=11),
    ]


def engineering(width: float) -> list:
    two = [4.2 * cm, width - 4.2 * cm]
    return [
        PageBreak(),
        p("7. Architecture", H1),
        p(
            "The browser runs a React single-page application. It talks to a FastAPI service under /api, which "
            "is the only authority: it reads the user's role from the database on every request. The data is "
            "stored with SQLAlchemy in SQLite during development and in PostgreSQL through the DATABASE_URL "
            "setting when deployed. The website is deployed on Vercel: static files from the Vite build and the "
            "API as a Python function."
        ),
        table(
            [
                ["Part", "Technology"],
                ["Frontend", "React, TypeScript, Vite, React Router, react-i18next, Motion, Three.js with React Three Fiber and drei, lucide icons"],
                ["Backend", "Python 3.11, FastAPI, Pydantic, SQLAlchemy 2, Alembic, argon2-cffi, httpx, psycopg"],
                ["Database", "SQLite (development), PostgreSQL (deployment)"],
                ["Web app", "Web app manifest and service worker for installation"],
                ["Assistant", "SovereignEG API, model SovereignEG/Qwen3.8-27B-FP8, with a built-in fallback"],
                ["Hosting", "Vercel"],
                ["Quality", "pytest, Vitest, Playwright, Ruff, Black, mypy, ESLint"],
            ],
            two,
        ),
        p("7.1 Database tables", H2),
        p("users, sessions, doctor_requests, simulation_runs, shares, comments, content_items, audit_log, security_log, site_settings."),
        p("7.2 Programming interface (49 operations)", H2),
        table(
            [
                ["Group", "Purpose"],
                ["/api/auth", "register, log in, log out, current user, reset password"],
                ["/api/profile, /api/doctor-requests", "profile, password, account deletion, Doctor role requests"],
                ["/api/simulations, /api/runs", "prepare an analysis, save, list, rename and delete results, shares, comments"],
                ["/api/doctors, /api/staff, /api/shared-with-me", "doctor list and staff views of results"],
                ["/api/content, /api/manage/content", "published content; drafting, review and publishing"],
                ["/api/admin", "accounts, Doctor requests, audit and security logs, settings"],
                ["/api/chat", "assistant status and messages"],
                ["/api/health, /api/settings, /api/model/status", "health, public settings, detection model status"],
            ],
            [6.2 * cm, width - 6.2 * cm],
        ),
        p("7.3 Connection point for the detection model", H2),
        p("A DetectionProvider in the backend and the document docs/model-contract.md describe how a model will return its results. Today the provider is set to none."),
        p("8. Security", H1),
        *bullets(
            [
                "Passwords are stored as Argon2id hashes; an Admin can never read a password.",
                "Server-side sessions: only a SHA-256 of the token is stored, in an httpOnly SameSite=Lax cookie.",
                "A CSRF header and an Origin check on every request that changes data.",
                "Limits on repeated log-in, registration and chat requests.",
                "A result that belongs to someone else answers 'not found'.",
                "Audit and security logs for important actions.",
                "Secrets only in environment variables; the AI key is never in the code or the browser.",
            ]
        ),
        p("9. Testing", H1),
        p("Run while preparing this document: <b>72 backend tests passed</b> (pytest) and <b>13 frontend unit tests passed</b> (Vitest). There are also <b>81 browser tests</b> in 9 files (Playwright); they passed before the last deployment and were not run again for this document."),
        p("10. Known limitations", H1),
        *bullets(
            [
                "No detection model is connected; the scan result is a fixed sample.",
                "Only one example image; uploading patient scans is deliberately not allowed.",
                "The grade and stage shown are sample values, not stated by the image source.",
                "No multi-factor authentication; request limits are kept in memory.",
                "Medical content waits for a Doctor's review before it can be published.",
                "The assistant's AI allowance is limited, so it can fall back to built-in answers.",
            ]
        ),
        p("11. Future work", H1),
        *bullets(
            [
                "Connect the team's trained model through the detection connection point.",
                "Show grade and stage only when they come from a model or a pathology report.",
                "Add multi-factor authentication and e-mail password reset.",
                "More scan examples and more cancer types.",
            ]
        ),
    ]


def references() -> list:
    scientific_site = [
        "Sung, H., Ferlay, J., Siegel, R. L., Laversanne, M., Soerjomataram, I., Jemal, A., &amp; Bray, F. (2021). Global Cancer Statistics 2020: GLOBOCAN estimates of incidence and mortality worldwide for 36 cancers in 185 countries. <i>CA: A Cancer Journal for Clinicians, 71</i>(3), 209-249. "
        + link("https://doi.org/10.3322/caac.21660"),
        "Fu, B., Luo, D., Li, C., Feng, Y., &amp; Liang, W. (2025). Advances in micro-/nanorobots for cancer diagnosis and treatment: propulsion mechanisms, early detection, and cancer therapy. <i>Frontiers in Chemistry, 13</i>, 1537917. "
        + link("https://doi.org/10.3389/fchem.2025.1537917"),
        "Gao, Z., Yang, Z., Xu, W., Luo, M., &amp; Guan, J. (2025). Injectable nanorobots for precision cancer therapy: motion-enhanced drug delivery. <i>Chemical Society Reviews, 54</i>(22), 10487-10530. "
        + link("https://doi.org/10.1039/d5cs00596e"),
        "Ghaffarizadeh, A., Heiland, R., Friedman, S. H., Mumenthaler, S. M., &amp; Macklin, P. (2018). PhysiCell: an open source physics-based cell simulator for 3-D multicellular systems. <i>PLOS Computational Biology, 14</i>(2), e1005991. "
        + link("https://doi.org/10.1371/journal.pcbi.1005991"),
        "Kavousinejad, S. (2024). Simulation of nanorobots with artificial intelligence and reinforcement learning for advanced cancer cell detection and tracking. arXiv:2411.02345. "
        + link("https://arxiv.org/abs/2411.02345"),
    ]
    scientific_brief = [
        "Letort, G., Montagud, A., Stoll, G., Heiland, R., Barillot, E., Macklin, P., Zinovyev, A., &amp; Calzone, L. (2019). PhysiBoSS: a multi-scale agent-based modelling framework integrating physical dimension and cell signalling. <i>Bioinformatics, 35</i>(7), 1188-1196. "
        + link("https://doi.org/10.1093/bioinformatics/bty766"),
        "Morris, S. A., Gaheen, S., Lijowski, M., Heiskanen, M., &amp; Klemm, J. (2015). Experiences in supporting the structured collection of cancer nanotechnology data using caNanoLab. <i>Beilstein Journal of Nanotechnology, 6</i>, 1580-1593. "
        + link("https://doi.org/10.3762/bjnano.6.161"),
        "OWASP Top 10:2025, A01 Broken Access Control. " + link("https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/index.html"),
        "Egyptian Personal Data Protection Law No. 151 of 2020.",
    ]
    media = [
        "Rosen, Yale. <i>Pulmonary adenocarcinoma, left lung, CT scan Case 239</i> (the scan image used in the Simulation page). Wikimedia Commons, licence CC BY-SA 2.0. "
        + link("https://commons.wikimedia.org/wiki/File:Pulmonary_adenocarcinoma,_left_lung,_CT_scan_Case_239_(7603361542).jpg")
        + " - licence: "
        + link("https://creativecommons.org/licenses/by-sa/2.0"),
    ]
    software = [
        ["React", "https://react.dev"],
        ["TypeScript", "https://www.typescriptlang.org"],
        ["Vite", "https://vite.dev"],
        ["React Router", "https://reactrouter.com"],
        ["i18next / react-i18next", "https://www.i18next.com"],
        ["Motion", "https://motion.dev"],
        ["Three.js", "https://threejs.org"],
        ["React Three Fiber and drei", "https://github.com/pmndrs/react-three-fiber"],
        ["Lucide icons", "https://lucide.dev"],
        ["Fontsource (bundled fonts)", "https://fontsource.org"],
        ["FastAPI", "https://fastapi.tiangolo.com"],
        ["Uvicorn", "https://uvicorn.dev"],
        ["Pydantic", "https://docs.pydantic.dev"],
        ["SQLAlchemy", "https://www.sqlalchemy.org"],
        ["Alembic", "https://alembic.sqlalchemy.org"],
        ["argon2-cffi", "https://argon2-cffi.readthedocs.io"],
        ["HTTPX", "https://www.python-httpx.org"],
        ["Psycopg", "https://www.psycopg.org"],
        ["SQLite", "https://www.sqlite.org"],
        ["PostgreSQL", "https://www.postgresql.org"],
        ["pytest", "https://docs.pytest.org"],
        ["Vitest", "https://vitest.dev"],
        ["Playwright", "https://playwright.dev"],
        ["Ruff", "https://docs.astral.sh/ruff"],
        ["Black", "https://black.readthedocs.io"],
        ["mypy", "https://mypy-lang.org"],
        ["ESLint", "https://eslint.org"],
        ["Vercel (hosting)", "https://vercel.com"],
    ]
    fonts = [
        ["Bricolage Grotesque", "https://fontsource.org/fonts/bricolage-grotesque"],
        ["Readex Pro", "https://fontsource.org/fonts/readex-pro"],
        ["IBM Plex Sans", "https://fontsource.org/fonts/ibm-plex-sans"],
        ["IBM Plex Sans Arabic", "https://fontsource.org/fonts/ibm-plex-sans-arabic"],
    ]
    widths = [5.5 * cm, 11.5 * cm]
    return [
        PageBreak(),
        p("12. References", H1),
        p("The scientific papers were checked against their DOI or arXiv record while preparing this document.", SMALL),
        p("12.1 Scientific references cited in the website's content library", H2),
        p("They are attached to the medical articles stored in the site. Those articles are drafts waiting for Doctor review, and the Learn page that displayed them was removed.", SMALL),
        *numbered(scientific_site, 1),
        p("12.2 Further references from the project brief", H2),
        p("Listed in the project requirements; they are not shown on the website.", SMALL),
        *numbered(scientific_brief, 6),
        p("12.3 Image used on the website", H2),
        *numbered(media, 10),
        p("12.4 Assistant service", H2),
        *numbered(["SovereignEG, OpenAI-compatible AI service used by Nano (model SovereignEG/Qwen3.8-27B-FP8). Service address: https://backend.sovereigneg.com/v1"], 11),
        p("12.5 Fonts", H2),
        table([["Font", "Address"]] + [[name, link(url)] for name, url in fonts], widths),
        p("12.6 Software and services", H2),
        table([["Name", "Official website"]] + [[name, link(url)] for name, url in software], widths),
    ]


def build() -> None:
    doc = DescriptionDoc(str(OUTPUT))
    toc = TableOfContents()
    toc.levelStyles = TOC_STYLES
    story = [*cover(), p("Contents", ParagraphStyle("ContentsTitle", parent=H1)), toc, PageBreak()]
    story += overview(doc.width) + pages(doc.width) + assistant() + design() + engineering(doc.width) + references()
    doc.multiBuild(story)
    print("written", OUTPUT.name)


if __name__ == "__main__":
    build()
