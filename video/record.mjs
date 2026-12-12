// Records the Misstep demo: the live app plus HTML slides, in one Chromium page, as JPEG screencast
// frames with timestamps. Writes build/rec/frames.json and build/rec/scenes.json.
//
//   node video/record.mjs [--base http://localhost:5199/] [--only id1,id2]
//
// Needs: web dev server running (see render.sh), build/durations.json (from narrate.py).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const require = createRequire(path.join(ROOT, "web", "package.json"));
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const BASE = arg("--base", "http://localhost:5199/");
const ONLY = arg("--only", "") ? arg("--only").split(",") : null;
const FRAMES = process.env.FRAMES_DIR || "/var/tmp/misstep-video/frames";
const BUILD = path.join(HERE, "build");
const OUT = path.join(BUILD, "rec");
const VW = Number(process.env.VW || 1280), VH = Number(process.env.VH || 720), DSF = Number(process.env.DSF || 1.5);
const PAD = 0.7; // seconds of silence after the narration
const SLIDE_PORT = 5198;

fs.rmSync(FRAMES, { recursive: true, force: true });
fs.mkdirSync(FRAMES, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const shots = JSON.parse(fs.readFileSync(path.join(HERE, "shots.json"), "utf8"));
const durations = JSON.parse(fs.readFileSync(path.join(BUILD, "durations.json"), "utf8"));
const missing = [];
const log = (...a) => console.log(...a);
const miss = (what) => { missing.push(what); log("MISSING UI:", what); };

// ---- slide data (eval numbers are read at render time, never hard-coded)
let summary = null;
try { summary = JSON.parse(fs.readFileSync(path.join(ROOT, "eval/results/summary.json"), "utf8")); } catch {}
fs.writeFileSync(path.join(BUILD, "slides_data.js"), "window.SUMMARY = " + JSON.stringify(summary) + ";\n");

// ---- tiny static server for slides and their assets
const allowed = ["video/slides", "video/build/slides_data.js", "docs/assets", "eval/results", "web/node_modules/@fontsource"];
const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".woff2": "font/woff2", ".css": "text/css", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
  const f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !allowed.some((a) => rel.startsWith(a)) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(SLIDE_PORT);

const INIT = fs.readFileSync(path.join(HERE, "overlay.js"), "utf8");

const browser = await chromium.launch({ headless: true, args: ["--force-color-profile=srgb", "--font-render-hinting=none"] });
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, reducedMotion: "no-preference" });
await ctx.addInitScript(INIT);
const page = await ctx.newPage();
page.on("pageerror", (e) => log("pageerror:", String(e).slice(0, 200)));

// ---- load the app and wait for the engine BEFORE capturing
log("loading", BASE);
await page.goto(BASE, { waitUntil: "domcontentloaded" });
const check = page.getByTestId("check-button");
try {
  await page.getByTestId("line-input").first().waitFor({ timeout: 60000 });
  await page.waitForFunction(() => /^Check my work/i.test(document.querySelector('[data-testid="check-button"]')?.textContent || ""), null, { timeout: 240000 });
  log("engine ready");
} catch (e) { miss("engine never became ready (button text)"); }
await page.evaluate(() => { window.scrollTo(0, 0); });

