#!/usr/bin/env bash
# Server side (2026-12-02 keyword work): publish the two keyword articles, then update titles/descriptions and the home page.
# Order matters: the home page links to the new articles, so they go first.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
P="$HERE/../../tools/payload.sh"
bash "$HERE/apply.sh"
declare -A COURSE_ID
while read -r slug id; do COURSE_ID[$slug]=$id; done < <("$P" GET "/api/courses?depth=0&limit=50&select[slug]=true" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>JSON.parse(s).docs.forEach(c=>console.log(c.slug,c.id)))')
for f in "$HERE"/course-*.json; do slug=$(basename "$f" .json); slug=${slug#course-}
  "$P" PATCH "/api/courses/${COURSE_ID[$slug]}" "$f" >/dev/null && echo "course $slug updated" || echo "FAILED course $slug"; done
for f in "$HERE"/global-*.json; do g=$(basename "$f" .json); g=${g#global-}
  "$P" POST "/api/globals/$g" "$f" >/dev/null && echo "global $g updated" || echo "FAILED global $g"; done
W=$(mktemp -d)
"$P" GET "/api/news?limit=300&depth=0&sort=-publishedAt&select[accent]=true&select[slug]=true" > "$W/all.json"
node -e '
const d=JSON.parse(require("fs").readFileSync(process.argv[1])).docs;
const want=s=>d.map((_,i)=>(i%2===0)===(s==="red")?"red":"black");
const cost=s=>want(s).filter((c,i)=>c!==d[i].accent).length;
const w=want(cost("red")<=cost("black")?"red":"black");
d.forEach((x,i)=>{if(x.accent!==w[i])console.log(x.id,w[i])})' "$W/all.json" > "$W/fix.txt"
n=0; while read -r id want; do echo "{\"accent\":\"$want\"}" > "$W/a.json"; "$P" PATCH "/api/news/$id" "$W/a.json" >/dev/null && n=$((n+1)); done < "$W/fix.txt"
"$P" GET "/api/news?limit=300&depth=0&sort=-publishedAt&select[accent]=true" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s).docs;console.log("posts:",d.length,"accent fixes:",process.argv[1],"breaks:",d.filter((x,i)=>i&&x.accent===d[i-1].accent).length)})' "$n"
rm -rf "$W"
