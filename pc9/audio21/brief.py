import re,glob,sys,html
for k in sys.argv[1:]:
 f=k+'.html'
 try:s=open(f).read()
 except:continue
 author=re.search(r'href="/users/([^"]+)',s)
 field=s[s.find('field-name-body'):s.find('field-name-body')+900]
 print(k,author[1] if author else '-',re.findall(r'length=(\d+)"',s)[:4],re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]*>','',field)))[:165])
