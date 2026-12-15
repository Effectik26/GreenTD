from pathlib import Path
def update(f,*pairs):
 p=Path('app/public/'+f+'.mjs')
 s=p.read_text()
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s)
update('surfaces',('float m,float a','float m'),('radius,.0)','radius)'),('float x=uv.x-.12,cell=floor(x/.37),seed=hash(cell),cx=abs(fract(x/.37)-.5);','float x=uv.x-.29,cell=floor(x/.66+.5),seed=hash(cell),cx=abs(fract(x/.66+.5)-.5);'),('float peak=1.11+abs(x)*.54-2.1*seed;', 'float peak=1.08+abs(cell)*.42-1.34*seed-.58*step(abs(cell),.1);'),('peak+cx*3.-1.07','peak+cx*2.7-1.03'),('keep*=step(abs(x),3.07);','''keep*=step(abs(x),2.84);
 keep=max(keep,step(1.09+.186*abs(x)+.36*seed,uv.y)*step(abs(x),2.52));
 float foot=.94+pow(abs(x)*.28,1.4)+.72*cloud(uv*.53);
 keep=max(keep,smoothstep(foot-.07,foot,uv.y));'''),('float bridge=smoothstep(1.65,1.72,uv.y)*step(uv.y,2.03+3.*pow(abs(fract(x*.42)-.5),2.));','''float arch=abs(fract(x*.398)-.5);
 float bridge=smoothstep(1.65,1.72,uv.y)*step(1.61,uv.y)*
 (1.-smoothstep(2.03,2.12,uv.y-4.*arch*arch))*smoothstep(-12.,-9.,x);
 bridge=max(bridge,step(.423,arch)*step(1.72,uv.y)*smoothstep(-12.,-9.,x));'''),('col=mix(col,silhouette,max(keep,bridge));','''col=mix(col,silhouette,max(keep,bridge));
 float nearer=2.58+1.93*cloud(vec2(uv.x*.105,uv.y*.177))+.65*sin(.83*uv.x);
 col=mix(col,vec3(.009,.019,.034)+haze*.022,smoothstep(nearer-.11,nearer,uv.y));'''),('27.6,-20.8','27.6,-22.1'),('foam*.64+wake*.38','foam*.58+wake*.147'),('sheet.rotation.x','sheet.renderOrder=4;sheet.rotation.x'),('vec3(.002,.143,.205)','vec3(.003,.12,.177)'))
update('dusk',('1.47-.53*N','1.72-.47*N'),('.94-.27*N-.18*R','1.15-.17*N-.14*R'),('.146-.056*N','.17-.038*N'),('2.72+.73*sunCycle.y','2.24+.48*sunCycle.y'),(' #include <opaque_fragment>', ''' outgoingLight+=vec3(.009,.012,.019)*(.87+.37*sunCycle.y);
 #include <opaque_fragment>'''))
update('biome',('vec3(.57,.405,.548)','vec3(.86,.674,.77)'),('margin*aoG','margin*(.32+.68*aoG)'),('const value = br*t','const value = br*t*(pine?1.98:1.37)'))
update('ward',(' for(const side of [-1,1]){\n const x=side*d\n if(x>0)continue\n',''),(',.052,.195)\n }\n }',',.052,.195)\n }'))
update('cast',('  if (p && p.id !== id) {','''  let carry,heading;
  if (p && p.id !== id) {
    if(p.anim===p.actions[clip])carry=p.anim.time/p.anim.getClip().duration;
    heading=p.facing;'''),('    group.add(p.root);','    p.facing=heading;group.add(p.root);'),('    if (clip === "death") {','    if(carry!=null)a.time=carry*a.getClip().duration;\n    if (clip === "death") {'),('} else if (clip !== "death")','} else if (clip !== "death" && carry==null)'))
update('scene',('  function frame(ms) {','''  let redMoon;
  function frame(ms) {'''),('    if(e.code==="F9"','''    if(e.code==="Escape")document.documentElement.classList.remove("panorama")
    if(e.code==="F9"'''),('if(!book)document.body.style.setProperty("--redMoon",lightState.value.z.toFixed(2))','''if(!book && redMoon!==Math.round(lightState.value.z*50)){
      redMoon=Math.round(lightState.value.z*50);
      document.body.style.setProperty("--redMoon",String(redMoon/50))
    }'''),('if (s?.phase === "lost" || s?.phase === "won") {','''if (s?.phase === "lost" || s?.phase === "won") {
      document.documentElement.classList.remove("panorama")'''),('flyHeight(k) * (1 - f)','flyHeight(k) * (1 - f*f)'),('    return true;\n  });\n  s.walls','''    if(quality>0 && f>.35){
     for(let j=0;j<3;j++){
       const a=u.id*.71+j*2.094, d=(f-.33)*size[k];
       gem(shine+0xe39250,u.pos[0]+d*Math.sin(a),d*(1.3+.42*j),u.pos[1]+d*Math.cos(a),.105*(1-f),.24*(1-f),.115*(1-f))
     }
    }
    return true;
  });
  s.walls'''),('        glow(0xff7326, ...v, 0.742);','''        glow(0xff7326, ...v, .88);
        if(quality>0)for(let j=0;j<5&&a>.035*j;j++){
          let tail=path(a-.035*j),r=.135-.021*j;
          tail[2]+=.056*sin(j*2+t*15);
          orb(shine+(j<2?0xffc463:0xee5216),...tail,r);
        }'''),('        orb(shine + c, ...v, 0.174);','''        if(p.k===2){
          fang(shine+0xbdeaff,b,v,.175);
          if(quality>0)for(let j=-1;j<=1;j+=2)gem(shine+c,b[0]+j*.134,b[1]-.13,b[2]+j*.1,.072,.215,.062,t*3,j*.5)
        }else orb(shine+c,...v,.174);'''))
update('towers',('0x176f98, 0x923128, 0x0f799a, 0x6b3080, 0x1a794d, 0x18446c, 0xb63633','0x225477, 0x7b2333, 0x165b7c, 0x562858, 0x275049, 0x233a56, 0x812435'),('  const n = arc ? 5 : 6;', '''  const n = arc ? 5 : 6;
  if(l>=3)radial(n,.702,.21,()=>{
   bevel(iron,0,.054,0,.213,.175,.214);
   bar(trim,[0,.132,.041],[0,.374,-.097],.054);
   gem(shine+pane,0,.126,.088,.095,.125,.061)
  },PI/n)'''))

