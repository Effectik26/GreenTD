#!/bin/bash
set -eu
python tools/web.py
"$S/deps/node_modules/.bin/esbuild" preview/studio.mjs --alias:green="$G" --bundle --format=iife --minify --outfile="$S/web/studio.js"
python -m http.server 35281 --bind 127.0.0.1 -d "$S/web" > "$S/preview.log" 2>&1 &
server=$!; trap 'kill "$server"' EXIT; sleep .3
NODE_PATH=/workspace/work/node_modules node tools/test.cjs
NODE_PATH=/workspace/work/node_modules node tools/plates.cjs
