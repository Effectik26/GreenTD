"""Publish the exact validated 0.24.1 release only after successful native tests."""
import hashlib,json,os,subprocess
from pathlib import Path

repo=os.environ['GITHUB_REPOSITORY']
assert repo.lower()=='effectik26/greentd'
version=json.loads(Path('app/package.json').read_text(encoding='utf-8'))['version']
assert version=='0.24.1' and os.environ['GITHUB_REF']=='refs/heads/release/v0.24.1'
tag='v'+version
archive=Path(f'out/VOIDWARD-TD-{version}-Win64.zip')
source=Path('release22/ffmpeg-dist/VOIDWARD-TD-FFmpeg-Source-v45.7.0.zip')
notes=Path(f'../docs/releases/{version}.md')
assert archive.is_file() and source.is_file() and notes.is_file()
def digest(p):
    with p.open('rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()
sumfile=Path('out/SHA256SUMS.txt')
sumfile.write_text(''.join(f'{digest(p)}  {p.name}\n' for p in (archive,source)),encoding='utf-8')
files=(archive,source,sumfile)
body=notes.read_text(encoding='utf-8').rstrip()+'\n\n### SHA-256\n'+'\n'.join(f'- `{p.name}` — `{digest(p)}`' for p in (archive,source))
commit=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
def api(path,method='GET',**data):
    args=['gh','api',f'repos/{repo}/{path}','-X',method]
    if data:args+=['--input','-']
    return json.loads(subprocess.check_output(args,input=json.dumps(data).encode() if data else None))
# Never replace an existing tag/release.
refs=api('git/matching-refs/tags/'+tag)
if any(r['ref']=='refs/tags/'+tag for r in refs):
    if api('commits/'+tag)['sha']!=commit:raise RuntimeError('Existing tag points to another commit')
else:
    api('git/refs','POST',ref='refs/tags/'+tag,sha=commit)
page=1;release=None
while True:
    releases=api(f'releases?per_page=100&page={page}')
    release=next((r for r in releases if r['tag_name']==tag),None)
    if release or len(releases)<100:break
    page+=1
title='VOIDWARD TD 0.24.1 — Магия и звук боя / Spell VFX & Battle Audio'
if not release:
    release=api('releases','POST',tag_name=tag,target_commitish=commit,name=title,draft=True,prerelease=False,body=body)
if not release['draft']:raise RuntimeError('Existing published release preserved')
path='releases/'+str(release['id'])
for p in files:
    assets=api(path)['assets'];previous=next((a for a in assets if a['name']==p.name),None)
    if not previous:
        subprocess.run(['gh','release','upload',tag,str(p),'--repo',repo],check=True)
    asset=next(a for a in api(path)['assets'] if a['name']==p.name)
    if asset['state']!='uploaded' or asset['size']!=p.stat().st_size or asset.get('digest')!='sha256:'+digest(p):
        raise RuntimeError(f'{p.name}: unverified upload, draft retained')
    print('Verified remote asset:',asset['browser_download_url'],asset['size'],asset['digest'])
result=api(path,'PATCH',draft=False,prerelease=False,make_latest='true',target_commitish=commit,name=title,body=body)
assert not result['draft'] and not result['prerelease']
print('Published verified release:',result['html_url'])
