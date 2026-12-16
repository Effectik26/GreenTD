import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { game, command } from "./game.mjs";
import { settle } from "./treasury.mjs";
import { encode, decode } from "./public/protocol.mjs";
import { layouts } from "./public/data.mjs";
import { prizes } from "./public/luck.mjs";
import { dealerPose, greetDealer } from "./public/dealer-motion.mjs";
const bytes = readFileSync(new URL("./public/valefortune.glb",import.meta.url));
const gltf = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
const clips = gltf.animations.map(a=>a.name);
assert.deepEqual(clips.sort(), ["cast","greet","idle","jackpot","win"]);
assert.ok(gltf.images.every(i=>i.bufferView!==undefined && !i.uri));
assert.ok(gltf.skins[0].joints.length===7);
const remote = s=>decode(JSON.parse(encode({s}))).s;
for (const [map,field] of Object.entries(layouts)) {
  assert.ok(field.ogre.every(Number.isFinite));
  for (let n=1;n<=field.paths.length;n++) {
    const s=game(n,{map,gates:Array.from({length:n},(_,i)=>i)});
    assert.equal(dealerPose(s,1e9).clip,"idle");
    let weight=0;
    for (const prize of prizes) {
      const roll=(weight+.5)/10000;
      weight+=prize.weight;
      s.random=()=>roll;
      s.elapsed+=6;
      const i=prize.id%n;
      s.crystals[i]=10;
      assert.ok(command(s,i,{op:"spin",order:s.history[i].length+1}));
      s.elapsed+=1.4;
      const before=dealerPose(s);
      assert.equal(before.clip,"cast");
      assert.ok(Math.abs(before.phase-.5)<1e-6);
      assert.deepEqual(before,dealerPose(remote(s)));
      s.elapsed+=1.6;
      settle(s);
      const r=s.history[i].at(-1);
      assert.equal(r.pid,prize.id);
      const after=dealerPose(s,1e9);
      assert.equal(after.clip,prize.type==="loss"?"idle":r.rank>=4?"jackpot":"win");
      assert.deepEqual(after,dealerPose(remote(s),1e9));
      s.elapsed+=2;
      assert.equal(dealerPose(s,1e9).clip,"idle");
    }
  }
}
greetDealer();
assert.equal(dealerPose({elapsed:0,history:[]}).clip,"greet");
console.log("Dealer GLB, all maps, party sizes, 18 outcomes and replicated phases OK");
