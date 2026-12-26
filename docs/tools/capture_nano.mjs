// Captures the pictures used in docs/NANO.md and docs/Nano_Guide.pdf from the running local site.
// Run from the frontend folder with the dev servers up:  node ../docs/tools/capture_nano.mjs
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const frontend = process.cwd();
const { chromium } = await import(pathToFileURL(resolve(frontend, "node_modules/playwright-core/index.mjs")).href);

const SITE = process.env.NANO_SITE ?? "http://localhost:5173";
const OUT = resolve(frontend, "../docs/nano-images");
mkdirSync(OUT, { recursive: true });

const MOODS = ["idle", "happy", "wave", "thinking", "listening", "careful", "puzzled", "sorry", "crying", "joyful"];
const TRICKS = ["spin", "hop", "dance", "peek", "sleepy", "surprised", "love", "dizzy", "wink", "curious"];

const browser = await chromium.launch();

// The pointer-following ring is part of the site but would only get in the way of these pictures.
const hidePointerRing = () => {
  const style = document.createElement("style");
  style.textContent = ".cursor-canvas{display:none!important}";
  document.documentElement.append(style);
};

/** Builds a dark picture board of avatars (real SVG copied from the page) and photographs it. */
async function board(page, file, items, { columns, size, attribute, title }) {
  await page.evaluate(
    ({ items, columns, size, attribute, title }) => {
      document.getElementById("board")?.remove();
      const source = document.querySelector(".roamer .nano");
      const wrap = document.createElement("div");
      wrap.id = "board";
      wrap.style.cssText = `position:fixed;left:0;top:0;z-index:99999;background:#0b1220;padding:28px 32px 20px;direction:ltr;font-family:'IBM Plex Sans',sans-serif;width:${columns * (size + 36) + 64}px`;
      const head = document.createElement("div");
      head.textContent = title;
      head.style.cssText = "color:#35f0e0;font-weight:600;font-size:17px;letter-spacing:.04em;margin-bottom:16px";
      const grid = document.createElement("div");
      grid.style.cssText = `display:grid;grid-template-columns:repeat(${columns},1fr);gap:22px 12px`;
      for (const item of items) {
        const cell = document.createElement("div");
        cell.style.cssText = "text-align:center;color:#c8d6e5;font-size:14px";
        const svg = source.cloneNode(true);
        svg.setAttribute("width", size);
        svg.setAttribute("height", size);
        svg.removeAttribute("data-walk");
        svg.removeAttribute("data-trick");
        svg.dataset.mood = "idle";
        svg.dataset[attribute] = item;
        svg.style.animation = "none";
        cell.append(svg, Object.assign(document.createElement("div"), { textContent: item, style: "margin-top:6px" }));
        grid.append(cell);
      }
      wrap.append(head, grid);
      document.body.append(wrap);
    },
    { items, columns, size, attribute, title },
  );
  await page.waitForTimeout(900);
  await page.locator("#board").screenshot({ path: `${OUT}/${file}` });
  await page.evaluate(() => document.getElementById("board")?.remove());
}

async function openSite(context, { lang = "en", path = "/" } = {}) {
  const page = await context.newPage();
  await page.addInitScript((code) => {
    localStorage.setItem("nb.lang", code);
    sessionStorage.clear();
  }, lang);
  await page.goto(`${SITE}${path}`, { waitUntil: "networkidle" });
  await page.waitForSelector(".roamer .nano");
  await page.addStyleTag({ content: ".cursor-canvas{display:none!important}" });
  return page;
}

async function ask(page, text) {
  const input = page.locator("#chat-input");
  await input.fill(text);
  await page.locator(".chat__form button[type=submit]").click();
}

// ---------- boards and the anatomy picture (desktop, crisp) ----------
const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: "en-US" });
await desktop.addInitScript(hidePointerRing);
let page = await openSite(desktop);

