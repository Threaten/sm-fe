#!/usr/bin/env bash
# Publishes the remaining 2026-12-01 Instagram posts (greetings, intakes, offers) with the SEO agent's CMS key. Skips a slug that already exists.
# Run on the server after git pull:  bash seo-agent/content/2026-12-01-ig-rest/apply.sh
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
P="$HERE/../../tools/payload.sh"
for f in "$HERE"/news-*.json; do
  slug=$(basename "$f" .json); slug=${slug#news-}
  if "$P" GET "/api/news?where[slug][equals]=$slug&depth=0&limit=1" | grep -q '"totalDocs":0'; then
    if out=$("$P" POST /api/news "$f" 2>&1); then echo "created $slug $(echo "$out" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).doc.id))')"; else echo "FAILED $slug: ${out:0:400}"; fi
  else echo "exists  $slug"; fi
done
