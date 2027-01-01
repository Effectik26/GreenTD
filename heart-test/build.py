#!/usr/bin/env python3
"""Assemble the exact Heart V14 client from checked-in source and pinned Windows runtime."""
from pathlib import Path, PurePosixPath
import argparse, hashlib, json, shutil, zipfile, subprocess

ROOT=Path(__file__).resolve().parent.parent
HERE=ROOT/'heart-test'
BASE_SHA='368604f24b11ed801fcec96751133ce528e1ed4539cc0771084a60d8822f3d83'
def sha(p):
    with Path(p).open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def safe(name):
    p=PurePosixPath(name)
    assert not p.is_absolute() and not '..' in p.parts and '\\' not in name and ':' not in name, name
    return p

def materialize(app):
    manifest=json.loads((HERE/'app-manifest.json').read_text('utf-8'))
    bundle=HERE/'assets'/ 'compiled.zip'; bundle.parent.mkdir(parents=True,exist_ok=True)
    parts=json.loads((HERE/'assets'/'manifest.json').read_text('utf-8'))
    with bundle.open('wb') as out:
        for part in parts['parts']:
            f=HERE/'assets'/part['name'];assert f.stat().st_size==part['size'] and sha(f)==part['sha256'], f
            with f.open('rb') as inp:shutil.copyfileobj(inp,out)
    assert bundle.stat().st_size==parts['size'] and sha(bundle)==parts['sha256'],'Asset bundle digest'
    assert not app.exists(),app
    with zipfile.ZipFile(bundle) as z:
        assert z.testzip() is None
        for entry in manifest:
            name=entry['path'];safe(name);target=app/name;target.parent.mkdir(parents=True,exist_ok=True)
            if entry['origin']=='bundle':
                with z.open(name) as src,target.open('xb') as dst:shutil.copyfileobj(src,dst)
            else:
                # Windows checkout may convert LF to CRLF. Read the exact committed blob,
                # not the working tree, so the released manifest remains byte-exact.
                if (ROOT/'.git').exists():
                    with target.open('xb') as dst:
                        subprocess.run(['git','-C',str(ROOT),'show','HEAD:pc9/app/'+name],stdout=dst,check=True)
                else:shutil.copyfile(ROOT/'pc9'/'app'/name,target)
            assert target.stat().st_size==entry['size'] and sha(target)==entry['sha256'],name
        assert set(z.namelist()) >= {e['path'] for e in manifest if e['origin']=='bundle'}  # Old bundled versions are ignored, never extracted
    bundle.unlink()
    assert sorted(p.relative_to(app).as_posix() for p in app.rglob('*') if p.is_file())==sorted(e['path'] for e in manifest)
    print('Verified exact application manifest:',len(manifest),'files')

def stage(base,root):
    assert sha(base)==BASE_SHA,'Stable runtime archive hash mismatch'
    assert not root.exists(),root
    root.mkdir(parents=True)
    with zipfile.ZipFile(base) as z:
        for i in z.infolist():
            name=i.filename;safe(name)
            if not name.startswith('VOIDWARD-TD/') or i.is_dir():continue
            rel=name[len('VOIDWARD-TD/'):]
            if rel.startswith('resources/app/') or rel in {'README.txt','Play.cmd'}:continue
            if rel=='VOIDWARD-TD.exe':rel='VOIDWARD-TD-Playtest.exe'
            target=root/rel;target.parent.mkdir(parents=True,exist_ok=True)
            with z.open(i) as src,target.open('xb') as dst:shutil.copyfileobj(src,dst)
    assert (root/'VOIDWARD-TD-Playtest.exe').is_file() and (root/'VOIDWARD-TD-FFmpeg-Source-v45.7.0.zip').is_file()
    materialize(root/'resources'/'app')
    (root/'README.txt').write_bytes((HERE/'README.txt').read_bytes())
    (root/'Play.cmd').write_bytes(b'@echo off\r\ncd /d "%~dp0"\r\nstart "" "%~dp0VOIDWARD-TD-Playtest.exe"\r\n')
    shutil.copyfile(HERE/'QA-REPORT.txt',root/'QA-REPORT.txt')
    print('Windows standalone stage ready')

def package(root,out):
    files=sorted(p for p in root.rglob('*') if p.is_file());assert not out.exists(),out
    with zipfile.ZipFile(out,'x',zipfile.ZIP_DEFLATED,compresslevel=6,allowZip64=True) as z:
        for f in files:z.write(f,'VOIDWARD-TD-Demo/'+f.relative_to(root).as_posix())
    with zipfile.ZipFile(out) as z:
        assert z.testzip() is None
        assert len(z.infolist())==len(files)
        for f in files:
            with z.open('VOIDWARD-TD-Demo/'+f.relative_to(root).as_posix()) as stream:assert hashlib.file_digest(stream,'sha256').hexdigest()==sha(f),f
    digest=sha(out);out.with_name('SHA256SUMS.txt').write_text(f'{digest}  {out.name}\n',encoding='utf-8');print(out.name,out.stat().st_size,digest)

if __name__=='__main__':
    p=argparse.ArgumentParser();s=p.add_subparsers(dest='cmd',required=True)
    m=s.add_parser('materialize');m.add_argument('app',type=Path)
    m=s.add_parser('stage');m.add_argument('base',type=Path);m.add_argument('root',type=Path)
    m=s.add_parser('package');m.add_argument('root',type=Path);m.add_argument('out',type=Path)
    a=p.parse_args()
    if a.cmd=='materialize':materialize(a.app)
    elif a.cmd=='stage':stage(a.base,a.root)
    else:package(a.root,a.out)
