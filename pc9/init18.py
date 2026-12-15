from pathlib import Path
p=Path('public/data.mjs')
s=p.read_text()
def part(a,b):return s[s.index(a):s.index(b)]
s='import {solo,duo,trio} from "./realms.mjs";\n'+part('let mirror','export const paths')+part('export { towers','      if (map === "gates"')+part('      return v;', '// Distance measured')+part('export const flight','// Lanes are')+part('export const capacity','  gates: {')+'};\n'+s[s.index('for (const f of Object.values(fields))'):]
s=s.replace('fields = {','fields = {solo,duo,trio,').replace('"valley"','"pass"').replace('"Южные врата"','"Южные врата — 4 игрока (Squad)"').replace('id >= 4 * capacity','id >= fields[s.map].paths.length * capacity')
p.write_text(s)
def edit(file,*changes):
 p=Path(file+'.mjs')
 s=p.read_text()
 for a,b in changes:
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s)
edit('public/protocol',('wireVersion = 12','wireVersion = 13'))
edit('public/checks',('f.paths.length === 4','f.paths.length >= 1 && f.paths.length <= 4 && f.pads.length===f.paths.length && f.sectors.length===f.paths.length'),('map, n: 3','map, n: f.paths.length'),('count(w, 3) * 3','count(w, f.paths.length) * f.paths.length'),('count(w, 3)','count(w, f.paths.length)'),('kindAt(w, j, 3)','kindAt(w, j, f.paths.length)'))
edit('public/economy',('({ map, difficulty, n })','({ difficulty, n })'),('(map === "valley" ? 0.012 : 0.045)','0.045'))
edit('game',('gates.length !== n','!Array.isArray(gates) || n>fields[map].paths.length || gates.length !== n'),('[0, 1, 2, 3].includes(g)','Number.isInteger(g) && g>=0 && g<fields[map].paths.length'),('level = levels[s.difficulty],\n    shared = s.map === "gates";','level = levels[s.difficulty];'),('shared || ',''))
edit('authority',('Object.hasOwn(fields, map) &&','Object.hasOwn(fields, map) && fields[map].paths.length>=n &&'),('map = "pass"','map = Object.keys(fields)[n-1]'),('[0, 1, 2, 3].find(','[...fields[r.map].paths.keys()].find('),('![-1, 0, 1, 2, 3].includes(m.gate)','!Number.isInteger(m.gate) || m.gate < -1 || m.gate >= fields[r.map].paths.length'),('r.map = m.map;','''r.map = m.map;
 const indices=[...fields[r.map].paths.keys()];
 for(const q of r.players) if(q.gate>=indices.length)q.gate=indices.find(g=>!r.players.some(p=>p.gate===g))??-1;'''),('q.ready && q.gate >= 0)','q.ready && q.gate >= 0 && q.gate<fields[r.map].paths.length)'))
