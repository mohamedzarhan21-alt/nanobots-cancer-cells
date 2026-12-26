"""Builds docs/Nanobots_Website_Guide.pdf from the screenshots in docs/guide-shots."""

from __future__ import annotations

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
from reportlab.platypus.tableofcontents import TableOfContents

DOCS = Path(__file__).resolve().parent.parent
SHOTS = DOCS / "guide-shots"
CROPS = SHOTS / "_crops"
CROPS.mkdir(exist_ok=True)
OUTPUT = DOCS / "Nanobots_Website_Guide.pdf"
LIVE_URL = "https://nanobots-cancer-cells.vercel.app"

TEAL = colors.HexColor("#0b6b78")
DARK = colors.HexColor("#0a2430")
SOFT = colors.HexColor("#e8f3f5")
LINE = colors.HexColor("#b9d3d9")
WARM = colors.HexColor("#c8402a")

base = getSampleStyleSheet()
BODY = ParagraphStyle("Body", parent=base["BodyText"], fontName="Helvetica", fontSize=9.6, leading=14, textColor=DARK, spaceAfter=5)
SMALL = ParagraphStyle("Small", parent=BODY, fontSize=8.2, leading=11, textColor=colors.HexColor("#3d5f6c"))
CELL = ParagraphStyle("Cell", parent=BODY, fontSize=8.3, leading=10.6, spaceAfter=0)
CELLB = ParagraphStyle("CellB", parent=CELL, fontName="Helvetica-Bold", textColor=colors.white)
H1 = ParagraphStyle("H1", parent=base["Heading1"], fontName="Helvetica-Bold", fontSize=19, leading=23, textColor=TEAL, spaceBefore=4, spaceAfter=8)
H2 = ParagraphStyle("H2", parent=base["Heading2"], keepWithNext=1, fontName="Helvetica-Bold", fontSize=13, leading=16, textColor=DARK, spaceBefore=10, spaceAfter=4)
H3 = ParagraphStyle("H3", parent=base["Heading3"], keepWithNext=1, fontName="Helvetica-Bold", fontSize=10.5, leading=13, textColor=TEAL, spaceBefore=6, spaceAfter=2)
BUL = ParagraphStyle("Bul", parent=BODY, leftIndent=14, bulletIndent=3, spaceAfter=2)
CAP = ParagraphStyle("Cap", parent=SMALL, alignment=TA_CENTER, spaceAfter=8)
NOTE = ParagraphStyle("Note", parent=BODY, backColor=SOFT, borderColor=LINE, borderWidth=0.6, borderPadding=6, spaceBefore=4, spaceAfter=8)
COVER_T = ParagraphStyle("CoverT", parent=H1, fontSize=30, leading=36, textColor=colors.white)
COVER_S = ParagraphStyle("CoverS", parent=BODY, fontSize=13, leading=18, textColor=colors.white)


class GuideDoc(BaseDocTemplate):
    def __init__(self, filename: str) -> None:
        super().__init__(filename, pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=2 * cm, bottomMargin=1.9 * cm,
                         title="Nanobots and Cancer Cells - Complete Website Guide", author="Project team")
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id="main")
        self.addPageTemplates([PageTemplate(id="cover", frames=[frame], onPage=self._cover), PageTemplate(id="body", frames=[frame], onPage=self._page)])

    def _cover(self, canvas, doc) -> None:  # noqa: ANN001
        canvas.saveState()
        canvas.setFillColor(DARK)
        canvas.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
        canvas.setFillColor(colors.HexColor("#2ee6f2"))
        canvas.circle(A4[0] - 4.5 * cm, A4[1] - 4.2 * cm, 1.9 * cm, fill=0, stroke=1)
        canvas.setLineWidth(5)
        canvas.setStrokeColor(colors.HexColor("#2ee6f2"))
        canvas.circle(A4[0] - 4.5 * cm, A4[1] - 4.2 * cm, 1.9 * cm, fill=0, stroke=1)
        canvas.setFillColor(colors.HexColor("#ff7a59"))
        canvas.circle(A4[0] - 4.5 * cm, A4[1] - 4.2 * cm, 0.7 * cm, fill=1, stroke=0)
        canvas.restoreState()

    def _page(self, canvas, doc) -> None:  # noqa: ANN001
        canvas.saveState()
        canvas.setStrokeColor(LINE)
        canvas.line(2 * cm, 1.5 * cm, A4[0] - 2 * cm, 1.5 * cm)
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#3d5f6c"))
        canvas.drawString(2 * cm, 1.0 * cm, "Nanobots and Cancer Cells - Complete Website Guide")
        canvas.drawRightString(A4[0] - 2 * cm, 1.0 * cm, f"Page {doc.page}")
        canvas.restoreState()

    def afterFlowable(self, flowable) -> None:  # noqa: ANN001
        if isinstance(flowable, Paragraph) and flowable.style.name in ("H1", "H2"):
            level = 0 if flowable.style.name == "H1" else 1
            text = flowable.getPlainText()
            key = f"h{self.seq.nextf('heading')}"
            self.canv.bookmarkPage(key)
            self.notify("TOCEntry", (level, text, self.page, key))


def p(text: str, style: ParagraphStyle = BODY) -> Paragraph:
    return Paragraph(text, style)


def bullets(items: list[str]) -> list[Paragraph]:
    return [Paragraph(item, BUL, bulletText="-") for item in items]


