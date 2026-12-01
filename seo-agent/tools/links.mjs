#!/usr/bin/env node
// Internal links toward each target page (from state/keywords.txt "keyword | /target").
// Usage: node links.mjs            per target: how many pages link to it, and pages that mention its words but don't link
//        node links.mjs /path      the same for one target page only
// Reads every URL in the live sitemap (main content only: menus and footers don't count).
import { SITE_URL, core, fold, keywordTargets } from "./siteconf.mjs";

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, " ");
const text = (html) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
const norm = (href) => {
  try {
    const u = new URL(href, SITE_URL);
    if (u.origin !== new URL(SITE_URL).origin) return null;
    return u.pathname.replace(/\/$/, "") || "/";
  } catch {
    return null;
  }
};

const only = process.argv[2] ? norm(process.argv[2]) : null;
const xml = await (await fetch(`${SITE_URL}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const pages = [];
for (let i = 0; i < urls.length; i += 6) {
  pages.push(
    ...(await Promise.all(
      urls.slice(i, i + 6).map(async (url) => {
        try {
          const html = await (await fetch(url, { headers: { "user-agent": "SEOAgent/1.0" } })).text();
          const clean = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
          const main = (clean.match(/<main[\s\S]*?<\/main>/) ?? [clean])[0];
          const links = new Set([...main.matchAll(/href="([^"#]+)"/g)].map((m) => norm(m[1])).filter(Boolean));
          return { path: norm(url), body: fold(text(main)), links };
        } catch {
          return null;
        }
      }),
    )),
  );
}
const ok = pages.filter(Boolean);
// Listing pages are generated from the CMS (cards of posts, staff, photos): not places to add a link by hand.
const LISTINGS = new Set(["/news", "/staffs", "/gallery"]);

// target → its keywords' cores (place names removed: a page about "học pha chế" helps "học pha chế tphcm")
const targets = new Map();
for (const { keyword, target } of keywordTargets()) {
  if (!target) continue;
  const set = targets.get(target) ?? new Set();
  set.add(core(keyword));
  targets.set(target, set);
}

const inbound = new Map(ok.map((p) => [p.path, 0]));
for (const p of ok) for (const l of p.links) if (l !== p.path && inbound.has(l)) inbound.set(l, inbound.get(l) + 1);

console.log(`${ok.length} pages read from ${SITE_URL}/sitemap.xml. Links counted inside <main> only.\n`);
for (const [target, cores] of targets) {
  if (only && target !== only) continue;
  const phrases = [...cores].filter((c) => c.split(" ").length >= 2).sort((a, b) => b.length - a.length);
  const missing = ok
    .filter((p) => p.path !== target && !LISTINGS.has(p.path) && !p.links.has(target))
    .map((p) => ({ p, hits: phrases.filter((c) => p.body.includes(c)) }))
    .filter((x) => x.hits.length)
    .sort((a, b) => b.hits.length - a.hits.length);
  console.log(`${target}  inbound links: ${inbound.get(target) ?? "NOT IN SITEMAP"}  keywords: ${phrases.join("; ")}`);
  if (!missing.length) console.log("  every page that mentions these words already links here");
  for (const { p, hits } of missing.slice(0, only ? 40 : 8)) console.log(`  add a link from ${p.path}  (mentions: ${hits.slice(0, 3).join("; ")})`);
  if (missing.length > 8 && !only) console.log(`  ... ${missing.length - 8} more (node links.mjs ${target})`);
  console.log("");
}

if (!only) {
  const orphans = [...inbound.entries()].filter(([path, n]) => n === 0 && path !== "/");
  console.log(`Pages no other page links to from its content (${orphans.length}): link each from a related article or course page.`);
  for (const [path] of orphans.slice(0, 30)) console.log(`  ${path}`);
  if (orphans.length > 30) console.log(`  ... ${orphans.length - 30} more`);
}
