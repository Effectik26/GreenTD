import sys,subprocess,concurrent.futures as cf,re,os
def info(k):
 f=k+'.html'
 if not os.path.exists(f):subprocess.run(['curl','-sSLf','--max-time','22','-o',f,'https://opengameart.org/content/'+k])
 if not os.path.exists(f):return k+' ?'
 s=open(f).read();files=list(dict.fromkeys(re.findall(r'href="([^"]+/files/[^"]+?\.(?:zip|ogg|wav|flac|mp3|rar|7z))"',s,re.I)))
 return k+' '+str('publicdomain/zero' in s)+' '+str(len(files))+' '+str([v.split('/')[-1] for v in files[:5]])
with cf.ThreadPoolExecutor(5) as pool:
 for v in pool.map(info,sys.argv[1:]):print(v,flush=True)
