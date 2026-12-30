import { WIRE } from "./playtest.mjs";
// Each update is self-contained. Removing a frame never invalidates the next.
// Keep full JS precision and supply the same game objects as the local simulation.
const layouts = {
  units:
    "id i k max hp d pos slow dot speed armor res poison attack chill stun lock dotOwner dotGold dotTid originGate originOwner boss rolled hidden goldFactor spawnAt baseMax abyss bossPhase bossSkill bossShield summon curseDecorated elite mutations curseArcaneShield curseArcaneUntil curseBarrier curseBarrierUntil curseCommandUntil curseAdaptUntil curseAdaptShare curseAdaptMagic curseSummoner spellSealUntil curseNext curseWarning spellSlowUntil spellSlow spellFrozenUntil spellFrozenDamage spellAfterFreezeUntil spellDeathUntil spellVulnerability spellShred spellSealVulnerability spellRiftUntil spellBurnZone spellHoleUntil spellSpread talentShredUntil talentShred talentTimeUntil",
  shots:
    "k lane target from to origin end power age duration altitude source tid chaos",
  effects: "id k pos age y type material amount radius source to coins boss abyss chaos",
  built:
    "i k l pos spent cd cost power range delay boost income branch yaw uid aura slots disabledUntil baseRange firedAt bossSlowUntil bossSlow bossPowerUntil bossPower curseBoost curseDisabledUntil curseSlowUntil curseSlow cursePowerUntil cursePower curseRate curseRateUntil curseDisableLockUntil spellCleanseImmuneUntil spellHasteUntil spellHaste spellPowerUntil spellPower spellFuryUntil spellCleanseUntil chaos charge",
};
for (const k in layouts) layouts[k] = layouts[k].split(" ");
// Optional presentation-only rows: shorter snapshots without a new wire
// version. Older TEST04 clients ignore this additional curse property;
// TEST05 accepts snapshots from hosts with no journal or plain object rows.
const combatFields="id at kind owner target pos amount damageType critical spell tower elite boss unitKind sourcePos".split(" ");
const packCombat=row=>pack(row,combatFields);
const unpackCombat=row=>Array.isArray(row)?Object.fromEntries(row.map((v,i)=>[combatFields[i],v])):row;
function pack(row, fields) {
  const a = fields.map((f) => row[f]);
  while (a.length && a.at(-1) === undefined) a.pop();
  return a;
}
function unpack(a, fields) {
  const row = {};
  for (let i = 0; i < a.length; i++) if (a[i] != null) row[fields[i]] = a[i];
  return row;
}
function transform(s, fn) {
  const obj = { ...s };
  if(Array.isArray(s.curse?.combatEvents))obj.curse={...s.curse,combatEvents:s.curse.combatEvents.map(fn===pack?packCombat:unpackCombat)};
  for (const k of ["units", "shots", "effects"])
    obj[k] = s[k].map((row) => fn(row, layouts[k]));
  obj.built = {};
  for (const [id, t] of Object.entries(s.built))
    obj.built[id] = fn(t, layouts.built);
  return obj;
}
export const wireVersion = WIRE;
export function encode(msg) {
  if (!msg.s) return JSON.stringify(msg);
  return JSON.stringify({
    ...msg,
    wire: wireVersion,
    s: transform(msg.s, pack),
  });
}
export function decode(msg) {
  if (msg.wire !== undefined) {
    if (msg.wire !== wireVersion) throw Error("Сверьте версии игры");
    msg.s = transform(msg.s, unpack);
    delete msg.wire;
  }
  return msg;
}
