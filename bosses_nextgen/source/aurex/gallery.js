const config=Array(8).fill([6.37,4.57,.52,2.22,3.12,1.6,1.52,3.12])
const studio=location.hash==='#studio', C=r.domElement,choice=$('boss'),views=$('perspective')
let model,asset,mix,action,name,paused=false,turn=false,index=7,generation=0,az=23,el=7,zoom=1,x,y,z,span,shot
const clips={idle:'Ожидание',walk:'Шаг',attack:'Атака',cast:'Способность',hit:'Попадание',death:'Падение',spawn:'Появление'}
let requests={}
window.releaseBoss=(id,data)=>{requests[id](Uint8Array.from(atob(data),q=>q.charCodeAt(0)));delete requests[id]}
const read=async i=>{
 let data=await new Promise((resolve,reject)=>{
  requests[i]=resolve
  const node=document.createElement('script')
  node.src='B'+i+'.js';node.onerror=reject;node.onload=()=>node.remove();document.body.append(node)
 })
 const bytes=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 return new GLTFLoader().parseAsync(bytes,'')
}
async function original(){
 const {sphinx}=await import('/original/aurum.mjs')
 const {batch,begin,end}=await import('/original/forge.mjs')
 if(model)scene.remove(model)
 model=new T.Group();let b=batch(model);begin(b);sphinx(.18);end()
 model.scale.setScalar(2.05);scene.add(model);index=0
}
// EFFECTS
function view(k){
 shot=k;zoom=1
 const [h,ey,ez,ss,kx,ky,kz,ks]=config[index]
 if(index===4){[az,el,x,y,z,span]=[22,8,0,3.64,0,8.3];if(k==='mask'){y=6;z=.9;span=2.4}if(k==='heart'){y=4.79;z=1.16;span=2.52}if(k==='front')az=0;if(k==='side')az=90;if(k==='angle')az=45;if(k==='back')az=180;if(k==='game')el=56;return}
 if(index===7||index===0){
  ;[az,el,x,y,z,span]=({
   hero:[26,7,.1,2.42,0,6.1],front:[0,4,0,2.43,0,5.87],back:[180,6,0,2.45,0,5.87],angle:[45,7,.11,2.44,0,6.26],side:[90,5,0,2.42,-.69,6.25],mask:[13,5,0,2.804,2.94,2.985],heart:[47,10,1.11,2.57,1.952,2.74],game:[26,51,0,2,0,9.45],card:[20,7,.1,2.46,0,6.05],pose:[20,8,0,3.16,0,8.11],end:[31,12,0,2.16,0,6.93]
  })[k]
  return
 }
 const quad=false
 ;[az,el,x,y,z,span]=({
 hero:[-17,6,.88,3,0,7.1],
 front:[0,4,.96,h*.49,0,h+.48],side:[90,4,0,h*.49,0,Math.max(h+.45,quad?10.76:0)],
 back:[180,4,.96,h*.49,0,h+.48],angle:[45,7,1,h*.49,0,Math.max(h+.61,6.79)],
 game:[24,56,.91,h*.47,0,8.03],mask:[quad?21:13,4,0,ey,ez,ss],
 heart:[kx>0?6:-17,8,kx,ky,kz,ks],card:[-12,5,1.02,3.05,0,7.67],pose:[-32,9,.57,3,.55,8.9],end:[-17,14,.97,2,1,7.5]
 })[k]
}
function draw(){
 const ar=C.width/C.height
 let sz=span,dy=0,dz=0
 if(!studio&&span>4){
  sz=Math.max(sz,index===7?6.87:9.4)
  if(!['idle','walk'].includes(name))sz+=1.81
  if(name==='death'){const f=Math.min(1,action.time/action.getClip().duration);dy=-.93*f;dz=1.22*f}
 }
 
 if(span>4)sz=Math.max(sz,(index===7||index===0?shot==='side'?9.75:9.02:8.08)/ar)
 sz/=zoom
 cam.left=-ar*sz/2;cam.right=-cam.left;cam.top=sz/2;cam.bottom=-sz/2;cam.updateProjectionMatrix()
 const a=az*Math.PI/180,e=el*Math.PI/180
 cam.position.set(x+24*Math.sin(a)*Math.cos(e),y+dy+24*Math.sin(e),z+dz+24*Math.cos(a)*Math.cos(e))
 cam.lookAt(x,y+dy,z+dz);sparkle();r.render(scene,cam)
}
function play(k,fade=true){
 if(index===0)return
 const next=mix.clipAction(asset.animations.find(a=>a.name===(index===7&&k==='cast'?'aura':k)))
 next.reset().play()
 if(!['idle','walk'].includes(k)){next.clampWhenFinished=true;next.setLoop(T.LoopOnce,1)}
 if(action&&next!==action&&fade){action.fadeOut(.173);next.fadeIn(.173)}
 paused=false;action=next;name=k;$('pause').textContent='Пауза'
 for(const b of $('clips').children)b.classList.toggle('active',b.id===k)
}
function wire(){model.traverse(o=>{if(o.isMesh)o.material.wireframe=$('wire').classList.contains('active')})}
async function load(i){
 const gen=++generation;$('loading').hidden=false
 if(i===0){return original()}
 const a=await read(i)
 if(gen!==generation)return
 if(model){
  mix.stopAllAction();scene.remove(model)
  model.traverse(o=>{if(o.isMesh){for(const t of Object.values(o.material))if(t?.isTexture)t.dispose();o.geometry.dispose();o.material.dispose();o.skeleton?.dispose()}})
 }
 asset=a;model=a.scene;index=i;action=null;scene.add(model)
 model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.material.emissiveIntensity=1.75;if(o.material.map)o.material.map.anisotropy=4}})
 mix=new T.AnimationMixer(model);play('idle');mix.update(0);wire();view(views.value)
 document.querySelector('h1').textContent=roster.find(b=>b.boss===i).name
 $('cast').textContent=i===7?'Аура ×3':'Способность';$('perspective').querySelector('[value=heart]').textContent=i===7?'Доспех':i===4?'Ядро':'Секира'
 $('loading').hidden=true
}
const button=(id,label,fn)=>{const b=document.createElement('button');b.textContent=label;b.id=id;b.onclick=fn;$('clips').append(b)}
for(const [id,label]of Object.entries(clips))button(id,label,()=>play(id))
button('pause','Пауза',()=>{paused=!paused;$('pause').textContent=paused?'Продолжить':'Пауза'})
for(const b of roster)choice.add(new Option(b.label,b.boss))
choice.value=7;choice.onchange=()=>load(+choice.value).catch(report)
views.onchange=()=>view(views.value)
$('wire').onclick=e=>{e.target.classList.toggle('active');wire()}
$('turn').onclick=e=>{turn=!turn;e.target.classList.toggle('active',turn)}
C.onpointerdown=e=>C.setPointerCapture(e.pointerId)
C.onpointermove=e=>{if(C.hasPointerCapture(e.pointerId)){az-=e.movementX*.4;el=Math.min(85,Math.max(-12,el+e.movementY*.29))}}
C.onwheel=e=>zoom=Math.min(4.5,Math.max(.47,zoom*Math.exp(-e.deltaY*.001)))
window.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();$('pause').click()}}
function report(e){console.error(e);$('loading').hidden=false;$('loading').textContent='Ошибка загрузки. Проверьте, что архив распакован полностью.'}
if(studio){
 window.loadBoss=load
 const out=document.createElement('canvas'),g=out.getContext('2d')
 window.shot=(k,w,h,clip='idle',t=0)=>{
  if(index!==0){mix.stopAllAction();play(clip,false);mix.update(t*action.getClip().duration)}
  r.setSize(w,h,false);view(k);draw();out.width=w;out.height=h
  let grad=g.createRadialGradient(w*.5,h*.39,0,w*.5,h*.4,h*.78)
  grad.addColorStop(0,'#465260');grad.addColorStop(.57,'#222d39');grad.addColorStop(1,'#0c121c')
  g.fillStyle=grad;g.fillRect(0,0,w,h);g.drawImage(C,0,0);return out.toDataURL('image/jpeg',.945).split(',')[1]
 }
}else{
 window.onresize=()=>{r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(innerWidth,innerHeight)}
 window.onresize();load(7).catch(report);let last=0
 requestAnimationFrame(function frame(now){requestAnimationFrame(frame);if(!model||now-last<26)return
 const dt=Math.min(.114,(now-last)*.001);last=now;if(!paused)mix.update(dt);if(turn)az+=dt*17;draw()})
}
