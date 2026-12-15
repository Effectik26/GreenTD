import { dial } from "./public/sky-ui.mjs";
import { refreshSky } from "./weather.mjs";
import assert from "node:assert/strict";
import { cycle, daylight, lightState } from "./public/dusk.mjs";
import {
  phase,
  skyTime,
  bossWave,
  moonNotice,
  skyConfig,
} from "./public/sky.mjs";
import { game, command, tick } from "./game.mjs";
import { encode, decode } from "./public/protocol.mjs";
import { Color } from "./public/three.js";
import { combatStats } from "./public/modifiers.mjs";
const almost = (a, b) => assert(Math.abs(a - b) < 1e-6, a + " != " + b);
const s = game(4);
s.gold[0] = 10000;
for (let k = 0; k < 7; k++) assert(command(s, 0, { op: "build", id: k, k }));
function check(s, mul, speed = 1) {
  for (const t of Object.values(s.built)) {
    const z = combatStats(s, t);
    almost(z.phys + z.magic, t.power * mul);
    almost(t.delay / z.delay, speed);
  }
}
function checkEffect(state) {
  const { damage, speed, gold, health } = state.weather;
  const rates = [damage, speed, gold, health];
  const selected = rates.filter((v) => v !== 1);
  assert.equal(selected.length, 1);
  const day = phase(state) === "day",
    blood = phase(state) === "blood";
  const value = selected[0],
    pct = Math.round((value - 1) * 100);
  almost(value, 1 + pct / 100);
  assert.equal(pct > 0, health !== 1 ? !day : day);
  assert(
    Math.abs(pct) >= (blood ? 10 : 2) && Math.abs(pct) <= (blood ? 20 : 7),
  );
  if (blood) assert.equal(health, 1);
  const html = dial(state);
  assert.equal(html.match(/<strong/g)?.length, 1);
  const label = [
    "Урон башен",
    "Скорость атаки башен",
    "Доход золота",
    "Здоровье врагов",
  ][rates.indexOf(value)];
  const expected = label + " " + (pct > 0 ? "+" : "−") + Math.abs(pct) + "%";
  assert(
    html.includes(
      '<strong class="' +
        (day ? "boon" : "curse") +
        '">' +
        expected +
        "</strong>",
    ),
  );
  return expected;
}
// Cover every host selection at both endpoints, including inverted enemy HP signs.
for (const mode of ["day", "night", "blood"]) {
  const blood = mode === "blood";
  for (let choice = 0; choice < (blood ? 3 : 4); choice++)
    for (const high of [false, true]) {
      const state = {
        ...s,
        w: blood ? 6 : 1,
        phase: "fight",
        elapsed: mode === "night" ? 240 : 0,
        weather: null,
        ordinary: null,
        built: {},
        units: [],
      };
      const calls = [];
      const pick = (lo, hi) => {
        calls.push([lo, hi]);
        return hi === undefined ? choice : high ? hi - 1 : lo;
      };
      refreshSky(state, pick);
      checkEffect(state);
      const before = state.weather;
      state.elapsed += 1;
      refreshSky(state, pick);
      assert.equal(before, state.weather);
      assert.deepEqual(calls, [
        [blood ? 3 : 4, undefined],
        blood ? [10, 21] : [2, 8],
      ]);
      assert.notEqual(before[["damage", "speed", "gold", "health"][choice]], 1);
    }
}
// An uninterrupted clock may cross a phase boundary inside a boss fight.
{
  const state = {
    ...s,
    weather: null,
    ordinary: null,
    phase: "prep",
    w: 5,
    elapsed: 239,
    built: { 0: { cd: 4 } },
    units: [{ baseMax: 1000, max: 1000, hp: 375 }],
  };
  const rolls = [3, 7, 1, 20, 2, 10, 3, 2];
  const pick = () => rolls.shift();
  refreshSky(state, pick);
  assert.equal(state.units[0].max, 930);
  const day = state.weather;
  state.phase = "fight";
  state.w = 6;
  refreshSky(state, pick);
  almost(state.built[0].cd, 5);
  assert.equal(state.units[0].max, 1000);
  state.phase = "prep";
  refreshSky(state, pick);
  assert.equal(state.weather, day);
  almost(state.built[0].cd, 4);
  state.phase = "fight";
  state.w = 12;
  refreshSky(state, pick);
  state.elapsed = 240;
  refreshSky(state, pick);
  assert.equal(state.weather.gold, 0.9);
  state.phase = "prep";
  refreshSky(state, pick);
  assert.equal(state.units[0].max, 1020);
  almost(state.units[0].hp, 382.5);
  assert.equal(state.weather.gold, 1);
  assert.equal(rolls.length, 0);
}
assert.throws(() => skyConfig({ warning: 16 }));
assert.throws(() => skyConfig({ night: 0 }));
assert.deepEqual(cycle(s), [0, 0, 0]);
for (let elapsed = 0; elapsed <= 720; elapsed += 0.5) {
  s.elapsed = elapsed;
  refreshSky(s);
  const day = elapsed % 300 < 240;
  assert.equal(phase(s), day ? "day" : "night");
  checkEffect(s);
  const { speed, damage } = s.weather;
  const prev = s.weather;
  refreshSky(s);
  assert.equal(s.weather, prev);
  check(s, damage, speed);
  assert(cycle(s).every((x) => x >= 0 && x <= 1));
}
for (const edge of [240, 300, 540]) {
  const a = cycle({ ...s, elapsed: edge - 0.01 });
  cycle({ ...s, elapsed: edge + 0.01 }).forEach((v, i) =>
    assert(Math.abs(v - a[i]) < 0.01),
  );
}
for (let w = 1; w <= 40; w++) {
  const red = [6, 12, 18, 24, 30, 35, 36, 37, 38, 39, 40].includes(w);
  assert.equal(bossWave(w), red);
  s.w = w - 1;
  s.phase = "prep";
  s.countdown = 10.05;
  assert(!moonNotice(s));
  s.countdown = 10;
  assert.equal(!!moonNotice(s), red);
  assert.equal(cycle({ ...s, countdown: 0 })[2], +red);
  s.w = w;
  s.phase = "fight";
  for (const elapsed of [42, 251]) {
    s.elapsed = elapsed;
    const prev = s.weather;
    refreshSky(s);
    const { damage: mul, speed, health } = s.weather;
    if (red) {
      assert(moonNotice(s)[1].endsWith(checkEffect(s)));
      assert.equal(health, 1);
      if (elapsed === 251) assert.equal(s.weather, prev);
    }
    check(s, mul, speed);
    const snap = decode(JSON.parse(encode({ s }))).s;
    assert.deepEqual(skyTime(snap), skyTime(s));
    assert.equal(dial(snap), dial(s));
    check(snap, mul, speed);
  }
  s.phase = "prep";
  s.elapsed = 182;
  refreshSky(s);
  check(s, s.ordinary.damage, s.ordinary.speed);
}
s.w = 5;
s.countdown = 15;
s.elapsed = 83;
command(s, 0, { op: "wave" }, true);
assert.equal(s.countdown, 10);
assert.match(moonNotice(s)[1], /10–20%/);
command(s, 0, { op: "pause" });
tick(s);
assert.equal(s.countdown, 10);
assert.equal(s.elapsed, 83);
command(s, 0, { op: "pause" });
for (let i = 0; i < 200; i++) tick(s);
assert.equal(phase(s), "blood");
s.left = 0;
s.units = [];
tick(s);
assert.equal(phase(s), "day");
s.sky = skyConfig({ day: 20, night: 10, blend: 3 });
refreshSky(s);
check(s, s.weather.damage, s.weather.speed);
const light = () => ({ color: new Color(), groundColor: new Color() });
const rig = [{}, light(), light(), light(), light()];
daylight(s, ...rig);
const paused = lightState.value.clone();
daylight(s, ...rig);
assert.deepEqual(lightState.value, paused);
console.log(
  "Sky - day/night, damage and rate across all waves, warning, pause, recovery, configuration and snapshots OK",
);
