import {beam,glow,contour,shine} from "./forge.mjs"
const violet=shine+0xab48ff,white=shine+0xffeaff
export function starShot(path,f,t,q){
 const head=path(f),tail=path(Math.max(0,f-.24))
 beam(white,tail,head,.036,.012)
 glow(0xcf72ff,...head,.94)
 for(let side of [-1,1]){
  let last=head
  for(let i=1;i<=4+q;i++){
   const p=path(Math.max(0,f-.052*i)),a=t*11+i*.86
   p[1]+=side*Math.sin(a)*.017*i;p[0]+=side*Math.cos(a)*.018*i;p[2]+=side*Math.sin(a+.85)*.018*i
   beam(violet,last,p,.019-i*.002,.011);last=p
  }
 }
 if(f<.37)glow(0xebadff,...path(0),2.4*(1-f/.37))
}
export function starHit([x,z],y,u,q){
 if(u<0||u>=1)return
 const k=1-u,r=.14+.68*Math.sqrt(u)
 const pulse=Math.sin(Math.PI*Math.sqrt(u))
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4,b=[x+r*Math.sin(a),.101,z+r*Math.cos(a)]
  beam(white,b,[b[0],.105+.29*pulse,b[2]],.027*k,.001)
  beam(violet,[x,.106,z],b,.018*k,.002)
 }
 glow(0xb153ff,x,y,z,k*2.12)
 contour(violet,x,.097,z,r,r,r,0,Math.PI/2)
 for(let i=0;i<5+q*2;i++){
  const a=i*2.4,d=r*(.7+.28*Math.sin(i*9))
  beam(i%2?violet:white,[x,y*.51,z],[x+Math.cos(a)*d,y*.51+k*(.56+.41*Math.cos(i*4)),z+Math.sin(a)*d],.051*k,.003)
 }
}
export function falconShot(path,f){
 const p=path(f),a=path(Math.max(0,f-.23))
 beam(shine+0xff9018,a,p,.014,.044)
 beam(shine+0xfffbba,path(Math.max(0,f-.105)),p,.064,.002)
 glow(0xff7907,...p,.68)
}
export function falconHit([x,z],y,u,q){
 if(u<0||u>=1)return
 const k=1-u
 glow(0xff9a17,x,y,z,1.78*k*k)
 for(let j=0;j<6+2*q;j++){
  const a=j*2.4,d=(.13+.69*u)*(.83+.24*Math.sin(13*j))
  beam(shine+(j%2?0xff9300:0xffec87),[x+.65*d*Math.cos(a),y+.24*k,z+.65*d*Math.sin(a)],[x+d*Math.cos(a),y+k*(.4+.28*Math.cos(j)),z+d*Math.sin(a)],.031*k,.002)
 }
}
