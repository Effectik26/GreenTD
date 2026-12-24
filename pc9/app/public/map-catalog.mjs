import { layouts } from "./data.mjs";
export const catalog = layouts,
  demo = layouts.demo;
export const layoutOf = (id) => (id === "demo" ? "pass" : id);
export const available = (id, n) =>
  Object.hasOwn(catalog, id) &&
  Number.isInteger(n) && n > 0 && catalog[id].paths.length >= n;

// Presentation metadata is separate from the frozen world and network IDs.
const names = Object.freeze({
  solo:"Каменный тракт", duo:"Двойная застава", trio:"Три перевала",
  pass:"Южные врата", demo:"Сумеречная переправа",
  "south-study":"Аметистовый рубеж", moonfall:"Лунный водопад"
});
const descriptions = Object.freeze({
  pass:"Четыре бастиона защищают общий мост к трону. На маршрутах стоят баррикады.",
  demo:"Четыре извилистые дороги сходятся у единственного моста. Без баррикад."
});
export const mapName = id => names[id];
export const mapDescription = id => descriptions[id] ?? catalog[id].description;
export const playerLabel = (id) => {
  const max = catalog[id].paths.length;
  return max === 1 ? "1 игрок" : "1–" + max + " игрока";
};
export const mapLabel = (id) => mapName(id) + " · " + playerLabel(id);
