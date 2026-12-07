# Daily Instagram fetch (runs on the owner's Mac) -- retired 2026-12-08: the server now reads posts through the Graph API (tools/meta-fetch.mjs)

Fetches new posts from instagram.com/skillandmix.academy once a day: caption, date, reel video and
cover photo. No AI, no tokens. It copies them to the server (`~/.seo-agent/state/social/`), where the
SEO agent turns educational posts into articles with the video and photos in them.

Why the Mac and not the server: it needs an Instagram login, and that login should stay on your own
machine (home IP, not a server Instagram would flag).

Set up once, in Terminal on the Mac:

    cd <sm-fe>/seo-agent/social && bash install-mac.sh

It checks every hour and when you log in, but only fetches once a day. If the Mac is off for a day or
a week, the next time it's on it catches up on every post since.

| What | Command |
| --- | --- |
| Log | `tail ~/.skillmix-social/fetch.log` |
| Run now | `node fetch-instagram.mjs --force` |
| Log in again (if Instagram logged you out) | `node fetch-instagram.mjs --login` |
| Stop | `launchctl unload ~/Library/LaunchAgents/com.skillandmix.social-fetch.plist` |

`known-codes.txt` lists the 51 reels already on the website (imported 2026-12-01); they are skipped.
