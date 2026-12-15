import shutil,pathlib
shutil.copytree("app","shot",dirs_exist_ok=True)
p=pathlib.Path("shot/authority.mjs")
p.write_text(p.read_text().replace("r.s.sync = true;", """const s=r.s;s.gold[0]=100000;
for(const [id,k,l] of [[1,0,4],[6,2,5],[2,3,5],[4,7,3],[9,0,4],[5,1,4],[7,5,5],[3,8,3]]){
 command(s,0,{op:'build',id,k,aura:1});for(let j=1;j<l;j++)command(s,0,{op:'up',id,branch:1})}
s.w=28;s.phase='fight';s.timer=800;s.left=6;s.gold[0]=560;s.walls[0]=0;
for(const [j,k] of [1,0,1,9,2,8,3,7,1].entries()){
const d=14.6-j*1.54;s.units.push({i:0,originOwner:0,originGate:0,k,boss:k===9?0:undefined,id:++s.uid,max:50000,hp:40000,d,pos:[-24+d,-1.5],slow:0,dot:0,speed:.11,armor:10,res:12})}
r.s.sync=true;"""))
p=pathlib.Path("shot/public/scene.mjs")
p.write_text(p.read_text().replace("    paint(view, book);","    paint(view, book);globalThis.doneFrame=(globalThis.doneFrame||0)+1;").replace("  zoom = i == null ? 1 : 1.82;","  zoom=4.5;focus=[-15,-1.65];angle=.703;globalThis.view=(x,z,a,q)=>{focus=[x,z];angle=a;zoom=q};"))

