import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const load=file=>import(pathToFileURL(process.argv[2]+'/'+file+'.mjs'))
const {kindAt,bossAt,count}=await load('waves'),{invisible}=await load('special'),{monsters}=await load('data'),{bosses}=await load('creatures'),{towers}=await load('defense'),{auras}=await load('auras')
const map={}
for(let w=1;w<=40;w++){
 const ids=new Set()
 for(const n of [1,2,3,4])for(let l=1;l<=count(w,n);l++){
 const k=kindAt(w,l,n)
 ids.add(k===9?'B'+bossAt(w,l,n):w===14?'E0G':'E'+k)
 }
 map[w]={ids:[...ids],hidden:invisible(w)}
}
fs.writeFileSync('documentation/registry.json',JSON.stringify({map,monsters:monsters.slice(0,9).concat('Золотой гоблин'),bosses,towers:towers.map(t=>t[0]),auras:auras.map(a=>a.name)},null,2))
