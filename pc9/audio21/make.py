import numpy as np,glob,zipfile,subprocess as sp,os,re,json,html
from scipy.signal import butter,sosfilt
from functools import lru_cache
R=32000
out='../app/public/'
files={};used={}
def add(key,path):
 s=open(key+'.html').read()
 assert "license-name'>CC0" in s and "publicdomain/zero/1.0" in s,key
 author=re.search(r'href="/users/([^"]+)',s)[1]
 title=html.unescape(re.search('<title>(.*?)</title>',s)[1].split('|')[0].strip())
 used[key]=(author,title,set())
 for f in glob.glob(path):
  z=zipfile.ZipFile(f) if f.endswith('.zip') else None
  for p in z.namelist() if z else [f]:
   if '__MACOSX' in p or not p.endswith(('.ogg','.wav','.mp3')):continue
   name=os.path.splitext(os.path.basename(p))[0]
   files[name]=(key,z,p)
for line in '''50-rpg-sound-effects RPGsounds*
54-casino-sound-effects-cards-dice-chips kenney*zip
80-cc0-rpg-sfx 80-CC0-RPG*
80-cc0-creature-sfx 80-CC0-creature*
100-cc0-metal-and-wood-sfx 100-CC0*
100-cc0-sfx-2 sfx_100*
75-cc0-breaking-falling-hit-sfx sfx_break*
40-cc0-water-splash-slime-sfx water*zip
battle-sound-effects battle*zip
swishes-sound-pack swishes.zip
ice-spells icespells.zip
4-metal-dingsrings ding*zip
magic-spell-sfx magical*ogg
cannon-fire cannon_fire_0.ogg
chunky-explosion Chunky*mp3
their-coming-generic-horn-sound their*ogg
trumpet-fanfare castlefanfare_0.ogg
wind wind.zip
ambient-bird-sounds birds*ogg
crickets-ambient-noise-loopable crickets_1.mp3
loopable-dungeon-ambience dungeon*ogg
rain-long-thunder rain-thunder.ogg
fire-crackling fire*ogg
fantasy-orchestral-theme Fantasy*mp3'''.splitlines():add(*line.split())
def encode(name,x,q=4):
 sp.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac',str(x.shape[1] if x.ndim>1 else 1),'-i','-','-c:a','libvorbis','-q:a',str(q),out+name+'.ogg'],input=x.astype('f').tobytes(),check=True)
