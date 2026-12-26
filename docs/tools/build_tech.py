"""Builds docs/Website_Technologies.pdf from the project manifest files.

Versions are read from frontend/package.json and backend/pyproject.toml.
"""

from __future__ import annotations

import json
import re
import tomllib
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "docs" / "Website_Technologies.pdf"
ICON = ROOT / "frontend" / "public" / "icons" / "icon-256.png"
INK, ACCENT = colors.HexColor("#0f2430"), colors.HexColor("#0b6b78")

BASE = getSampleStyleSheet()
BODY = ParagraphStyle("Body", parent=BASE["BodyText"], fontSize=9.5, leading=13, textColor=INK)
HEAD = ParagraphStyle("Head", parent=BODY, fontName="Helvetica-Bold", textColor=colors.white)
TITLE = ParagraphStyle("Title2", parent=BASE["Title"], fontSize=20, leading=25, textColor=ACCENT)
H2 = ParagraphStyle("Sec", parent=BASE["Heading2"], fontSize=12.5, textColor=INK, spaceBefore=12)

# (name shown, package name or None, purpose)
SECTIONS: dict[str, list[tuple[str, str | None, str]]] = {
    "Frontend": [
        ("React", "react", "Building the pages"),
        ("TypeScript", "typescript", "Typed JavaScript"),
        ("Vite", "vite", "Development server and build"),
        ("React Router", "react-router-dom", "Moving between pages"),
        ("i18next", "i18next", "Arabic and English text"),
        ("react-i18next", "react-i18next", "i18next for React, with right-to-left support"),
        ("Motion", "motion", "Animations"),
        ("Three.js", "three", "3D graphics"),
        ("@react-three/fiber", "@react-three/fiber", "Three.js in React"),
        ("@react-three/drei", "@react-three/drei", "Helpers for react-three-fiber"),
        ("Lucide", "lucide-react", "Icons"),
        ("Fontsource", None, "Local fonts: Bricolage Grotesque, Readex Pro, IBM Plex Sans and Plex Sans Arabic"),
    ],
    "Backend": [
        ("Python", None, "Server language"),
        ("FastAPI", "fastapi", "Web API"),
        ("Uvicorn", "uvicorn", "Web server"),
        ("SQLAlchemy", "sqlalchemy", "Database access"),
        ("Alembic", "alembic", "Database migrations"),
        ("SQLite / PostgreSQL", None, "SQLite locally; PostgreSQL supported through psycopg"),
        ("psycopg", "psycopg", "PostgreSQL driver"),
        ("Pydantic", "pydantic", "Input validation"),
        ("pydantic-settings", "pydantic-settings", "Configuration from environment variables"),
        ("email-validator", "email-validator", "Checking email addresses"),
        ("argon2-cffi", "argon2-cffi", "Password hashing (Argon2id)"),
        ("HTTPX", "httpx", "Calls to the assistant service"),
        ("python-multipart", "python-multipart", "Form and file data"),
    ],
    "Assistant and hosting": [
        ("SovereignEG API", None, "OpenAI-compatible service (Qwen model) for the Nano assistant; built-in answers when unavailable"),
        ("Vercel", None, "Hosting"),
    ],
}


def versions() -> dict[str, str]:
    package = json.loads((ROOT / "frontend" / "package.json").read_text(encoding="utf-8"))
    found = {name: spec.lstrip("^~") for group in ("dependencies", "devDependencies") for name, spec in package[group].items()}
    project = tomllib.loads((ROOT / "backend" / "pyproject.toml").read_text(encoding="utf-8"))["project"]
    for requirement in project["dependencies"] + project["optional-dependencies"]["dev"]:
        match = re.match(r"([A-Za-z0-9_.-]+)(?:\[[^\]]*\])?\s*(>=\s*[\d.]+)?", requirement)
        if match:
            found[match[1]] = (match[2] or "").replace(">=", "").strip() + "+" if match[2] else ""
    found["python-runtime"] = project["requires-python"].replace(">=", "") + "+"
    return found


def section(rows: list[tuple[str, str | None, str]], known: dict[str, str]) -> Table:
    data = [[Paragraph(label, HEAD) for label in ("Technology", "Version", "Used for")]]
    for name, package, purpose in rows:
        version = known["python-runtime"] if name == "Python" else known.get(package or "", "")
        data.append([Paragraph(f"<b>{name}</b>", BODY), Paragraph(version or "-", BODY), Paragraph(purpose, BODY)])
    table = Table(data, colWidths=[4.4 * cm, 2.2 * cm, 10.4 * cm], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), ACCENT),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#eef6f7")]),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#c7d8db")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    return table


def main() -> None:
    known = versions()
    story = [
        Image(str(ICON), width=2.4 * cm, height=2.4 * cm),
        Spacer(1, 6),
        Paragraph("Nanobots and Cancer Cells", TITLE),
        Paragraph("Libraries and technologies used to build the website", ParagraphStyle("Sub", parent=BODY, alignment=1)),
    ]
    for title, rows in SECTIONS.items():
        story += [Paragraph(title, H2), section(rows, known)]
    story += [
        Spacer(1, 10),
        Paragraph("Versions are the ones declared in the project files; a plus sign means that version or newer.", BODY),
    ]
    SimpleDocTemplate(
        str(OUTPUT), pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=1.6 * cm, bottomMargin=1.6 * cm,
        title="Website libraries and technologies",
    ).build(story)
    print("written", OUTPUT.name)


if __name__ == "__main__":
    main()
