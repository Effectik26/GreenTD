import { merchantConfig } from "./merchant-config.mjs";
import * as T from "./three.js";
import { batch, begin, end, part, joint, box, bevel, drum, orb, gem, rim, taper, bar, shadow, glow, shine, PI } from "./forge.mjs";

const sites = Object.freeze({
  moonfall:Object.freeze([15,5]), solo:Object.freeze([18,-7.5]), duo:Object.freeze([4,-9.5]), trio:Object.freeze([4,11]),
  pass:Object.freeze([4,-18]), demo:Object.freeze([14.5,-8]), "south-study":Object.freeze([4.5,-14.25]),
});
export function merchantSite(map) { return sites[map] ?? null; }
export function activeMerchant(s) {
  return !!(merchantConfig.enabled && s?.merchant && s.elapsed+1e-6 < s.merchant.until &&
    (s.phase === "prep" || s.phase === "fight") && merchantSite(s.map));
}
// Reserve the temporary display footprint in seeded terrain scatter only.
export function merchantClearing(map,x,z,crown=0) {
  const site=merchantSite(map);
  if (!site || !merchantConfig.enabled) return false;
  const dx=x-site[0], dz=z-site[1];
  return Math.abs(dx)<1.73+crown*.49 && dz>-1.23-crown*.32 && dz<1.18+crown*.82;
}
const yaw=-.17;
const TONES={
  teak:0x593423,edge:0x8a5735,wood:0x69442c,rust:0x382621,dark:0x292129,
  brass:0xbe8746,wire:0x714a27,leaf:0x89ba96,
  slate:0x575058,black:0x1d1d25,gold:0xefb857,warm:0xffc96e,
};
const {teak,edge,wood,rust,dark,brass,wire,leaf,slate,black,gold,warm}=TONES;
const flat=(rows)=>{
 const p=[], uv=[];
 for(const [a,b,c,d]of rows){
  p.push(...a,...b,...c,...a,...c,...d);uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(p,3));
 g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 return part(g);
};
// Draped canopy has two actual curved surfaces of pleated cloth. The short front slope
// leaves the face, lantern and counter visible from the game's top-down camera.
const shade=(x,z)=> 2.94-.31*((z+.40)/.96)**2-.061*(x/1.47)**2-.021*Math.cos(x*11.4);
const roofPanels=[];
for(let j=0;j<8;j++){
 const xa=-1.50+j*.375,xb=xa+.375,rows=[],xs=[xa,xa+.09375,xa+.1875,xa+.28125,xb];
 for(let i=0;i<4;i++)for(let k=0;k<8;k++){
  const z=-1.19+k*.185,e=z+.185,a=xs[i],b=xs[i+1];
  const p=[a,shade(a,z),z],q=[b,shade(b,z),z],r=[b,shade(b,e),e],s=[a,shade(a,e),e];
  rows.push([p,s,r,q], [q,r,s,p]);
 }
 roofPanels.push(flat(rows));
}
const pennant=flat([[[0,.31,0],[-.18,.04,.015],[-.14,-.15,0],[0,-.22,.014]],[[0,.31,0],[0,-.22,.014],[.14,-.15,0],[.18,.04,.015]]]);
const roofColors=[0x305b58,0x3c6961,0x413154,0x554065,0x574065,0x43365d,0x3c6660,0x305a51];
function crate(x,z,w,h,c=teak){
 bevel(rust,x,h*.50,z,w,h,w*.75);
 for(let i=0;i<4;i++){
  const t=(i-1.5)*w*.226;
  box(i%2?c:edge,x+t,h*.51,z+w*.367,w*.212,h*.87,.034);
  box(i%2?wood:c,x+t,h+.007,z,w*.212,.044,w*.73);
 }
 for(const v of [-1,1]){
  box(edge,x+v*w*.472,h*.52,z+w*.39,w*.075,h*.97,.042);
  box(edge,x,h*(.11+.77*(v+1)/2),z+w*.395,w*.95,.051,.047);
 }
 bar(wire,[x-w*.398,.105,z+w*.423],[x+w*.407,h-.087,z+w*.423],.061,.029);
}
function bottle(x,y,z,w,h,c,form=0){
 // Layered facets and a bright meniscus imply colored glass without transparent sorting.
 if(form===1){orb(c,x,y+h*.34,z,w*.93,h*.68,w*.93);}
 else if(form===2){gem(c,x,y+h*.36,z,w,h*.72,w*.86);}
 else {bevel(c,x,y+h*.38,z,w,h*.76,w*.91); }
 drum(c,x,y+h*.76,z,w*.38,h*.39,w*.38); drum(brass,x,y+h*.96,z,w*.455,h*.12,w*.455);
 drum(0xaf7845,x,y+h*1.022,z,w*.29,h*.115,w*.29);
 box(shine+c,x-w*.22,y+h*.49,z+w*.425,w*.064,h*.25,.012);
 if(form===1) rim(shine+c,x,y+h*.205,z,w*.77,.014,w*.77);
}
function lamp(x,y,z){
 box(black,x,y-.197,z,.28,.043,.271);box(brass,x,y+.172,z,.29,.065,.276);
 taper(wire,x,y+.228,z,.306,.06,.29);
 bevel(shine+warm,x,y,z,.189,.316,.178);
 for(const u of [-1,1])for(const v of [-1,1]) box(wire,x+u*.112,y,z+v*.102,.027,.337,.026);
 drum(brass,x,y+.296,z,.059,.106,.059);
}
function trader(){
 const x=.12,z=-.285, coat=0x242a32,lapel=0x566460,scarf=0x745078,skin=0xa47a5c, beard=0x958e85;
 taper(dark,x,.54,z,.68,.78,.48);
 for(const u of [-1,1]) bevel(rust,x+u*.158,.19,z+.062,.22,.225,.34);
 bevel(coat,x,1.12,z,.65,.65,.49);
 bevel(lapel,x,1.39,z,.70,.26,.51);
 bar(scarf,[x-.25,1.45,z+.189],[x+.15,1.29,z+.27],.10,.08);
 box(wire,x,1.02,z+.244,.53,.105,.051);box(gold,x-.045,1.02,z+.272,.123,.13,.033);
 bevel(beard,x,1.57,z+.135,.28,.35,.17);
 taper(skin,x,1.706,z+.088,.35,.37,.285);
 bevel(0x29252e,x,1.814,z-.04,.49,.47,.51);
 // Narrow shadowed face under a rounded pointed hood, beard and center nose.
 bevel(0x302031,x,1.786,z+.217,.285,.203,.035);
 for(const u of [-1,1]){
  orb(shine+0xffd8a5,x+u*.064,1.795,z+.245,.033,.023,.015);
  bar(lapel,[x+u*.197,1.885,z+.151],[x+u*.139,1.619,z+.225],.034,.043);
  bar(coat,[x+u*.231,1.395,z],[x+u*.351,1.235,z+.313],.188,.174);
  bar(lapel,[x+u*.351,1.235,z+.313],[x+u*.277,1.144,z+.62],.15,.143);
  bevel(skin,x+u*.279,1.152,z+.674,.127,.106,.157);
 }
 bevel(skin,x,1.752,z+.255,.076,.114,.074);
 gem(brass,x+.296,1.406,z+.218,.099,.128,.034,0,0,.23);
}
function stall(){
 shadow(0,.009,0,3.75,2.85);
 // Low cobble pavers and layered floor. No invisible walls or selection fields.
 for(let j=0;j<7;j++)for(let i=0;i<4;i++){
  const x=(j-3)*.413+.037*Math.sin(j*17+i),z=(i-1.48)*.42+.045*Math.cos(i*12+j*6);
  bevel([0x494048,0x575158,0x625756,0x5b5158][(j*3+i)%4],x,.045,z,.394,.087,.397, .09*Math.sin(i*5+j));
 }
 for(const x of [-1.26,1.26])for(const z of [-.94,.44]){
  bevel(slate,x,.117,z,.29,.20,.26);
  bevel(teak,x,1.37,z,.16,2.52,.17,-.044*Math.sign(x));
  box(edge,x-.026,1.43,z+.08,.047,2.36,.026);
  for(const y of [.31,1.07,2.39,2.62]) box(y===2.62?brass:wire,x,y,z,.185,.065,.19);
 }
 for(const x of [-1.26,1.26]){
  bar(wood,[x,2.46,-1.03],[x,2.53,.53],.095,.113);
  bar(teak,[x,2.10,-.93],[x,2.60,-.32],.101,.083);
  bar(teak,[x,2.16,.43],[x,2.62,-.01],.088,.072);
 }
 for(const z of [-1.04,.385]) box(edge,0,2.584,z,2.71,.139,.103);
 for(let i=0;i<roofPanels.length;i++) roofPanels[i](roofColors[i],0,0,0,1);
 for(let i=0;i<=8;i++){
  const x=(i-4)*.375;
  for(let j=0;j<6;j++){
   const z=-1.19+j*.2466,v=z+.2466;
   bar(i===0||i===8?brass:0x7e746a,[x,shade(x,z)+.011,z],[x,shade(x,v)+.011,v],i===0||i===8?.028:.011,.012);
  }
 }
 for(let i=0;i<8;i++){
  const x=(i-3.5)*.375;
  pennant(roofColors[i],x,shade(x,.295)-.126,.303,.95,.65,1);
  bar(brass,[x-.157,2.479,.317],[x,2.417,.328],.019,.022);
  bar(brass,[x,2.417,.328],[x+.157,2.479,.317],.019,.022);
 }
 bevel(rust,0,.61,.65,2.30,1.015,.56);
 for(let i=0;i<12;i++){
  const x=(i-5.5)*.181;
  box([teak,edge,wood,wood][i%4],x,.62,.941,.162,.825,.053);
  for(let j=0;j<2;j++) box(j?0x77523a:0x3b2a21,x+.031*j,.49,.971,.009,.405-.128*j,.006);
 }
 for(let i=0;i<6;i++) box(i%2?edge:wood,0,1.136,.33+i*.122,2.48,.12,.116);
 box(brass,0,1.142,1.007,2.46,.04,.027);
 bevel(0x56395f,0,.739,.991,.68,.385,.044);
 gem(brass,0,.739,1.022,.20,.222,.047);
 gem(leaf,0,.751,1.051,.097,.108,.027);
 for(const x of [-.90,.91]) bevel(wire,x,.27,.968,.162,.20,.039);
 // Deep display shelving, warm center face, and merchant stock.
 for(const x of [-.91,.93]){
  box(rust,x,1.30,-.907,.51,.082,.48);box(edge,x,1.714,-.911,.51,.082,.48);
  bottle(x-.129,1.753,-.819,.102,.22,0x738f68,1);
  bottle(x+.045,1.753,-.77,.115,.305,0x8053a8,2);
  bottle(x+.16,1.346,-.724,.11,.213,0xdc9348,0);
 }
 trader();
 const flasks=[[-.98,.663,.162,.305,0x6e43af,2],[-.763,.788,.162,.255,0x429e83,1],[-.60,.616,.132,.321,0x4788ad,0],[-.448,.855,.102,.192,0xb05c39,1],[.749,.796,.152,.262,0xeaa74d,1],[.931,.735,.155,.348,0x7158a8,2],[1.084,.840,.101,.193,0x59a889,1]];
 for(const [x,z,w,h,c,f] of flasks) bottle(x,1.203,z,w,h,c,f);
 bevel(rust,.46,1.22,.786,.31,.049,.216, .25);
 bevel(0xc6a46d,.46,1.252,.786,.277,.021,.192, .25);
 for(let j=0;j<3;j++) box(0x493d31,.45,1.265,.74+j*.039,.191,.009,.012,.25);
 crate(-1.415,-.23,.57,.435);crate(1.38,-.31,.53,.317);crate(-1.36,.548,.44,.254,wood);
 // Suspended octagonal guild sign, engraved with a glass flask glyph.
 bar(brass,[1.25,2.479,.426],[1.714,2.479,.627],.068,.07);
 for(const u of [-1,1]) bar(wire,[1.524+u*.103,2.468,.591],[1.524+u*.103,2.243,.617],.018,.026);
 gem(wire,1.523,2.035,.627,.472,.469,.133,0,0,.785);
 gem(brass,1.523,2.035,.697,.423,.411,.055,0,0,.785);
 drum(0x20534e,1.52,2.04,.736,.337,.048,.337,0,PI/2);
 orb(gold,1.523,1.998,.768,.134,.143,.039);box(gold,1.522,2.078,.769,.055,.113,.032);
 box(gold,1.522,2.133,.772,.087,.024,.03);
 glow(0xffbe69,-1.33,1.874,.558,.86);
 lamp(-1.33,1.886,.55);bar(wire,[-1.33,2.169,.548],[-1.259,2.55,.443],.021,.019);
 lamp(.725,1.73,-.927);glow(0xdc914f,.725,1.72,-.91,.44);
}
export function createMerchantStage(parent) {
  const holder=new T.Group();holder.visible=false;holder.name="Wandering alchemist · temporary trader";parent.add(holder);
  let batches;
  return {
    update(s){
      const active=activeMerchant(s);
      holder.visible=active;
      if(!active) return;
      if(!batches){
        batches=batch(holder);
        begin(batches);joint(0,0,0,yaw,0,0,1,stall);end();
      }
      const [x,z]=merchantSite(s.map);holder.position.set(x,0,z);
    }
  };
}
