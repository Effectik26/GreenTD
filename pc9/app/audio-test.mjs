import assert from "node:assert/strict";
import { game, command, tick } from "./game.mjs";
import { encode, decode } from "./public/protocol.mjs";
import { battleAudio } from "./public/battle-audio.mjs";
import { clips } from "./public/audio-bank.mjs";
import { bosses } from "./public/creatures.mjs";

const spans = Object.values(clips)
  .flat()
  .sort(([a], [b]) => a - b);
let end = 0;
for (const [start, duration] of spans) {
  assert(start > end && duration > 0.03);
  end = start + duration;
}
for (let k = 0; k < 7; k++) {
  assert.equal(clips["shot" + k].length, 3);
  assert.equal(clips["hit" + k].length, 3);
}
bosses.forEach((_, j) => assert(clips["boss" + j] && clips["fall" + j]));
const s = game(2);
s.gold.fill(3000);
let seq = 0,
  level = 1;
const snap = () =>
  decode(
    JSON.parse(
      encode({
        seq: ++seq,
        matchId: "A",
        players: [{ level }, { level: 1 }],
        s,
      }),
    ),
  );
function sounds(a, b, i = 0) {
  const calls = [];
  battleAudio(
    a,
    b,
    i,
    (key, pos, ally) => {
      assert(clips[key], key);
      calls.push(ally ? "ally-" + key : key);
    },
    () => {},
  );
  return calls;
}
const start = snap();
assert(command(s, 0, { op: "build", id: 0, k: 0 }));
const built = snap();
assert.deepEqual(sounds(start, built), ["build"]);
assert.deepEqual(sounds(start, built, 1), []);
assert(command(s, 0, { op: "up", id: 0 }));
const up = snap();
assert.deepEqual(sounds(built, up), ["upgrade"]);
assert(command(s, 0, { op: "sell", id: 0 }));
const sold = snap();
assert.deepEqual(sounds(up, sold), ["sell"]);
s.elapsed = s.sky.day;
const night = snap();
assert.deepEqual(sounds(sold, night), ["night"]);
s.w = 39;
command(s, 0, { op: "wave" });
tick(s);
const spawn = snap();
for (let i = 0; i < 2; i++) {
  assert.deepEqual(sounds(night, spawn, i), i===0?["blood", "boss6","ally-boss6"]:["blood","ally-boss6","boss6"]);
  assert.deepEqual(sounds(spawn, spawn, i), []);
  assert.deepEqual(sounds(null, spawn, i), []);
}
const pos = s.units[0].pos;
s.units = [];
const escaped = snap();
assert.deepEqual(sounds(spawn, escaped), []);
s.effects.push(
  { id: ++s.event, k: 9, type: 9, pos, age: 0 },
  { id: ++s.event, k: 13, pos, age: 0 },
);
level++;
const dead = snap();
assert.deepEqual(sounds(spawn, dead), ["level", "fall6", "crit"]);
assert.deepEqual(sounds(dead, snap()), []);
s.built[0] = { ...built.s.built[0], firedAt: s.elapsed };
s.effects.push({ id: ++s.event, k: 0, pos, age: 0 });
const attack = snap();
assert.deepEqual(sounds(dead, attack, 1), ["ally-shot0", "hit0"]);
assert.deepEqual(sounds(attack, snap()), []);
for (let type=0; type<9; type++) {
  const before = snap();
  s.effects.push({id: ++s.event, k:9, pos, type, source:1, age:0});
  const after = snap();
  assert.deepEqual(sounds(before,after),["ally-death"+type]);
  assert.deepEqual(sounds(before,after,1),["death"+type]);
  assert.equal(clips["death"+type].length,3);
  assert.deepEqual(sounds(after,snap()),[]);
}
assert.deepEqual(sounds(attack,{s:null}),[]);
console.log("Audio bank, combat, co-op and replay checks passed", spans.length);