def table(rows: list[list[str]], widths: list[float], header: bool = True, zebra: bool = True) -> Table:
    data = []
    for index, row in enumerate(rows):
        style = CELLB if header and index == 0 else CELL
        data.append([Paragraph(cell, style) for cell in row])
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    commands = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.4, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 3.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
    ]
    if header:
        commands.append(("BACKGROUND", (0, 0), (-1, 0), TEAL))
    if zebra:
        for r in range(1 if header else 0, len(rows)):
            if r % 2 == 0:
                commands.append(("BACKGROUND", (0, r), (-1, r), colors.HexColor("#f4f9fa")))
    t.setStyle(TableStyle(commands))
    return t


def shot(name: str, caption: str, top: float = 0.0, bottom: float = 1.0, width_cm: float = 15.5, max_h_cm: float = 12.5) -> KeepTogether:
    source = SHOTS / f"{name}.png"
    image = PILImage.open(source).convert("RGB")
    w, h = image.size
    crop = image.crop((0, int(h * top), w, int(h * bottom)))
    target = CROPS / f"{Path(name).name}_{int(top * 100)}_{int(bottom * 100)}.jpg"
    crop.save(target, quality=88)
    ratio = crop.size[1] / crop.size[0]
    width = width_cm * cm
    height = width * ratio
    if height > max_h_cm * cm:
        height = max_h_cm * cm
        width = height / ratio
    img = Image(str(target), width=width, height=height)
    frame = Table([[img]], colWidths=[width + 6])
    frame.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.6, LINE), ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                               ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
    frame.hAlign = "CENTER"
    return KeepTogether([frame, p(caption, CAP)])


