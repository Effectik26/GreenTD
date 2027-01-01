import {isNewHeart} from "./heart-family-maps.mjs";
import { channel, coast, layouts as fields } from "./data.mjs";
const silhouettes = new Map();
export const viewBox = "-32 -27 64 54";
export const mapViewBox=map=>{
  const b=isNewHeart(map)?fields[map].bounds:null;
  return b?[-b[0]-2,-b[1]-2,(b[0]+2)*2,(b[1]+2)*2].join(" "):viewBox;
};
function heartRelief(f){
  const [x,z]=f.bounds;
  const colors={amber:["#374030","#a58a4c"],emerald:["#203f35","#629778"],amethyst:["#2d3443","#8b7aaf"]};
  const [land,edge]=colors[f.theme]??colors.amethyst;
  const base='<rect x="'+(-x)+'" y="'+(-z)+'" width="'+(2*x)+'" height="'+(2*z)+'" rx="2.5" fill="'+land+'" stroke="'+edge+'" stroke-width=".4"/>';
  const abyss='<circle r="7.44" fill="#271338" stroke="#8e5cb3" stroke-width=".55"/><circle r="4.17" fill="#453852" stroke="#ae8f65" stroke-width=".42"/>';
  const bridges=f.bridgeAngles.map(a=>{
    const d=a*180/Math.PI;
    return '<rect x="4.1" y="-1.04" width="4.05" height="2.08" transform="rotate('+d+')" rx=".12" fill="#b79562" stroke="#f1c584" stroke-width=".22"/>';
  }).join("");
  const gates=f.paths.map(p=>'<circle cx="'+p[0][0]+'" cy="'+p[0][1]+'" r="1.5" fill="#635573" stroke="#ad95a8" stroke-width=".28"/>').join("");
  const landmarks=(f.landmarks??[]).map(({type,pos,scale=1})=>'<circle cx="'+pos[0]+'" cy="'+pos[1]+'" r="'+(scale*.8)+'" fill="'+(type==="crystals"?"#8c54c2":type==="grove"?"#56845c":"#736b7d")+'" opacity=".66"/>').join("");
  return base+abyss+bridges+gates+landmarks;
}
export function relief(map) {
  if (!silhouettes.has(map)) {
    const f = fields[map];
    if(isNewHeart(map)){silhouettes.set(map,heartRelief(f));return silhouettes.get(map);}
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
      '" fill="none" stroke="#134362" stroke-width="' + (map === "moonfall" ? "3.7" : "1.45") + '"/>' +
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