await page.evaluate(
  ({ moods }) => {
    document.getElementById("board")?.remove();
    const source = document.querySelector(".roamer .nano");
    const wrap = document.createElement("div");
    wrap.id = "board";
    wrap.style.cssText = "position:fixed;left:0;top:0;z-index:99999;background:#0b1220;padding:28px 32px 20px;direction:ltr;font-family:'IBM Plex Sans',sans-serif;width:" + (5 * 186 + 64) + "px";
    const head = document.createElement("div");
    head.textContent = "NANO'S EXPRESSIONS";
    head.style.cssText = "color:#35f0e0;font-weight:600;font-size:17px;letter-spacing:.04em;margin-bottom:16px";
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:repeat(5,1fr);gap:22px 12px";
    for (const mood of moods) {
      const cell = document.createElement("div");
      cell.style.cssText = "text-align:center;color:#c8d6e5;font-size:14px";
      const svg = source.cloneNode(true);
      svg.setAttribute("width", 150);
      svg.setAttribute("height", 150);
      svg.removeAttribute("data-walk");
      svg.removeAttribute("data-trick");
      svg.dataset.mood = mood;
      svg.style.animation = "none";
      cell.append(svg, Object.assign(document.createElement("div"), { textContent: mood, style: "margin-top:6px" }));
      grid.append(cell);
    }
    wrap.append(head, grid);
    document.body.append(wrap);
  },
  { moods: MOODS },
);
await page.waitForTimeout(900);
await page.locator("#board").screenshot({ path: `${OUT}/03-expressions.png` });
await page.evaluate(() => document.getElementById("board")?.remove());

await board(page, "04-tricks.png", TRICKS, { columns: 5, size: 130, attribute: "trick", title: "NANO'S TRICKS (it does a new one every few seconds)" });

// Anatomy: one large Nano with labelled parts.
await page.evaluate(() => {
  document.getElementById("board")?.remove();
  const source = document.querySelector(".roamer .nano");
  const wrap = document.createElement("div");
  wrap.id = "board";
  wrap.style.cssText = "position:fixed;left:0;top:0;z-index:99999;background:#0b1220;width:1000px;height:560px;direction:ltr;font-family:'IBM Plex Sans',sans-serif";
  const size = 440;
  const ox = 280;
  const oy = 60;
  const k = size / 64;
  const svg = source.cloneNode(true);
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.removeAttribute("data-walk");
  svg.removeAttribute("data-trick");
  svg.dataset.mood = "idle";
  svg.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;animation:none`;
  wrap.append(svg);
  const parts = [
    { label: "Headband", at: [32, 3.6], side: "l", y: 40 },
    { label: "Ear cups with glowing rings", at: [6.25, 29], side: "l", y: 215 },
    { label: "Black screen face", at: [18, 34], side: "l", y: 335 },
    { label: "Tiny feet", at: [22, 54], side: "l", y: 470 },
    { label: "Eyes: rounded, glowing cyan", at: [40, 25], side: "r", y: 130 },
    { label: "Eyelids (top and bottom) make every expression", at: [46, 21], side: "r", y: 220 },
    { label: "Smile appears when happy", at: [32, 36], side: "r", y: 330 },
    { label: "Body", at: [32, 48], side: "r", y: 430 },
  ];
  const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  lines.setAttribute("width", 1000);
  lines.setAttribute("height", 560);
  lines.style.cssText = "position:absolute;left:0;top:0";
  for (const part of parts) {
    const px = ox + part.at[0] * k;
    const py = oy + part.at[1] * k;
    const tx = part.side === "l" ? 250 : 750;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    line.setAttribute("points", `${tx},${part.y} ${part.side === "l" ? tx + 24 : tx - 24},${part.y} ${px},${py}`);
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", "#35f0e0");
    line.setAttribute("stroke-opacity", "0.65");
    line.setAttribute("stroke-width", "1.5");
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("cx", px);
    dot.setAttribute("cy", py);
    dot.setAttribute("r", 4);
    dot.setAttribute("fill", "#35f0e0");
    lines.append(line, dot);
    const text = document.createElement("div");
    text.textContent = part.label;
    text.style.cssText = `position:absolute;top:${part.y - 12}px;${part.side === "l" ? "right:" + (1000 - tx + 8) + "px;text-align:right" : "left:" + (tx + 8) + "px"};width:230px;color:#e3edf7;font-size:15px;line-height:1.3`;
    wrap.append(text);
  }
  wrap.prepend(lines);
  document.body.append(wrap);
});
await page.waitForTimeout(600);
await page.locator("#board").screenshot({ path: `${OUT}/02-anatomy.png` });
await page.evaluate(() => document.getElementById("board")?.remove());

