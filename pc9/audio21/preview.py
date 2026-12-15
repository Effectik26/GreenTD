import subprocess as sp,numpy as np,json
R=32000
pub='../app/public/'
def get(name,t=200,c=2):
 x=sp.check_output(['ffmpeg','-v','error','-i',pub+name+'.ogg','-t',str(t),'-f','f32le','-ar',str(R),'-ac',str(c),'-'])
 return np.frombuffer(x,'f').reshape(-1,c).astype('d')
bank=get('sfx',c=1)
clips=json.loads(sp.check_output(['node','--input-type=module','-e','import {clips} from "./'+pub+'audio-bank.mjs";console.log(JSON.stringify(clips))']))
def clip(k,i=0):
 o,t=clips[k][i]; x=bank[round(R*o):round(R*(o+t))]
 assert len(x)==round(R*t)
 return x
db=lambda x: round(20*np.log10(x),2)
print('max',np.max(abs(bank)),'lowest RMS',sorted((db(np.sqrt(np.mean(clip(k,i)**2))),k,i) for k in clips for i in range(len(clips[k])))[:5])
dest=np.zeros((37*R,2))
def bed(key,at,offset,t,g):
 x=get(key,t+offset)[R*offset:R*(offset+t)]
 print(key,'RMS',db(np.std(x)),'peak',db(np.max(abs(x))))
 x[:R]*=np.linspace(0,1,R)[:,None];x[-2*R:]*=np.linspace(1,0,2*R)[:,None]
 dest[at*R:at*R+len(x)]+=x*g
def play(k,at,g=.43,pan=0,i=0):
 x=clip(k,i);start=int(at*R)
 dest[start:start+len(x)]+=x*g*np.sqrt([1-pan,1+pan])
bed('hall',0,1,8,.29);bed('theme',0,13,8,.36)
play('hover',2.1,.2);play('choose',2.8,.32);play('talent',3.55,.36)
bed('day',5,2,14,.32)
play('build',6.3);play('upgrade',7.45);play('wave',8.6)
for i,k in enumerate([0,6,2,4,5,3,1]):
 at=10.1+i*1.04;pan=(-1)**i*.48;play('shot'+str(k),at,.31,pan,i%3);play('hit'+str(k),at+.36,.28,pan*.55,i%3)
play('crit',16.7,.31);play('death',17.1,.28);play('gold',17.6,.26)
bed('night',17,1,9,.33)
play('night',18.6,.31);play('spin',20.7,.37)
for j in range(9):play('reel',21.42+j*.135,.23,0,j%3)
play('jackpot',22.7,.44)
bed('blood',24,2,13,.32)
play('blood',25.1,.53);play('boss6',28.38,.62);play('silence',31,.39);play('crit',32,.38);play('fall6',32.6,.59)
dest*=.86/np.max(abs(dest))
sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','32000','-ac','2','-i','-','-c:a','libmp3lame','-b:a','192k','-metadata','title=GreenTD 0.21 · Audio preview','/workspace/output/GreenTD-21-Audio.mp3'],input=dest.astype('f').tobytes(),check=True)
