// Visual identities belong only to units with the host's Abyss marker.
// Numeric model IDs are renderer-only. Normal unit and boss IDs are unchanged.
export const abyssRoster = Object.freeze({
  possessed: Object.freeze({
    model: 17, name: "Одержимый бездной", path: "./abyss-models/possessed.glb",
    height: 2.03, y: 0.073, scale: 0.91, type: "Пехота бездны",
  }),
  brute: Object.freeze({
    model: 18, name: "Громила бездны", path: "./abyss-models/brute.glb",
    height: 2.42, y: 0.073, scale: 1.09, type: "Элитный враг бездны",
  }),
  lord: Object.freeze({
    model: 19, name: "Владыка бездны", path: "./abyss-models/lord.glb",
    height: 2.49, y: 0.073, scale: 1.38, type: "Босс бездны",
  }),
});
export const possessedLow = Object.freeze({ ...abyssRoster.possessed, model: 20, path: "./abyss-models/possessed-low.glb" });
export function abyssAppearance(u) {
  if (!Number.isInteger(u?.abyss) || u.abyss < 1 || u.abyss > 3) return null;
  return u.k === 9 ? abyssRoster.lord : u.k === 8 ? abyssRoster.brute : abyssRoster.possessed;
}
