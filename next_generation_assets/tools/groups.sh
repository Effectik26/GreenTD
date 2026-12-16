#!/bin/bash
set -eu
function group(){
 folder=$1; shift
 blender -t 2 -b --factory-startup --python-exit-code 2 -P tools/actors.py -- "$@" > "$TMPDIR/$folder.log" 2>&1 || { tail -20 "$TMPDIR/$folder.log";exit 1; }
 python tools/metrics.py "$folder"
 python tools/status.py
 git add "$folder" tools textures ../ASSET_PROGRESS.md
 git commit -qm "Ателье · $folder — скульптурная правка, регалии и скелеты"
 git push -q
}
group enemies E0 E0G E1 E2 E3 E4 E5 E6 E7 E8
group bosses B0 B1 B2 B3 B4 B5 B6 B7
group characters House
