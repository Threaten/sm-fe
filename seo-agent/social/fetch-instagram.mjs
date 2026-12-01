#!/usr/bin/env node
// Daily Instagram fetch for the Skill & Mix SEO agent. Runs on the owner's Mac, not the server:
// it uses a browser profile the owner logged into once, so the login never leaves the Mac.
// No AI is involved: it opens the profile, finds posts it hasn't fetched yet, saves each post's
// caption, date, photos (every slide of a carousel), video (reels) and cover image, then copies everything to the server, where the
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

async function save(url, file) {
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) throw new Error(`file too small (${buf.length} bytes)`);
  fs.writeFileSync(path.join(OUT, file), buf);
  return file;
}
const bestImage = (m) => m?.image_versions2?.candidates?.[0]?.url;
const bestVideo = (m) => m?.video_versions?.[0]?.url;

// The profile page loads its posts as JSON (media_type 1 photo, 2 video/reel, 8 carousel, with the
// caption, date and file links). Read those responses instead of the page's HTML, and keep only the
// academy's own posts: the same responses also carry suggested posts and ads from other accounts.
const posts = new Map();
const collect = (o) => {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) return o.forEach(collect);
  if (typeof o.code === "string" && "media_type" in o && o.taken_at) {
    const owner = o.user?.username ?? o.owner?.username;
    if (owner === USER && o.product_type !== "ad" && !posts.has(o.code)) posts.set(o.code, o);
    return;
  }
  for (const k in o) collect(o[k]);
};
page.on("response", async (r) => {
  if (!/\/graphql|\/api\/v1\//.test(r.url())) return;
  try {
    collect(JSON.parse(await r.text()));
  } catch {}
});

try {
  await page.goto(`https://www.instagram.com/${USER}/`, { waitUntil: "domcontentloaded" });
  await wait(4000);
  if (!(await context.cookies("https://www.instagram.com")).some((c) => c.name === "sessionid")) {
    throw new Error("Not logged in to Instagram on this Mac: run  node fetch-instagram.mjs --login");
  }
  for (let i = 0; i < Number(process.env.SCROLLS || 8); i++) {
    if ([...posts.keys()].filter((c) => !known.has(c)).length >= MAX_NEW) break; // enough for today; older ones come on later days
    await page.mouse.wheel(0, 3000);
    await wait(2000);
  }
  if (!posts.size) throw new Error("Instagram showed no posts (layout or login changed?)");
  const fresh = [...posts.values()]
    .filter((p) => !known.has(p.code))
    .sort((a, b) => b.taken_at - a.taken_at)
    .slice(0, MAX_NEW);
  log(`${posts.size} posts read, ${fresh.length} new`);

  for (const p of fresh) {
    const takenAt = new Date(p.taken_at * 1000).toISOString(); // the website article uses exactly this time
    const date = new Date((p.taken_at + 7 * 3600) * 1000).toISOString().slice(0, 10); // Vietnam date
    const type = p.media_type === 2 ? "video" : p.media_type === 8 ? "carousel" : "image";
    const isReel = p.product_type === "clips";
    const item = {
      code: p.code,
      type,
      url: `https://www.instagram.com/${isReel ? "reel" : "p"}/${p.code}/`,
      date,
      takenAt,
      caption: p.caption?.text ?? "",
      video: null,
      image: null,
      images: [],
      videos: [],
      fetchedAt: today,
    };
    const base = `${date}-${p.code}`;
    try {
      if (type === "video") {
        item.video = await save(bestVideo(p), `${base}.mp4`);
        item.image = await save(bestImage(p), `${base}-cover.jpg`);
      } else if (type === "image") {
        item.image = await save(bestImage(p), `${base}.jpg`);
        item.images.push(item.image);
      } else {
        const slides = p.carousel_media ?? [];
        for (const [n, m] of slides.entries()) {
          if (m.media_type === 2 && bestVideo(m)) item.videos.push(await save(bestVideo(m), `${base}-${n + 1}.mp4`));
          else if (bestImage(m)) item.images.push(await save(bestImage(m), `${base}-${n + 1}.jpg`));
        }
        item.image = item.images[0] ?? null;
        item.video = item.videos[0] ?? null;
      }
      manifest.items.push(item);
      known.add(p.code);
      log(`saved ${p.code} (${type}, ${date}, ${item.images.length + item.videos.length + (type === "video" ? 1 : 0)} file(s))`);
    } catch (e) {
      log(`could not save ${p.code}: ${e.message}`);
    }
    await wait(1500 + Math.random() * 2000);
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