def norm(a):
 rms=np.sqrt(np.mean(a[:len(a)//640*640].reshape(-1,640)**2,axis=1)) if len(a)>640 else [np.std(a)]
 return a/max(1e-5,np.max(abs(a))/.90,np.percentile(rms,92)/.21)
@lru_cache(None)
def read(name):
 key,z,p=files[name];used[key][2].add(os.path.basename(p))
 data=z.read(p) if z else open(p,'rb').read()
 x=np.frombuffer(sp.run(['ffmpeg','-v','error','-i','-','-ar',str(R),'-ac','1','-f','f32le','-'],input=data,stdout=sp.PIPE,check=True).stdout,'f')
 x=sosfilt(butter(2,48,fs=R,btype='highpass',output='sos'),x)
 idx=np.where(abs(x)>.029*np.max(abs(x)))[0]
 x=x[max(0,idx[0]-320):idx[-1]+2500]
 return norm(x)
def part(name,rate=1,g=1,delay=0,offset=0):
 a=read(name)[int(R*offset):];assert len(a)>0,name
 a=np.interp(np.arange(0,len(a),rate),np.arange(len(a)),a)
 return np.pad(a*g,(int(R*delay),0))
def mix(length,*layers):
 a=np.zeros(min(int(length*R),max(map(len,layers))))
 for x in layers:a[:len(x)]+=x[:len(a)]
 f=min(len(a)//3,int(R*min(.36,length*.24)))
 a[:80]*=np.linspace(0,1,80);a[-f:]*=np.linspace(1,0,f)**1.6
 return norm(np.tanh(a*1.25))
clips={};gap=np.zeros(int(.085*R));bank=[gap];cursor=len(gap)
def put(key,d,*args):
 global cursor
 x=mix(d,*(part(a) if isinstance(a,str) else part(*a) for a in args))
 clips.setdefault(key,[]).append([cursor/R,len(x)/R]);cursor+=len(x)+len(gap);bank.extend([x,gap])
boom='Chunky%20Explosion';th='sfx100v2_thunder_01';horn='theircoming3_0'
for i in range(1,4):
 n='0'+str(i);j=str(i);r=[0,.95,1,1.07][i]
 w='swish-'+j;f='bfh1_';hit=f+'hit_'+n;wood='wood_hit_'+n;steel='metal_hit_'+n;shard=f+'glass_breaking_'+n;stone=f+'rock_breaking_'+n;gem='item_gem_'+n;coin='item_coins_'+n
 put('shot0',.52,('Bow',r),('swish_'+str(i+1),1.45,.62,.026))
 put('shot1',1.02,('cannon_fire_0',r), (steel,.77,.74),(stone,.67,.36,.08))
 put('shot2',.74,('coldsnap',r),('sfx100v2_glass_'+n,1.23,.88))
 put('shot3',.65,('magical_6_0',1.38*r),(th,1.78*r,.93))
 put('shot4',.58,('spit_'+n,1.1),('bubble_'+n,1.32,.85))
 put('shot5',.66,('blade_'+n,1.52),('cannon_fire_0',1.73*r,.84,.036),(w,1.6,.5))
 put('shot6',.74,('Bow',.67*r),('chain_'+n,1.35,.76),(wood,.73,.62),(w,.97,.65,.06))
 put('hit0',.30,(hit,1.14),('cloth'+j,1.57,.31))
 put('hit1',1.05,(boom,r),(stone,.85,.78))
 put('hit2',.65,(shard,1.22),('ice',1.34,.6))
 put('hit3',.52,(th,1.64*r), (hit,1.17,.53))
 put('hit4',.42,('slime_'+n,1.23),('splash_'+n,1.35,.57))
 put('hit5',.46,(steel,1.12),(hit,.8,.93))
 put('hit6',.49,(f+'wood_hit_'+n,.67),(hit,.69,.85))
 put('crit',.74,('blade_'+n,.94),(hit,.63),(boom,1.26,.54,.01),('ding.'+j,1.45,.36))
 put('hurt',.44,('hurt_'+n,.91),(hit,1,.38))
 # Goblin, orc, skeleton, wolf, golem, harpy, spirit, troll, demon
 voices=[
  (('creature_die_01',1.31*r),('cloth'+j,1,.31,.19)),
  (('grunt_'+n,.84),('chain_'+n,1,.4,.14)),
  (('chain_'+n,1.44), (stone,1.6,.66,.09)),
  (('howl',1.24*r),('hurt_'+n,1.05,.46)),
  ((stone,.69),('bfh1_rock_falling_01',.74*r,.65,.16)),
  (('scream_02',1.37*r),('swish_'+str(i+1),.9,.51,.12)),
  (('magical_7_0',.78*r),('scream_02',.72,.28)),
  (('troll_02',.77*r),('grunt_'+n,.65,.42,.09)),
  (('monster_03',.8*r),('creature_die_01',.71,.7,.21))]
 for k,layers in enumerate(voices):put('death'+str(k),1.18,*layers)
 put('build',.89,(wood,.86),('hammer_'+n,.88,.87,.16),(stone,.96,.5,.34))
 put('upgrade',1.2,(steel,.97),(gem,.97,.87,.11),('ding.'+j,1.24,.58,.18))
 put('sell',.77,(stone,1.53),(coin,1.1,.87,.12))
 put('reel',.136,('chip-lay-'+j,1.24))
 put('spin',.87,'dice-shake-'+j,('chips-handle-'+j,1,.74,.22))
 put('loot',.93,('chips-stack-'+j,.91),('ding.'+j,1.18,.73,.07))
 put('miss',.66,('dice-throw-'+j,.87))
 put('gold',.47,(coin,1.3),('chips-collide-'+j,1.14,.39))
 put('crystal',.86,(gem,1.13),('ding.'+j,1.39,.53))
 put('hover',.13,('bookFlip'+j,2.3))
 put('choose',.38,('metalClick',.82*r),('chips-stack-'+j,.96,.54),('bookFlip'+j,1,.34))
 put('wave',1.45,('drawKnife'+j,.78),(horn,1.48*r,.53,.14))
for k,(voice,theme) in enumerate(zip(['roar_01','monster_03','howl','scream_02','troll_02','monster_06','roar_03','creature_roar_02'],['chain_02',boom,'ice',th,'wood_cracking_02','magical_4','theircoming_0','item_coins_04'])):
 put('boss'+str(k),3.1,(voice,.66 if k==6 else .83,1,.17),(theme,.79,.84),('monster_02',.61,.42,.38))
 put('fall'+str(k),3.15,(voice,.63,.84),(theme,.66,.62,.33),('creature_die_01',.75,1,.19),('bfh1_rock_falling_01',.78,.93,.65))
put('stamp',.71,'lock_open_01','wood_hit_02')
put('bell',1,'ding.2')
put('treasure',2.54,'magical_3',('chips-collide-2',.96,.79,.23),('item_coins_02',1,.9,.49),('ding.3',1,.73,.6))
put('jackpot',2.82,'castlefanfare_0',('item_coins_03',1,.83,.12),('item_gem_01',1,.87,.33),('chips-collide-3',1,.81,.62))
put('talent',1.8,'bookOpen',('magical_1_0',1,.97,.13),('ding.4',1.12,.52,.28))
put('level',1.26,('magical_4',1.2),('ding.2',1.23,.63,.09))
put('won',3.4,('castlefanfare_0',.87),('magical_2',.85,.52,.35))
put('lost',4.1,('theircoming_0',.68),('rain-thunder',.8,.54))
put('moon',3.3,(horn,.82))
put('blood',3.35,('theircoming_0',.87),(th,.79,.72))
put('day',2.38,'birds-isaiah658_0',('ding.4',.88,.45))
put('night',2.85,('howl',.9),('Wind2',.88,.62))
put('silence',1.12,('magical_5',.75),'chain_02')
put('reveal',.92,('magical_7_0',1.3))
put('breach',1.27,'metal_slam_01',('bfh1_rock_breaking_02',.64,.95))
put('collapse',2.86,(boom,.67),('bfh1_rock_falling_02',.7,1,.22))
put('rock',.52,'bfh1_rock_falling_01')
put('wall',.59,'wood_hit_02',('metal_hit_02',.7,.54))
put('break',1.46,'wood_breaking_01','bfh1_rock_breaking_02')
encode('sfx',np.concatenate(bank),5)
print(cursor/R,len(clips),len(bank)//2,flush=True)
open(out+'audio-bank.mjs','w').write('// Offsets and durations in seconds in sfx.ogg\nexport const clips = '+json.dumps(clips,indent=1)+';\n')
def loop(name,a,b,c,extra=None):
 N=R*26;F=R*2
 def bed(k,shift):
  x=read(k);n=min(len(x)//4,F); x=np.roll(x,shift)
  # Join actual source boundaries before positioning
  x=np.roll(x,-shift)
  p=np.linspace(0,1,n); y=np.concatenate([x[n:-n],x[-n:]*(1-p)+x[:n]*p])
  y=np.resize(np.roll(y,shift),N+F)
  p=np.linspace(0,1,F);return np.concatenate([y[F:N],y[N:]*(1-p)+y[:F]*p])
 def channel(side):
  x=bed(a,side*345)*.51+bed(b,-side*58)*.42+bed(c,side*3017)*.21
  if extra:
   y=part(extra,.83,.24);x[14*R:14*R+len(y)]+=y
  return x
 x=np.stack([channel(0),channel(1)],axis=1)
 encode(name,x/max(np.std(x)/.107,np.max(abs(x))/.83))
loop('day','Wind','birds-isaiah658_0','Wind3')
loop('night','Wind2','crickets_1','Wind3','howl')
loop('blood','dungeon_ambient_1_0','rain-thunder','Wind2')
# The short Wind3 and fire clips produced a regular thump in the hall.
# Overlap windowed stretches on a circular timeline, with independent stereo pans.
def hall():
 rng=np.random.default_rng(23)
 N=R*38
 bed=np.zeros((N,2))
 for j in range(30):
  take=read(['Wind','Wind2'][j%2])
  samples=np.interp(np.arange(0,len(take),rng.uniform(.74,1.07)),np.arange(len(take)),take)
  samples=sosfilt(butter(3,[170,3800],fs=R,btype='bandpass',output='sos'),samples)
  env=np.sqrt(np.maximum(1e-6,sosfilt(butter(1,4,fs=R,output='sos'),samples**2)))
  samples=np.tanh(samples/(env+.017)*.47)*np.hanning(len(samples))
  pan=rng.uniform(.25,.75)
  bed[(int(N*j/30)+np.arange(len(samples)))%N]+=samples[:,None]*[pan,1-pan]
 encode('hall',bed*(.047/np.std(bed)))
hall()
used['fantasy-orchestral-theme'][2].add('FantasyOrchestralTheme_1.mp3')
with open('../app/AUDIO_LICENSES.md','w') as doc:
 print('''# GreenTD · Звук и музыка

Все перечисленные записи опубликованы на OpenGameArt по [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Допускаются переработка, коммерческое использование и распространение в составе игры. Указаны страницы с лицензиями, авторы или имена загрузивших записи участников и использованные файлы.

В `public/sfx.ogg` собраны фрагменты записей с подрезкой, фильтрацией, изменением высоты тона, динамики и наложением слоёв. Индекс находится в `public/audio-bank.mjs`. Для петель `day.ogg`, `night.ogg`, `blood.ogg`, `hall.ogg` использованы записи ветра, птиц, сверчков, воя, грозы и подземелья с плавной склейкой. Музыка меню `theme.ogg` — Fantasy Orchestral Theme, перекодирована в Vorbis.
''',file=doc)
 for k,(a,t,items) in used.items():
  if items:print('### ['+t+'](https://opengameart.org/content/'+k+') · '+a+'\n\n'+', '.join('`'+p.replace('%20',' ')+'`' for p in sorted(items))+'\n',file=doc)
