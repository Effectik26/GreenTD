// Client-only combat presentation. Events are host-authored, never inferred from
// disappearing enemies or changed HP. Keep bounded pools and local animation clocks.
import { juiceSettings } from "./combat-juice-settings.mjs";
import { SPELLS, ULTIMATES, SYNERGIES } from "./curse-spell-defs.mjs";
import { spellIllustration } from "./curse-spell-art.mjs";
import { cueCombatStreak } from "./sound.mjs";

export const STREAK_CONFIG=Object.freeze({
 gap:3,allyMinimum:10,thresholds:Object.freeze([
  [2,"DOUBLE KILL","#bbd7e9"],[3,"TRIPLE KILL","#6bc9ff"],[5,"MULTI KILL","#a886ff"],
  [10,"MEGA KILL","#f5c47c"],[20,"RAMPAGE","#ff9878"],[35,"ANNIHILATION","#ff76e4"],[50,"GODLIKE","#ffda88"]
 ]),limit:4,
});
export function createStreakTracker(config=STREAK_CONFIG) {
 const players=new Map();
 return {
  push(e){
   if(e.kind!=="kill"||!Number.isInteger(e.owner)||e.owner<0||e.owner>=4||!Number.isFinite(e.at))return null;
   let p=players.get(e.owner);
   if(!p||e.at-p.at>config.gap||e.at<p.at)p={at:e.at,count:0};
   p.at=e.at;p.count++;players.set(e.owner,p);
   const rank=config.thresholds.find(x=>x[0]===p.count);
   return rank?{owner:e.owner,count:p.count,title:rank[1],color:rank[2],at:e.at}:null;
  },
  clear(){players.clear();},
 };
}
export const DAMAGE_COLORS=Object.freeze({physical:"#f5f1e8",magic:"#d59aff",fire:"#ff9955",ice:"#a1e4ff",electric:"#60a9ff",poison:"#a5eb76",abyss:"#db79ff",critical:"#ffe17d",shield:"#a8bdd1",immune:"#b6b4bc",heal:"#9bf3ae"});
const spellColors={meteor:DAMAGE_COLORS.fire,freeze:DAMAGE_COLORS.ice,overload:DAMAGE_COLORS.electric,rift:"#bd9cf6",ward:"#ffe396",death:"#d59aff",ash:"#ed8a75",cleanse:"#b9f5ff",greed:"#ffd16d",distortion:"#d6b6ff",chain:DAMAGE_COLORS.electric,hole:"#b67bff",armageddon:DAMAGE_COLORS.fire,permafrost:DAMAGE_COLORS.ice,intervention:"#ffe396",fury:"#ffb876",loop:"#c8a5ff",seal:"#d178ff"};
const synergyColors={thermal:"#ffa579",electric:"#72b8ff","cursed-flame":"#ee81ff","second-wind":"#d5fbcb","space-break":"#b5a1ff"};
const DAMAGE_BUDGET=[24,38,52,64], POOL=64, LIVE_DAMAGE=.95;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finitePos=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
const numberFormat=new Intl.NumberFormat("ru",{maximumFractionDigits:1});
const fmt=n=>numberFormat.format(n);
const tracker=createStreakTracker();
let root,rows=[],banner,bannerParent,frameClock=0,lastT=null,lastElapsed=null,combatHigh=null,spellHigh=null,names=[],queue=[],current=null,bannerToken=0;
const activePhase=s=>s&&s.mode==="curse"&&s.curse&&["prep","fight","won","lost"].includes(s.phase);
const element=(tag,cls,parent)=>{const e=document.createElement(tag);e.className=cls;parent.append(e);return e;};
const matchName=i=>String(names?.[i]?.name??names?.[i]??"P"+(i+1)).slice(0,40);
export function setCombatJuiceNames(players){names=Array.isArray(players)?players:[];}
function mount(){
 if(root)return;
 root=element("div","curse-juice-damage",document.body);root.setAttribute("aria-hidden","true");root.hidden=true;
 rows=Array.from({length:POOL},()=>{const node=element("span","curse-juice-number",root);node.hidden=true;return {node,active:false};});
 // Insert one replacing notice in the existing battle announcement stack.
 banner=document.createElement("article");banner.className="curse-juice-card";banner.setAttribute("aria-live","polite");
 banner.innerHTML='<i class="curse-juice-sigil"></i><div class="curse-juice-copy"><small></small><strong></strong><span></span></div><i class="curse-juice-rays" aria-hidden="true"></i>';
}
function clearDamage(){for(const row of rows){row.active=false;row.node.hidden=true;}if(root)root.hidden=true;}
function clearBanner(){current=null;queue.length=0;banner?.remove();}
function resetAnimations(){clearDamage();clearBanner();tracker.clear();frameClock=0;lastT=null;}
export function resetCombatJuice(){resetAnimations();lastElapsed=null;combatHigh=spellHigh=null;}
function damageClass(e){
 if(["shield","immune","heal"].includes(e.kind))return e.kind;
 return e.critical?"critical":Object.hasOwn(DAMAGE_COLORS,e.damageType)?e.damageType:"physical";
}
function damageText(row){
 const amount=Math.max(0,row.amount);
 if(row.kind==="immune")return "ИММУН";
 if(row.kind==="shield")return amount?"БЛОК "+fmt(amount):"БЛОК";
 if(row.kind==="heal")return "+"+fmt(amount);
 // Only the authoritative hit event can mark a critical. The legacy
 // overlay is intentionally suppressed in Curse mode to avoid duplicates.
 return (row.kind==="hit"&&row.critical?"КРИТ! ":"")+fmt(amount);
}
function wantsDamage(e,prefs,seat){
 if(e.owner!==seat&&e.owner>=0&&!prefs.allies)return false;
 if(!["hit","shield","immune","heal"].includes(e.kind))return false;
 if(e.kind==="hit"&&!(e.amount>0))return false;
 if(prefs.damage==="off")return false;
 if(prefs.damage==="critical")return !!e.critical;
 if(prefs.damage==="spells")return !!e.spell;
 return true;
}
function seed(id){return ((Math.imul(id|0,2654435761)>>>0)%997)/997;}
function pushNumber(e,prefs,project,seat){
 if(!wantsDamage(e,prefs,seat)||!finitePos(e.pos))return;
 const screen=project(e.pos,e.unitKind===-1?2.2:e.boss!=null?2.3:1.3);
 if(!finitePos(screen)||screen[0]<-50||screen[0]>innerWidth+50||screen[1]<-50||screen[1]>innerHeight+50)return;
 const type=damageClass(e),key=e.kind+":"+e.owner+":"+e.target+":"+type+":"+(e.spell??"");
 const lim=DAMAGE_BUDGET[prefs.quality]??52;
 let row=rows.find(x=>x.active&&x.key===key&&e.at-x.at>=0&&e.at-x.at<=.22&&frameClock-x.start<.54);
 if(row){
  row.amount+=Math.max(0,Number(e.amount)||0);row.at=e.at;row.pos=e.pos;row.node.textContent=damageText(row);return;
 }
 const priority=e.critical?3:e.kind==="heal"||e.spell?2:e.kind==="shield"||e.kind==="immune"?1:0;
 row=rows.slice(0,lim).find(x=>!x.active);
 if(!row){
  for(let i=0;i<lim;i++){const x=rows[i];if(x.priority<priority&&(!row||x.priority<row.priority||x.priority===row.priority&&x.start<row.start))row=x;}
  if(!row)return;
 }
 Object.assign(row,{active:true,key,pos:e.pos,at:e.at,start:frameClock,amount:Math.max(0,Number(e.amount)||0),kind:e.kind,spell:!!e.spell,owner:e.owner,critical:!!e.critical,type,priority,dx:(seed(e.id)*2-1)*19,dy:seed(e.id+37)*9,height:e.unitKind===-1?2.2:e.boss!=null?2.3:1.3});
 const node=row.node;node.hidden=false;node.dataset.type=type;node.textContent=damageText(row);
 node.style.color=DAMAGE_COLORS[type];
 node.style.fontSize=(type==="critical"?23:type==="heal"||e.spell?16:13)+"px";
 node.style.opacity="0";
}
function animateNumbers(project,prefs,seat){
 const lim=DAMAGE_BUDGET[prefs.quality]??52;let vis=0;
 for(let i=0;i<rows.length;i++){
  const r=rows[i];if(!r.active)continue;
  if(i>=lim||prefs.damage==="off"||prefs.damage==="critical"&&!r.critical||prefs.damage==="spells"&&!r.spell||r.owner!==seat&&r.owner>=0&&!prefs.allies){r.active=false;r.node.hidden=true;continue;}
  const a=(frameClock-r.start)/LIVE_DAMAGE;
  if(a>=1){r.node.hidden=true;r.active=false;continue;}
  const p=project(r.pos,r.height);
  if(!finitePos(p)||p[0]<-40||p[0]>innerWidth+40||p[1]<-50||p[1]>innerHeight+50){r.node.hidden=true;continue;}
  r.node.hidden=false;vis++;
  const pop=1+Math.sin(Math.PI*clamp(a*4,0,1))*(r.type==="critical"?.30:.15);
  const rise=12+r.dy+36*(1-Math.pow(1-a,1.6)),fade=Math.min(1,a/.09,(1-a)/.25);
  r.node.style.opacity=clamp(fade,0,1).toFixed(2);
  r.node.style.transform=`translate3d(${(p[0]+r.dx*(.35+a*.65)).toFixed(1)}px,${(p[1]-rise).toFixed(1)}px,0) translate(-50%,-50%) scale(${pop.toFixed(3)})`;
 }
 root.hidden=!vis;
}
function noticeDuration(n){return n.kind==="ultimate"?2.8:n.kind==="boss"?2.6:n.kind==="streak"?2.3:1.7;}
const rank=n=>n.kind==="ultimate"?4:n.kind==="boss"?3:n.kind==="streak"?(n.ally?1:2):0;
function enqueue(n){
 // Rising streak thresholds replace, not stack. Keep at most four notices,
 // including pending simultaneous ally ultimates. Equal priority preserves order.
 if(n.kind==="streak"){
  if(current?.kind==="streak"&&current.owner===n.owner&&n.count>=current.count){current=n;showNotice();return;}
  const idx=queue.findIndex(x=>x.kind==="streak"&&x.owner===n.owner);if(idx>=0){queue[idx]=n;return;}
 }
 if(n.kind==="ultimate"&&current?.kind!=="ultimate"&&current){if(rank(current)>=3)queue.unshift(current);current=n;showNotice();return;}
 if(!current){current=n;showNotice();return;}
 queue.push(n);
 if(queue.length>STREAK_CONFIG.limit){
  let worst=queue.length-1;for(let i=queue.length-2;i>=0;i--)if(rank(queue[i])<rank(queue[worst]))worst=i;queue.splice(worst,1);
 }
}
function showNotice(){
 if(!current||!banner)return;
 current.start=frameClock;bannerToken++;
 banner.dataset.kind=current.kind;banner.dataset.intensity=current.kind==="streak"?String(current.count>=20?3:current.count>=10?2:1):"3";
 banner.style.setProperty("--juice-accent",current.color);
 banner.querySelector(".curse-juice-sigil").innerHTML=current.spell?(spellIllustration(current.spell)||"✦"):current.kind==="streak"?"✷":"◆";
 banner.querySelector(".curse-juice-copy small").textContent=current.kicker;
 banner.querySelector(".curse-juice-copy strong").textContent=current.title;
 banner.querySelector(".curse-juice-copy span").textContent=current.detail??"";
 // The existing container can be replaced on room reset. Reattach only for
 // a live current notice; no independent fixed banner or growing DOM tree.
 bannerParent=document.querySelector(".siegeLayer .battle-notices");
 if(bannerParent&&!banner.isConnected)bannerParent.append(banner);
 banner.dataset.seq=String(bannerToken);
 if(current.kind==="streak")cueCombatStreak(current.count,current.ally);
}
function animateBanner(prefs){
 if(current?.kind==="streak"&&(!prefs.streaks||current.ally&&!prefs.allies)){current=null;banner?.remove();}
 if(current&&frameClock-current.start>=noticeDuration(current)){current=null;banner?.remove();}
 if(!current&&queue.length){
  let best=0;for(let i=1;i<queue.length;i++)if(rank(queue[i])>rank(queue[best]))best=i;
  const n=queue.splice(best,1)[0];if(n.kind==="streak"&&(!prefs.streaks||n.ally&&!prefs.allies)){return;}
  current=n;showNotice();
 }
 if(current&&banner){
  if(!banner.isConnected){bannerParent=document.querySelector(".siegeLayer .battle-notices");bannerParent?.append(banner);}
  const a=(frameClock-current.start)/noticeDuration(current),opacity=clamp(Math.min(a/.075,(1-a)/.15),0,1);
  banner.style.opacity=opacity.toFixed(2);
  banner.style.transform=`translateY(${((1-clamp(a*7,0,1))*7).toFixed(1)}px) scale(${(1+.035*Math.sin(Math.PI*clamp(a*4,0,1))).toFixed(3)})`;
 }
}
function getHigh(events){let high=0;for(const e of events??[])if(Number.isSafeInteger(e.id))high=Math.max(high,e.id);return high;}
function eachNew(events,last,fn){for(const e of events??[]){if(!Number.isSafeInteger(e.id)||e.id<=last)continue;fn(e);last=Math.max(last,e.id);}return last;}
export function renderCombatJuice(s,t,seat,projectGround,players){
 if(!activePhase(s)||typeof projectGround!=="function"){if(lastElapsed!==null)resetCombatJuice();return;}
 if(players)setCombatJuiceNames(players);
 mount();const prefs=juiceSettings(),combat=s.curse.combatEvents??[],spell=s.curse.spells?.fx??[];
 const now=Number.isFinite(t)?t:performance.now()/1000;
 const elapsed=Number(s.elapsed)||0;
 const first=combatHigh===null||lastElapsed!==null&&elapsed+1e-4<lastElapsed;
 if(first||s.sync){
  resetAnimations();combatHigh=getHigh(combat);spellHigh=getHigh(spell);lastElapsed=elapsed;lastT=now;return;
 }
 frameClock+=s.paused?0:clamp(now-(lastT??now),0,.35);lastT=now;lastElapsed=elapsed;
 if(s.paused){animateNumbers(projectGround,prefs,seat);if(current?.kind==="streak"&&(!prefs.streaks||current.ally&&!prefs.allies)){current=null;banner?.remove();}return;}
 const localStreaks=new Map();
 combatHigh=eachNew(combat,combatHigh,e=>{
  if(!Number.isFinite(e.at)||elapsed-e.at>3.2||e.at>elapsed+.1)return;
  if(elapsed-e.at<1.25)pushNumber(e,prefs,projectGround,seat);
  if(e.kind!=="kill")return;
  const st=tracker.push(e);
  if(st&&prefs.streaks&&(e.owner===seat||prefs.allies&&st.count>=STREAK_CONFIG.allyMinimum)&&elapsed-e.at<1.4){
   localStreaks.set(e.owner,{...st,kind:"streak",ally:e.owner!==seat,kicker:e.owner===seat?"СЕРИЯ УБИЙСТВ":matchName(e.owner),detail:st.count+" подряд"});
  }
  // Unit kind 9 includes the first boss (whose id is zero).
  if(e.unitKind===9&&elapsed-e.at<1.8){enqueue({kind:"boss",color:"#eec685",kicker:"БОСС ПОВЕРЖЕН",title:e.boss===6?"ВЕЙРОН ПАЛ":"ПОБЕДА НАД БОССОМ",detail:e.owner>=0?matchName(e.owner):""});}
 });
 for(const n of [...localStreaks.values()].sort((a,b)=>Number(a.ally)-Number(b.ally)||b.count-a.count))enqueue(n);
 spellHigh=eachNew(spell,spellHigh,e=>{
  if(e.until<=elapsed||elapsed-e.at>1.5)return;
  if(e.kind==="ultimate"&&ULTIMATES[e.spell])enqueue({kind:"ultimate",spell:e.spell,color:spellColors[e.spell]??"#d89dff",kicker:matchName(e.owner),title:ULTIMATES[e.spell].name,detail:"АКТИВИРОВАНА УЛЬТИМАТИВНАЯ СПОСОБНОСТЬ"});
  else if(e.kind==="synergy"&&SYNERGIES[e.spell]&&(e.owner===seat||prefs.allies))enqueue({kind:"synergy",color:synergyColors[e.spell]??"#d89dff",kicker:e.owner===seat?"КОМБИНАЦИЯ ЗАКЛИНАНИЙ":matchName(e.owner),title:SYNERGIES[e.spell].name,detail:SYNERGIES[e.spell].description});
 });
 animateNumbers(projectGround,prefs,seat);animateBanner(prefs);
}
