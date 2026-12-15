import {fields,segmentDistance,coast,distance,channel} from './app/public/data.mjs'
for (const [map,f] of Object.entries(fields)){
let min={}
const check=(k,d,p,threshold=0)=>{if(!min[k]||min[k]>d)min[k]=d;if(d<threshold)console.log(map,k,d.toFixed(2),p)}
for(const [i,pads] of f.pads.entries()){
for(const [j,path] of f.paths.entries())if(i!==j){
check('gate',distance(path[0],f.paths[i][0]),[])
check('view',distance(f.views[j],f.views[i]),[])
for(const p of pads){
for(const q of f.pads[j])check('sites',distance(p,q),p)
for(let l=1;l<path.length;l++)check('other',segmentDistance(...p,path[l-1],l===path.length-1?path[l-1].map((x,k)=>path[l][k]+(x-path[l][k])*10/distance(path[l],path[l-1])):path[l]),p)
}}
if(map==='pass')continue
for(const p of pads){
for(const q of pads)if(p!==q)check('pads',distance(p,q),p,2.05)
for(const q of f.lamps)check('lamp',distance(p,q),p,1.45)
for(const q of f.ridges)check('ridge',distance(p,q),p,3)
for(const q of f.homes)check('home',distance(p,q),p,2.75)
for(const q of f.castles)check('castle',distance(p,q),p,3.45)
const path=f.paths[i]
for(let l=1;l<path.length;l++)check('road',segmentDistance(...p,path[l-1],path[l]),p,1.98)
check('portal',distance(p,path[0]),p,2.8)
const [x,z]=p
check('river',Math.abs(channel(map,x)-z),p,1.99)
check('edge',24*(coast(map,Math.atan2(z/24.6,x/30))-Math.hypot(x/30,z/24.6)),p,2.3)
}
}
console.log(map,Object.entries(min).map(([k,v])=>k+' '+v.toFixed(2)).join(' '))
}
