set -eu
blender -t 2 -b --factory-startup --python-exit-code 2 -P tools/actors.py -- E0G E5 B2 B7 > "$S/review.log" 2>&1
for f in enemies bosses; do python tools/metrics.py "$f"; done
bash tools/qa.sh
git add tools textures towers enemies bosses characters documentation
git commit -qm 'Уточнить маску и крылья Аурекса, горжет Ночного клыка, силуэт гарпии, золото и касательные моделей'
git push -q
