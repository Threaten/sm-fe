#!/usr/bin/env node
// Adds ONE internal link to an existing news post: turns the first plain mention of the anchor text into a link.
// Never rewrites other text, never links inside headings or existing links, skips posts that already link to the url.
// Usage: node addlink.mjs <news-slug> "<anchor text exactly as written in the post>" <url-path> <out.json>
//   The anchor may list alternatives separated by "|" (e.g. "học bartender|khóa học bartender|học pha chế"); the first found is linked.
//   then: payload.sh PATCH /api/news/<id> <out.json>   (the id is printed). Counts as one of the 6 link posts per run.
import fs from "node:fs";
import { base, text } from "./lexical-inline.mjs";
import { conf } from "./siteconf.mjs";

const API = (process.env.PAYLOAD_URL || conf.DEFAULT_PAYLOAD_URL).replace(/\/$/, "");
const [slug, anchor, url, out] = process.argv.slice(2);
if (!slug || !anchor || !url || !out) {
  console.error('usage: node addlink.mjs <news-slug> "<anchor text>" <url-path> <out.json>');
  process.exit(2);
}

const r = await fetch(`${API}/api/news?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0&draft=false`);
const doc = (await r.json()).docs?.[0];
if (!doc?.content?.root) {
  console.error(`No news post with rich-text content for slug ${slug}.`);
  process.exit(1);
}

// several alternative anchors may be given separated by "|"; the first one found in the post is used
const alts = anchor.split("|").map((x) => x.trim()).filter(Boolean);
const content = structuredClone(doc.content);
let already = false;
let done = false;
let used = "";
const samples = [];
const hints = [];
const visit = (n) => {
  if (!n || !Array.isArray(n.children)) return;
  if (n.type === "link" && n.fields?.url === url) already = true;
  if (n.type === "link" || n.type === "heading") return;
  const kids = [];
  for (const c of n.children) {
    if (n.type === "paragraph" && c?.type === "text" && c.text.length > 20 && samples.length < 12) samples.push(c.text.slice(0, 90));
    if (n.type === "paragraph" && c?.type === "text") {
      // phrases around any word of the anchor, so the agent can copy an exact existing phrase
      for (const w of anchor.toLowerCase().split(/[\s|]+/).filter((x) => x.length > 3)) {
        const j = c.text.toLowerCase().indexOf(w);
        if (j >= 0 && hints.length < 8) hints.push(c.text.slice(Math.max(0, j - 25), j + w.length + 35));
      }
    }
    const alt = !done && n.type === "paragraph" && c?.type === "text" ? alts.find((a) => c.text.toLowerCase().includes(a.toLowerCase())) : undefined;
    if (alt) {
      const i = c.text.toLowerCase().indexOf(alt.toLowerCase());
      const f = c.format ?? 0;
      if (i > 0) kids.push(text(c.text.slice(0, i), f));
      // keep the post's own capitalisation of the phrase
      kids.push({ ...base, type: "link", version: 3, fields: { linkType: "custom", url, newTab: false }, children: [text(c.text.slice(i, i + alt.length), f)] });
      const rest = c.text.slice(i + alt.length);
      if (rest) kids.push(text(rest, f));
      done = true;
      used = c.text.slice(i, i + alt.length);
    } else {
      visit(c);
      kids.push(c);
    }
  }
  n.children = kids;
};
visit(content.root);

if (already) {
  console.log(`${slug} already links to ${url}; nothing to do.`);
  process.exit(0);
}
if (!done) {
  console.log(`Anchor text "${anchor}" not found as plain paragraph text in ${slug}; pick a phrase that is in the post.`);
  console.log("Plain paragraph text found in this post (start of each text run; the anchor must sit inside one of these runs, not span bold/link boundaries or lists):");
  for (const s of samples) console.log("  - " + s);
  if (hints.length) {
    console.log("Exact snippets near words of your anchor (copy a phrase from these as the anchor):");
    for (const h of hints) console.log("  ~ " + h);
  }
  process.exit(1);
}
fs.writeFileSync(out, JSON.stringify({ content }));
console.log(`id ${doc.id}: linked "${used}" -> ${url}; wrote ${out}. Next: payload.sh PATCH /api/news/${doc.id} ${out}`);
