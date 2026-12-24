from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
source=Path('public/i18n.mjs').read_text()
points={ord(ch) for ch in source}
lat=set(range(0x100,0x250))|set(range(0x1e00,0x1f00))|set(range(0x300,0x370))
specs=[
 ('latin-ext','/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',None,lat,'U+0100-024F,U+0300-036F,U+1E00-1EFF'),
 ('arabic','/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf',None,set(range(0x600,0x700))|set(range(0x750,0x780))|set(range(0x8a0,0x900)),'U+0600-06FF,U+0750-077F,U+08A0-08FF'),
 ('hindi','/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf',None,set(range(0x900,0x980)),'U+0900-097F'),
 ('thai','/usr/share/fonts/truetype/noto/NotoSansThai-Regular.ttf',None,set(range(0xe00,0xe80)),'U+0E00-0E7F'),
]
cjk={x for x in points if 0x3000<=x<=0x303f or 0x3040<=x<=0x30ff or 0x3400<=x<=0x9fff or 0xac00<=x<=0xd7af or 0xff00<=x<=0xffef}
for idx,loc in enumerate(['ja','ko','zh']):specs.append((loc,'/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',idx,cjk,'U+3000-30FF,U+3400-9FFF,U+AC00-D7AF,U+FF00-FFEF'))
out=[]
for slug,path,idx,chars,ranges in specs:
 f=TTFont(path,**({} if idx is None else {'fontNumber':idx}))
 coverage=set(f.getBestCmap())
 opt=subset.Options();opt.layout_features=['*'];opt.name_IDs=['*'];opt.name_languages=['*'];opt.name_legacy=True
 sub=subset.Subsetter(options=opt);sub.populate(unicodes=chars & coverage);sub.subset(f)
 nm=f['name']
 for entry in list(nm.names):
  if entry.nameID in (1,2,3,4,6,16,17):
   family='Voidward Locale '+slug
   value={1:family,2:'Regular',3:family+'-Regular-v1',4:family+' Regular',6:'VoidwardLocale-'+slug+'-Regular',16:family,17:'Regular'}[entry.nameID]
   try:nm.setName(value,entry.nameID,entry.platformID,entry.platEncID,entry.langID)
   except Exception:pass
 f.flavor='woff2';dst=Path('public/locale-'+slug+'.woff2');f.save(dst)
 actual=set(TTFont(dst).getBestCmap())
 required={x for x in points if x in chars and x in coverage}
 assert required<=actual,(slug,required-actual)
 print(slug,len(actual),dst.stat().st_size)
 family='Void '+slug
 out.append(f'@font-face{{font-family:"{family}";src:url("/locale-{slug}.woff2") format("woff2");font-style:normal;font-weight:100 900;font-display:swap;unicode-range:{ranges}}}')
 if slug not in ('ja','ko'):
  for alias in ('legend','man'):
   out.append(f'@font-face{{font-family:{alias};src:url("/locale-{slug}.woff2") format("woff2");font-weight:400 900;font-display:swap;unicode-range:{ranges}}}')
out+=['''/* Only the selected non-Latin script overrides text typography; numbers,
   layout, icon SVGs, and game coordinates are unaffected. */
html:lang(ja){--vw-language-font:"Void ja"} html:lang(ko){--vw-language-font:"Void ko"}
html:lang(zh-CN){--vw-language-font:"Void zh"} html:lang(ar){--vw-language-font:"Void arabic"}
html:lang(hi){--vw-language-font:"Void hindi"} html:lang(th){--vw-language-font:"Void thai"}
html:is(:lang(ja),:lang(ko),:lang(zh-CN),:lang(ar),:lang(hi),:lang(th)) :is(button,label,select,input,summary,h1,h2,h3,p,strong,b,small,span,output,dt,dd){font-family:var(--vw-language-font),legend,man,system-ui,sans-serif}
html:lang(ar) .voidward-haven .gateway span {text-align:right;direction:rtl}
.voidward-locale select{font-family:man,"Void ja","Void ko","Void zh","Void arabic","Void hindi","Void thai",system-ui,sans-serif}
''']
Path('public/localization-fonts.css').write_text('\n'.join(out))
# Keep the existing display families selected at their real shipped weight.
with Path('public/localization-fonts.css').open('a') as css:
    css.write('\n/* Preserve established Latin/Cyrillic typography. */\n')
    for alias,face in [('legend','cormorant-garamond'),('man','manrope')]:
        for script,ranges in [('latin','U+0000-00FF,U+2000-206F,U+2100-214F'),('cyrillic','U+0400-045F,U+0490-0491,U+2116')]:
            css.write(f'@font-face{{font-family:{alias};src:url("/{face}-{script}-700-normal.woff2") format("woff2");font-weight:400 900;font-display:swap;unicode-range:{ranges}}}\n')