// Hero: Nano large and calm, then a walking pose.
await page.evaluate(() => {
  const source = document.querySelector(".roamer .nano");
  const wrap = document.createElement("div");
  wrap.id = "board";
  wrap.style.cssText = "position:fixed;left:0;top:0;z-index:99999;background:radial-gradient(circle at 50% 38%,#17304a,#0b1220 70%);width:900px;height:520px;display:flex;align-items:center;justify-content:center;gap:90px;direction:ltr";
  for (const [mood, walk] of [["idle", null], ["happy", null], ["idle", "1"]]) {
    const svg = source.cloneNode(true);
    svg.setAttribute("width", 230);
    svg.setAttribute("height", 230);
    svg.removeAttribute("data-trick");
    svg.removeAttribute("data-walk");
    svg.dataset.mood = mood;
    if (walk) svg.dataset.walk = walk;
    svg.style.animation = "none";
    wrap.append(svg);
  }
  document.body.append(wrap);
});
await page.waitForTimeout(600);
await page.locator("#board").screenshot({ path: `${OUT}/01-meet-nano.png` });
await page.evaluate(() => document.getElementById("board")?.remove());
await page.close();

// ---------- the site: roaming, hint, chat (English desktop) ----------
page = await openSite(desktop);
await page.waitForTimeout(3500);
await page.screenshot({ path: `${OUT}/05-roaming-on-page.png` });

await page.locator(".roamer .chat-fab").evaluate((button) => button.click());
await page.waitForSelector(".chat");
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/06-chat-opened.png` });
await page.locator(".chat").screenshot({ path: `${OUT}/07-chat-window-closeup.png` });

await ask(page, "What can I do on this site?");
await page.waitForSelector(".chat__bubble--bot >> nth=1", { timeout: 60000 });
await page.waitForTimeout(400);
await page.locator(".chat").screenshot({ path: `${OUT}/08-chat-typing-answer.png` });
await page.waitForSelector('.chat__status[data-status="idle"]', { timeout: 120000 });
await page.waitForTimeout(500);
await page.locator(".chat").screenshot({ path: `${OUT}/09-chat-answer-and-chips.png` });

await ask(page, "What treatment should I take for a cough?");
await page.waitForSelector('.chat__status[data-status="idle"]', { timeout: 120000, state: "attached" });
await page.waitForTimeout(1500);
await page.locator(".chat").screenshot({ path: `${OUT}/10-chat-medical-careful.png` });
await page.close();

// ---------- listening (the microphone), with a stand-in recognizer so it holds still ----------
page = await desktop.newPage();
await page.addInitScript(() => {
  localStorage.setItem("nb.lang", "en");
  sessionStorage.clear();
  class Hold {
    start() {}
    stop() {}
  }
  Object.defineProperty(window, "SpeechRecognition", { value: Hold, configurable: true });
  Object.defineProperty(window, "webkitSpeechRecognition", { value: Hold, configurable: true });
});
await page.goto(SITE, { waitUntil: "networkidle" });
await page.addStyleTag({ content: ".cursor-canvas{display:none!important}" });
await page.locator(".roamer .chat-fab").evaluate((button) => button.click());
await page.getByRole("button", { name: "Speak your question" }).click();
await page.waitForTimeout(700);
await page.locator(".chat").screenshot({ path: `${OUT}/11-chat-listening.png` });
await page.close();

// ---------- Arabic desktop ----------
page = await openSite(desktop, { lang: "ar" });
await page.locator(".roamer .chat-fab").evaluate((button) => button.click());
await page.waitForSelector(".chat");
await ask(page, "ماذا أستطيع أن أفعل في الموقع؟");
await page.waitForSelector(".chat__bubble--bot >> nth=1", { timeout: 60000 });
await page.waitForSelector('.chat__status[data-status="idle"]', { timeout: 120000 });
await page.waitForTimeout(500);
await page.locator(".chat").screenshot({ path: `${OUT}/12-chat-arabic.png` });
await page.close();

// ---------- phone: the web page and the installed web app ----------
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  locale: "en-US",
  userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
});
await phone.addInitScript(hidePointerRing);
page = await openSite(phone);
await page.waitForTimeout(4000);
await page.screenshot({ path: `${OUT}/13-phone-roaming.png` });
await page.locator(".roamer .chat-fab").evaluate((button) => button.click());
await page.waitForSelector(".chat");
await ask(page, "How do I install the app?");
await page.waitForTimeout(1500);
await page.waitForSelector('.chat__status[data-status="idle"]', { timeout: 120000 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/14-phone-chat.png` });
await page.close();

