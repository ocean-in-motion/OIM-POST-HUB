#!/bin/bash
# Stops OIM SOCIAL HUB right now (including the background copy from Run at Startup).
# It still starts again the next time you log in. To bring it back now, double-click "Start Social Hub (Mac)".
cd "$(dirname "$0")"; [ -f server.js ] || cd ..  # works from the downloaded zip and from the GitHub "Code" download
PLIST="$HOME/Library/LaunchAgents/com.oim.socialhub.plist"
echo
echo "  Stopping OIM SOCIAL HUB..."
# Background copy: unload it so macOS doesn't immediately restart it.
[ -f "$PLIST" ] && launchctl unload "$PLIST" 2>/dev/null
# Anything else still running the Hub (for example a Start window).
if [ -f data/hub.pid ]; then
  PID="$(cat data/hub.pid)"
  if ps -p "$PID" -o comm= 2>/dev/null | grep -q node; then kill "$PID" 2>/dev/null; fi
fi
for PID in $(lsof -ti tcp:5757 -sTCP:LISTEN 2>/dev/null); do
  if ps -p "$PID" -o command= 2>/dev/null | grep -q "server.js"; then kill "$PID" 2>/dev/null; fi
done
sleep 1
if curl -s -o /dev/null --max-time 1 http://localhost:5757/healthz; then
  echo "  The Hub is still running. Restart your Mac to stop it."
else
  echo "  Stopped. Nothing is running now."
  echo "  To start it again, double-click \"Start Social Hub (Mac)\"."
fi
echo
read -n 1 -s -r -p "  Press any key to close"
