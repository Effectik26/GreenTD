import zipfile,glob,re
for z in sorted(glob.glob('*.zip')):
 if not zipfile.is_zipfile(z):continue
 print(z,' '.join(dict.fromkeys([re.sub('[0-9_ -]+$','',f.split('/')[-1].rsplit('.',1)[0]) for f in zipfile.ZipFile(z).namelist() if re.search('\\.(mp3|wav|ogg|flac)$',f,re.I)]))[:1150])