page = await openSite(phone, { lang: "ar" });
await page.addStyleTag({ content: ":root{--safe-top:32px;--safe-bottom:24px}" });
await page.waitForTimeout(3500);
await page.locator(".roamer .chat-fab").evaluate((button) => button.click());
await page.waitForSelector(".chat");
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/15-phone-webapp-arabic.png` });
await page.close();

// ---------- the gentle hint after the person lingers ----------
page = await openSite(desktop);
await page.waitForSelector(".chat-nudge", { timeout: 45000 });
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/16-hint-bubble.png` });
await page.close();

// ---------- the pin in the chat header, and Nano kept in its corner ----------
page = await desktop.newPage();
await page.addInitScript(() => {
  localStorage.setItem("nb.lang", "en");
  localStorage.setItem("nb.nano.parked", "on");
  sessionStorage.clear();
});
await page.goto(SITE, { waitUntil: "networkidle" });
await page.addStyleTag({ content: ".cursor-canvas{display:none!important}" });
await page.waitForSelector(".roamer .nano");
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/17-parked-in-corner.png` });
await page.locator(".roamer .chat-fab").evaluate((button) => button.click());
await page.waitForSelector(".chat");
await page.waitForTimeout(500);
await page.locator(".chat__head").screenshot({ path: `${OUT}/18-pin-in-chat-header.png` });
await page.close();

// ---------- Nano's feelings about a scan (needs a local demo account in NANO_USER and NANO_PASSWORD) ----------
const user = process.env.NANO_USER;
const secret = process.env.NANO_PASSWORD;
if (user && secret) {
  async function scanPage(healthy) {
    const scan = await desktop.newPage();
    await scan.addInitScript(() => {
      localStorage.setItem("nb.lang", "en");
      sessionStorage.clear();
    });
    if (healthy) {
      // The same sample described as a scan with healthy lungs only, so the "no tumor" path can be photographed.
      await scan.route("**/samples/lung-adenocarcinoma-ct.json", async (route) => {
        const response = await route.fetch();
        const sample = await response.json();
        sample.cancer_type = null;
        sample.grade = null;
        sample.stage = null;
        sample.regions = sample.regions.filter((region) => region.kind !== "tumor");
        await route.fulfill({ response, json: sample });
      });
    }
    await scan.context().request.post(`${SITE}/api/auth/login`, { data: { email: user, password: secret } });
    await scan.goto(`${SITE}/simulation`, { waitUntil: "networkidle" });
    await scan.addStyleTag({ content: ".cursor-canvas{display:none!important}" });
    await scan.locator(".controls .btn--primary").click();
    await scan.waitForSelector(".nano-says", { timeout: 120000 });
    await scan.waitForTimeout(1200);
    return scan;
  }
  let scan = await scanPage(false);
  await scan.screenshot({ path: `${OUT}/19-sad-after-scan-with-tumor.png` });
  await scan.close();
  scan = await scanPage(true);
  await scan.screenshot({ path: `${OUT}/20-happy-after-scan-without-tumor.png` });
  await scan.close();
}

await browser.close();
console.log("pictures saved in", OUT);
