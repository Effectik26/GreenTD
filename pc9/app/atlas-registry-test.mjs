import assert from "node:assert/strict";
import {buildAtlas} from "./public/atlas-registry.mjs";
import {catalog} from "./public/map-catalog.mjs";
import {towers,stats} from "./public/defense.mjs";
import {pattern,count} from "./public/waves.mjs";
import {items} from "./public/items.mjs";
import {bossAbilities,bossPhases} from "./public/boss-abilities.mjs";
import {abyssConfig} from "./public/abyss-config.mjs";
import {merchantConfig} from "./public/merchant-config.mjs";
const find=(a,k)=>a.find(x=>x.id===k).entries;
const get=(x,k)=>x.stats.find(s=>s.label===k).value;
const a=buildAtlas("normal",2);
assert.equal(a.length,12);
assert.equal(find(a,"towers").length,towers.length);
assert.equal(find(a,"maps").length,Object.keys(catalog).length);
assert.equal(find(a,"waves").length,pattern.length);
assert.equal(find(a,"basics").length,3);
assert.equal(find(a,"casino").filter(x=>x.id.startsWith("item-")).length,items.length);
assert.equal(find(a,"merchant").filter(x=>x.kind==="Услуга").length,merchantConfig.services.length);
assert.equal(find(a,"abyss").filter(x=>x.kind==="Уровень сложности").length,abyssConfig.levels.length);
assert.equal(find(a,"bosses").filter(x=>x.id.startsWith("boss-")).length,Object.keys(bossAbilities).length);
assert.equal(find(a,"bosses").find(x=>x.id==="boss-6").sections.filter(x=>bossPhases.some(y=>y.name===x.title)).length,3);
assert.equal(find(a,"towers").at(0).variants.length,8);
assert(find(a,"towers")[7].variants.every(v=>v.preview.aura!==8||v.preview.l<3||v.preview.branch===2));
const variant=find(a,"towers")[0].variants.find(x=>x.preview.l===5&&x.preview.branch===2);
assert.equal(Number(variant.stats.find(x=>x.label==="Урон").value),stats({k:0,l:5,branch:2}).power);
for(const d of ["easy","normal","hard","siege"]){
 const g=buildAtlas(d,2);
 for(const s of g){
  assert(new Set(s.entries.map(e=>e.id)).size===s.entries.length);
  for(const e of s.entries)for(const v of e.stats||[])assert(!/NaN|undefined|Infinity/.test(v.value),e.id);
 }
 const w=7;
 assert.equal(+get(find(g,"waves")[w-1],"Всего"),count(w,2)*2);
}
const f=(d)=>get(find(buildAtlas(d,1),"npcs")[0],"Здоровье").replace(/[^0-9]/g,"");
assert(+f("easy")<+f("hard"));
console.log("Atlas: all 12 sections derive real units, towers, maps, 40 waves, odds, shop prices, phases and difficulty from registries.");
