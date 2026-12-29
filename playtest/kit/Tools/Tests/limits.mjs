import assert from "node:assert/strict";
import {game} from './game.mjs'
import {normalizePreferences} from './steam-service.mjs'
import {buildAtlas} from './public/atlas-registry.mjs'
for(const map of ['trio','duo','moonfall','south-study','demo'])assert.throws(()=>game(1,{map}));
assert.throws(()=>game(2,{map:'solo'}));
assert.throws(()=>game(1,{map:'solo',mode:'other'}));
const atlas=buildAtlas();assert.equal(atlas.find(x=>x.id==='waves').entries.length,18);
assert.equal(atlas.find(x=>x.id==='maps').entries.length,2);
assert.equal(buildAtlas("easy",2,{mode:"curse"}).find(x=>x.id==="waves").entries.length,10)
for(const mode of ["classic","curse"]){
 assert.throws(()=>game(1,{map:"solo",mode,difficulty:"siege"}))
 for (const difficulty of ["easy","normal","hard"]) assert.equal(game(1,{mode,difficulty,map:"solo"}).difficulty,difficulty)
}
for(const n of [2,3,4])assert.equal(normalizePreferences({n}).map,"pass")
console.log("Playtest restrictions verified")
