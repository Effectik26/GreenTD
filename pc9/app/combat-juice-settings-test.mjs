import assert from "node:assert/strict";
globalThis.localStorage={valeCurseFX:"reduced"};
const {juiceSettings,setJuiceSetting,resetJuiceSettings,JUICE_DEFAULTS}=await import("./public/combat-juice-settings.mjs");
assert.equal(juiceSettings().quality,1);
assert.equal(juiceSettings().shake,false);
for(const quality of [0,1,2,3]){assert(setJuiceSetting("quality",quality));assert.equal(juiceSettings().quality,quality);}
for(const v of ["all","critical","spells","off"]){assert(setJuiceSetting("damage",v));assert.equal(juiceSettings().damage,v);}
for(const k of ["allies","shake","flash","deaths","streaks","ready","music"]){assert(setJuiceSetting(k,false));assert.equal(juiceSettings()[k],false);assert(setJuiceSetting(k,true));assert.equal(juiceSettings()[k],true);}
assert(setJuiceSetting("noticeVolume",.2));assert.equal(juiceSettings().noticeVolume,.2);
assert(!setJuiceSetting("quality",4));assert(!setJuiceSetting("quality","2"));assert(!setJuiceSetting("noticeVolume",NaN));assert(!setJuiceSetting("noticeVolume",1.1));assert(!setJuiceSetting("damage","fake"));assert(!setJuiceSetting("gold",1000));
assert(Object.isFrozen(juiceSettings()));assert.deepEqual(resetJuiceSettings(),JUICE_DEFAULTS);
const persisted=JSON.parse(localStorage.valeCombatJuice);assert.deepEqual(persisted,JUICE_DEFAULTS);
console.log("Combat juice client-only config: legacy migration, all four tiers, all toggles, validation and persistence PASS");
