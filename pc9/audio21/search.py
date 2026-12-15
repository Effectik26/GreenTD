import re,subprocess,sys,concurrent.futures as cf
def search(query):
 url='https://opengameart.org/art-search-advanced?keys='+query+'&field_art_type_tid%5B%5D=13&field_art_licenses_tid%5B%5D=4'
 s=subprocess.run(['curl','-sSL','--max-time','15',url],stdout=subprocess.PIPE).stdout.decode(errors='ignore')
 print(query,len(s),list(dict.fromkeys(re.findall(r'href="/content/([^"]+)"',s)))[:12],flush=True)
with cf.ThreadPoolExecutor(4) as pool:list(pool.map(search,sys.argv[1:]))
