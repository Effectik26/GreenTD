import re,glob,concurrent.futures as cf,sys,os,subprocess
def files(k):
 s=open(k+'.html').read()
 if not 'publicdomain/zero' in s:return []
 return list(dict.fromkeys(re.findall(r'href="([^"]+/files/[^"]+?\.(?:zip|ogg|wav|flac|mp3))"',s,re.I)))
def get(url):
 f=url.split('/')[-1]
 if os.path.exists(f):return
 r=subprocess.run(['curl','-sSfL','--max-filesize','30000000','--max-time','125','-o',f,url])
 print(f,os.path.getsize(f) if not r.returncode else 'ERR',flush=True)
with cf.ThreadPoolExecutor(4) as pool:list(pool.map(get,[url for k in sys.argv[1:] for url in files(k)]))
