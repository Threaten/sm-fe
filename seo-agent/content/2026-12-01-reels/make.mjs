// Turns meta.json (one entry per reel) into articles.json for build.mjs: cover id from covers.tsv, date = the reel's Instagram time.
import fs from "node:fs";
const covers = Object.fromEntries(fs.readFileSync("covers.tsv", "utf8").trim().split("\n").map((l) => l.split("\t")));
const ig = JSON.parse(fs.readFileSync("ig-reels.json", "utf8"));
const meta = JSON.parse(fs.readFileSync("meta.json", "utf8"));
const out = meta.map((m) => ({ ...m, image: covers[m.code], publishedAt: ig[m.code].takenAt, accent: "red" }));
for (const a of out) if (!a.image || !a.publishedAt || !fs.existsSync(a.md)) throw new Error(`incomplete: ${a.code}`);
fs.writeFileSync("articles.json", JSON.stringify(out, null, 1));
console.log(out.length, "articles");
