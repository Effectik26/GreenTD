"""Build just the chosen stage into an installed GreenTD app/public directory."""
from pathlib import Path
import subprocess,sys,os,argparse
root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('app',type=Path)
parser.add_argument('stage',choices=['export','sculpt','tiles','terrain','all'])
args=parser.parse_args()
dst=args.app.resolve()/'public'
if not (dst/'demo-landscape.mjs').exists():parser.error('Select the patched resources/app directory.')
def run(*cmd):subprocess.run(cmd,cwd=root,check=True)
stage=args.stage
if stage in ('export','sculpt','all'):
 editor=stage=='export'
 opening=[root/'Understory.blend'] if editor else []
 run(os.environ.get('BLENDER','blender'),'-b','--factory-startup',*opening,'--python-exit-code','1','--python',root/('export.py' if editor else 'assets.py'),'--',dst)
if stage in ('tiles','all'):run(sys.executable,'materials.py')
if stage in ('terrain','all'):run(sys.executable,'bake.py',dst)
