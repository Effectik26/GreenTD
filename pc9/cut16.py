from pathlib import Path
def edit(f,a,b):
 p=Path('public/'+f+'.mjs');s=p.read_text();assert a in s,(f,a);p.write_text(s.replace(a,b,1))
def span(f,a,b,v):
 p=Path('public/'+f+'.mjs');s=p.read_text();i=s.index(a);j=s.index(b,i);p.write_text(s[:i]+v+s[j:])
def prepend(f,v):
 p=Path('public/'+f+'.mjs');p.write_text(v+'\n'+p.read_text())
if __name__=='__main__':
 edit('forge','export function shareSteel(scene, glyphs) {','''export const casting={};
export function shareSteel(scene, glyphs) {
  casting.source=scene;casting.steel=steel;casting.luminous=luminous;casting.glass=crystal;''')
 edit('forge','p.mat === stone || p.mat === steel || p.mat === crystal;','p.mat === stone || p.mat === steel || p.mat === crystal || p.mat.userData.cast===true;')
 edit('forge','function part(g) {','export function part(g,material) {')
 edit('forge','    put(g, c);','    put(g, c,material);')
 edit('forge','export function lathe(points, n = 10) {','export function lathe(points,n=10,material) {')
 edit('forge','  return part(g);','  return part(g,material);')
