"""Run on GitHub Actions after build.py, with only the workflow token."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

repo = os.environ['GITHUB_REPOSITORY']
version = json.loads(Path('app/package.json').read_text(encoding='utf-8'))['version']
tag = 'moonfall-test-03-r1'
if os.environ['GITHUB_REF'] != 'refs/tags/' + tag:
    raise RuntimeError('Test tag required')
archive = Path(f'out/GreenTD-{version}-Moonfall-Test03-Win64.zip')
with archive.open('rb') as stream:
    digest = hashlib.file_digest(stream, 'sha256').hexdigest()
commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()


def api(path, method='GET', **data):
    args = ['gh', 'api', f'repos/{repo}/{path}', '-X', method]
    if data:
        args += ['--input', '-']
    return json.loads(subprocess.check_output(args, input=json.dumps(data).encode() if data else None))


refs = api('git/matching-refs/tags/' + tag)
if any(r['ref'] == 'refs/tags/' + tag for r in refs):
    if api('commits/' + tag)['sha'] != commit:
        raise RuntimeError('Existing tag points to another commit')
else:
    api('git/refs', 'POST', ref='refs/tags/' + tag, sha=commit)

page = 1
while True:
    releases = api(f'releases?per_page=100&page={page}')
    release = next((r for r in releases if r['tag_name'] == tag), None)
    if release or len(releases) < 100:
        break
    page += 1
if not release:
    release = api('releases', 'POST', tag_name=tag, target_commitish=commit,
                  name=f'GreenTD {version} — Лунный водопад · Тест 03 · Windows x64', draft=True, prerelease=True,
                  body='Распакуйте весь архив и запустите Vale/Vale.exe.')
if not release['draft']:
    raise RuntimeError('Published release preserved')
path = 'releases/' + str(release['id'])
if not any(a['name'] == archive.name for a in release['assets']):
    subprocess.run(['gh', 'release', 'upload', tag, str(archive), '--repo', repo], check=True)
asset = next(a for a in api(path)['assets'] if a['name'] == archive.name)
if (asset['state'] != 'uploaded' or asset['size'] != archive.stat().st_size
        or asset.get('digest') != 'sha256:' + digest):
    raise RuntimeError('Remote ZIP not verified, leaving draft intact')
notes = Path(f'../docs/releases/{tag}.md')
if not notes.is_file():
    raise RuntimeError('Release notes required before publication')
if notes.is_file():
    release['body'] = notes.read_text(encoding='utf-8')
body = re.sub(r'(?i)SHA-256\s*`?[0-9a-f]{64}`?', '', release['body'] or '').rstrip()
result = api(path, 'PATCH', draft=False, prerelease=True, make_latest='false', target_commitish=commit,
             body=body + f'\n\nSHA-256\n`{digest}`')
print(result['html_url'], asset['browser_download_url'], digest)
