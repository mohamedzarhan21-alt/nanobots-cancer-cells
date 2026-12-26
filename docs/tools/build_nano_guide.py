"""Builds docs/Nano_Guide.pdf from docs/NANO.md and the pictures in docs/nano-images.

The Markdown file is the single source of truth. This script understands the small part of Markdown that
file uses: headings, paragraphs, bullet and numbered lists, tables, pictures, bold, italic and inline code.
Arabic letters cannot be shaped by the PDF fonts used here, so Arabic words are replaced by plain English
wording (the Markdown file keeps the real Arabic).
"""

from __future__ import annotations

import re
from html import escape
from pathlib import Path

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

DOCS = Path(__file__).resolve().parent.parent
SOURCE = DOCS / "NANO.md"
OUTPUT = DOCS / "Nano_Guide.pdf"
LIVE_URL = "https://nanobots-cancer-cells.vercel.app"

TEAL = colors.HexColor("#0b6b78")
DARK = colors.HexColor("#0a2430")
SOFT = colors.HexColor("#e8f3f5")
LINE = colors.HexColor("#b9d3d9")

CONTENT_WIDTH = A4[0] - 4.4 * cm
MAX_IMAGE_HEIGHT = 11.5 * cm

ARABIC_REPLACEMENTS = (
    (" (نانو in Arabic)", " (also called Nano in Arabic)"),
    (' or "بيب!" in Arabic', " or its Arabic equivalent"),
    ('"Beep!" or "بيب!"', '"Beep!" (or its Arabic equivalent)'),
    ("Nano / نانو", "Nano (English and Arabic names)"),
    ("(نانو in Arabic)", "(also called Nano in Arabic)"),
)
ARABIC_RUN = re.compile(r"[؀-ۿݐ-ݿ]+")

base = getSampleStyleSheet()
BODY = ParagraphStyle("Body", parent=base["BodyText"], fontName="Helvetica", fontSize=10, leading=14.5, textColor=DARK, spaceAfter=6)
SMALL = ParagraphStyle("Small", parent=BODY, fontSize=8.5, leading=11.5)
CELL = ParagraphStyle("Cell", parent=BODY, fontSize=8.6, leading=11.4, spaceAfter=0)
CELL_HEAD = ParagraphStyle("CellHead", parent=CELL, fontName="Helvetica-Bold", textColor=colors.white)
H1 = ParagraphStyle("H1", parent=base["Heading1"], fontName="Helvetica-Bold", fontSize=17, leading=21, textColor=TEAL, spaceBefore=14, spaceAfter=8)
H2 = ParagraphStyle("H2", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=12.5, leading=16, textColor=DARK, spaceBefore=10, spaceAfter=5)
CAPTION = ParagraphStyle("Caption", parent=SMALL, alignment=TA_CENTER, textColor=colors.HexColor("#4a6470"), spaceBefore=3, spaceAfter=10)
BULLET = ParagraphStyle("Bullet", parent=BODY, leftIndent=14, bulletIndent=3, spaceAfter=3)
TITLE = ParagraphStyle("Title", parent=base["Title"], fontName="Helvetica-Bold", fontSize=30, leading=36, textColor=TEAL, alignment=TA_CENTER, spaceAfter=6)
SUBTITLE = ParagraphStyle("Subtitle", parent=BODY, fontSize=13, leading=18, alignment=TA_CENTER, textColor=DARK)


def to_plain_english(text: str) -> str:
    """Swaps known Arabic phrases for English and removes any other Arabic letters."""
    for arabic, english in ARABIC_REPLACEMENTS:
        text = text.replace(arabic, english)
    text = ARABIC_RUN.sub("", text)
    return re.sub(r" {2,}", " ", text).replace("( )", "").replace(" ,", ",")


def inline(text: str) -> str:
    """Markdown inline marks to the small HTML that ReportLab paragraphs understand."""
    text = escape(to_plain_english(text), quote=False)
    text = re.sub(r"`([^`]+)`", r'<font face="Courier" color="#0b6b78">\1</font>', text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"(?<![\w*])\*([^*\n]+)\*(?![\w*])", r"<i>\1</i>", text)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2" color="#0b6b78">\1</a>', text)
    return re.sub(r"(?<!href=\")(https?://[^\s<)]+)", r'<a href="\1" color="#0b6b78">\1</a>', text)


