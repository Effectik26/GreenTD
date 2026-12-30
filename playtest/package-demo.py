"""Package only the approved player files, after Windows tests."""
from pathlib import Path
import hashlib, json, zipfile

root = Path('BetaKit/Content')
prefix = 'VOIDWARD-TD-Demo/'
archive = Path('VOIDWARD-TD-0.24.3-Singularity-Demo-Win64.zip')
expected = json.loads(Path('playtest/content-list.json').read_text(encoding='utf-8'))
manifest = {r['file']:r['sha256'] for r in json.loads(Path('BetaKit/Tools/files.json').read_text(encoding='utf-8'))}
files = sorted(p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file())
assert files == expected
assert 'VOIDWARD-TD-Playtest.exe' in files and 'VOIDWARD-TD-FFmpeg-Source-v45.7.0.zip' in files
app = root/'resources/app'
assert json.loads((app/'package.json').read_text(encoding='utf-8'))['version'] == '0.24.3-playtest.2.5'
assert json.loads((app/'steam-app.json').read_text(encoding='utf-8'))['appId'] is None
with zipfile.ZipFile(archive, 'x', zipfile.ZIP_DEFLATED, compresslevel=5) as z:
    for name in files:
        assert not (root/name).is_symlink() and 'admin' not in name.lower()
        z.write(root/name, prefix+name)
with zipfile.ZipFile(archive) as z:
    assert z.namelist() == [prefix+name for name in files]
    for name in files:
        with z.open(prefix+name) as stream:
            assert hashlib.file_digest(stream,'sha256').hexdigest() == manifest['Content/'+name], name
print('Verified standalone demo:', len(files), 'files')
