// A single stereo voice with a falling fifth, a glass overtone and an
// asymmetric tail. Bake once per cue, then use the normal field voice pool.
export const isChaosCue=key=>key==="rift1" || key==="rift2" || key==="rift3";
export function renderRift(ctx,key){
  const nova=key==="rift2", awaken=key==="rift3";
  const hz=48000, d=awaken?1.8:nova?1.16:.64, size=Math.floor(hz*d);
  const buffer=ctx.createBuffer(2,size,hz);
  const tau=2*Math.PI,f0=awaken?82.41:nova?55:110;
  for(let side=0;side<2;side++){
    const data=buffer.getChannelData(side);
    for(let i=0;i<size;i++){
      const t=i/hz, x=t/d;
      const envelope=Math.min(1,t/.012)*(1-x)**2;
      const pulse=f0*t+(nova?14:7)*(1-Math.exp(-21*t));
      const bass=Math.sin(tau*pulse)*.35+Math.sin(tau*(pulse*.5))*.19;
      const s=t-side*.0045, drift=1+side*.004;
      const rim=s>0?Math.sin(tau*drift*(s*f0*4+4*(1-Math.exp(-38*s)))+
        1.93*Math.sin(2131*s)*Math.exp(-38*s))*.135*Math.exp(-9*s):0;
      const tail=Math.sin(tau*f0*drift*3*t)*.12+Math.sin(tau*f0*drift*5*t)*.069;
      let echo=0;
      for(let j=0;j<3;j++){
        const u=t-(awaken?.17:.083)*(j+1)-(side===j%2?.019:0);
        if(u>0)echo+=Math.sin(tau*u*drift*f0*[4,6,9][j])*Math.min(1,u/.038)*Math.exp(-5*u);
      }
      data[i]=envelope*(bass+rim+tail+(awaken?.19:.095)*echo);
    }
  }
  return buffer;
}
