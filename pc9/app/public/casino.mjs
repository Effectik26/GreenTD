import {isHeartFamily} from "./heart-family-maps.mjs";
import * as T from './three.js'
import {heartDealerPose} from './heart-casino-v9.mjs'
import {prepareHeartActorLighting} from './heart-actor-light.mjs'
export function casino(){
const root=new T.Group(),pi=Math.PI,P=pi*2,S=Math.sin,C=Math.cos
const flags=[],hanging=[];
function group(p,x,y,z){let g=new T.Group;p.add(g);g.position.set(x,y,z);return g}
function mat(color,metalness=0,glow=0){return new T.MeshStandardMaterial({color,metalness,roughness:metalness?.34:.73,emissive:glow?color:0,emissiveIntensity:glow,side:T.DoubleSide})}
const gold=mat(0xe99630,.72),edge=mat(0xffcb64,.58),dark=mat(0x281421,.25),wood=mat(0x652917),wine=mat(0x9e1034),purple=mat(0x45126c),plum=mat(0x570e42),lit=mat(0xff950f,0,3),bone=mat(0xffdfac),violet=mat(0xb01aff,.25,1),skin=mat(0x899739),black=mat(0x120918),coat=mat(0x53182e)
function mesh(p,m,g,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
function box(p,m,x,y,z,a,b,c){return mesh(p,m,new T.BoxGeometry(a,b,c),x,y,z)}
function ball(p,m,x,y,z,a,b=a,c=a){let o=mesh(p,m,new T.SphereGeometry(1,18,12),x,y,z);o.scale.set(a,b,c);return o}
function cy(p,m,x,y,z,r,h,t=r,n=24){return mesh(p,m,new T.CylinderGeometry(t,r,h,n),x,y,z)}
function ring(p,m,x,y,z,r,w){return mesh(p,m,new T.TorusGeometry(r,w,10,64),x,y,z)}
function line(p,m,w,...points){return mesh(p,m,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),20,w,8))}
function label(p,str,x,y,z,w,h,color='#ffda77',glow=.4){
let a=document.createElement('canvas');a.width=768;a.height=256;let c=a.getContext('2d');c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold 194px serif';c.shadowColor='#ff7500';c.shadowBlur=12;c.fillText(str,384,139,730)
let map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;let o=mesh(p,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:new T.Color(1+glow,1+glow,1+glow)}),new T.PlaneGeometry(w,h),x,y,z);o.castShadow=false;return o}
function jewel(p,m,x,y,z,r){let o=mesh(p,m,new T.OctahedronGeometry(r),x,y,z);o.scale.y=1.65;return o}
function lamp(p,x,y,z){
const hook=group(p,x,y+.25,z);hook.name="Swinging lantern";hanging.push(hook);
cy(hook,lit,0,-.25,0,.084,.21,.11,6)
for(let d of [-1,1]){cy(hook,gold,0,-.25+d*.125,0,.125,.047,.125,6);for(let e of [-1,1])cy(hook,wood,d*.073,-.25,e*.066,.012,.24)}
cy(hook,gold,0,-.06,0,.135,.115,.02,6)}
function banner(p,y,z,w,h){
const flag=group(p,0,y,z);flag.name="Breeze banner";flags.push(flag);
for(let [m,k,f] of [[gold,1,0],[purple,.927,.012]]){
let a=new T.Shape();a.moveTo(-w*k/2,0);a.lineTo(w*k/2,0);a.lineTo(w*k/2,-h*k*.77);a.lineTo(0,-h*k);a.lineTo(-w*k/2,-h*k*.77);mesh(flag,m,new T.ShapeGeometry(a),0,0,f)}
label(flag,'♠',0,-h*.42,.023,w*2.4,w*.78)}
// Pleated panels tensioned between the poles
function cloth(g,i,roof){
let a=[],ix=[],n=28
for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
let u=k/n,t=j/n,v=(u-.5)*P/12,b=S(pi*u),r=roof?.09+1.89*t**1.65:1.89+.31*t*t
r+=b*(.052*C(6*pi*u)-.079)*(roof?t:1)
a.push(r*S(v),roof?3.99-1.36*t-.109*b*t:2.63*(1-t),r*C(v))
let q=j*(n+1)+k;if(k*j)ix.push(q-n-2,q-1,q,q-n-2,q,q-n-1)}
let geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(ix);geo.computeVertexNormals();mesh(g,[wine,plum,purple,plum][i%4],geo)}
cy(root,dark,0,.044,0,2.04,.09,2.04,12)
const roofRotor=group(root,0,0,0);roofRotor.name="Rotating casino canopy";
for(let i=0;i<12;i++){
let g=group(root,0,0,0);g.rotation.y=i*P/12
let rg=group(roofRotor,0,0,0);rg.rotation.y=i*P/12
cloth(rg,i,true);if(i>1&&i<11)cloth(g,i,false)
line(rg,gold,.033,[.025,3.99,.09],[.18,3.28,.66],[.51,2.63,1.912])
line(rg,gold,.055,[-.51,2.63,1.912],[0,2.52,1.84],[.51,2.63,1.912])
jewel(rg,edge,.51,2.645,1.912,.079)
if(i>1&&i<11){
line(g,wood,.061,[.51,2.63,1.91],[.56,.03,2.13])
if(i%2===0)banner(g,2.54,1.99,.55,1.11)
if(i%2===1)lamp(g,0,2.15,2)
cy(g,wood,0,.22,2.07,.265,.44,.24,10);for(let h of [.08,.39])cy(g,gold,0,h,2.07,.27,.046,.27,10)}
if(i%3===2){
let horn=group(g,0,2.39,1.81);for(let j=0;j<12;j++){
let t=j/12,o=cy(horn,j===1||j===5?gold:bone,0,.65*(1-C(t*1.6)),.64*S(t*1.6),.21*(1-t),.102,.21*(1-t-1/12));o.rotation.x=1.57-t*1.6}}
}
cy(roofRotor,gold,0,3.72,0,.44,.38,.092,12);jewel(roofRotor,edge,0,4.08,0,.16)
for(let d of [-1,1]){
let p=group(root,d*1.31,0,1.37);cy(p,wood,0,1.32,0,.092,2.64)
for(let h of [.17,1.35,2.55])cy(p,gold,0,h,0,.128,.115)
for(let j=0;j<6;j++)line(p,j%2?plum:wine,.155,[d*(j*.14-.33),2.53,.015],[d*(.17+j*.092),1.49,-.08],[d*(.09+j*.13),.16,-.11])
{line(p,dark,.019,[0,2.56,0],[-d*.419,2.064,.03],[-d*.84,2.56,0]);for(let j=0;j<7;j++){let u=j/3-1;ball(p,lit,-d*.14*j,2.044+.496*u*u*(2-Math.abs(u)),.032,.036)}}
lamp(p,d*.39,1.41,.24)}
box(root,wine,0,.101,2.11,1.48,.04,1.22)
for(let d of [-1,1])box(root,gold,d*.69,.126,2.11,.038,.01,1.2)
label(root,'♦',0,.129,2.34,1.5,.54).rotation.x=-pi/2
for(let i=-6;i<=6;i++)box(root,i%2?wood:dark,i*.172,.43,1.49,.165,.78,.47)
for(let y of [.15,.837]){box(root,wood,0,y,1.51,2.39,.125,.66);box(root,gold,0,y,1.852,2.4,.036,.03)}
box(root,plum,0,.46,1.761,1.04,.59,.047);label(root,'♦ ♢ ♦',0,.48,1.79,.91,.33)
lamp(root,-.944,1.063,1.57)
for(let j=0;j<5;j++)for(let k=0;k<=j;k++)cy(root,edge,.48+j*.115,.923+k*.033,1.63+.065*S(j*3),.082,.03)
{
let sign=group(root,0,2.79,1.91)
for(let [m,w,h,z] of [[dark,2.37,.79,0],[gold,2.31,.735,.04],[wood,2.22,.646,.084],[edge,2.08,.565,.11],[dark,2.04,.533,.12]])box(sign,m,0,0,z,w,h,.079)
label(sign,'КАЗИНО',0,0,.17,1.99,.52,'#ffb32a',2)
for(let d of [-1,1]){
for(let i=-3;i<=3;i++)ball(sign,lit,i*.36,d*.344,.123,.035)
let dice=group(sign,d*.212,.484,.076);dice.rotation.set(.36,d*.45,d*-.32);box(dice,lit,0,0,0,.337,.337,.337)
for(let k=0;k<3;k++){let f=group(dice,0,0,0);f.rotation.set(k===1?-pi/2:0,k===2?-d*pi/2:0,0)
for(let j of [-1,1])for(let b of [-1,1])if(k!==1||j===b)ball(f,wood,.086*j,.086*b,.17,.034,.034,.012)
if(d>0)ball(f,wood,0,0,.17,.033,.033,.012)}}}
let stand=group(root,1.61,1.39,1.89);stand.rotation.y=-.25
cy(stand,wood,0,-.6,-.12,.07,1.56)
let wheel=group(stand,0,0,0)
for(let i=0;i<6;i++){
let a=i*pi/3;mesh(wheel,i%2?purple:plum,new T.CircleGeometry(.61,16,a+pi/3,pi/3))
let arm=group(wheel,0,0,0);arm.rotation.z=a;box(arm,gold,.144,.25,.015,.019,.59,.027).rotation.z=-pi/6
label(wheel,['♦','♣','?','♠','★','♢'][i],-.365*S(a),.365*C(a),.045,.84,.288)}
ring(wheel,gold,0,0,0,.607,.056);ring(wheel,edge,0,0,.05,.598,.012)
ball(stand,gold,0,0,.079,.124);jewel(stand,edge,0,.636,.095,.089)
{
let chest=group(root,1.57,.26,2.12);chest.rotation.y=-.28
box(chest,wood,0,0,0,.87,.43,.51);cy(chest,purple,0,.206,0,.259,.87).rotation.z=pi/2
for(let d of [-1,1]){ring(chest,gold,d*.318,.205,0,.256,.033).rotation.y=pi/2;box(chest,gold,0,d*.178,0,.904,.053,.546)}
box(chest,edge,0,.124,.294,.121,.164,.062)}
let keg=group(root,-1.81,0,1.68)
cy(keg,wood,0,.43,0,.339,.808,.339,14)
for(let y of [.12,.29,.686,.832])cy(keg,gold,0,y,0,.36,.049,.36,14)
ball(keg,mat(0xb97442),.4,.293,.526,.337,.317,.291);cy(keg,wood,.4,.589,.526,.09,.111,.138)
label(keg,'♣',.4,.315,.823,.84,.308,'#36111b',0)
for(let j=-1;j<=1;j++)jewel(keg,violet,j*.173+.14,.846,0,j?.141:.241)
for(let d of [-1,1]){let g=group(root,1.455*d,2.611,1.83);g.rotation.y=d*.47;banner(g,0,0,.466,.861)}
// Dealer
const olive=mat(0x566021),lip=mat(0x677021),leather=mat(0x351526),iris=mat(0xffb221,0,.68)
let body=group(root,-.123,.89,.843)
ball(body,coat,0,.23,0,.662,.556,.372)
ball(body,leather,0,.12,.18,.402,.374,.221)
let head=group(body,0,.71,.217);const eyes=[],arms={};
const jaw=group(head,0,0,0);jaw.name='Animated lower jaw';
ball(head,skin,0,.019,0,.367,.39,.296)
ball(head,skin,0,-.171,.094,.35,.261,.269)
ball(jaw,lip,0,-.237,.21,.284,.136,.177)
ball(jaw,skin,0,-.29,.211,.273,.118,.169)
const mouth=ball(head,black,0,-.174,.338,.236,.096,.065);mouth.rotation.z=.11
for(let i=-3;i<=3;i++){
 let x=.05*i,y=-.141+.0036*i*i+.005*i,z=.395-.003*i*i
 ball(head,i===-2?edge:bone,x,y,z,.026,.032,.016).rotation.z=i*.045
 ball(jaw,bone,x,-.229+.0034*i*i+.005*i,z-.012,.023,.018,.012)
}
for(let d of [-1,1]){
 let ear=cy(head,skin,d*.387,.056,0,.135,.328,0);ear.rotation.z=-d*1.02
 ball(head,olive,d*.377,.041,.075,.107,.048,.021).rotation.z=d*.5
 ring(head,gold,d*.384,-.058,.069,.06,.015)
 ball(head,skin,d*.235,-.05,.185,.123,.089,.104)
 line(head,olive,.009,[d*.124,-.041,.343],[d*.206,-.08,.312],[d*.24,-.14,.288])
 let tusk=cy(head,bone,d*.198,-.162+d*.016,.369,.048,.163,0);tusk.rotation.z=d*.136
 ball(head,lip,d*.204,-.232+d*.016,.352,.059,.033,.05)
 let eye=group(head,d*.143,.053,.254);eye.rotation.z=d*.227;eyes.push(eye)
 ball(eye,olive,0,-.008,0,.106,.066,.042)
 ball(eye,bone,0,0,.012,.08,.045,.037)
 ball(eye,iris,-d*.013,0,.047,.031,.036,.01)
 ball(eye,black,-d*.013,0,.056,.016,.028,.009)
 ball(eye,bone,-d*.013-.007,.012,.064,.007)
 ball(head,skin,d*.152,.139,.227,.17,.071,.077).rotation.z=d*.3
 line(head,leather,.022,[d*.046,.071,.322],[d*.158,.109,.305],[d*.25,.15,.251],[d*.293,.126,.184])
 line(body,coat,.084,[d*.498,.498,.17],[d*.41,.531,.259],[d*.174,.101,.39])
 line(body,gold,.014,[d*.537,.493,.244],[d*.445,.512,.34],[d*.206,.085,.469])
 for(let j=0;j<10;j++){let u=j/10;let link=ring(body,edge,d*.371*u,.135+.307*u*u,.431-.062*u,.024,.007);link.rotation.y=j%2?.88:0}
 const firstArmChild=body.children.length;
 ball(body,skin,d*.665,.302,.067,.242,.251,.275)
 ball(body,coat,d*.583,.409,.028,.23,.245,.294).rotation.z=d*.36
 line(body,skin,.191,[d*.668,.277,.152],[d*.73,.18,.331],[d*.49,.144,.644])
 let cuff=group(body,d*.602,.16,.525);cuff.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-d*.62,-.09,.78).normalize())
 cy(cuff,leather,0,0,0,.234,.166)
 for(let j of [-1,1])cy(cuff,gold,0,j*.078,0,.244,.027)
 for(let i=0;i<10;i++)ball(cuff,edge,.234*S(i*.628),0,.234*C(i*.628),.024)
 ball(body,skin,d*.432,.143,.706,.181,.134,.163)
 for(let j=0;j<4;j++){
 let x=d*(.307+j*.075),y=.132-.008*j,z=.853-.012*j
 ball(body,skin,x,y,z,.049,.087,.057).rotation.x=-.22
 ball(body,olive,x,y-.033,z+.05,.031,.03,.01)
 if(j===2)cy(body,gold,x,y+.014,z,.058,.026)
 }
 ball(body,skin,d*.293,.205,.776,.072,.116,.072).rotation.z=d*.58
 // Pivot each existing shoulder/arm/hand as one articulated limb.
 const children=body.children.slice(firstArmChild);
 const arm=group(body,d*.665,.302,.067);arm.name=d<0?'Left shoulder':'Right shoulder';arms[d]=arm;
 for(const child of children){body.remove(child);arm.add(child);child.position.sub(arm.position);}
}
jewel(body,gold,0,.122,.446,.071);jewel(body,violet,0,.123,.469,.048)
ball(head,skin,0,.02,.294,.086,.135,.086)
ball(head,skin,0,-.032,.331,.132,.076,.111)
for(let d of [-1,1])ball(head,olive,d*.067,-.067,.414,.026,.014,.012)
let hat=group(head,0,.288,0);hat.rotation.z=-.153
cy(hat,black,0,0,0,.427,.053);cy(hat,leather,0,.166,0,.25,.332,.313)
for(let [y,r] of [[0,.425],[.336,.314],[.102,.276],[.034,.268]])ring(hat,gold,0,y,0,r,.011).rotation.x=pi/2
cy(hat,wine,0,.069,0,.27,.07,.279);jewel(hat,gold,0,.083,.274,.062);jewel(hat,violet,0,.083,.293,.036)
let cards=group(arms[1],.431-arms[1].position.x,.141-arms[1].position.y,.778-arms[1].position.z);const cardY=cards.position.y
for(let m of [wine,plum,purple,wood,gold,dark,coat,skin]){
m.onBeforeCompile=s=>{
s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localP=position;')
s.fragmentShader=`varying vec3 localP;
float hashP(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float nP(vec3 p){vec3 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
return mix(mix(mix(hashP(a),hashP(a+vec3(1,0,0)),u.x),mix(hashP(a+vec3(0,1,0)),hashP(a+vec3(1,1,0)),u.x),u.y),mix(mix(hashP(a+vec3(0,0,1)),hashP(a+vec3(1,0,1)),u.x),mix(hashP(a+vec3(0,1,1)),hashP(a+vec3(1)),u.x),u.y),u.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 p=localP*${m===wood?'vec3(6,108,43)':'vec3(12)'};
diffuseColor.rgb*=.57+.39*nP(p)+.24*nP(p*3.)+.18*nP(p*19.);`)
};m.customProgramCacheKey=()=>m===wood?'grain':'cloth'}
for(let d of [-1,1]){
let g=group(root,d*1.18,0,1.86)
cy(g,wood,0,1.404,0,.046,2.71)
for(let y of [.128,1.21,2.57])cy(g,gold,0,y,0,.065,.102)
jewel(g,edge,0,2.846,0,.087)
}
for(let i=-1;i<=1;i++){let card=group(cards,0,0,i*.019);card.rotation.z=i*.49;box(card,edge,0,.178,0,.199,.307,.021);box(card,purple,0,.178,.012,.18,.287,.01);label(card,'♦',0,.205,.025,.452,.16)}
// The Heart map is drawn straight into the framebuffer, not the old HDR
// dealer masking pass. Keep all dealer materials opaque. A warm lantern
// inside the opening illuminates the face and hands, even beneath the roof.
body.name="Ogre dealer";body.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.material.opacity=1;o.material.transparent=false;}});
const dealerLamp=new T.PointLight(0xffbf80,2.2,3.2,2);
dealerLamp.position.set(-.1,2.16,2.10);root.add(dealerLamp);
const dealerFill=new T.PointLight(0xf8dcae,.65,2.85,2);
dealerFill.position.set(.7,1.52,1.72);root.add(dealerFill);
// One transparent floor pass. Distance to the marquee rail and chase bulbs in world units.
const clock={value:0}
const rail=new T.ShaderMaterial({
 uniforms:{clock},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
 vertexShader:`varying vec2 pos;
 void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 pos;uniform float clock;
 void main(){
 vec2 p=pos; float a=atan(p.y,p.x),r=length(p),d=r-2.98;
 float w=max(fwidth(r),.001);
 vec3 amber=vec3(1.,.32,.023),pink=vec3(.49,.034,1.);
 float chase=pow(.5+.5*cos(3.*a-2.3*clock),6.);
 float pulse=.9+.1*sin(2.*clock);
 float bulb=length(vec2((fract(a*15.2788745+.5)-.5)*.195,d));
 float big=length(vec2((fract(a*1.9098593+.5)-.5)*1.56,d));
 vec3 c=amber*(.38+chase*.29)*exp(-abs(d)*10.);
 c+=pink*.31*exp(-abs(d+.19)*7.)*pulse;
 c+=amber*vec3(1.,1.65,3.)*(1.9+chase)*exp(-abs(d+.069)/(.008+w*.35));
 c+=amber*.85*exp(-abs(d-.065)/(.005+w*.35));
 c+=pink*1.3*exp(-abs(d+.189)/(.006+w*.32));
 c+=vec3(1.,.56,.104)*(.58+4.*chase)*(1.-smoothstep(.017,.034+w,bulb));
 c+=amber*(.2+chase)*exp(-bulb*22.);
 c+=pink*1.4*exp(-big*13.);
 c*=1.-smoothstep(3.48,3.62,r);
 gl_FragColor=vec4(c,1.);
 }`})
