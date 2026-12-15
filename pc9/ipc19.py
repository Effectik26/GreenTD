exec(open('../hooks19.py').read().split('change("game.mjs"')[0])
change("main.cjs","function boot() {",'''let profiles;
const warnings=new Set();
function warn(message){
 warnings.add(message);emit({type:"profileWarning",message});
}
ipcMain.handle("game:profile",(event,op,arg)=>{
 if(!trusted(event))return;
 if(op==="init"){
  const profile=profiles.init(arg);
  const message=[...warnings].join(" ");warnings.clear();
  return {profile,message};
 }
 if(active)return profiles.view();
 return profiles.change(op,arg);
});
function boot() {''','if (m.type === "welcome") active = true;', '''if(m.type==="progress"){
      const fresh=profiles.credit(m.receipt);
      if(fresh&&(fresh.length||m.receipt.c.wins||m.receipt.c.losses))emit({type:"profile",profile:profiles.view(),fresh});
      return;
    }
    if(m.type==="frame"&&m.frame.s?.finale>=5)m.profile=profiles.view();
    if (m.type === "welcome") active = true;''','worker = null;\n      active = false;', 'profiles.flush();worker = null;\n      active = false;', 'worker?.postMessage(m);','''if(m.type==="action"&&["create","join"].includes(m.action.op)){
   const {xp,learned}=profiles.init(m.action.name);
   m.action.profile={xp,learned};
 }
 worker?.postMessage(m);''','Menu.setApplicationMenu(null);','''const {openStore}=await import("./profile-store.mjs");
    profiles=openStore(app.getPath("userData"),warn);
    app.on("before-quit",()=>profiles.flush());
    Menu.setApplicationMenu(null);''')
change("preload.cjs",'  send:', '  profile:(op,arg)=>ipcRenderer.invoke("game:profile",op,arg),\n  send:')
change('public/gear-ui.mjs','import { odds, price, prizes, cooldown }','import {factor} from "./progression.mjs";\nimport { odds, stake,duration,prizeName,weight,drops,prizes, cooldown }','odds(it.k)','odds(it.k,current?.s?.talents?.[mine])','prizes[r.pid].name','prizeName(prizes[r.pid],r.talents)','function casino(s, i) {','function casino(s, i) { const n=s.talents?.[i],price=stake(n),percent=j=>+(100*Math.min(1,drops[j].chance*factor(n,"drop"))).toFixed(3);','3%, за босса — 90%', '${percent(0)}%, за босса — ${percent(1)}%','длятся 60 с','длятся ${duration(n)} с','${p.name}</span><b>${p.weight / 100}', '${prizeName(p,n)}</span><b>${+(weight(p,n)/100).toFixed(4)}','s.crystals[i] < price','s.crystals[i] < stake(s.talents?.[i])','${clean(p.name)} ·','${clean(p.name)} · Ур. ${p.level} ·','${clean(room.players[j].name)}</b>','${clean(room.players[j].name)} · Ур. ${room.players[j].level}</b>')
change("public/reels.mjs","import { prizes }","import { prizes,prizeName }",' : " · " + p.name)', ' : " · " + prizeName(p,r.talents))')
change("public/index.html",'/front.css" />','/front.css" />\n<link rel="stylesheet" href="/profile.css" />','0.18','0.19')
change('package.json','0.18.0','0.19.0')
