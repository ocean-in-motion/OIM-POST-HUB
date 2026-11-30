#!/bin/bash
# Turns on (or off) starting OIM SOCIAL HUB automatically when you log in to your Mac.
cd "$(dirname "$0")"
xattr -dr com.apple.quarantine . 2>/dev/null
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
HUB="$(pwd)"
PLIST="$HOME/Library/LaunchAgents/com.oim.socialhub.plist"
NODE="$(command -v node)"
echo
if [ -f "$PLIST" ]; then
  launchctl unload "$PLIST" 2>/dev/null; rm -f "$PLIST"
  echo "  OIM SOCIAL HUB will NO LONGER start automatically. Run this again to turn it back on."
else
  if [ -z "$NODE" ]; then echo "  Install Node.js from https://nodejs.org first."; read -n 1 -s -r; exit 1; fi
  case "$HUB" in
    "$HOME/Desktop"*|"$HOME/Documents"*|"$HOME/Downloads"*)
      echo "  Tip: macOS blocks background apps from the Desktop, Documents and Downloads folders."
      echo "  Move the Hub folder into your home folder (Finder → Go → Home), then run this again."
      read -n 1 -s -r -p "  Press any key to close"; exit 1;;
  esac
  mkdir -p "$HOME/Library/LaunchAgents"
  cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.oim.socialhub</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$HUB/server.js</string></array>
  <key>WorkingDirectory</key><string>$HUB</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$HUB/hub.log</string>
  <key>StandardErrorPath</key><string>$HUB/hub.log</string>
</dict></plist>
PL
  launchctl load -w "$PLIST"
  echo "  Done! OIM SOCIAL HUB now runs quietly in the background whenever you're logged in."
  echo "  Just open http://localhost:5757 (bookmark it). Run this file again to turn it off."
  sleep 2; open http://localhost:5757
fi
echo
read -n 1 -s -r -p "  Press any key to close"
