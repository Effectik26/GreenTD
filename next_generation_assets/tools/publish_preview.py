import json,hashlib,os,subprocess
from pathlib import Path
repo=os.environ['GITHUB_REPOSITORY']
tag=os.environ['GITHUB_REF_NAME']
assert tag=='assets-preview-v0.1'
def api(path,**data):
    command=['gh','api','repos/'+repo+'/'+path]
    if data:command+=['-X','PATCH','--input','-']
    return json.loads(subprocess.check_output(command,input=json.dumps(data).encode() if data else None))
files=sorted(Path('artifacts').glob('*.zip'))
assert len(files)==4
release=next((r for r in api('releases?per_page=100') if r['tag_name']==tag),None)
if not release:
    subprocess.run(['gh','release','create',tag,'--verify-tag','--draft','--prerelease','--latest=false',
        '--title','GreenTD — Next Generation Assets Preview v0.1',
        '--notes-file','next_generation_assets/documentation/PREVIEW.md'],check=True)
    release=next(r for r in api('releases?per_page=100') if r['tag_name']==tag)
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
assert len(api(path)['assets'])==4
print(api(path,draft=False,prerelease=True,make_latest='false')['html_url'])
