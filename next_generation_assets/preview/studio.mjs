import * as T from 'green/three.js'
import {GLTFLoader} from 'green/GLTFLoader.js'
import {tower} from 'green/towers.mjs'
import {sphinx} from 'green/aurum.mjs'
import {batch,begin,end} from 'green/forge.mjs'
const $=id=>document.getElementById(id),canvas=document.querySelector("canvas"),stage=$('stage')
const scan=location.hash==='#render'
const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:scan})
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.16
const scene=new T.Scene(),cam=new T.OrthographicCamera(-2,2,2,-2,.1,90)
const amb=new T.HemisphereLight(0xd4e4ff,0xb49083,1.44)
function lamp(x,y,z,c,w){const light=new T.DirectionalLight(c,w);light.position.set(x,y,z);scene.add(light);return light}
const key=lamp(-3,6,4,0xffdeb2,2.64),rim=lamp(3,4,-3,0x9acbff,3.36),fill=lamp(3,2,4,0xfff3e3,1.04)
scene.add(amb)
const disk=document.createElement('canvas');disk.width=disk.height=128
const c=disk.getContext('2d'),g=c.createRadialGradient(64,64,1,64,64,64)
g.addColorStop(0,'#000e');g.addColorStop(.54,'#0008');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)
const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(disk),transparent:true,depthWrite:false})
let set=[],item,rev=0,angle=.41,elev=.354,zoom=1,paused=scan,play=false,wire=false,compare=false,lod=false
const options=(id,vals)=>$(id).replaceChildren(...vals.map(([v,t])=>new Option(t,v)))
const reg=window.registry
const kinds={towers:'Башни',enemies:'Противники',bosses:'Боссы',characters:'Персонажи'}
const decoder=new T.LoadingManager()
decoder.setURLModifier(url=>window.atlas[url.split('/').pop()]||url)
const loader=new GLTFLoader(decoder)
const inFlight=new Map()
function bin(key){
 if(inFlight.has(key))return inFlight.get(key)
 const promise=new Promise((resolve,reject)=>{
 const el=document.createElement('script')
 el.src='bin/'+key+'.js'
 el.onload=()=>{const bytes=Uint8Array.from(atob(window.payload[key]),c=>c.charCodeAt(0));delete window.payload[key];el.remove();resolve(new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())}
 el.onerror=()=>reject(Error('Не найден '+key))
 document.head.append(el)
 }).finally(()=>inFlight.delete(key))
 inFlight.set(key,promise)
 return promise
}
async function load(k){return loader.parseAsync(await bin(k),'')}
function original(i){
 if(i.old)return load(i.old)
 const group=new T.Group();begin(batch(group))
 if(i.code==='B7')sphinx(1)
 else tower({k:+i.code.split(' ')[0].slice(1),l:i.level,branch:i.level>=3?1:0,aura:0},1,true)
 end()
 // Procedural light sprites have no geometry in the comparison.
 for(const o of [...group.children]){
  if(o.isMesh && o.geometry.type==='PlaneGeometry'){group.remove(o);o.dispose();continue}
  if(o.isMesh){o.material=new T.MeshStandardMaterial({roughness:.61});o.computeBoundingBox()}
 }
 return {scene:group,animations:[]}
}
function free(o){
 const trash=new Set()
 o.traverse(m=>{if(m.isMesh){
 if(!m.isInstancedMesh)trash.add(m.geometry);else m.dispose()
 for(const mt of [m.userData.src,m.material])if(mt&&mt!==mat){trash.add(mt);for(const v of Object.values(mt))if(v?.isTexture)trash.add(v)}
 m.skeleton?.dispose()
 }})
 trash.forEach(t=>t.dispose())
}
function show(g){
 const obj=g.scene,group=new T.Group()
 const mix=new T.AnimationMixer(obj)
 obj.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.userData.src=o.material}})
 const box=new T.Box3().setFromObject(obj),dim=box.getSize(new T.Vector3())
 const scale=1/Math.max(dim.y,dim.x*.977,dim.z*.977,Math.hypot(dim.x,dim.z)*.81)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.05,1.05),mat)
 shadow.rotation.x=-Math.PI/2
 obj.scale.multiplyScalar(scale);obj.position.y-=box.min.y*scale
 group.add(obj,shadow);scene.add(group)
 set.push({obj,group,mix,clips:g.animations,scale,shadow})
}
function surfaces(){
 for(const {obj} of set)obj.traverse(o=>{
 if(!o.isMesh)return
 const src=o.userData.src,mode=$('texture').value
 if(o.material!==src)o.material.dispose()
 o.material=mode?new T.MeshBasicMaterial({map:src[mode]||null,color:src[mode]?0xffffff:0x333333}):src
 o.material.wireframe=wire
 })
}
function animate(){
 for(const s of set){
 s.mix.stopAllAction()
 const clip=s.clips.find(c=>c.name.toLowerCase()===$('action').value)
 if(clip){const a=s.mix.clipAction(clip);a.reset();if(/death|intro|spawn/.test(clip.name)){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}a.play();s.mix.update(0)}
 }
}
async function select(i){
 const id=++rev;item=i
 $('status').textContent='Загрузка…'
 if(!i.lod)lod=false
 if(i.code.startsWith('Эскиз'))compare=false
 $('compare').hidden=i.code.startsWith('Эскиз');$('lod').hidden=!i.lod
 $('lod').classList.toggle('on',lod);$('compare').classList.toggle('on',compare)
 document.querySelector('h2').textContent=i.name
 $('id').textContent=i.code
 const list=reg.filter(v=>v.name===i.name)
 $('tiers').replaceChildren(...(list.length<2?[]:list.map(v=>{const b=document.createElement('button');b.textContent=v.level;b.className=v===i?'on':'';b.onclick=()=>select(v);return b})))
 try{
 const models=await Promise.all([load(lod?i.lod:i.mesh),...(compare?[original(i)]:[])])
 if(rev!==id){models.forEach(g=>free(g.scene));return}
 set.forEach(v=>{scene.remove(v.group);free(v.group)});set=[]
 models.forEach(show)
 const clipNames=i.animations.map(a=>a.toLowerCase())
 options('action',clipNames.map(k=>[k,k]));$('action').value=clipNames.includes('idle')?'idle':clipNames[0]
 animate();surfaces()
 $('tech').textContent=(lod?i.lowCount:i.triangles).toLocaleString('ru')+' треуг. · '+i.materials+' мат.'
 $('status').textContent=''
 document.querySelector('footer').textContent=compare?'КОНЦЕПТ　　　 /　　　 ИГРОВОЙ ОБРАЗЕЦ':i.mesh
 draw()
 }catch(e){$('status').textContent=e.message;throw e}
}
function draw(){
 const ar=canvas.width/canvas.height,span=(scan?1.40:1.62)*Math.max(1,set.length*.91/ar)/zoom
 cam.left=-ar*span/2;cam.right=-cam.left;cam.top=span/2;cam.bottom=-span/2;cam.updateProjectionMatrix()
 cam.position.set(0,.48+8*Math.sin(elev),8*Math.cos(elev));cam.lookAt(0,.48,0)
 set.forEach(({group},j)=>{group.position.x=(j-(set.length-1)/2)*1.33;group.rotation.y=-angle})
 r.render(scene,cam)
}
function populate(){
 const list=reg.filter(v=>v.cat===$('kind').value)
 options('asset',[...new Set(list.map(v=>v.name))].map(v=>[v,v]))
 pick()
}
function pick(){zoom=1;lod=false;select(reg.filter(v=>v.cat===$('kind').value&&v.name===$('asset').value).at(-1))}
options('kind',Object.entries(kinds));$('kind').onchange=populate;$('asset').onchange=pick
$('action').onchange=()=>{animate();paused=false;$('pause').textContent='Пауза'}
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Продолжить':'Пауза'}
$('light').onchange=()=>{const j=$('light').selectedIndex;key.color.setHex([0xffdeb2,0xff8042,0x6496ff][j]);rim.color.setHex([0x9acbff,0xffcc79,0xb385ff][j]);amb.intensity=[1.44,1.04,.58][j]}
$('camera').onclick=()=>{play=!play;elev=play?1.03:.354;angle=play?0:.41;zoom=1;$('camera').classList.toggle('on',play)}
$('wire').onclick=()=>{wire=!wire;$('wire').classList.toggle('on',wire);surfaces()}
$('texture').onchange=surfaces
$('compare').onclick=()=>{compare=!compare;select(item)}
$('lod').onclick=()=>{lod=!lod;select(item)}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle-=e.movementX*.011;elev=Math.max(-.3,Math.min(1.49,elev+e.movementY*.009))}}
canvas.onwheel=e=>{zoom=Math.min(3.5,Math.max(.45,zoom*Math.exp(-e.deltaY*.001)))}
if(!scan){
 const resize=()=>{r.setPixelRatio(Math.min(1.6,devicePixelRatio));r.setSize(stage.clientWidth,stage.clientHeight,false)}
 resize();onresize=resize;populate()
 let t=0
 requestAnimationFrame(function frame(now){requestAnimationFrame(frame);if(now-t<32)return
 if(!paused)set.forEach(s=>s.mix.update(Math.min(.07,(now-t)/1000)));t=now;draw()})
}else{
 r.setClearColor(0x202938,1);r.setSize(360,400,false)
 window.proof=async(k)=>{
 await select(reg.find(i=>i.mesh===k))
 const plate=document.createElement('canvas');plate.width=1800;plate.height=400
 const ctx=plate.getContext('2d')
 for(const [j,[a,b]] of [[0,.09],[1.571,.09],[Math.PI,.09],[.785,.52],[.33,1.03]].entries()){
 angle=a;elev=b;draw();ctx.drawImage(canvas,360*j,0)
 }
 return plate.toDataURL('image/webp',.91).split(',')[1]
 }
}
if(scan)window.series=async(list,title,cols)=>{
 const width=cols*360,h=Math.ceil(list.length/cols)*421+116
 const plate=document.createElement('canvas');plate.width=width;plate.height=h
 const ctx=plate.getContext('2d');ctx.fillStyle='#202938';ctx.fillRect(0,0,width,h)
 ctx.fillStyle='#101824';ctx.fillRect(0,0,width,94)
 ctx.font='bold 15px system-ui';ctx.fillStyle='#99cfbf';ctx.fillText('G R E E N  T D     /     А Т Е Л Ь Е',36,32)
 ctx.font='bold 34px Georgia,serif';ctx.fillStyle='#ffe1ac';ctx.fillText(title,34,72)
 ctx.fillStyle='#b69b68';ctx.fillRect(0,93,width,1)
 ctx.font='16px system-ui';ctx.textAlign='right';ctx.fillText('ЭКСПЕРИМЕНТАЛЬНАЯ  КОЛЛЕКЦИЯ',width-32,64)
 ctx.textAlign='center'
 const factors=[.69,.91,.84,.84,1.02,.78,.82,1,.93,1.41,1.48,1.38,1.36,1.51,1.48,.89,1.52]
 for(const [j,i] of list.entries()){
  await select(i)
  const t=i.cat==='towers', v=set[0],idx=i.code==='E0G'?0:+i.code[1]+(i.cat==='bosses'?9:0)
  const size=t?1/3.46:(i.cat==='bosses'?factors[idx]/5.55:i.cat==='characters'?1/2.6:factors[idx]/2.79)
  v.obj.scale.multiplyScalar(size/v.scale);v.obj.position.y*=size/v.scale;v.shadow.scale.setScalar(t?.724:.79)
  angle=t?.438:.306;elev=t?.424:.169;draw()
  const x=360*(j%cols),y=94+421*Math.floor(j/cols)
  ctx.drawImage(canvas,x,y-6)
  ctx.fillStyle='#101824';ctx.fillRect(x+6,y+374,348,45)
  ctx.fillStyle='#eac688';ctx.font='bold 17px system-ui'
  ctx.fillText(i.cat==='towers'?'Уровень  '+i.level:i.name,x+180,y+402)
 }
 return plate.toDataURL('image/jpeg',.935).split(',')[1]
}
