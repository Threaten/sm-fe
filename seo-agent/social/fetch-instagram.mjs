#!/usr/bin/env node
// Daily Instagram fetch for the Skill & Mix SEO agent. Runs on the owner's Mac, not the server:
// it uses a browser profile the owner logged into once, so the login never leaves the Mac.
// No AI is involved: it opens the profile, finds posts it hasn't fetched yet, saves each post's
// caption, date, video (reels) and cover image, then copies everything to the server, where the
// agent turns them into articles.
//
//   node fetch-instagram.mjs --login    first time: log in to Instagram in the window, then close it
//   node fetch-instagram.mjs            fetch new posts and copy them to the server
//   node fetch-instagram.mjs --no-sync  fetch only        --force  run even if it already ran today
//
// Settings (environment): IG_USER (skillandmix.academy), MAX_NEW (10 per run),
// SOCIAL_HOME (~/.skillmix-social), REMOTE (ubuntu@139.99.68.72:/home/ubuntu/.seo-agent/state/social/)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.SOCIAL_HOME || path.join(os.homedir(), ".skillmix-social");
const PROFILE = path.join(ROOT, "browser");
const OUT = path.join(ROOT, "media");
const MANIFEST = path.join(OUT, "posts.json");
const STAMP = path.join(ROOT, "last-run");
const USER = process.env.IG_USER || "skillandmix.academy";
const MAX_NEW = Number(process.env.MAX_NEW || 10);
const REMOTE = process.env.REMOTE || "ubuntu@139.99.68.72:/home/ubuntu/.seo-agent/state/social/";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const args = new Set(process.argv.slice(2));
const today = new Date().toISOString().slice(0, 10);
const log = (msg) => console.log(`${new Date().toISOString().slice(0, 19)} ${msg}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

fs.mkdirSync(OUT, { recursive: true });

// Hourly and at login (see install-mac.sh): only the first run of the day does the work, so a
// day the Mac was off is simply caught up the next time it is on.
if (!args.has("--login") && !args.has("--force") && fs.existsSync(STAMP) && fs.readFileSync(STAMP, "utf8").trim() === today) {
  process.exit(0);
}

const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : { items: [] };
const known = new Set([
  ...manifest.items.map((i) => i.code),
  ...fs.readFileSync(path.join(HERE, "known-codes.txt"), "utf8").split(/\s+/).filter(Boolean),
]);

// Same Chromium build for the login window and the hidden daily run: the separate headless build
// encrypts cookies differently on macOS, can't read the saved login and throws it away.
const context = await chromium.launchPersistentContext(PROFILE, {
  channel: "chromium",
  headless: !args.has("--login"),
  userAgent: UA,
  viewport: { width: 1280, height: 900 },
  locale: "vi-VN",
});
const page = context.pages()[0] ?? (await context.newPage());

if (args.has("--login")) {
  await page.goto("https://www.instagram.com/accounts/login/");
  log("Log in to Instagram in the window that opened. It closes by itself once you're logged in.");
  const loggedIn = async () => (await context.cookies("https://www.instagram.com")).some((c) => c.name === "sessionid");
  let closed = false;
  context.on("close", () => (closed = true));
  while (!closed && !(await loggedIn().catch(() => false))) await wait(2000);
  if (closed) {
    log("The window was closed before Instagram finished logging in. Run  node fetch-instagram.mjs --login  again.");
    process.exit(1);
  }
  await wait(3000); // let Instagram finish saving the session
  await context.close().catch(() => {});
  log("Logged in. The login is saved on this Mac.");
  process.exit(0);
}

const unescape = (s) => {
  try {
    return JSON.parse(`"${s}"`);
  } catch {
    return s;
  }
};
const nearest = (html, re, at) => {
  let best = null;
  let dist = Infinity;
  for (const m of html.matchAll(re)) {
    const d = Math.abs(m.index - at);
    if (d < dist) [best, dist] = [m[1], d];
  }
  return best;
};
async function save(url, file) {
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  fs.writeFileSync(path.join(OUT, file), Buffer.from(await res.arrayBuffer()));
  return file;
}

try {
  await page.goto(`https://www.instagram.com/${USER}/`, { waitUntil: "domcontentloaded" });
  await wait(3000);
  if (!(await context.cookies("https://www.instagram.com")).some((c) => c.name === "sessionid")) {
    throw new Error("Not logged in to Instagram on this Mac: run  node fetch-instagram.mjs --login");
  }

  // Posts and reels on the profile grid, newest first
  const found = new Map();
  for (let i = 0; i < 6; i++) {
    for (const href of await page.$$eval('a[href*="/p/"], a[href*="/reel/"]', (as) => as.map((a) => a.getAttribute("href")))) {
      const m = href?.match(/\/(p|reel)\/([A-Za-z0-9_-]+)/);
      if (m && !found.has(m[2])) found.set(m[2], m[1] === "reel" ? "reel" : "post");
    }
    if ([...found.keys()].filter((c) => known.has(c)).length >= 6) break; // reached posts fetched before
    await page.mouse.wheel(0, 3000);
    await wait(1800);
  }
  const fresh = [...found].filter(([code]) => !known.has(code)).slice(0, MAX_NEW);
  log(`${found.size} posts on the profile, ${fresh.length} new`);

  for (const [code, kind] of fresh) {
    const url = `https://www.instagram.com/${kind === "reel" ? "reel" : "p"}/${code}/`;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await wait(2500);
    const html = await page.content();
    const vi = html.indexOf('"video_versions"');
    const anchor = vi > 0 ? vi : Math.max(0, html.indexOf(`"code":"${code}"`));
    const videoUrl = vi > 0 ? unescape((html.slice(vi, vi + 3000).match(/"url":"([^"]+)"/) || [])[1] || "") : "";
    const cover = await page.$eval('meta[property="og:image"]', (m) => m.content).catch(() => "");
    const taken = nearest(html, /"taken_at":(\d+)/g, anchor);
    const date = taken ? new Date(Number(taken) * 1000).toISOString().slice(0, 10) : today;
    const jsonCaption = nearest(html, /"caption":\{[^{}]*?"text":"((?:\\.|[^"\\])*)"/g, anchor);
    const ogTitle = await page.$eval('meta[property="og:title"]', (m) => m.content).catch(() => "");
    const ogCaption = ogTitle.replace(/^.*?on Instagram: "?/, "").replace(/"$/, "");
    const caption = jsonCaption && unescape(jsonCaption).length >= ogCaption.length ? unescape(jsonCaption) : ogCaption;

    const item = { code, type: videoUrl ? "video" : "image", url, date, caption, video: null, image: null, fetchedAt: today };
    try {
      if (videoUrl) item.video = await save(videoUrl, `${date}-${code}.mp4`);
      if (cover) item.image = await save(cover, `${date}-${code}-cover.jpg`);
      manifest.items.push(item);
      known.add(code);
      log(`saved ${code} (${item.type}, ${date})`);
    } catch (e) {
      log(`could not save ${code}: ${e.message}`);
    }
    await wait(3000 + Math.random() * 3000);
  }

  manifest.items.sort((a, b) => (a.date < b.date ? 1 : -1));
  manifest.updatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
} catch (e) {
  log(`stopped: ${e.message}`);
  await context.close();
  process.exit(1);
}
await context.close();

if (!args.has("--no-sync")) {
  const r = spawnSync("rsync", ["-a", "-e", "ssh -o BatchMode=yes -o ConnectTimeout=20", `${OUT}/`, REMOTE], { stdio: "inherit" });
  if (r.status !== 0) {
    log("copy to the server failed; it will be tried again next hour");
    process.exit(1);
  }
  log(`copied to ${REMOTE}`);
}
fs.writeFileSync(STAMP, today);