// ---- screencast
const cdp = await ctx.newCDPSession(page);
const frames = [];
let n = 0, skew = null;
cdp.on("Page.screencastFrame", (ev) => {
  const recvT = Date.now() / 1000;
  if (skew === null) { skew = recvT - ev.metadata.timestamp; log("frame clock skew (s):", skew.toFixed(3)); }
  const name = `f${String(n++).padStart(6, "0")}.jpg`;
  fs.writeFileSync(path.join(FRAMES, name), Buffer.from(ev.data, "base64"));
  frames.push({ f: name, ts: ev.metadata.timestamp });
  cdp.send("Page.screencastFrameAck", { sessionId: ev.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
await page.waitForTimeout(600);
const nowTs = () => Date.now() / 1000 - (skew ?? 0); // same clock as frame timestamps

// ---- actions
const rnd = (a, b) => a + Math.random() * (b - a);
async function glide(x, y, ms = 750) { await page.evaluate(([x, y, ms]) => window.__mc.moveTo(x, y, ms), [x, y, ms]); }
async function locate(t) {
  if (t.testid) return page.getByTestId(t.testid).first();
  if (t.role) return page.getByRole(t.role, { name: new RegExp(t.name, "i") }).first();
  if (t.text) return page.getByText(t.text, { exact: false }).first();
  throw new Error("bad target " + JSON.stringify(t));
}
async function centerOf(loc, what) {
  try { await loc.waitFor({ state: "visible", timeout: 6000 }); } catch { miss(what); return null; }
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const b = await loc.boundingBox();
  if (!b) { miss(what + " (no box)"); return null; }
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, b };
}
async function click(t, what) {
  const loc = await locate(t);
  const c = await centerOf(loc, what || JSON.stringify(t));
  if (!c) return false;
  await glide(c.x, c.y);
  await page.evaluate(() => window.__mc.ripple());
  await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(250);
  return true;
}
async function typeSlow(text) {
  for (const ch of text) { await page.keyboard.type(ch); await page.waitForTimeout(rnd(60, 90)); }
}
const TOPIC_NAMES = { algebra: "Algebra", derivatives: "Derivatives", integrals: "Integrals", equations: "Equations" };
const problems = JSON.parse(fs.readFileSync(path.join(ROOT, "web/public/data/problems.json"), "utf8"));

async function runAction(a) {
  const [k, v] = Object.entries(a)[0];
  switch (k) {
    case "slide": await showSlide(v.name); break;
    case "pause": await page.waitForTimeout(v.ms); break;
    case "hover": {
      const c = await centerOf(await locate(v), "hover " + JSON.stringify(v));
      if (c) await glide(c.x, c.y);
      break;
    }
    case "click": await click(v); break;
    case "close_dialog": await page.keyboard.press("Escape"); await page.waitForTimeout(400); break;
    case "wait_for": {
      const loc = await locate(v);
      try { await loc.waitFor({ state: "visible", timeout: v.timeout_ms || 10000 }); } catch { miss("wait_for " + JSON.stringify(v)); }
      break;
    }
    case "select_problem": {
      const p = problems.find((x) => x.id === v.id);
      const topic = TOPIC_NAMES[v.topic?.toLowerCase() || p?.topic] || v.topic;
      const chip = page.getByRole("group", { name: /Filter by topic/i }).getByRole("button", { name: new RegExp("^" + topic, "i") });
      const cc = await centerOf(chip.first(), "topic chip " + topic);
      if (cc) { await glide(cc.x, cc.y); await page.evaluate(() => window.__mc.ripple()); await chip.first().click(); await page.waitForTimeout(350); }
      await click({ testid: "problem-" + v.id }, "problem " + v.id);
      await page.waitForTimeout(500);
      break;
    }
    case "type_line": {
      const loc = page.getByTestId("line-input").nth(v.index);
      const c = await centerOf(loc, "line input " + v.index);
      if (!c) break;
      await glide(c.x, c.y);
      await page.evaluate(() => window.__mc.ripple());
      await loc.click();
      if (v.replace) await page.keyboard.press("Control+A");
      await typeSlow(v.text);
      await page.waitForTimeout(500);
      break;
    }
    case "new_line": await page.keyboard.press("Enter"); await page.waitForTimeout(400); break;
    default: miss("unknown action " + k);
  }
}

let slideUp = false;
async function showSlide(name) {
  await page.evaluate(([url]) => window.__mc.slide(url), [`http://localhost:${SLIDE_PORT}/video/slides/${name}.html`]);
  slideUp = true;
  await page.waitForTimeout(450);
}
async function hideSlide() {
  if (!slideUp) return;
  await page.evaluate(() => window.__mc.slide(null));
  slideUp = false;
}

// ---- scenes
const scenes = [];
for (const sc of shots.scenes) {
  if (ONLY && !ONLY.includes(sc.id)) continue;
  if (sc.manim && fs.existsSync(path.join(BUILD, "manim", sc.manim + ".mp4"))) { log("skip (manim clip):", sc.id); continue; }
  const D = durations[sc.id];
  if (D == null) { log("no duration for", sc.id, "run narrate.py first"); process.exit(2); }
  const delay = sc.audio_delay_s ?? 0.4;
  const need = delay + D + PAD;
  const isSlide = sc.kind === "slide";
  if (!isSlide) await hideSlide();
  const start = nowTs();
  log(`scene ${sc.id} start`);
  for (const a of sc.actions) {
    try { await runAction(a); } catch (e) { miss(`scene ${sc.id}: ${JSON.stringify(a)} failed: ${String(e).slice(0, 120)}`); }
  }
  const spent = nowTs() - start;
  if (spent < need) await page.waitForTimeout((need - spent) * 1000);
  const end = nowTs();
  if (spent > need) log(`  note: actions (${spent.toFixed(1)}s) longer than narration (${need.toFixed(1)}s)`);
  scenes.push({ id: sc.id, kind: sc.kind, start, end, audio_start: start + delay });
  if (isSlide && sc.id !== "close") { /* next app scene hides the slide with a crossfade */ }
}
await page.waitForTimeout(500);
await cdp.send("Page.stopScreencast");
fs.writeFileSync(path.join(OUT, "frames.json"), JSON.stringify({ dir: FRAMES, frames, vw: VW, vh: VH, dsf: DSF }));
fs.writeFileSync(path.join(OUT, "scenes.json"), JSON.stringify(scenes, null, 1));
fs.writeFileSync(path.join(OUT, "missing.json"), JSON.stringify(missing, null, 1));
log(`frames: ${frames.length}, scenes: ${scenes.length}, missing UI items: ${missing.length}`);
await browser.close();
server.close();
