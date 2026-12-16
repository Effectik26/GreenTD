set -eu
python tools/polish.py
blender -t 2 -b --factory-startup --python-exit-code 2 -P tools/audit.py > "$S/death.log" 2>&1
cp documentation/death.json /tmp/
VALIDATOR=/workspace/work/pc9/validator/package node tools/check.cjs >/tmp/qaNG.log 2>&1
tail -5 /tmp/qaNG.log
