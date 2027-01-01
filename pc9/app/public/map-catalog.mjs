import {isNewHeart,isHeartFamily} from "./heart-family-maps.mjs";
import {getLanguage} from "./i18n.mjs";
import { MAP_IDS } from "./playtest.mjs";
import { t } from "./i18n.mjs";
import { layouts } from "./data.mjs";
const playable=Object.fromEntries(MAP_IDS.map(id=>[id,layouts[id]]));
for(const [id,map] of Object.entries(layouts)) if(!MAP_IDS.includes(id))Object.defineProperty(playable,id,{value:map});
export const catalog = Object.freeze(playable),
  demo = layouts.demo;
export const layoutOf = (id) => (id === "demo" ? "pass" : id);
export const available = (id, n, lab=false) =>
  MAP_IDS.includes(id) &&
  Object.hasOwn(catalog, id) &&
  Number.isInteger(n) && n > 0 && catalog[id].paths.length >= n;

// Presentation metadata is separate from the frozen world and network IDs.
const names = Object.freeze({
  heart:"Сердце Бездны",solo:"Каменный тракт", duo:"Двойная застава", trio:"Три перевала",
  pass:"Южные врата", demo:"Сумеречная переправа",
  "south-study":"Аметистовый рубеж", moonfall:"Лунный водопад"
});
const descriptions = Object.freeze({
  heart:"Четыре дороги, 64 площадки и трон над разломом. Торговец на западе, казино на востоке.",pass:"Четыре бастиона защищают общий мост к трону. На маршрутах стоят баррикады.",
  demo:"Четыре извилистые дороги сходятся у единственного моста. Без баррикад."
});
export const mapName = id => isNewHeart(id)?(getLanguage()==="en"?catalog[id].nameEn:catalog[id].name):id==="heart"&&getLanguage()==="en"?"Heart of the Abyss":t(names[id]);
export const mapDescription = id => isNewHeart(id)?(getLanguage()==="en"?catalog[id].descriptionEn:catalog[id].description):getLanguage()==="en" ?
  (id==="heart"?"Four lanes and 64 sites. Merchant to the west, casino to the east.":id==="solo" ? "A winding road with tight bends. Cover several turns with each tower." : "Four bastions protect one bridge. Only occupied lanes spawn enemies.") :
  t(descriptions[id] ?? catalog[id].description);
export const playerLabel = (id) => {
  const max = catalog[id].paths.length;
  return max === 1 ? t("1 игрок") : t("1–{n} игрока",{n:max});
};
export const mapLabel = (id) => mapName(id) + " · " + playerLabel(id);

// Sort only the displayed catalog. Preserve authoritative map IDs and ordering.
export const orderedMapEntries = (lab=false) => Object.entries(catalog).sort((a,b) => Number(isHeartFamily(b[0]))-Number(isHeartFamily(a[0]))||a[1].paths.length-b[1].paths.length);
