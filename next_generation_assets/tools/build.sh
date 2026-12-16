#!/bin/bash
set -eu
for id in "$@"; do
 blender -t 2 -b --factory-startup --python-exit-code 2 -P tools/run.py -- export "$id" > "$TMPDIR/tower$id.log" 2>&1 || { tail -20 "$TMPDIR/tower$id.log"; exit 1; }
 name=$(python -c "import sys;sys.path.insert(0,'tools');from status import families;print(families[$id])")
 python tools/metrics.py "towers/$name"
 python tools/status.py
 git add "towers/$name" tools ../ASSET_PROGRESS.md
 git commit -qm "Башни · $name — модели и анимация"
 echo "$name ok"
done
git push -q
