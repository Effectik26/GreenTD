"""Original synthesized GreenTD Curse soundtrack, deterministic, no samples.
Run with numpy and ffmpeg to regenerate the two local Vorbis loops.
"""
import math
import pathlib
import subprocess
import tempfile
import wave
import numpy as np

RATE=32000
HERE=pathlib.Path(__file__).resolve().parent/"public"
rng=np.random.default_rng(93017)
def hz(n): return 440*2**((n-69)/12)
def synth(final=False):
    beat=.60 if final else .90
    length=32*beat*2
    N=round(length*RATE)
    out=np.zeros((N,2),dtype=np.float32)
    def mix(start,sig,pan=0,amp=1):
        frames=np.arange(round(start*RATE),round(start*RATE)+len(sig))%N
        # circular mix lets natural reverb tails cross the seam
        left,right=(math.sqrt((1-pan)/2),math.sqrt((1+pan)/2))
        np.add.at(out[:,0],frames,sig*amp*left)
        np.add.at(out[:,1],frames,sig*amp*right)
    def note(n,start,dur,amp,pan=.0,voice="string"):
        t=np.arange(round(dur*RATE))/RATE
        f=hz(n)
        x=2*np.pi*f*t
        if voice=="bell":
            sig=(np.sin(x)+.25*np.sin(2.01*x)+.14*np.sin(3.97*x))*np.exp(-t*1.75)
            env=np.minimum(1,t/.009)*np.clip((dur-t)/.22,0,1)
        elif voice=="bass":
            sig=np.sin(x)+.2*np.sin(2*x)+.08*np.sin(3*x)
            env=np.sin(np.pi*np.clip(t/dur,0,1))**1.2
        else:
            sig=(np.sin(x+.14*np.sin(2*np.pi*.68*t))+
                 .23*np.sin(2*x+.11*np.sin(2*np.pi*.76*t))+
                 .12*np.sin(3.003*x))/1.35
            env=np.sin(np.pi*np.clip(t/dur,0,1))**1.6
        mix(start,sig*env,pan,amp)
        if voice=="bell":
            for delay,level in [(.19,.14),(.33,.10),(.54,.055)]:
                mix(start+delay,sig*env,-pan,amp*level)
    # Distinct but related D-minor and suspended chords, no borrowed melody.
    chords=[(38,53,57,60),(34,50,53,57),(41,53,60,64),(36,52,55,62),
            (38,53,57,64),(43,53,58,62),(34,53,57,60),(33,52,57,62)]
    melody=[(0,2),(2.5,1),(5.75,3),(8,0),(11,2),(14.5,1),
            (18,3),(21.5,2),(25,1),(29.25,3),(31.3,2)]
    for repeat in range(2):
        offset=repeat*beat*32
        for j,chord in enumerate(chords):
            start=offset+j*4*beat
            note(chord[0],start,beat*4.8,.115 if final else .095,voice="bass")
            for k,n in enumerate(chord[1:]):
                note(n,start-.20+k*.16,beat*5.1,.032 if final else .045,pan=(k-1)*.58)
            if final:
                note(chord[0]+12,start+beat*2,beat*1.95,.065,voice="bass")
        for i,(b,k) in enumerate(melody):
            chord=chords[int(b/4)]
            n=chord[1+min(2,k)] + (12 if i%3!=2 else 0)
            note(n,offset+b*beat,2.85 if final else 3.7,.055 if final else .047,
                 pan=(-.44 if i%2 else .44),voice="bell")
        if final:
            # Quiet synthesized frame drums and soft metal strikes.
            for b in range(32):
                if b%4 not in (0,2,3): continue
                t=np.arange(round(.47*RATE))/RATE
                phase=2*np.pi*(55*t+48*(1-np.exp(-t*28))/28)
                click=rng.uniform(-1,1,len(t))
                sig=(np.sin(phase)*np.exp(-t*12)+.11*click*np.exp(-t*31))*np.minimum(1,t/.003)
                mix(offset+b*beat,sig,(-.12 if b%2 else .12),.083 if b%4==0 else .035)
    # Conservative gain, gentle soft clipping, no sudden peaks.
    out=np.tanh(out*1.8)
    out*=.39/max(.39,float(np.max(np.abs(out))))
    return np.asarray(np.clip(out,-1,1)*32767,dtype="<i2")

for final,name in [(False,"curse-theme"),(True,"curse-finale")]:
    pcm=synth(final)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name,"wb") as f:
            f.setnchannels(2);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(pcm.tobytes())
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",tmp.name,"-c:a","libvorbis","-q:a","3",str(HERE/(name+".ogg"))],check=True)
