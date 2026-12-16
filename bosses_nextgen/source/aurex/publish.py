import json,hashlib,os,subprocess
from pathlib import Path
repo=os.environ['GITHUB_REPOSITORY']
tag=os.environ['GITHUB_REF_NAME']
assert tag=='bosses-aurex-v0.1'
def api(path,method="PATCH",**data):
    command=['gh','api','repos/'+repo+'/'+path]
    if data:command+=['-X',method,'--input','-']
    return json.loads(subprocess.check_output(command,input=json.dumps(data).encode() if data else None))
files=sorted(Path('artifacts').glob('*.zip'))
assert len(files)==2
release=next((r for r in api('releases?per_page=100') if r['tag_name']==tag),None)
if not release:
    # GitHub may not list a draft immediately after creation. Use its returned ID.
    release=api('releases','POST',tag_name=tag,draft=True,prerelease=True,
        target_commitish=os.environ['GITHUB_SHA'],name='GreenTD • Аурекс, Золотой хранитель — Бестиарий 0.1',
        body=Path('bosses_nextgen/documentation/AUREX-PREVIEW.md').read_text(encoding='utf-8'))
assert release['draft'] and release['prerelease']
path='releases/'+str(release['id'])
for p in files:
    if not any(a['name']==p.name for a in release['assets']):
        subprocess.run(['gh','release','upload',tag,str(p)],check=True)
for a in api(path)['assets']:
    p=next(p for p in files if p.name==a['name'])
    with p.open('rb') as z:sha=hashlib.file_digest(z,'sha256').hexdigest()
    assert (a['state'],a['size'],a['digest'])==('uploaded',p.stat().st_size,'sha256:'+sha)
    print(a['browser_download_url'],sha)
assert len(api(path)['assets'])==2
print(api(path,draft=False,prerelease=True,make_latest='false')['html_url'])
