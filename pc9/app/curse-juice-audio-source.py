"""Original deterministic Curse-mode audio layers, generated without samples.
Run with numpy and ffmpeg. No external music, recordings or AI music services.
Layouts intentionally match the prior original 64-beat themes (0.90s/0.60s).
"""
import math, pathlib, subprocess, tempfile, wave
import numpy as np
RATE=32000
HERE=pathlib.Path(__file__).resolve().parent/"public"
rng=np.random.default_rng(519042)
def nfreq(n):return 440*2**((n-69)/12)
def output(name,length,composer):
    n=round(length*RATE)
    pcm=np.zeros((n,2),dtype=np.float32)
    def put(t,signal,amp=1,pan=0):
        index=(np.arange(len(signal))+round(t*RATE))%n
        np.add.at(pcm[:,0],index,amp*signal*math.sqrt((1-pan)/2))
        np.add.at(pcm[:,1],index,amp*signal*math.sqrt((1+pan)/2))
    composer(put)
    # Keep additional music layers below existing music tracks. The shared
    # compressor controls peaks when many local/remote effects coincide.
    pcm=np.tanh(pcm*1.15)
    pcm*=min(1,.32/max(1e-8,float(np.max(abs(pcm)))))
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name,"wb") as f:
            f.setnchannels(2);f.setsampwidth(2);f.setframerate(RATE)
            f.writeframes(np.asarray(pcm*32767,dtype="<i2").tobytes())
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",tmp.name,"-c:a","libvorbis","-q:a","3",str(HERE/(name+".ogg"))],check=True)
def tone(n,duration,style="pad"):
    t=np.arange(round(duration*RATE))/RATE
    x=2*np.pi*nfreq(n)*t
    if style=="bell":
        y=(np.sin(x)+.2*np.sin(2.005*x)+.12*np.sin(4.02*x))*np.exp(-t*.78)
        env=np.minimum(1,t/.025)*np.clip((duration-t)/.32,0,1)
    else:
        y=np.sin(x+.12*np.sin(2*np.pi*.32*t))+.15*np.sin(2*x)
        env=np.sin(np.pi*np.clip(t/duration,0,1))**1.2
    return y*env
def calm(put):
    # Low dark suspended chords, air and isolated bell notes.
    chords=[(38,53,57,60),(34,50,53,57),(41,53,60,64),(36,52,55,62),
            (38,53,57,64),(43,53,58,62),(34,53,57,60),(33,52,57,62)]
    for j,chord in enumerate(chords):
        start=j*4.8
        put(start,tone(chord[0],5.6),.078)
        for k,n in enumerate(chord[1:]):
            put(start+k*.22,tone(n,5.1),.035,(k-1)*.64)
        if j%2==0:
            b=tone(chord[-1]+12,4.0,"bell")
            put(start+1.7,b,.036,.5 if j%4==0 else -.5)
            put(start+2.05,b,.01,-.6)
def drums(beat,final=False):
    def compose(put):
        for i in range(64):
            if i%4 not in ((0,1,2,3) if final else (0,2,3)):continue
            duration=.54 if i%4==0 else .31
            t=np.arange(round(duration*RATE))/RATE
            freq=48 if final else 52
            x=2*np.pi*(freq*t+52*(1-np.exp(-t*22))/22)
            # Frame drums: a low thump and quiet short skin texture.
            noise=rng.uniform(-1,1,len(t))
            sound=(np.sin(x)*np.exp(-t*10)+.15*noise*np.exp(-t*24))*np.minimum(1,t/.009)*np.clip((duration-t)/.06,0,1)
            amp=(.22 if final else .175) if i%4==0 else .072
            put(i*beat,sound,amp,(-.2 if i%2 else .2))
            if final and i%8==7:
                rt=np.arange(round(.36*RATE))/RATE
                metal=(np.sin(2*np.pi*410*rt)+.3*np.sin(2*np.pi*681*rt))*np.exp(-rt*17)*np.minimum(1,rt/.007)*np.clip((.36-rt)/.04,0,1)
                put((i+.5)*beat,metal,.04,-.45)
    return compose
def alarm(put):
    for j in range(4):
        for offset,amp,f in [(0,.13,48),(.23,.07,63)]:
            t=np.arange(round(.38*RATE))/RATE
            signal=np.sin(2*np.pi*(f*t+30*(1-np.exp(-t*40))/40))*np.exp(-t*12)*np.minimum(1,t/.018)*np.clip((.38-t)/.05,0,1)
            put(j*1.2+offset,signal,amp)
    put(0,tone(36,4.8),.035)
def victory(put):
    voicing=[(38,57,62,65),(34,57,62,65),(36,55,60,64),(38,57,62,65)]
    for i,chord in enumerate(voicing):
        start=.14+i*1.7
        for k,n in enumerate(chord):
            put(start+k*.05,tone(n,2.4),.067 if k==0 else .049,(k-1.5)*.27)
        put(start+.16,tone(chord[-1]+12,2.6,"bell"),.045,.52 if i%2 else -.52)
    put(5.7,tone(74,3.1,"bell"),.065)
output("curse-calm",38.4,calm)
output("curse-pulse",57.6,drums(.90))
output("curse-finale-pulse",38.4,drums(.60,True))
output("curse-alarm",4.8,alarm)
output("curse-victory",9.0,victory)
