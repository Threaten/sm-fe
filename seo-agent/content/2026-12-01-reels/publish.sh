#!/usr/bin/env bash
# Server side: publish what is built here, make news accents alternate again, mark the reels used.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
P="$HERE/../../tools/payload.sh"
bash "$HERE/apply.sh" | grep -v "^exists"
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
node -e 'for(const a of require(process.argv[1]))console.log(a.code,a.slug)' "$HERE/articles.json" | while read -r code slug; do node "$HERE/../../tools/social.mjs" mark "$code" "article /news/$slug" >/dev/null; done
rm -rf "$W"
