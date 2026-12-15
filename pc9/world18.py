from pathlib import Path
def change(name,*pairs):
 p=Path('public/'+name+'.mjs')
 s=p.read_text()
 for a,b in pairs:
  if isinstance(a,tuple):
   i=s.index(a[0]);j=s.index(a[1],i)
   s=s[:i]+b+s[j:]
  else:
   assert a in s,a
   s=s.replace(a,b)
 p.write_text(s)
change('world',('fields, owner, distance','fields, owner, coast, channel, heading, point, segmentDistance, distance'),(('    : s.map === "gates"', 'function cottage'), '    : field.homes;\n}\n'),(('function river(x)','function clear'), 'function river(x){return channel(match.map,x)}\n'),(('function edge(a)','function land'),'function edge(a){return coast(match.map,a)}\n'),('  for (let path of roads)\n    for','''if(!isPass){
 const f=fields[match.map];
 if(paths.some(p=>distance([x,z],p[0])<2.12)||f.lamps.some(p=>distance([x,z],p)<.86)||f.ridges.some(p=>distance([x,z],p)<1.45)||f.bridges.some(u=>Math.abs(x-u)<1.55&&Math.abs(z-river(u))<1.6))return false;
 }
  for (let path of roads)
    for'''),('      let [a, b] = path[j - 1],','''      if(!isPass){
 if(segmentDistance(x,z,path[j-1],path[j])<1.24)return false;
 continue;
 }
 let [a, b] = path[j - 1],'''),(' * 0.84;',' * (isPass?.84:1);'),('seed = 7321;', 'seed = fields[match.map].seed??7321;'),('Math.abs(Math.abs(x) - 14) < 1','fields[match.map].bridges.some(u=>Math.abs(x-u)<1.2)'),(('  if (match.map === "gates")','  for (let h of homes)'),'''  if (isPass) southGate();
 else{
 const field=fields[match.map];
 for(const x of field.bridges)bridge(x,river(x));
 for(const [x,z,h] of field.ridges){
 for(let j=0;j<7;j++){
 const a=j*2.4, r=j===0?0:.85+rand()*.43, y=h*(j===0?1.3:.46+rand()*.41);
 rock(pick([0x384353,0x445269,0x576264]),x+r*cos(a),y*.24-.1,z+r*sin(a),1.54,y*1.44,1.44,a,.19*cos(a))
 }
 for(const d of [-1,1])gem(shine+0x2597af,x+.28*d,.57,z+1.46,.29,d===1?1.06:.7,.3,0,.31*d);
 }
 }
'''),('waterSurface(isPass, groundMap)','waterSurface(isPass, groundMap, fields[match.map])'),('    direction(0, 1.67, 0, 0xffda7f);\n  }','''    direction(0, 1.67, 0, 0xffda7f);
 } else if(s.phase==="prep")s.gates.forEach((g,i)=>direction(...point(g,4,s.map),heading(s.map,g,4),lanes[i]));'''),(('      (s.gates[i] === 2','      0,\n      0,\n      1,'),'''      isPass?(s.gates[i]<2?PI/2:0):heading(s.map,s.gates[i],fields[s.map].walls[s.gates[i]]),
'''))
change('citadel',('const orders = {','import {solo,duo,trio} from "./realms.mjs";\nconst orders = {\n duo:{tile:0x263852,silk:0xa9401a,h:1.62,light:0xffbf66},'),('gates: {','trio: {'),('valley: {','solo: {'),('"gates"','"trio"'),('"valley"','"solo"'),(('  gates: [','};\nexport function watch'), 'solo:solo.castles,duo:duo.castles,trio:trio.castles,\n'))
change('ward',('  }\n  for (let d of [-1, 1]) {\n    const x = ox', '''  }else{
 for(const [x,z] of field.lamps)cresset(x,z,1.38);
 for(const p of field.paths)for(const [x,z] of p.slice(1,-1))medallion(x,z,.91)
 }
 for (let d of [-1, 1]) {
    const x = ox'''))
change('surfaces',('waterSurface(pass, landMap)','waterSurface(pass, landMap, field)'),('pass: { value: pass },','pass: { value: pass }, valleyShape:{value:new T.Vector4(...(field.river??[0,0,0]),field.coast??0)},'),('uniform bool pass;', 'uniform bool pass; uniform vec4 valleyShape;'),('float river=-1.7-.17*cos(p.x*1.4)-2.58*exp(-p.x*p.x/8.);','float river=valleyShape.x+valleyShape.y*cos(valleyShape.z*p.x);'),('float coast=(length(dir)','if(!pass)edge=1.005+.032*sin(ph*3.+valleyShape.w)+.018*sin(ph*13.+valleyShape.w)+.013*cos(ph*29.)+.035*pow(abs(sin(ph)),4.);\n float coast=(length(dir)'),('valleyShape','terrainShape'))
change('scene',(('  angle = mapName === "pass"', '\n}\nlet lastState'),''' const [x,z,scale,tilt]=camera();
 angle=tilt;focus=i==null?[x,z]:[...fields[mapName].views[i]];
 zoom=i==null?scale:1.82;'''),('export function center(i, initial)', '''function camera(){return fields[mapName].camera??[0,-3.05,.954,1.057,26,26]}
function clampView(v,i){const bound=camera()[4+i];return T.MathUtils.clamp(v,-bound,bound)}
export function center(i, initial)'''),('focus = p;', 'focus = p.map(clampView);'),('.map((v) => T.MathUtils.clamp(v, -26, 26))','.map(clampView)'))
change('app',('center(m.s.map === "pass" ? null : m.s.gates[me.i], m.s);','center(null,m.s);'),('\\','\\') if False else ('${room.n === 1 ? "" : meter()}<button class="team"', '${room.n === 1 ? "" : meter()+`<button class="team"'),('.join(" ")}</button>${s.sync','.join(" ")}</button>`}${s.sync'))
change('gear-ui',('        .map(([k, v]) => btn(k, v, k === tab','        .filter(([k])=>k!=="team"||s.n>1).map(([k, v]) => btn(k, v, k === tab'))
