#!/usr/bin/env node
// Converts simple Markdown into the Lexical JSON that Payload's rich text field stores.
// Supports: "::video <id>" / "::image <id>" (CMS uploads), ## / ### headings, paragraphs, "- " and "1. " lists, **bold**, *italic*, [text](url), > quotes.
// Usage: node md2lexical.mjs article.md content.json   (or without the second argument: prints the JSON)
import fs from "node:fs";
import crypto from "node:crypto";
import { base, inline } from "./lexical-inline.mjs";

const file = process.argv[2];
if (!file) {
  console.error("usage: node md2lexical.mjs <file.md> [out.json]");
  process.exit(2);
}
const md = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

const children = [];
let list = null;
const flushList = () => {
  if (list) children.push(list);
  list = null;
};

for (const raw of md.split("\n")) {
  const line = raw.trim();
  if (!line) {
    flushList();
    continue;
  }
  // "::video <id>" / "::image <id>": a video from Videos or a photo from Media, by its CMS id
  const embed = line.match(/^::(video|image)\s+([a-f0-9]{24})$/);
  if (embed) {
    flushList();
    children.push({
      type: "upload",
      version: 3,
      format: "",
      id: crypto.randomBytes(12).toString("hex"),
      fields: null,
      relationTo: embed[1] === "video" ? "videos" : "media",
      value: embed[2],
    });
    continue;
  }
  const heading = line.match(/^(#{2,4})\s+(.*)$/);
  const bullet = line.match(/^[-*+]\s+(.*)$/);
  const numbered = line.match(/^\d+[.)]\s+(.*)$/);
  if (heading) {
    flushList();
    children.push({ ...base, type: "heading", tag: `h${heading[1].length}`, children: inline(heading[2]) });
  } else if (bullet || numbered) {
    const listType = bullet ? "bullet" : "number";
    if (!list || list.listType !== listType) {
      flushList();
      list = { ...base, type: "list", listType, tag: bullet ? "ul" : "ol", start: 1, children: [] };
    }
    list.children.push({ ...base, type: "listitem", value: list.children.length + 1, children: inline((bullet ?? numbered)[1]) });
  } else if (line.startsWith(">")) {
    flushList();
    children.push({ ...base, type: "quote", children: inline(line.replace(/^>\s*/, "")) });
  } else if (/^#\s/.test(line)) {
    // A single "#" is the post title, which Payload stores separately.
    flushList();
  } else {
    flushList();
    children.push({ ...base, type: "paragraph", textFormat: 0, children: inline(line) });
  }
}
flushList();

const json = JSON.stringify({ root: { ...base, type: "root", children } });
if (process.argv[3]) {
  fs.writeFileSync(process.argv[3], json);
  console.log(`Wrote ${process.argv[3]} (${children.length} blocks)`);
} else process.stdout.write(json);
