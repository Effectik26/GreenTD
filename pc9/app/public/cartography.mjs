import { channel, coast, layouts as fields } from "./data.mjs";
const silhouettes = new Map();
export const viewBox = "-32 -27 64 54";
export function relief(map) {
  if(map==="amethyst"){
    const f=fields[map];
    return '<rect x="-20.14" y="-18.21" width="40.28" height="36.42" fill="#25243b" stroke="#90728b" stroke-width=".28"/><path d="M-20 11.9H20" stroke="#2a7498" stroke-width="1.6"/>';
  }

  if (!silhouettes.has(map)) {
    const f = fields[map];
    const shore = Array.from({ length: 208 }, (_, j) => {
      const a = (j * Math.PI) / 104,
        k = coast(map, a);
      return [
        (30 * Math.cos(a) * k).toFixed(2),
        (24.6 * Math.sin(a) * k).toFixed(2),
      ];
    });
    const river = Array.from({ length: 129 }, (_, j) => [
      j / 2 - 32,
      channel(map, j / 2 - 32).toFixed(2),
    ]);
    const markup =
      '<polygon fill="#203b35" stroke="#487265" stroke-width=".32" points="' +
      shore.join(" ") +
      '"/><polyline points="' +
      river.join(" ") +
      '" fill="none" stroke="#134362" stroke-width="1.45"/>' +
      (f.ridges || [])
        .map(
          ([x, z]) =>
            '<path d="M-2 1L0 -2L2 1Z" fill="#546161" transform="translate(' +
            x +
            " " +
            z +
            ')"/>',
        )
        .join("") +
      (f.bridges || [0])
        .map(
          (x) =>
            '<rect x="' +
            (x - 1) +
            '" y="' +
            (channel(map, x) - 1.1) +
            '" width="2" height="2.2" fill="#9a7e5d"/>',
        )
        .join("");
    silhouettes.set(map, markup);
  }
  return silhouettes.get(map);
}
