import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {SPELLS,ULTIMATES} from "./public/curse-spell-defs.mjs";
import {spellArtIds,spellPortrait,spellIllustration} from "./public/curse-spell-art.mjs";
import {hardcoreAtlas} from "./public/hardcore-atlas.mjs";
const hashes=new Set(), ids=[...Object.keys(SPELLS),...Object.keys(ULTIMATES)];
assert.deepEqual(spellArtIds,ids); assert.equal(ids.length,18);
for(const id of ids){
 const p=spellPortrait(id),data=readFileSync(new URL("./public"+p,import.meta.url));
 assert.equal(data.toString("ascii",0,4),"RIFF");assert.equal(data.toString("ascii",8,12),"WEBP");assert(data.length>2000&&data.length<100000);
 hashes.add(createHash("sha256").update(data).digest("hex"));
 assert(spellIllustration(id).includes('src="'+p+'"'));
 const row=hardcoreAtlas().entries.find(e=>e.id==="spell-"+id||e.id==="ult-"+id);
 assert.equal(row?.portrait,p);
}
assert.equal(hashes.size,18);assert.equal(spellPortrait("<img>"),null);
assert.equal(spellIllustration("unknown"),"");
console.log("All 18 unique WEBP spell portraits and Atlas mappings verified.");
