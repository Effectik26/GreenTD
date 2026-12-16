import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const mod=f=>import(pathToFileURL(process.argv[2]+'/'+f+'.mjs'))
const {bossAt,kindAt,count}=await mod('waves'),{invisible}=await mod('special'),{bossWave}=await mod('sky'),{chiefs}=await mod('bosses')
const list=chiefs.map(([name,,,,,skill],boss)=>({boss,name,skill,waves:[],hidden:[],blood:[]}))
for(let w=1;w<=40;w++){
 const ids=new Set
 for(let n=1;n<=4;n++)for(let left=count(w,n);left>=1;left--)if(kindAt(w,left,n)===9)ids.add(bossAt(w,left,n))
 for(const i of ids){const b=list[i];b.waves.push(w);if(invisible(w))b.hidden.push(w);if(bossWave(w))b.blood.push(w)}
}
if(list.some(b=>!b.waves.length))throw Error('Check roster')
fs.writeFileSync('documentation/roster.json',JSON.stringify(list,null,2))