def picture(alt: str, relative: str) -> list:
    path = DOCS / relative
    with PILImage.open(path) as handle:
        width, height = handle.size
    scale = min(CONTENT_WIDTH / width, MAX_IMAGE_HEIGHT / height)
    image = Image(str(path), width=width * scale, height=height * scale)
    image.hAlign = "CENTER"
    return [KeepTogether([image, Paragraph(inline(alt), CAPTION)])]


def table(rows: list[list[str]]) -> Table:
    header, body = rows[0], rows[1:]
    weights = [max(8, min(60, max(len(row[i]) for row in rows))) for i in range(len(header))]
    total = sum(weights)
    widths = [CONTENT_WIDTH * weight / total for weight in weights]
    data = [[Paragraph(inline(cell), CELL_HEAD) for cell in header]]
    data += [[Paragraph(inline(cell), CELL) for cell in row] for row in body]
    grid = Table(data, colWidths=widths, repeatRows=1)
    grid.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), TEAL),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SOFT]),
                ("GRID", (0, 0), (-1, -1), 0.4, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return grid


def split_row(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def build_story(lines: list[str]) -> list:
    story: list = []
    index = 0
    first_heading_seen = False
    paragraph: list[str] = []

    def flush() -> None:
        if paragraph:
            story.append(Paragraph(inline(" ".join(paragraph)), BODY))
            paragraph.clear()

    while index < len(lines):
        line = lines[index].rstrip()
        stripped = line.strip()
        if not stripped:
            flush()
        elif stripped.startswith("# "):
            flush()
            story.extend([Spacer(1, 2.2 * cm), Paragraph(inline(stripped[2:]), TITLE)])
        elif stripped.startswith("## "):
            flush()
            if first_heading_seen:
                story.append(Spacer(1, 4))
            first_heading_seen = True
            story.append(Paragraph(inline(stripped[3:]), H1))
        elif stripped.startswith("### "):
            flush()
            story.append(Paragraph(inline(stripped[4:]), H2))
        elif stripped.startswith("!["):
            flush()
            match = re.match(r"!\[(.*?)\]\((.*?)\)", stripped)
            if match:
                story.extend(picture(match.group(1), match.group(2)))
        elif stripped.startswith("|"):
            flush()
            rows = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                cells = split_row(lines[index])
                if not all(set(cell) <= set("-: ") for cell in cells):
                    rows.append(cells)
                index += 1
            story.extend([table(rows), Spacer(1, 8)])
            continue
        elif re.match(r"^[-*] ", stripped):
            flush()
            story.append(Paragraph(inline(stripped[2:]), BULLET, bulletText="•"))
        elif re.match(r"^\d+\. ", stripped):
            flush()
            number, text = stripped.split(". ", 1)
            story.append(Paragraph(inline(text), BULLET, bulletText=f"{number}."))
        elif stripped.startswith("*") and stripped.endswith("*") and not stripped.startswith("**"):
            flush()
            story.append(Paragraph(inline(stripped), SUBTITLE))
        elif stripped.startswith("Live site:"):
            flush()
            story.append(Paragraph(inline(stripped), SUBTITLE))
        else:
            paragraph.append(stripped)
        index += 1
    flush()
    return story


def decorate(canvas, document) -> None:
    canvas.saveState()
    canvas.setStrokeColor(LINE)
    canvas.line(2.2 * cm, 1.5 * cm, A4[0] - 2.2 * cm, 1.5 * cm)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#4a6470"))
    canvas.drawString(2.2 * cm, 1.0 * cm, f"Nano guide  |  {LIVE_URL}")
    canvas.drawRightString(A4[0] - 2.2 * cm, 1.0 * cm, f"Page {document.page}")
    canvas.restoreState()


def main() -> None:
    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    document = BaseDocTemplate(
        str(OUTPUT),
        pagesize=A4,
        leftMargin=2.2 * cm,
        rightMargin=2.2 * cm,
        topMargin=2.0 * cm,
        bottomMargin=2.0 * cm,
        title="Nano: the Assistant of Nanobots and Cancer Cells",
        author="Nanobots and Cancer Cells project",
    )
    frame = Frame(document.leftMargin, document.bottomMargin, document.width, document.height, id="body")
    document.addPageTemplates([PageTemplate(id="main", frames=[frame], onPage=decorate)])
    story = build_story(lines)
    # The cover (title, subtitle, live link, first picture) stays on its own page.
    cover_end = next(i for i, item in enumerate(story) if isinstance(item, Paragraph) and item.style is H1)
    story.insert(cover_end, PageBreak())
    document.build(story)
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
