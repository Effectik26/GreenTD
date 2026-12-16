// Gallery-only cues. A normalized animation phase drives all particles, even when paused.
const fx=new T.Group()
scene.add(fx)
const matCanvas=(fn,n=256)=>{
 let c=document.createElement('canvas');c.width=c.height=n;fn(c.getContext('2d'),n)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const bloom=matCanvas((c,n)=>{
 const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
 for(const [i,col]of [[0,'#fff7b9'],[.1,'#ffbb31cf'],[.34,'#ff850642'],[1,'#ff730000']])g.addColorStop(i,col)
 c.fillStyle=g;c.fillRect(0,0,n,n)
})
function sprite(map,layer=fx){
 const m=new T.SpriteMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false})
 const o=new T.Sprite(m);layer.add(o);return o
}
const token=matCanvas((c,n)=>{
 c.translate(n/2,n/2);c.fillStyle='#efa329';c.fillRect(-128,-128,256,256)
 function circle(rad,w,col){c.beginPath();c.arc(0,0,rad,0,2*Math.PI);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 circle(112,15,'#ffe48c');circle(101,6,'#994212');circle(76,6,'#ffdf76')
 c.beginPath();c.moveTo(0,-71);c.lineTo(47,0);c.lineTo(0,71);c.lineTo(-47,0);c.closePath();c.fillStyle='#fff199';c.fill();c.strokeStyle='#a94d09';c.stroke()
})
const coins=new T.InstancedMesh(new T.CylinderGeometry(.12,.12,.038,18),new T.MeshStandardMaterial({map:token,metalness:.81,roughness:.278,emissive:0xa34304,emissiveIntensity:.31}),53)
coins.frustumCulled=false;fx.add(coins)
const tmp=new T.Object3D(),lightBurst=new T.PointLight(0xff9714,0,7)
fx.add(lightBurst)
const seal=sprite(matCanvas((c,n)=>{
 c.translate(256,256)
 c.textAlign='center';c.textBaseline='middle';c.font='bold 168px Georgia,serif';c.fillStyle='#ffed88';c.shadowColor='#ff7208';c.shadowBlur=21
 c.fillText('×3',0,1)
 for(let q of [-1,1]){
  c.beginPath();c.arc(0,0,179,q*1.24+Math.PI*(q<0),-q*1.24+Math.PI*(q<0),q>0)
  c.lineWidth=5;c.strokeStyle='#ffbf44';c.stroke()
  for(let j=-5;j<=5;j++){let a=.19*j;c.save();c.translate(q*193*Math.cos(a),193*Math.sin(a));c.rotate(q*(a-1.06));c.beginPath();c.ellipse(0,0,5,16,0,0,Math.PI*2);c.fill();c.restore()}
 }
},512))
const sparks=Array.from({length:61},()=>sprite(bloom))
const portals=[1.92,2.09,2.25].map((rad,i)=>{
 const ring=new T.Mesh(new T.RingGeometry(rad,rad+(i===1?.039:.012),96),new T.MeshBasicMaterial({color:0xffb625,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;fx.add(ring);return ring
})
const eyes=[sprite(bloom),sprite(bloom)],pos=new T.Vector3(),inv=new T.Matrix4()
const fract=n=>n-Math.floor(n)
function sparkle(){
 fx.visible=index===7
 if(!fx.visible||!action)return
 let u=action.time/action.getClip().duration,t=action.time
 const smooth=(a,b)=>T.MathUtils.smoothstep(u,a,b)
 const fall=name==='death',aura=name==='cast',rise=name==='spawn'
 const power=rise?smooth(0,.24)*(1-smooth(.63,.995)):aura?smooth(0,.29)*(1-smooth(.753,1)):fall?smooth(.24,.58)*(1-smooth(.65,1)):0
 model.updateMatrixWorld(true)
 let head=model.getObjectByName('Head')
 if(head)eyes.forEach((o,i)=>{
   pos.set(i?.411:-.411,3.078,3.191)
   if(!head.userData.eyePivot)model.traverse(m=>{if(m.isSkinnedMesh)head.userData.eyePivot=m.skeleton.boneInverses[m.skeleton.bones.indexOf(head)]})
   pos.applyMatrix4(head.userData.eyePivot).applyMatrix4(head.matrixWorld)
   o.position.copy(pos);o.scale.set(.58,.405,1);o.material.opacity=(1-.91*(fall?smooth(.35,.83):0))*.94
 })
 const energy=(aura||fall)?power:0
 seal.visible=energy>.001;seal.material.opacity=energy;seal.scale.setScalar(2.11+.4*energy)
 seal.position.set(0,(fall?3.985:5.72)+.19*u,.95)
 lightBurst.intensity=power*23;lightBurst.position.set(0,1.19,1.67)
 portals.forEach((o,i)=>{o.material.opacity=power*(i===1?.91:.7);o.position.y=.031+i*.016+power*.312*i;o.scale.setScalar(.95+.19*power+.027*Math.sin(t*5+i))})
 sparks.forEach((o,i)=>{
   let a=i*2.3999+.337*t,f=fract(i*.174+t*.284),dist=1.31+1.518*fract(i*.677)
   o.position.set(Math.sin(a)*dist,.075+f*(4.17+1.31*power),Math.cos(a)*dist)
   let w=.062+.137*fract(i*.711)
   o.scale.set(w,w*(1+power*(rise?12:2)),1)
   o.material.opacity=Math.sin(Math.PI*f)*(i<18?.89:power)
 })
 coins.visible=fall||aura
 if(coins.visible){
  for(let i=0;i<coins.count;i++){
   let time=Math.max(0,(u-.29-.196*fract(i*.76))*action.getClip().duration)
   const a=i*2.4+.4,dist=1.42+2.117*fract(i*.557),k=2.7+3.2*fract(i*.878),end=(k+Math.sqrt(k*k+34))/15
   let h=1.134+k*time-7.5*time*time
   if(time>end){let dt=time-end;h=Math.max(0,dt*(2.36-7.5*dt))}
   let f=T.MathUtils.smoothstep(time,0,end+.23),radius=aura?2.34+.65*Math.sin(i*7):f*dist
   let angle=a+(aura?t*1.6:0)
   tmp.position.set(Math.cos(angle)*radius,(aura?.75+fract(i*.234)*3.924:h)+.039,Math.sin(angle)*radius+.16)
   tmp.scale.setScalar(aura?power*.898:time>0?1:.00001)
   tmp.rotation.set((aura?1.25:1-f)*(i+time*12),time*3,i*.317*(1-f));tmp.updateMatrix();coins.setMatrixAt(i,tmp.matrix)
  }
  coins.instanceMatrix.needsUpdate=true
 }
}
