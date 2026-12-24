import assert from "node:assert/strict";
import {CONTENT_EN} from "./public/i18n-content-en.mjs";
import {SPELLS,ULTIMATES,SYNERGIES} from "./public/curse-spell-defs.mjs";
import {treeTalents} from "./public/talent-tree.mjs";
import {items} from "./public/items.mjs";
import {CURSES,ELITES,MUTATIONS} from "./public/hardcore-enemies.mjs";
import {achievementDefinitions} from "./public/achievements.mjs";
let count=0;
for(const x of [...treeTalents,...Object.values(SPELLS),...Object.values(ULTIMATES),...Object.values(SYNERGIES),...Object.values(CURSES),...Object.values(ELITES),...Object.values(MUTATIONS),...items.map(x=>({name:x.name,description:x.desc})),...Object.values(SPELLS).flatMap(s=>[...s.upgrades,s.legendary]),...achievementDefinitions]){
 for(const k of ["name","description","boss","modeNotes"])if(x[k]){count++;assert.ok(CONTENT_EN[x[k]],x[k]);}
 if(x.reward?.title){count++;assert.ok(CONTENT_EN[x.reward.title],x.reward.title);}
}
assert(Object.keys(CONTENT_EN).length>=700);
console.log("English game content: "+count+" required names/descriptions/titles translated, "+Object.keys(CONTENT_EN).length+" offline glossary keys");
