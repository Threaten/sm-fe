// Builds the POST bodies for the 2026-12-01 articles (from the academy's Instagram posts).
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const meta = JSON.parse(fs.readFileSync(new URL("./articles.json", import.meta.url)));
for (const a of meta) {
  const lex = JSON.parse(execFileSync("node", ["../../tools/md2lexical.mjs", a.md]).toString());
  const body = { title: a.title, slug: a.slug, publishedAt: a.publishedAt, accent: a.accent, excerpt: a.excerpt, image: a.image,
    content: lex, seo: { title: a.seoTitle, description: a.seoDescription, noIndex: false }, _status: "published" };
  fs.writeFileSync(`news-${a.slug}.json`, JSON.stringify(body));
  const words = fs.readFileSync(a.md, "utf8").replace(/::\w+ \S+/g, "").split(/\s+/).filter(Boolean).length;
  console.log(a.slug, words, "words");
}
