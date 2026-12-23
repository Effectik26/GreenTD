import assert from "node:assert/strict";
import {buildAtlas} from "./public/atlas-registry.mjs";
import {catalog} from "./public/map-catalog.mjs";
import {towers,stats} from "./public/defense.mjs";
import {pattern,count} from "./public/waves.mjs";
import {items} from "./public/items.mjs";
import {bossAbilities,bossPhases} from "./public/boss-abilities.mjs";
import {abyssConfig} from "./public/abyss-config.mjs";
import {merchantConfig} from "./public/merchant-config.mjs";
import {SPELLS,ULTIMATES,SYNERGIES} from "./public/curse-spell-defs.mjs";
import {CURSES,ELITES,MUTATIONS} from "./public/hardcore-enemies.mjs";
import {ABYSS_ARTIFACTS,CURSED_TOWER_BOOSTS,ABYSS_DEALS,CURSE_CASINO} from "./public/curse-economy-config.mjs";
import {curseAchievements} from "./public/curse-career.mjs";
const find=(a,k)=>a.find(x=>x.id===k).entries;
const get=(x,k)=>x.stats.find(s=>s.label===k).value;
const a=buildAtlas("normal",2);
assert.equal(a.length,14);
assert.equal(find(a,"talent-tree").filter(x=>x.kind==="Талант").length,30);
assert(find(a,"talent-tree").some(x=>x.kind==="Достижение"));
assert.equal(find(a,"towers").length,towers.length);
assert.equal(find(a,"maps").length,Object.keys(catalog).length);
assert.equal(find(a,"waves").length,pattern.length);
assert.equal(find(a,"basics").length,3);
const hc=find(a,"curse-mode");
for(const [prefix,defs] of [["spell-",Object.values(SPELLS)],["ult-",Object.values(ULTIMATES)],["synergy-",Object.entries(SYNERGIES).map(([id,v])=>({id,...v}))],["curse-",Object.entries(CURSES).map(([id,v])=>({id,...v}))],["elite-",Object.entries(ELITES).map(([id,v])=>({id,...v}))],["mutation-",Object.entries(MUTATIONS).map(([id,v])=>({id,...v}))],["artifact-",ABYSS_ARTIFACTS],["boost-",CURSED_TOWER_BOOSTS],["deal-",ABYSS_DEALS],["achievement-",curseAchievements]]){
 for(const d of defs){const actual=hc.find(r=>r.id===prefix+d.id);assert.equal(actual?.name,d.name,prefix+d.id);assert(actual.summary.length);}
}
assert.equal(get(hc.find(r=>r.id==="casino"),"Ставка"),CURSE_CASINO.price+" кристаллов");
for(const d of Object.values(SPELLS))assert(hc.find(r=>r.id==="spell-"+d.id).sections.some(v=>v.title.includes(d.legendary.name)));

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
console.log("Atlas: all 14 sections derive real units, towers, maps, 40 waves, odds, shop prices, phases and difficulty from registries.");
