"""Create matching FFmpeg corresponding-source package from the pinned upstream.
The file-tree hash was independently matched to the prior verified RC15 source
archive, not to a mutable gzip container. Never download a different revision.
"""
import hashlib, io, json, os, shutil, subprocess, sys, tarfile, tempfile, time, urllib.request, zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parent
OUT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT/'ffmpeg-dist'
assert not OUT.exists(), OUT
URL='https://chromium.googlesource.com/chromium/third_party/ffmpeg/+archive/9db86ce5b5b454dfc96c435f9f0723012980c37f.tar.gz'
TREE='7936d331ef568d1c709ee2ad5bc6a856e8fdf062c980b0fd699a52ac5fae4ed6'
SUPPORT='4a371f455152278b2817f2acf67ed9adc2cb5f1474ab121d89aa0f6a035d30e0'
LICENSES='licenses/ffmpeg'
SRC_NAME='VOIDWARD-TD-FFmpeg-Source-v45.7.0.zip'
TAR_NAME='ffmpeg-rc9-corresponding-source.tar.gz'
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def download(url,path):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'VOIDWARD-TD-release-source-build/0.24.0'}),timeout=90) as response, path.open('wb') as dest:
                shutil.copyfileobj(response,dest)
            return
        except Exception:
            if i==3:raise
            time.sleep((i+1)*3)
def tree_hash(root):
    h=hashlib.sha256();n=0
    for q in sorted(root.rglob('*'),key=lambda q:q.relative_to(root).as_posix()):
        if q.is_symlink():v='link:'+os.readlink(q)
        elif q.is_file():v=sha(q)
        else:continue
        h.update((q.relative_to(root).as_posix()+'\0'+v+'\n').encode());n+=1
    assert n==11114,n
    return h.hexdigest()
with tempfile.TemporaryDirectory(prefix='voidward-ffmpeg-') as tmp:
    work=Path(tmp);raw=work/'upstream.tar.gz';src=work/'ffmpeg';src.mkdir()
    support=ROOT/'ffmpeg-support-v45.7.0.zip';assert sha(support)==SUPPORT
    info=work/'info';info.mkdir()
    with zipfile.ZipFile(support) as z:
        assert z.testzip() is None
        z.extractall(info)
    supplement=work/'supplement';supplement.mkdir()
    with zipfile.ZipFile(info/LICENSES/'electron-v45.7.0-ffmpeg-build-supplement.zip') as z:
        assert z.testzip() is None
        z.extractall(supplement)
    # Offline test path is only a preacquired copy of that pinned official archive.
    already=os.getenv('VOIDWARD_FFMPEG_PINNED_ARCHIVE')
    if already:shutil.copyfile(already,raw)
    else:download(URL,raw)
    with tarfile.open(raw,'r:gz') as tar:tar.extractall(src,filter='data')
    patches=supplement/'patches/ffmpeg'
    names=(patches/'.patches').read_text(encoding='utf-8').splitlines()
    assert names==['link_with_loader_path.patch','cherry-pick-f4bee18dadeb.patch','cherry-pick-5eed87f44b0a.patch','cherry-pick-fb424c4f78d1.patch','cherry-pick-42a2a7a2b2ce.patch']
    for name in names:
        subprocess.run(['git','apply','--check',str(patches/name)],cwd=src,check=True)
        subprocess.run(['git','apply',str(patches/name)],cwd=src,check=True)
    assert tree_hash(src)==TREE,'Mismatch to verified prior corresponding source content'
    prepared=info/LICENSES/TAR_NAME
    with tarfile.open(prepared,'w:gz',compresslevel=6) as tar:tar.add(src,arcname='.')
    with tarfile.open(prepared,'r:gz') as tar:
        checked=work/'checked';checked.mkdir();tar.extractall(checked,filter='data')
    assert tree_hash(checked)==TREE
    # Gitiles gzip bytes can change while the source tree stays exactly pinned.
    doc=info/LICENSES/'BUILD-SOURCE.md'
    content=doc.read_text(encoding='utf-8').replace('36c0024da650399e8174ef7052457e16eef8a904b178275175dff4d2d8770fe6',sha(raw)).replace('6adc5cb2196fb3138398687d93d377d7bf70601974546940f74891908958dc90',sha(prepared))
    content+='\n## Release 0.24.0 source integrity\n\nAll 11,114 patched source files were validated against the verified RC15 source file-tree SHA-256: `'+TREE+'`. The gzip container SHA may differ because of archive timestamps but the complete patched file contents are identical.\n'
    doc.write_text(content,encoding='utf-8')
    notice=info/'THIRD-PARTY-NOTICES.txt';notice.write_text(notice.read_text(encoding='utf-8').replace('Release-candidate Windows x64 runtime','Windows x64 release runtime').replace('accompanies this release candidate','accompanies this release'),encoding='utf-8')
    OUT.mkdir(parents=True)
    with zipfile.ZipFile(OUT/SRC_NAME,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as zipf:
        for f in sorted(info.rglob('*')):
            if f.is_file():zipf.write(f,f.relative_to(info).as_posix())
    with zipfile.ZipFile(OUT/SRC_NAME) as zipf:
        assert zipf.testzip() is None
        assert LICENSES+'/'+TAR_NAME in zipf.namelist()
    for name in ['COPYING.LGPLv2.1','CREDITS.chromium','LICENSE.md','BUILD-SOURCE.md']:
        dest=OUT/LICENSES/name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(info/LICENSES/name,dest)
    shutil.copy2(notice,OUT/notice.name)
    print('Corresponding source tree verified:',TREE,'ZIP',sha(OUT/SRC_NAME))
