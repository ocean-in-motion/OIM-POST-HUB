#!/bin/bash
cd "$(dirname "$0")"
node reset-password.js
read -n 1 -s -r -p "Press any key to close"
