import { t } from "./i18n.mjs";
import { relief, viewBox } from "./cartography.mjs";
import { catalog as fields, playerLabel, mapName } from "./map-catalog.mjs";
import { familyGatesCard, familyChoices } from "./heart-lobby-map.mjs";
export const colors = ["#67ebff", "#ffbc65", "#ed9cff", "#7fffa4"];
export const clean = (n) =>
  String(n || "")
    .replace(/[^а-яёa-z0-9 _-]/gi, "")
    .slice(0, 16);
export function gatesCard(r, i, previous) {
  const family=familyGatesCard(r,i,previous);if(family)return family;
  const f = fields[r.map],
    who = (g) => r.players.findIndex((p) => p.gate === g),
    color = (g) => colors[who(g)] || "#b6a37c";
  return `<aside class="gate-card"><div class="rc-map-heading"><h2>${mapName(r.map)}</h2><span class="rc-capacity">${playerLabel(r.map)}</span></div>${familyChoices(r,i)}<div class="mapTitle"><small>${f.paths.length === 1 ? t("Ваша позиция") : t("Выберите ворота")}</small><label><input type="checkbox" checked/> ${t("Схема")}</label></div><div class="terrain"><img src="/${r.map}.webp" alt="${mapName(r.map)}"><svg viewBox="${viewBox}"><g opacity=".24">${relief(r.map)}</g><circle cx="${f.ogre[0]}" cy="${f.ogre[1]}" r=".93" fill="#df89ff" />
 ${((r.map === "demo" || r.map === "south-study") ? f.roads : f.paths).map((path, g) => `<polyline stroke-linecap="round" stroke-linejoin="round" fill="none" points="${path.join(" ")}" stroke="${g === 4 ? "#ffe2a6" : color(g)}" opacity=".68" stroke-width=".58"/>`).join("")}
 ${f.pads.map((pads, g) => pads.map(([x, z]) => `<circle cx="${x}" cy="${z}" r=".32" fill="${color(g)}"/>`).join("")).join("")}
 <path d="M0 -1.8 L1.4 0 0 1.8 -1.4 0Z" transform="translate(${f.core.join(" ")})" fill="#62ffd7" stroke="#d4fcee" stroke-width=".25"/></svg>
 ${f.paths
   .map((p, g) => {
     let j = who(g);
     return `<button class="mark" title="${t(f.sectors[g])} · ${j < 0 ? t("Свободно") : clean(r.players[j].name)}${i === j && f.paths.length !== 1 ? " · "+t("снять выбор") : ""}" data-a="gate" data-j="${i === j ? -1 : g}" style="left:${50 + (p[0][0] * 100) / 64}%;top:${50 + (p[0][1] * 100) / 54}%;--t:${color(g)}" ${j >= 0 && (f.paths.length === 1 || i !== j) ? "disabled" : ""}>${j < 0 ? "+" : "P" + (j + 1)}<span>${j >= 0 ? clean(r.players[j].name) : t("Свободно")}</span></button>`;
   })
   .join("")}</div>
 ${f.sectors
   .map((label, g) => {
     const j = who(g);
     return `<button class="station" style="color:${color(g)}" data-a="gate" data-j="${i === j ? -1 : g}" ${j >= 0 && (f.paths.length === 1 || i !== j) ? "disabled" : ""}>${t(label)}<b>${f.paths.length === 1 && j === i ? t("✓ Ваша позиция") : j === i ? t("✓ Ваши · снять") : j < 0 ? t("Выбрать") : clean(r.players[j].name)}</b></button>`;
   })
   .join("")}
 </aside>`;
}
