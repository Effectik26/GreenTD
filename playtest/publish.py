"""Publish a separate demo prerelease. Keep the full release as latest."""
import hashlib,json,os,subprocess
from pathlib import Path

repo=os.environ['GITHUB_REPOSITORY']
assert repo.lower()=='effectik26/greentd'
assert os.environ['GITHUB_REF']=='refs/heads/steam/playtest-0.24.3'
tag='v0.24.3-demo'
archive=Path('VOIDWARD-TD-0.24.3-Demo-Win64.zip')
notes=Path('playtest/notes.md')
def digest(p):
    with p.open('rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()
sumfile=Path('SHA256SUMS.txt')
sumfile.write_text(''.join(f'{digest(p)}  {p.name}\n' for p in (archive,)),encoding='utf-8')
files=(archive,sumfile)
body=notes.read_text(encoding='utf-8').rstrip()+'\n\n### SHA-256\n'+'\n'.join(f'- `{p.name}` — `{digest(p)}`' for p in (archive,))
commit=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
def api(path,method='GET',**data):
    args=['gh','api',f'repos/{repo}/{path}','-X',method]
    if data:args+=['--input','-']
    return json.loads(subprocess.check_output(args,input=json.dumps(data).encode() if data else None))
assert commit==os.environ['GITHUB_SHA']
base=api('releases/tags/v0.24.3')
assert not base['draft'] and not base['prerelease']
assert api('commits/v0.24.3')['sha']=='c1e8fe55299c2d2689d41b384d301fe1e3b2b298'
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
title='VOIDWARD TD 0.24.3 — Кристалл · Демо / Crystal Demo'
if not release:
    release=api('releases','POST',tag_name=tag,target_commitish=commit,name=title,draft=True,prerelease=True,body=body)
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
result=api(path,'PATCH',draft=False,prerelease=True,make_latest='false',target_commitish=commit,name=title,body=body)
assert not result['draft'] and result['prerelease']
print('Published verified release:',result['html_url'])
