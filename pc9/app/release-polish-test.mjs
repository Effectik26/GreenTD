import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {catalog,available,mapName,mapLabel,mapDescription,playerLabel,orderedMapEntries} from "./public/map-catalog.mjs";
import {layouts} from "./public/data.mjs";
import {gatesCard} from "./public/lobby.mjs";
import {buildAtlas} from "./public/atlas-registry.mjs";
const names={solo:"Каменный тракт",duo:"Двойная застава",trio:"Три перевала",pass:"Южные врата",demo:"Сумеречная переправа","south-study":"Аметистовый рубеж",moonfall:"Лунный водопад"};
const limits={solo:1,duo:2,trio:3,pass:4,demo:4,"south-study":4,moonfall:1};
assert.equal(catalog,layouts,"Game catalog and wire IDs have not been replaced");
assert.deepEqual(Object.keys(catalog).sort(),Object.keys(names).sort());
const order=["solo","moonfall","duo","trio","pass","demo","south-study"];
assert.deepEqual(orderedMapEntries().map(([id])=>id),order);
const maps=buildAtlas().find(s=>s.id==="maps").entries;
assert.deepEqual(maps.map(r=>r.id),order.map(id=>"map-"+id));
for(const [id,name] of Object.entries(names)){
 const max=limits[id],cap=max===1?"1 игрок":`1–${max} игрока`;
 assert.equal(mapName(id),name);assert.equal(playerLabel(id),cap);
 assert.equal(mapLabel(id),name+" · "+cap);
 assert(mapDescription(id).length>20);
 for(let n=0;n<=5;n++)assert.equal(available(id,n),n>=1&&n<=max);
 const row=maps.find(r=>r.id==="map-"+id);
 assert.equal(row.name,name);assert.equal(row.stats.find(s=>s.label==="Игроков").value,cap);
 const card=gatesCard({map:id,players:[{name:"Host",gate:0}]},0);
 assert(card.includes(name)&&card.includes(cap)&&card.includes(`/${id}.webp`));
}
const pkg=JSON.parse(readFileSync(new URL("./package.json",import.meta.url)));
assert.equal(pkg.productName,"VOIDWARD TD");assert.equal(pkg.version,"0.24.0");
assert.match(readFileSync(new URL("./public/index.html",import.meta.url),"utf8"),/<title>VOIDWARD TD · 0\.24\.0 RC 14<\/title>/);
console.log("Seven distinct player-facing map names, actual capacity, exact unchanged map IDs, Atlas and lobby labels, candidate branding verified");
