#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null; then echo "Node.js is not installed. Download it from https://nodejs.org (LTS), then run this again."; read -r -p "Press Enter to close"; exit 1; fi
echo "Starting Indoor Navigator... keep this window open."
(sleep 2; open http://localhost:3000 2>/dev/null || xdg-open http://localhost:3000 2>/dev/null) &
node server/index.js
