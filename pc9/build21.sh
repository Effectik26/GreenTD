set -eu
out=/workspace/output
python - <<'PY'
from pathlib import Path
import filecmp, zipfile
src=Path("app")
stage=Path("Windows/Vale/resources/app")
with zipfile.ZipFile("/workspace/output/GreenTD-20-to-21.zip","w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as patch:
 for f in sorted(src.rglob("*")):
  if not f.is_file():continue
  rel=f.relative_to(src)
  if (stage/rel).is_file() and filecmp.cmp(f,stage/rel,shallow=False):continue
  patch.write(f,'resources/app/'+str(rel))
 patch.write('Windows/Vale/README.txt','README.txt')
 print(len(patch.namelist()),"files in patch")
PY
cp -a app/. Windows/Vale/resources/app/
diff -qr app Windows/Vale/resources/app
node brand21.mjs >brand21.log
grep -E 'Version|verified' brand21.log
cd Windows
zip -q -5 -r "$out/GreenTD-21-Win64.zip" Vale
unzip -tq "$out/GreenTD-21-Win64.zip"
unzip -tq "$out/GreenTD-20-to-21.zip"
ls -lh "$out"/GreenTD-21* "$out"/GreenTD-20-to-21.zip
