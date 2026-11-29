#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Download the LTS version from https://nodejs.org then run this again."
  read -n 1 -s -r -p "Press any key to close"
  exit 1
fi
(sleep 1 && open http://localhost:5757) &
node server.js