def build() -> None:
    doc = GuideDoc(str(OUTPUT))
    story: list = []
    full = doc.width

    # ---------------- cover ----------------
    story += [Spacer(1, 7 * cm), p("Nanobots and Cancer Cells", COVER_T), Spacer(1, 6),
              p("Complete Website Guide", ParagraphStyle("c2", parent=COVER_S, fontSize=20, leading=26)), Spacer(1, 18),
              p("What the website does, who can do what, every page and function, how it works inside, and how it is run.", COVER_S),
              Spacer(1, 40), p(f"Live address: {LIVE_URL}", COVER_S), Spacer(1, 4),
              p("Prepared for: Mohamed Alaa Mohamed (ID 2301205)", COVER_S), Spacer(1, 4),
              p("University project - Nanobots and Cancer Cells. Version of 6 November 2026.", COVER_S)]
    from reportlab.platypus import NextPageTemplate
    story += [NextPageTemplate("body"), PageBreak()]

    toc = TableOfContents()
    toc.levelStyles = [
        ParagraphStyle("t1", fontName="Helvetica-Bold", fontSize=9.6, leading=13, leftIndent=0, textColor=DARK),
        ParagraphStyle("t2", fontName="Helvetica", fontSize=8.2, leading=10.6, leftIndent=14, textColor=colors.HexColor("#3d5f6c")),
    ]
    story += [p("Contents", ParagraphStyle("HC", parent=H1)), toc, PageBreak()]

    # ---------------- 1 overview ----------------
    story += [p("1. What the website is", H1),
              p("Nanobots and Cancer Cells is a website built for a university project. It shows how a lung CT scan can be read in a simple way: the user opens a CT scan of the chest, presses one button, and the site shows the type of cancer, its grade and stage, and marks where the tumor is on the image. Every result is shown with clear colors, shapes and a guide that explains each one, so a person with no medical background can follow it."),
              p("The site has three kinds of signed-in users (User, Doctor, Admin) plus visitors who are not signed in. Results are saved automatically to each user's own list, and Doctors and Admins can see every user's results together with the account name of the owner. The whole site works in English and Arabic (with right-to-left layout), in a light and a dark theme, and on phones as well as computers."),
              shot("home", "Figure 1 - The home page (dark theme, English).", 0, 1, max_h_cm=8.5)]
    story += [p("Quick facts", H2),
              table([["Item", "Detail"],
                     ["Live address", LIVE_URL],
                     ["Languages", "English and Arabic (Arabic uses right-to-left layout). The language switch is always visible in the top bar and the choice is remembered."],
                     ["Themes", "Dark and light. The site follows the device setting first; a button in the top bar switches it."],
                     ["Devices", "Computers, tablets and phones (checked on 360 and 390 pixel wide phones). On small screens the menu becomes a button and wide tables become cards."],
                     ["Roles", "Visitor (not signed in), User, Doctor, Admin."],
                     ["Main function", "Lung CT scan analysis on the Simulation page, with results saved automatically."],
                     ["Technology", "Website: React and TypeScript. Server: Python and FastAPI. Data: PostgreSQL (Neon). Hosting: Vercel."],
                     ["Privacy", "The site does not collect or store real patient data. Only the built-in example scan can be analyzed; uploading scans is not possible."]],
                    [4 * cm, full - 4 * cm])]
    story.append(PageBreak())

    # ---------------- 2 roles ----------------
    story += [p("2. Roles and demo accounts", H1),
              p("Every request to the server is checked against the role stored in the database. A button that is hidden in the screen is never the only protection: if someone types an address by hand or calls the server directly, the server still refuses."),
              table([["Role", "Who it is for", "How a person gets it"],
                     ["Visitor", "Anyone who has not signed in.", "Nothing needed. Can see the home page, register and log in."],
                     ["User", "A normal person who wants to analyze the scan and keep results.", "Create an account on the Register page. Every new account is a User."],
                     ["Doctor", "A verified medical reviewer.", "A User sends a request from the Profile page. An Admin checks the person's credentials outside the site and approves it. It is never chosen at registration."],
                     ["Admin", "The person who runs the site.", "Created by the seed script on first setup. Only an existing Admin can give the Admin role to another account."]],
                    [2.6 * cm, 5.6 * cm, full - 8.2 * cm]),
              Spacer(1, 6), p("Demo accounts", H2),
              table([["Role", "Email", "Notes"],
                     ["Admin", "admin@gmail.com", "Created by the seed script from environment values. The password is held by the project owner."],
                     ["Doctor", "doctor@gmail.com", "Same."],
                     ["User", "user@gmail.com", "Same."]],
                    [2.6 * cm, 5.2 * cm, full - 7.8 * cm]),
              p("The demo passwords are short and are meant for demonstration only. They should be replaced with strong passwords before the site is used by anyone else.", NOTE)]

    # ---------------- 3 permissions ----------------
    story += [p("3. Permissions of each user", H1),
              p("The table lists every action in the site. 'Own' means only the records that the account created. 'All' means every user's records."),
              table([["Action", "Visitor", "User", "Doctor", "Admin"],
                     ["See the home page", "Yes", "Yes", "Yes", "Yes"],
                     ["Create an account, log in", "Yes", "-", "-", "-"],
                     ["Run the lung CT analysis (Simulation page)", "No", "Yes", "Yes", "Yes"],
                     ["Results are saved automatically", "No", "Own", "Own", "Own"],
                     ["See the list of saved results (My Results)", "No", "Own", "Own", "Own"],
                     ["Open, rename, delete, download a saved result", "No", "Own", "Own", "Own"],
                     ["Share a result with a Doctor and stop sharing", "No", "Own", "Own", "Own"],
                     ["Open another user's result (read only)", "No", "No", "All", "All"],
                     ["See the Users' results list with account names", "No", "No", "Yes", "Yes"],
                     ["Write a comment on a user's result", "No", "No", "Yes", "No"],
                     ["Edit own profile, change own password", "No", "Own", "Own", "Own"],
                     ["Delete own account", "No", "Own", "Own", "Own (not the last Admin)"],
                     ["Request the Doctor role", "No", "Yes", "-", "-"],
                     ["Approve or decline Doctor requests", "No", "No", "No", "Yes"],
                     ["Write drafts of medical content", "No", "No", "Yes", "Yes"],
                     ["Write drafts of other content", "No", "No", "No", "Yes"],
                     ["Review medical content (accurate / needs changes)", "No", "No", "Yes (not own edits)", "No"],
                     ["Publish, unpublish, delete content", "No", "No", "No", "Yes"],
                     ["Publish medical content", "No", "No", "No", "Only after Doctor approval"],
                     ["See the list of accounts and search it", "No", "No", "No", "Yes"],
                     ["Change an account's role, disable or enable it", "No", "No", "No", "Yes"],
                     ["Reset another account's access, delete another account", "No", "No", "No", "Yes"],
                     ["Read the audit log and the security log", "No", "No", "No", "Yes"],
                     ["Change site settings (name, default language)", "No", "No", "No", "Yes"],
                     ["Read anyone's password", "No", "No", "No", "No (only salted hashes exist)"]],
                    [7.2 * cm, 1.8 * cm, 1.8 * cm, 2.9 * cm, full - 13.7 * cm]),
              Spacer(1, 6), p("Rules that always apply", H2)]
    story += bullets([
        "A Doctor cannot publish medical content, manage accounts or change settings. An Admin cannot mark content as approved by a Doctor.",
        "A Doctor cannot review an edit they made themselves, so a second person always checks the text.",
        "The last remaining active Admin cannot be demoted, disabled or deleted.",
        "Disabling an account signs it out everywhere at once. Removing the Doctor role takes effect on the next click because the role is read from the database every time.",
        "If a user asks for a result that is not theirs and they are not a Doctor or Admin, the server answers 'not found', so it never confirms that the result exists.",
        "Failed logins and refused requests are written to the security log; every change made by an Admin or Doctor is written to the audit log.",
    ])
    story.append(PageBreak())

    # ---------------- 4 page guide ----------------
    story += [p("4. Page-by-page guide", H1),
              p("Top bar", H2),
              p("The bar at the top is on every page. It shows the site name, the main links, the language switch, the theme switch and the account menu. Visitors see Log in and Sign up buttons instead of the account menu. The links shown depend on the role:"),
              table([["Role", "Links in the top bar"],
                     ["Visitor", "Home, Simulation (asks to log in), Log in, Sign up"],
                     ["User", "Home, Simulation, My Results, and the account menu (Profile, Log out)"],
                     ["Doctor", "The same as a User plus a Doctor menu: Users' results and Review queue"],
                     ["Admin", "The same as a User plus an Admin menu: Users' results, Content, Accounts, Logs, Settings"]],
                    [3 * cm, full - 3 * cm]),
              Spacer(1, 6),
              shot("doctor-menu", "Figure 2 - The Doctor menu in the top bar.", 0, 0.6, max_h_cm=7),
              p("Home", H2),
              p("A short sentence about what the site does, one large button (Try the simulation), the animated hero picture and a three-step explanation: Open the scan, Press Analyze, Read the result. The button leads to the Simulation page; a visitor is first sent to the login page and then returned."),
              p("Register and Log in", H2),
              p("Register asks only for name, email and a password of at least 10 characters. Mistakes are explained under the field in the current language. The password field has a show/hide control. Log in asks for email and password. Whatever is wrong (unknown email or wrong password), the same message is shown, so nobody can find out which emails exist. After five wrong attempts for the same email and address, further attempts are paused for a while."),
              shot("login", "Figure 3 - The Log in page.", 0, 1, max_h_cm=7)]
    story += [p("Simulation page (lung CT scan analysis)", H2),
              p("This is the main page of the site. It is built so that a first-time user can use it correctly without any explanation."),
              ]
    story += bullets([
        "<b>Step 1 - Look at the scan.</b> The CT image of the chest is already on the screen. The picture has the labels Patient right and Patient left, because in CT images the left side of the picture is the patient's right side.",
        "<b>Step 2 - Press Analyze the scan.</b> A bright line sweeps across the image. A sentence under the picture tells what is happening: 'Looking at both lungs', then 'Marking the suspected area', then 'Done. The suspected area is marked in red'. A progress bar shows how far the analysis is.",
        "<b>Step 3 - Read the result.</b> The result appears below the picture, and the page scrolls to it. It is also saved automatically to My Results; a green badge says 'Saved to My Results'.",
        "Only the built-in example scan can be analyzed. A note under the button explains that uploading patient scans is not allowed.",
    ])
    story += [shot("sim-ready", "Figure 4 - The Simulation page before pressing Analyze.", 0, 1, max_h_cm=9.5),
              shot("sim-scanning", "Figure 5 - While the scan is being analyzed: the scanning line and the progress sentence.", 0, 1, max_h_cm=9.5)]
    story += [p("The result screen", H2),
              p("The result has the same layout everywhere it appears: right after the analysis, in My Results, and when a Doctor or Admin opens a user's result."),
              shot("sim-result", "Figure 6 - The top of the result: headline sentence, marked scan and the guide to the colors.", 0.405, 0.75, max_h_cm=11.5),
              shot("sim-result", "Figure 7 - Cancer type, grade and stage with their color scales, the guide to each level, the image credit and the buttons.", 0.75, 0.965, max_h_cm=9)]
    story += [p("What is on the result screen", H3), table([
        ["Part", "What it shows"],
        ["Headline", "One plain sentence, for example: Finding: Lung adenocarcinoma in the left lung. Under it, the number of tumor areas marked."],
        ["Marked scan", "The CT image with a red box (corner marks and a light red fill) around the suspected tumor area, a small red label 'Suspected tumor', and green dashed outlines around the two lung areas for reference."],
        ["What do the colors mean?", "A legend next to the image. It shows the exact red box shape and the green dashed shape, each with a short explanation, so color is never the only clue."],
        ["Cancer type", "The kind of cancer. For this scan: Lung adenocarcinoma (a cancer that starts in the gland cells of the lung)."],
        ["Grade", "A number from 1 to 4 shown in large text with a bar of four segments. The number of filled segments and the color both show the level."],
        ["Stage", "A roman number from I to IV (with a letter such as IIIA) shown the same way, with its own bar and color."],
        ["Grade colors / Stage colors", "Two boxes that explain every level, from 1 to 4, in simple words. The level of the current result is highlighted."],
        ["Image credit", "A line giving the title, author, license and a link to the source of the scan image."],
        ["Buttons", "Run again, Share with a Doctor, Download image, Open saved result. A badge shows that the result is saved."]],
        [3.6 * cm, full - 3.6 * cm]), Spacer(1, 6)]

    story += [p("Grade and stage scales used on the screen", H3),
              table([["Level", "Color", "Grade meaning", "Stage meaning"],
                     ["1", "Green, 1 segment", "Low. Cells look close to normal and grow slowly.", "Stage I. Small tumor, still in one place."],
                     ["2", "Yellow, 2 segments", "Moderate. Cells look somewhat different and grow at a moderate pace.", "Stage II. Larger tumor, or nearby lymph nodes are involved."],
                     ["3", "Orange, 3 segments", "High. Cells look very different and grow fast.", "Stage III. Spread to nearby structures or lymph nodes in the chest."],
                     ["4", "Red, 4 segments", "Very high. Cells look abnormal and grow very fast.", "Stage IV. Spread to the other lung or to other organs."]],
                    [1.4 * cm, 3.2 * cm, 6.2 * cm, full - 10.8 * cm]),
              p("In this example the grade is 2 (yellow, two segments) and the stage is IIIA (orange, three segments). The segment shapes make the level readable even for people who cannot tell colors apart.", SMALL)]
    story += [p("My Results", H2),
              p("A list of all the results the signed-in person has saved. Each entry shows a small picture of the marked scan, the name, the date, and the cancer type. The buttons on each entry are Rename and Delete (deleting asks for confirmation). Clicking the picture or the name opens the full result. If the list is empty, a friendly message and a button lead to the Simulation page."),
              shot("my-results", "Figure 8 - My Results.", 0, 0.62, max_h_cm=8),
              p("Share with a Doctor", H2),
              p("On an opened result, the owner can press Share with a Doctor. A window lists the verified Doctors with a tick box each. Ticking shares the result with that Doctor and unticking stops sharing immediately. The window can be closed with the Close button, the Escape key, or a click outside it, and the keyboard focus stays inside it while it is open."),
              shot("share-dialog", "Figure 9 - Choosing Doctors to share a result with.", 0.05, 0.6, max_h_cm=7),
              p("Download image", H2),
              p("Creates a PNG picture that contains the headline, the grade and stage, the marked scan, a short legend and the image credit, ready to be saved or printed. It follows the language that is selected."),
              p("Profile", H2),
              p("Shows the account name, email and the date the account was created. It has four parts:")]
    story += bullets([
        "<b>Your details</b> - change the name and the language (English or Arabic).",
        "<b>Change password</b> - needs the current password and a new one of at least 10 characters. Other open sessions of the same account are signed out.",
        "<b>Doctor role</b> (Users only) - write an optional note and send a request. While it waits, the page says 'Request pending. You have no Doctor access yet.' If an Admin declines, the page says so and a new request can be sent.",
        "<b>Delete account</b> - asks for the password, then removes the account, its saved results and its shares for good. The last Admin cannot delete their account.",
    ])
    story += [shot("profile", "Figure 10 - The Profile page.", 0, 0.7, max_h_cm=8)]
    story += [p("Users' results (Doctor and Admin)", H2),
              p("A table of every saved result from every user, newest first. Each row shows the account name and email of the owner, the name of the result, the cancer type, the grade and stage as colored tags, and the date. A search box filters by user name, email or result name. On a phone each row becomes a card. Clicking a result name opens it in read-only mode."),
              shot("staff-results", "Figure 11 - Users' results as seen by a Doctor.", 0, 0.62, max_h_cm=8),
              p("Opening a user's result", H2),
              p("The result opens with the owner's account written in the title, for example 'Lung CT scan - account Demo User (user@gmail.com)', and the note 'Read-only view of a user's result'. A Doctor sees a comment box under the result; the comment is visible to the owner of the result. Admins can read comments but do not write them."),
              shot("doctor-view-result", "Figure 12 - A Doctor opening a user's result.", 0, 0.34, max_h_cm=7.5),
              p("Content management (Doctor and Admin)", H2),
              p("Content pages are written in both English and Arabic. Pages that contain medical statements go through a review before they can be published. The list can be filtered: All, Waiting for review, Published. Each row shows the title, the type (Medical or General), the status and the date of the last change."),
              shot("content-admin", "Figure 13 - The content list as seen by an Admin.", 0, 0.95, max_h_cm=7.5)]
    story += [p("The content editor and the review workflow", H2),
              p("Opening a page shows its status, the review state and the review comment, followed by the editing form with English and Arabic fields (title and text), the reference list and the address name (set when the page is created)."),
              shot("content-editor", "Figure 14 - The content editor.", 0, 0.55, max_h_cm=9),
              table([["Step", "Who", "What happens"],
                     ["1. Draft", "Admin or Doctor", "A page is created as a draft. Doctors can create medical pages only. Medical pages start as 'Draft: awaiting Doctor review'."],
                     ["2. Review", "Doctor (not the last editor)", "Mark accurate, or Needs changes with a required comment. A Doctor cannot review their own edit."],
                     ["3. Edit", "Admin or Doctor", "Any edit to a medical page clears the review and sends it back to draft, so approved text cannot change quietly."],
                     ["4. Publish", "Admin", "Both languages must be filled. A medical page can be published only when a Doctor marked it accurate."],
                     ["5. Unpublish / Delete", "Admin", "Unpublish returns a page to draft. Delete removes it for good after confirmation."]],
                    [3 * cm, 4 * cm, full - 7 * cm]),
              p("Pages that are published are served through the public content interface of the server. The website no longer has a public reading page for them.", SMALL)]
    story += [p("Accounts (Admin)", H2),
              p("The top box lists Doctor-role requests waiting for a decision, with the person's note and the date. Approve gives the Doctor role; Decline refuses it. Below it, a search box and a table list every account with these controls:"),
              ]
    story += bullets([
        "<b>Role</b> - a drop-down to change between User, Doctor and Admin. Removing the Doctor role stops that person's Doctor access at once.",
        "<b>Disable / Enable</b> - a disabled account cannot sign in, and its open sessions end immediately.",
        "<b>Reset access</b> - signs the account out everywhere and shows a one-time reset code valid for 24 hours. The Admin gives the code to the person, who then sets a new password. Admins never see passwords.",
        "<b>Delete</b> - removes an account and everything it saved, after confirmation. An Admin cannot delete their own account here (they use the Profile page), and the last Admin cannot be removed.",
    ])
    story += [shot("accounts", "Figure 15 - Accounts as seen by an Admin.", 0, 1.0, max_h_cm=10),
              p("Logs (Admin)", H2),
              p("Two tabs. The <b>Audit log</b> records every change made by an Admin or Doctor: who did it, what, to which item, when, and whether it succeeded or was denied. The <b>Security log</b> records failed logins, paused attempts, requests that were refused, and security-check failures, with the email tried, the address and the path. Both can be filtered by typing the start of an action name or an exact event name."),
              shot("logs", "Figure 16 - The audit log.", 0, 0.7, max_h_cm=7)]
    story += [p("Settings (Admin)", H2),
              p("Change the site name and the default language that new visitors see. A second box shows the state of the detection model socket: 'Model not connected yet' until the project team delivers a model."),
              shot("settings", "Figure 17 - Settings.", 0, 0.8, max_h_cm=7),
              p("Language, theme and phones", H2),
              p("The language button in the top bar switches between English and Arabic. Arabic mirrors the whole layout (menus, tables, progress and direction of icons), and the scan image itself keeps its true left and right sides. The sun/moon button changes the theme. The choices are remembered in the browser, and the language is also saved in the account when signed in."),
              p("On a phone the top bar collapses into a menu button. Wide tables (Users' results, Accounts, Content) turn into cards with a label on each line, and the buttons are large enough to tap."),
              shot("mobile-menu", "Figure 18 - The phone menu.", 0, 1, width_cm=5.4, max_h_cm=9.5)]
    story.append(PageBreak())

    # ---------------- 5 how things work ----------------
    story += [p("5. How the main functions work", H1),
              p("Lung CT analysis, step by step", H2)]
    story += bullets([
        "When the page opens, it loads the example scan and its description from the website files (image, outlines of the marked areas, cancer type, grade, stage and credit).",
        "Pressing Analyze runs a short animation (about 3.6 seconds). The marked areas are revealed as the line passes over them. People who asked their device to reduce motion get the result at once.",
        "When the animation ends, the site asks the server for a run number ('prepare'), which also proves the person is signed in, and then saves the result to the server. The saved record holds the scan name, the cancer type, grade, stage and the marked areas as fractions of the image size.",
        "The server checks everything it receives: the image address must be one of the site's own sample images, the area coordinates must be between 0 and 1, texts have maximum lengths, and a result of the imaging kind must carry its imaging details.",
        "The page then shows 'Saved to My Results' and the buttons for sharing, download and opening the saved result.",
    ])
    story += [p("Registration, login and sessions", H2)]
    story += bullets([
        "Passwords are turned into Argon2id hashes; the plain password is never stored.",
        "After login the server creates a session. The browser holds a random token in a cookie that scripts cannot read and that is only sent over HTTPS in production. The server stores only a hash of that token.",
        "Every change request carries a security header (CSRF token) that only the signed-in page knows, and the server also refuses requests that come from other websites.",
        "Sessions last 12 hours. Logging out, disabling the account, a password change or an access reset ends them.",
    ])
    story += [p("Doctor role request", H2),
              p("User sends a request (with an optional note). The Profile page shows 'pending'. An Admin sees it in Accounts, checks the person outside the site, and approves or declines. On approval the role changes to Doctor and the next click gives the Doctor menus. All decisions go to the audit log."),
              p("Account reset by an Admin", H2),
              p("Reset access creates a random one-time code (stored only as a hash), signs the account out everywhere, and shows the code once to the Admin. The person opens the reset address with the code and chooses a new password. The code stops working after use or after 24 hours."),
              p("Sharing", H2),
              p("The owner of a result can list, add and remove the Doctors it is shared with. A Doctor who was shared a result sees it in the shared-with-me list of the server. Because Doctors can now open every user's result from the Users' results page, sharing is an extra way to point a specific Doctor to a specific result."),
              p("Throttling", H2),
              p("Five failed logins for the same email from the same address pause further attempts for 15 minutes. Registration is limited to 10 accounts per hour per address. These counters live in the memory of each server instance.")]
    story.append(PageBreak())

    # ---------------- 6 security ----------------
    story += [p("6. Security summary", H1),
              table([["Area", "What is done"],
                     ["Access control", "Deny by default. Every route either is public on purpose or requires a signed-in user; role checks run on the server on every request, using the role stored in the database. A role sent by the browser is ignored (a test checks this)."],
                     ["Record ownership", "Opening, renaming, deleting or sharing a result checks the owner. Another user's result gives 'not found'."],
                     ["Passwords", "Argon2id with a salt. At least 10 characters on registration and password change. Admins cannot read passwords."],
                     ["Login messages", "The same message for an unknown email and a wrong password; a dummy hash is checked for unknown emails so response time does not reveal them."],
                     ["Sessions and cookies", "Random token, stored as a hash, HttpOnly, Secure on the live site, SameSite Lax, expires after 12 hours, revoked on disable, password change and reset."],
                     ["CSRF and origin", "A per-session CSRF token header on every change request; requests from other origins are refused and logged."],
                     ["Input checks", "All inputs are validated with limits (lengths, number ranges, allowed values, allowed image addresses). Database access uses parameterized queries only."],
                     ["Safe headers", "X-Content-Type-Options, X-Frame-Options, Referrer-Policy; API responses are not cached."],
                     ["Logging", "Audit log for Admin and Doctor changes, security log for failed logins, throttling, refusals and security-check failures."],
                     ["Privacy", "No real patient data is collected. Uploading scans is not available. The Doctor request note asks people not to write medical record numbers."],
                     ["Secrets", "No password or key is written in the code. Settings come from environment variables; the demo accounts are created from environment values."]],
                    [3.4 * cm, full - 3.4 * cm]),
              Spacer(1, 6),
              p("Not included yet: multi-factor sign-in for Admin and Doctor accounts, and a shared store for the throttling counters across server instances.", SMALL)]

    # ---------------- 7 architecture ----------------
    story += [p("7. How the site is built", H1),
              table([["Layer", "Technology and role"],
                     ["Website (frontend)", "React 19 with TypeScript, built with Vite. Translations with react-i18next, motion with the Motion library, 3D hero picture with Three.js (loaded only on the home page, and replaced by a still picture on weak devices or when reduced motion is requested), one icon set (Lucide), local fonts."],
                     ["Server (backend)", "Python 3.11 and FastAPI. SQLAlchemy 2 for the database, Alembic for migrations, Pydantic for validation, Argon2 for passwords."],
                     ["Database", "PostgreSQL on Neon in production; SQLite for local work. Tables are created by migrations 0001 (initial schema) and 0002 (64-bit seed numbers)."],
                     ["Hosting", "Vercel. The website is served as static files and the server runs as a Python function under /api. They share one address, so no cross-site settings are needed."],
                     ["Model socket", "A DetectionProvider interface exists on the server with the setting MODEL_PROVIDER=none. It is the place where the team's detection model will be connected. The proposed input and output are described in docs/model-contract.md."]],
                    [3.4 * cm, full - 3.4 * cm]),
              Spacer(1, 6), p("Folder structure", H2),
              table([["Folder", "Content"],
                     ["backend/app/api", "Routes: auth, profile, runs, content, admin, meta."],
                     ["backend/app/core", "Settings, database, security, dependencies for sign-in and roles, errors, throttling."],
                     ["backend/app/models, schemas, services", "Database tables, request and response shapes, business rules (accounts, content workflow, run access, logs, detection socket)."],
                     ["backend/alembic, tests", "Migrations and the automated server tests."],
                     ["frontend/src/pages, components", "The screens and the shared pieces (top bar, dialogs, fields, notices)."],
                     ["frontend/src/imaging", "The scan view, result view, grade and stage scales, export of the picture, the example sample."],
                     ["frontend/src/i18n", "English and Arabic text files and the test that keeps them in step."],
                     ["frontend/public/samples", "The example CT image and its description file."],
                     ["frontend/e2e", "End-to-end browser tests."],
                     ["api, vercel.json", "The Vercel entry point and the hosting settings."],
                     ["docs", "This guide, the project brief, the model contract and screenshots."]],
                    [5 * cm, full - 5 * cm])]
    story.append(PageBreak())

    # ---------------- 8 API ----------------
    story += [p("8. Server interface (API) reference", H1),
              p("All addresses start with /api. Errors always have the form {error: {code, message}} and the website translates the code into the current language. 'Staff' means Doctor or Admin."),
              table([["Method and address", "Who", "What it does"],
                     ["GET /health", "Anyone", "Reports that the server is running."],
                     ["GET /settings", "Anyone", "Site name, default language, model status."],
                     ["GET /model/status", "Anyone", "Detection socket status (provider none, not connected)."],
                     ["POST /auth/register", "Visitor", "Creates a User account and signs in."],
                     ["POST /auth/login", "Visitor", "Signs in with email and password (throttled)."],
                     ["POST /auth/logout", "Signed in", "Ends the session."],
                     ["GET /auth/me", "Signed in", "Current account, CSRF token and last Doctor request state."],
                     ["POST /auth/reset-password", "Anyone with a code", "Sets a new password with a one-time code."],
                     ["PATCH /profile", "Signed in", "Changes own name and language only."],
                     ["POST /profile/password", "Signed in", "Changes own password."],
                     ["POST /profile/delete-account", "Signed in", "Deletes own account (not the last Admin)."],
                     ["POST /doctor-requests", "User", "Asks for the Doctor role."],
                     ["GET /doctor-requests/mine", "Signed in", "Own requests."],
                     ["POST /simulations/prepare", "Signed in", "Checks the signed-in state and returns the run number to save."],
                     ["POST /runs", "Signed in", "Saves a result (validated; limit of 100 per account)."],
                     ["GET /runs", "Signed in", "Own saved results."],
                     ["GET /runs/{id}", "Owner, Doctor, Admin", "One result. Others get 'not found'."],
                     ["PATCH /runs/{id}, DELETE /runs/{id}", "Owner", "Rename or delete a result."],
                     ["GET /doctors", "Signed in", "Names of active Doctors."],
                     ["GET/POST /runs/{id}/shares, DELETE /runs/{id}/shares/{doctor}", "Owner", "List, add, remove sharing with a Doctor."],
                     ["GET /shared-with-me", "Doctor", "Results shared with this Doctor."],
                     ["GET /staff/runs", "Staff", "Every user's results with owner name and email."],
                     ["GET/POST /runs/{id}/comments", "Read: owner, Doctor, Admin. Write: Doctor", "Doctor comments on a result."],
                     ["GET /content, GET /content/{slug}", "Anyone", "Published content (medical pages only after Doctor approval)."],
                     ["GET, POST /manage/content; GET, PATCH /manage/content/{id}", "Staff (Doctors: medical only)", "List, create, edit drafts."],
                     ["POST /manage/content/{id}/review", "Doctor", "Mark accurate or needs changes."],
                     ["POST /manage/content/{id}/publish, /unpublish; DELETE /manage/content/{id}", "Admin", "Publish, unpublish, delete."],
                     ["GET /admin/users; PUT /admin/users/{id}/status, /role", "Admin", "Search accounts, disable or enable, change role."],
                     ["POST /admin/users/{id}/reset-access; DELETE /admin/users/{id}", "Admin", "One-time reset code; delete an account."],
                     ["GET /admin/doctor-requests; POST /admin/doctor-requests/{id}/decision", "Admin", "List and decide Doctor requests."],
                     ["GET /admin/audit, GET /admin/security", "Admin", "Read the logs with filters."],
                     ["PUT /admin/settings", "Admin", "Change site name and default language."]],
                    [7.1 * cm, 3.6 * cm, full - 10.7 * cm]),
              p("Interactive API documentation is available at /api/docs.", SMALL)]
    story.append(PageBreak())

    # ---------------- 9 database ----------------
    story += [p("9. Database tables", H1),
              table([["Table", "Main columns", "Purpose"],
                     ["users", "id, email, name, password_hash, role, status, language, reset token hash and expiry, created_at", "Accounts. Role is user, doctor or admin; status is active or disabled."],
                     ["sessions", "token_hash, csrf_token, user_id, created_at, expires_at", "Signed-in sessions."],
                     ["doctor_requests", "user_id, status, note, created_at, decided_by, decided_at", "Requests for the Doctor role."],
                     ["simulation_runs", "id, owner_id, name, scenario, seed, parameters, result_json, created_at", "Saved results. result_json holds the imaging details (type, grade, stage, marked areas)."],
                     ["shares", "run_id, doctor_id, created_at, revoked_at", "Which Doctors a result is shared with."],
                     ["comments", "run_id, author_id, body, created_at", "Doctor comments."],
                     ["content_items", "slug, English and Arabic title and text, references, is_medical, status, review_status, review_comment, author, last editor, reviewer, dates", "Content pages and their review state."],
                     ["audit_log", "actor, action, target, detail, result, created_at", "Changes by Admins and Doctors."],
                     ["security_log", "event, user, email tried, address, path, detail, created_at", "Failed logins and refused requests."],
                     ["site_settings", "key, value", "Site name and default language."]],
                    [3.2 * cm, 7 * cm, full - 10.2 * cm]),
              p("Indexes exist on emails, session tokens, owners and dates, and foreign keys remove dependent records when an account is deleted. Changes that belong together are saved in one transaction.", SMALL),

              p("10. Quality checks", H1)]
    story += bullets([
        "<b>Server:</b> 35 automated tests cover every permission rule (visitor, user, doctor and admin attempts, the last-Admin rule, disabled accounts, ownership, review separation of duty, sharing, the staff list, input limits, the origin check and the seed script). Code style, formatting and type checks all pass.",
        "<b>Website:</b> type checking, code checking, and tests that keep English and Arabic text complete and in step.",
        "<b>Browser tests:</b> automated runs in a real browser cover login, role menus, refused pages, the full scan analysis in both languages, auto-save and My Results, the Users' results page, comments, the content review workflow, admin pages, and layout checks on 360 and 390 pixel phones in both languages (no sideways scrolling, buttons large enough to tap, working menu).",
        "The production site was also tested after each deployment by signing in with all three roles and saving results.",
    ])
    story.append(PageBreak())

    # ---------------- 11 running ----------------
    story += [p("11. Running and updating the site", H1),
              p("Run it on a computer", H2),
              p("Server: create a Python 3.11 environment, install the packages, copy the example settings file and fill the demo account values yourself, then run the migrations, the seed script and the server:"),
              p("<font face='Courier' size='8.2'>cd backend<br/>.venv\\Scripts\\python -m alembic upgrade head<br/>.venv\\Scripts\\python -m app.seed<br/>.venv\\Scripts\\python -m uvicorn app.main:get_app --factory --port 8000</font>", NOTE),
              p("Website: install the packages once and start the development server, which forwards /api to the server:"),
              p("<font face='Courier' size='8.2'>cd frontend<br/>npm install<br/>npm run dev</font>", NOTE),
              p("Then open http://localhost:5173.", BODY),
              p("Settings", H2),
              table([["Setting", "Meaning"],
                     ["DATABASE_URL", "Where data is kept. A SQLite file locally, a PostgreSQL address on the live site."],
                     ["COOKIE_SECURE", "true on the live site so the cookie is only sent over HTTPS."],
                     ["SESSION_TTL_HOURS, LOGIN_MAX_FAILURES, LOGIN_WINDOW_SECONDS, REGISTER_MAX_PER_HOUR", "Session length and throttling limits."],
                     ["MODEL_PROVIDER", "Only 'none' exists today."],
                     ["SEED_ADMIN_*, SEED_DOCTOR_*, SEED_USER_*", "Email and password used by the seed script to create the demo accounts. Never printed."]],
                    [6.5 * cm, full - 6.5 * cm]),
              p("Publish a new version", H2),
              p("From the project folder, after any change, run the Vercel command to publish to production (the account is already linked). When the database structure changed, run the migrations against the production database first."),
              p("<font face='Courier' size='8.2'>vercel deploy --prod</font>", NOTE)]

    # ---------------- 12 notes ----------------
    story += [p("12. Notes and limits to know", H1)]
    story += bullets([
        "<b>About the example result.</b> The scan is a public image (title: Pulmonary adenocarcinoma, left lung, CT scan Case 239; author Yale Rosen; license CC BY-SA 2.0; from Wikimedia Commons). The cancer type comes from the title of that image. The marked tumor area, the grade (2) and the stage (IIIA) are values prepared by the project team for the demonstration, kept in the file frontend/public/samples/lung-adenocarcinoma-ct.json. They are not produced by a detection model, and they can be changed in that file once a Doctor confirms the values to show.",
        "<b>The detection model is not connected.</b> The team's model has not been delivered. The server already has the socket for it and the proposed contract is in docs/model-contract.md. When it is connected, the same result screen, colors, legends, saving and sharing will show its output.",
        "<b>Doctors see every user's results.</b> This is the current rule. The sharing feature still exists, but a Doctor no longer needs a share to open a result.",
        "<b>The content pages have no public reading page.</b> The Learn page was removed; the content tools remain for Doctors and Admins.",
        "<b>Demo passwords are weak</b> and must be changed before real use.",
        "<b>Throttling is per server instance</b>, so protection against guessing is weaker on the hosted site than on a single server.",
        "<b>Medical statements</b> in the seeded content pages are general and carry references; all of them start as drafts awaiting a Doctor's review.",
        "The website is an educational project. It is not a medical device, and nothing in it replaces the judgment of a qualified doctor.",
    ])
    story += [p("Future improvements", H2)]
    story += bullets([
        "Connect the team's detection model through the existing socket.",
        "Multi-factor sign-in for Admin and Doctor accounts and sign-in recovery by email.",
        "A shared store for throttling counters; a public page for approved content.",
        "More example scans and a viewer with zoom for the images.",
    ])
    story += [p("Glossary", H2),
              table([["Term", "Meaning"],
                     ["CT scan", "A set of X-ray pictures that shows slices of the body. Here, a slice of the chest."],
                     ["Adenocarcinoma", "A cancer that starts in gland cells. In the lung it is one of the most common types."],
                     ["Grade", "How different the cancer cells look from normal cells and how fast they tend to grow (1 to 4 on this site)."],
                     ["Stage", "How far the cancer has spread (I to IV)."],
                     ["Suspected tumor area", "The part of the image the analysis marks in red."],
                     ["Session", "The period during which a signed-in browser is recognized by the server."],
                     ["CSRF token", "A secret value the page sends with every change request so other websites cannot act in the user's name."],
                     ["Migration", "A script that changes the database structure in a controlled, repeatable way."]],
                    [3.6 * cm, full - 3.6 * cm])]

    doc.multiBuild(story)
    print("written", OUTPUT)


if __name__ == "__main__":
    build()
