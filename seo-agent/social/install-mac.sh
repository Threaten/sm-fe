#!/usr/bin/env bash
# Sets up the daily Instagram fetch on this Mac (run once, from a normal Terminal):
#   bash install-mac.sh
# It installs the browser it needs, asks you to log in to Instagram once, and schedules
# fetch-instagram.mjs to check every hour and at login; it only works once a day.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
NODE="$(command -v node)" || { echo "node is not installed"; exit 1; }
cd "$HERE"
echo "1/4 Installing Playwright (one time, about 150 MB)..."
npm install --no-fund --no-audit --silent playwright@latest
npx --yes playwright install chromium
echo "2/4 Checking the server connection (no password should be asked)..."
ssh -o BatchMode=yes -o ConnectTimeout=20 ubuntu@139.99.68.72 'mkdir -p /home/ubuntu/.seo-agent/state/social && echo ok' \
  || { echo "Cannot reach the server with your SSH key. If your key has a passphrase: ssh-add --apple-use-keychain ~/.ssh/id_ed25519"; exit 1; }
echo "3/4 A browser window opens: log in to Instagram, then close the window."
"$NODE" fetch-instagram.mjs --login
echo "4/4 Scheduling..."
PLIST="$HOME/Library/LaunchAgents/com.skillandmix.social-fetch.plist"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/.skillmix-social"
cat > "$PLIST" <<PLISTEOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.skillandmix.social-fetch</string>
  <key>ProgramArguments</key>
  <array><string>$NODE</string><string>$HERE/fetch-instagram.mjs</string></array>
  <key>WorkingDirectory</key><string>$HERE</string>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>$(dirname "$NODE"):/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
  <key>RunAtLoad</key><true/>
  <key>StartInterval</key><integer>3600</integer>
  <key>StandardOutPath</key><string>$HOME/.skillmix-social/fetch.log</string>
  <key>StandardErrorPath</key><string>$HOME/.skillmix-social/fetch.log</string>
</dict>
</plist>
PLISTEOF
launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"
echo "Done. It runs once a day while the Mac is on. Log: tail ~/.skillmix-social/fetch.log"
echo "Run now: node $HERE/fetch-instagram.mjs --force     Stop: launchctl unload $PLIST"
