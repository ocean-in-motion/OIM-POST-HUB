#!/bin/bash
cd "$(dirname "$0")"; [ -f server.js ] || cd ..  # works from the downloaded zip and from the GitHub "Code" download
node reset-password.js
read -n 1 -s -r -p "Press any key to close"