const floor=mesh(root,rail,new T.PlaneGeometry(7.3,7.3),0,.014,.285)
floor.rotation.x=-pi/2;floor.castShadow=floor.receiveShadow=false
const jewels=[]
for(let i=0;i<12;i++){
 const a=i*pi/6,g=group(root,2.98*S(a),.027,.285+2.98*C(a))
 g.rotation.y=a
 const tile=group(g,0,0,0);tile.rotation.y=pi/4
 box(tile,edge,0,0,0,.166,.024,.166)
 box(tile,purple,0,.015,0,.137,.019,.137)
 const m=mat(i%2?0xff990c:0xac26ff,0,1.5)
 jewels.push(m)
 mesh(g,m,new T.OctahedronGeometry(.078),0,.035,0).scale.set(.78,.59,1.13)
}
const haloMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
 vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 q;void main(){gl_FragColor=vec4(vec3(1.,.31,.024)*pow(max(0.,1.-length(q)),3.)*.73,1.);}`})
for(let i=0;i<12;i++){
 let a=(i+.5)*pi/6,x=2.01*S(a),z=2.01*C(a)
 if(C(a)>.85)continue
 ball(root,lit,x,2.645,z,.043)
 let halo=mesh(root,haloMat,new T.PlaneGeometry(.67,.67),x,2.645,z)
 halo.castShadow=halo.receiveShadow=false
}
function marquee(t){clock.value=t;jewels.forEach((m,i)=>m.emissiveIntensity=1.1+2.4*(.5+.5*C(i*pi/2-2.3*t))**5)}
const countMat=mat(0xffcf6c,.68,.28);
const handCoin=group(arms[-1],-.412-arms[-1].position.x,.235-arms[-1].position.y,.79-arms[-1].position.z);
handCoin.name="Dealer counted coin";const disk=cy(handCoin,countMat,0,0,0,.092,.024,.092,20);disk.rotation.x=pi/2;
ring(handCoin,edge,0,0,.017,.071,.009);handCoin.visible=false;
const coinGeo=new T.CylinderGeometry(.071,.071,.023,12);
const coinShower=new T.InstancedMesh(coinGeo,mat(0xffd16b,.72,.48),48);
coinShower.name="Jackpot coin shower";coinShower.visible=false;coinShower.frustumCulled=false;root.add(coinShower);
const sparkShower=new T.InstancedMesh(new T.OctahedronGeometry(.048),mat(0xffbe4f,.2,2.6),36);
sparkShower.name="Jackpot golden sparks";sparkShower.visible=false;sparkShower.frustumCulled=false;root.add(sparkShower);
const dummy=new T.Object3D();
function sparks(phase,q){
 const live=phase>=0&&phase<1;coinShower.visible=live;sparkShower.visible=live;if(!live)return;
 const count=[12,25,36,48][q]??36, sparkCount=[8,14,24,36][q]??24;
 coinShower.count=count;sparkShower.count=sparkCount;
 const t=phase*3.3;
 for(let i=0;i<count;i++){
  const a=i*2.399963,age=t-(i%7)*.07;
  const f=Math.max(0,age),v=2.8+1.4*(.5+.5*S(i*3.11)),r=(.36+.22*(i%4))*f;
  const y=2.05+v*f-2.95*f*f;
  const alive=age>=0&&y>.16&&f<1.85;
  dummy.position.set(.18+C(a)*r,y,2.02+Math.abs(S(a))*r*.72);
  dummy.rotation.set(f*7.2+i*.4,f*4.3+i*.83,f*5.8);
  dummy.scale.setScalar(alive?1:0);dummy.updateMatrix();coinShower.setMatrixAt(i,dummy.matrix)
 }
 for(let i=0;i<sparkCount;i++){
  const a=i*2.399963,age=t-(i%6)*.12,f=Math.max(0,age);
  const r=.12+f*(.56+.18*(i%5));
  const y=1.76+f*(1.58+.19*(i%4))-.64*f*f;
  const alive=age>=0&&f<2.4;
  dummy.position.set(C(a)*r,y,1.94+Math.abs(S(a))*r*.67);
  dummy.rotation.set(i*.4+f*2,f*3.3,i*.51);
  dummy.scale.setScalar(alive?(.62+.35*S(8*f+i))*(1-f/2.7):0);
  dummy.updateMatrix();sparkShower.setMatrixAt(i,dummy.matrix)
 }
 coinShower.instanceMatrix.needsUpdate=true;sparkShower.instanceMatrix.needsUpdate=true;
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function dealer(t,state,q){
 const heart=isHeartFamily(state?.map),pose=heart?heartDealerPose(state,t):{clip:"idle",phase:0};
 const u=pose.phase,env=smooth(u/.18)*smooth((1-u)/.2);
 let hx=0,hy=-.13*S(t*1.52),hz=.055*C(t*1.7),bodyY=.887+.014*S(t*3),bodyX=0,bodyZ=0;
 let leftX=0,rightX=0,leftZ=0,rightZ=0,open=0,eyesOpen=1;
 handCoin.visible=false;cards.visible=true;
 if(heart){
  const k=((t+1.1)%5.4);const blink=k>.0&&k<.17;eyesOpen=blink?.20+.8*Math.abs(k-.085)/.085:1;
  flags.forEach((o,i)=>{o.rotation.y=.12*S(t*1.47+i*.72);o.rotation.z=.045*C(t*1.86+i*.39)});
  hanging.forEach((o,i)=>{o.rotation.z=.058*S(t*1.6+i*.91);o.rotation.x=.042*C(t*1.3+i*.49)});
  if(pose.clip==="greet"){
   hx=.16*S(u*pi)*env;hy=.08*env;rightX=-.68*env;
   rightZ=-.35*env+.17*S(u*P*2)*env;open=.25*env;cards.visible=false;
  }else if(pose.clip==="coins"){
   hx=.24*env;hy=-.16*env;leftX=(-.18-.19*(.5+.5*S(u*P*4)))*env;
   rightX=(-.18-.1*S(u*P*4+.7))*env;leftZ=-.13*env;rightZ=.13*env;
   handCoin.visible=true;handCoin.rotation.set(.1+.3*S(t*5),t*3.5,.26);cards.visible=false;
  }else if(pose.clip==="stretch"){
   bodyY+=.08*env;bodyZ=.045*S(u*P)*env;hx=-.18*env;hy=.06*S(u*P);
   leftX=rightX=-.65*env;leftZ=.56*env;rightZ=-.56*env;open=.8*env;eyesOpen=1-.8*env;cards.visible=false;
  }else if(pose.clip==="cast"){
   hx=.16*env;rightX=(-.20-.24*S(u*P*2))*env;leftX=-.15*env;leftZ=-.10*env;rightZ=.15*env;
  }else if(pose.clip==="loss"){
   bodyY+=.053*env*(1+.7*S(u*P*4));hx=-.23*env+.10*S(u*P*4)*env;
   hy=.16*S(u*P*2)*env;hz=.13*S(u*P*3)*env;open=env;eyesOpen=1-.55*env;
   rightX=-.28*env;rightZ=.21*env;leftX=-.18*env;bodyX=-.09*env;cards.visible=false;
  }else if(pose.clip==="jackpot"){
   hx=-.24*env;hy=.11*S(u*P*2);open=.88*env;eyesOpen=1-.35*env;
   bodyY+=.11*env*(.6+.4*S(u*P*3));bodyZ=.075*S(u*P*2)*env;
   leftX=rightX=-1.04*env;leftZ=.45*env;rightZ=-.45*env;cards.visible=false;
  }else if(pose.clip==="win"){hx=.24*S(u*pi)*env;rightX=-.46*env;rightZ=-.23*env;open=.33*env;}
  sparks(pose.clip==="jackpot"?u:-1,q);
 }else{
  flags.forEach(o=>{o.rotation.set(0,0,0)});hanging.forEach(o=>{o.rotation.set(0,0,0)});sparks(-1,q);
 }
 head.rotation.set(hx,hy,hz);body.position.y=bodyY;body.rotation.set(bodyX,0,bodyZ);
 arms[-1].rotation.set(leftX,0,leftZ);arms[1].rotation.set(rightX,0,rightZ);
 jaw.position.y=-.093*open;mouth.scale.y=.096*(1+open*1.07);
 eyes.forEach(e=>e.scale.y=Math.max(.12,eyesOpen));
 cards.rotation.z=.09*S(t*2);cards.position.y=cardY+.008+.024*S(t*2);
 root.userData.dealerPose=pose.clip;
 root.userData.jackpotParticles=coinShower.visible?coinShower.count:0;
}
prepareHeartActorLighting(root,true);
return {root,update(t,state=null,quality=2){marquee(t);roofRotor.rotation.y=t*.27;dealerLamp.intensity=2.2+.20*S(t*3.1)+.12*S(t*8.9);wheel.rotation.z=-t*.19;dealer(t,state,quality);if(root.userData.dealerPose==='jackpot'){dealerLamp.intensity+=.55;wheel.rotation.z=-t*.85;}}}
}
