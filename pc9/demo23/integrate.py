from pathlib import Path
def edit(name,*changes):
 p=Path(name+'.mjs')
 s=p.read_text()
 for a,b in changes:
  assert a in s,(name,a)
  s=s.replace(a,b)
 p.write_text(s)
edit('public/data',('let mirror =','import { west, summit, bankPads, ridgePads } from "./demo-curves.mjs";\nlet mirror ='),('fields[','layouts['),('for (const f of Object.values(fields))', '''// Keep the campaign catalogue separate from the experimental layout.
const roads = [west, mirror(west), summit, mirror(summit)];
const demo = {
  ...structuredClone(fields.pass),
  name: "Демо — 4 игрока",
  paths: roads.map(line => [...line, [line.at(-1)[0], 9.5], [...fort]]),
  roads: [...roads, [[0,-1.5], [...fort]]],
  widths: [1,1,.97,.97,1.78],
  pads: [bankPads, mirror(bankPads), ridgePads, mirror(ridgePads)],
  walls: [], props: [],
};
export const layouts = { ...fields, demo };
export const isSquad = map => map === "pass" || map === "demo";
for (const f of Object.values(layouts))'''),('fields.pass.joinAt = fields.pass.paths.map','for(const f of [fields.pass,demo]) f.joinAt = f.paths.map'),('s.map === "pass" && u.d >= fields.pass.joinAt','isSquad(s.map) && u.d >= layouts[s.map].joinAt'),('if (map === "pass")','if (isSquad(map))'),('export function point','''// Cumulative arc lengths keep lookups logarithmic on the dense demo curves.
function arcLengths(path) {
  const ends = [0];
  for (let j=1;j<path.length;j++) ends.push(ends[j-1]+distance(path[j-1],path[j]));
  return ends;
}
export function point'''),('let p = layouts[map].paths[i];','''const p = layouts[map].paths[i];
  if (map === "demo") {
    const ends = demoArcs[i];
    if (d >= ends.at(-1)) return null;
    let lo=0, hi=p.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(d<ends[mid]) hi=mid; else lo=mid;
    }
    const t=(d-ends[lo])/(ends[hi]-ends[lo]), a=p[lo], b=p[hi];
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  }'''),('export const layouts =','const demoArcs = demo.paths.map(arcLengths);\nexport const layouts ='))
p=Path('public/map-catalog.mjs')
p.write_text('''import { layouts } from "./data.mjs";
export const catalog = layouts, demo = layouts.demo;
'''+p.read_text().split('export const catalog = { ...fields, demo };\n')[1])
edit('authority',('  layoutOf,\n',''),('      map: layoutOf(r.map),\n',''))
for name in ['game','public/scene','public/app','public/world','public/overlays','public/cartography','public/panels']:
 changes=[('fields,','layouts as fields,')] if name!='public/cartography' else [('coast, fields','coast, layouts as fields')]
 if name in ['game','public/scene','public/app']:
  changes=[('  fields,','  layouts as fields,\n  isSquad,'),('s.map === "pass"','isSquad(s.map)')]
 edit(name,*changes)
edit('game',('!Object.hasOwn(fields, map) ||','!Object.hasOwn(fields, map) ||\n    (map === "demo" && n !== 4) ||'),('walls: Array(n).fill(120)','walls: fields[map].walls.length ? Array(n).fill(120) : []'),('    s.walls[i] < 120 &&','    s.walls.length > 0 &&\n    s.walls[i] < 120 &&'),('const stop = field.walls[','const stop = !field.walls.length ? Infinity : field.walls['))
edit('public/profile-ui',('levels, fields','levels, fields, layouts'),('fields[s.map]','layouts[s.map]'))
wall='<strong title="Прочность баррикады">${icon("wall")} ${s.walls[i]}</strong>'
edit('public/app',(wall,'${s.walls.length ? `'+wall+'` : ""}'),('prep && s.walls[i]','prep && s.walls.length && s.walls[i]'))
edit('public/gear-ui',('　Заслон ${s.walls[j]}','${s.walls.length ? `　Заслон ${s.walls[j]}` : ""}'))
edit('public/world',('variant === "demo" && s.map === "pass"','s.map === "demo"'),('map: s.map,','map: s.map === "demo" ? "pass" : s.map,'),('isPass = s.map','isPass = match.map'),('blocks = s.gates','blocks = !field.walls.length ? [] : s.gates'),('if (isPass && s.phase','if (isPass && !match.demo && s.phase'),('i < s.n; i++) {\n    let [x, z] = blocks','i < blocks.length; i++) {\n    let [x, z] = blocks'),('path === roads[2]','path === roads.at(-1)'),('for (let path of roads)\n    for (let j = 1; j < path.length; j++) {\n      let a','for (let path of match.demo ? [] : roads)\n    for (let j = 1; j < path.length; j++) {\n      let a'),('import { installDemo }','import { installDemo, nearRoad }'),('  for (let path of roads)\n    for (let j = 1;', '  if (match.demo) return !nearRoad(x,z,.22);\n  for (let path of roads)\n    for (let j = 1;'))
edit('public/biome',('path === roads[2]','path === roads.at(-1)'))
edit('public/ward',('4.34, "#bf52ff"','4.34, site.demo ? "#d5994c" : "#bf52ff"'),('        cresset(x * d, z, h);','        if(!site.demo || z>2) cresset(x * d, z, h);'),('    medallion(0, -10','    if(!site.demo){\n    medallion(0, -10'),('  } else {\n    for (const [x, z] of field.lamps)','    }\n  } else {\n    for (const [x, z] of field.lamps)'))
edit('public/lobby',('relief(layoutOf(r.map))','relief(r.map)'))
