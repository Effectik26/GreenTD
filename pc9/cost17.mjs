globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}})})})}
const {sphinx}=await import('./app/public/aurum.mjs')
const {Group}=await import('./app/public/three.js')
const {begin,end,batch}=await import('./app/public/forge.mjs')
for(const detail of [false,true]){
 const group=new Group(),b=batch(group),times=[]
 for(let j=0;j<200;j++){
 const now=performance.now()
 begin(b)
 for(let i=0;i<4;i++)sphinx(j/60,i+j*.042,0,0,0,detail)
 end()
 if(j>50)times.push(performance.now()-now)
 }
 times.sort((a,b)=>a-b)
 let triangles=0
 for(const m of group.children){
 if(!m.instanceMatrix.array.every(Number.isFinite))throw Error("bad instance")
 triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*m.count/3
 }
 console.log({detail,trianglesPerModel:triangles/4,batches:group.children.length,fourModelsCPUmsMedian:times[74],p95:times[141]})
}
