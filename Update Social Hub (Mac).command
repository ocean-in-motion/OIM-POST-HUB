#!/bin/bash
# Downloads the newest OIM SOCIAL HUB from GitHub and installs it here. Your PIN, keys, accounts and history (the data folder) are kept.
cd "$(dirname "$0")"
xattr -dr com.apple.quarantine . 2>/dev/null
HUB="$(pwd)"; TMP="$(mktemp -d)"
echo; echo "  Downloading the latest OIM SOCIAL HUB…"
if ! curl -fsSL -o "$TMP/hub.zip" https://github.com/ocean-in-motion/OIM-POST-HUB/archive/refs/heads/main.zip; then
  echo "  Couldn't download the update. Check your internet connection."; read -n 1 -s -r; exit 1
fi
unzip -q "$TMP/hub.zip" -d "$TMP" && SRC="$(find "$TMP" -maxdepth 1 -type d -name 'OIM-POST-HUB-*' | head -1)"
rsync -a --exclude data --exclude hub.log "$SRC"/ "$HUB"/
rm -f "$HUB"/*.bat  # this is a Mac, so drop the Windows-only files the download brings along
chmod +x "$HUB"/*.command; xattr -dr com.apple.quarantine "$HUB" 2>/dev/null
rm -rf "$TMP"
PLIST="$HOME/Library/LaunchAgents/com.oim.socialhub.plist"
if [ -f "$PLIST" ]; then launchctl unload "$PLIST" 2>/dev/null; launchctl load -w "$PLIST"; echo "  Restarted the Hub."; fi
echo "  ✓ Updated! Your PIN, accounts and history were kept."
echo "  If the Hub was open in a Terminal window, close that window and start it again."
echo; read -n 1 -s -r -p "  Press any key to close"
