// Test controls run on the local authority. labRanks never enter profile storage.
import {command,spawnUnit} from './game.mjs';
import {layouts,strideOf,initialPlots,point} from './public/data.mjs';
import {chiefs} from './public/enemies.mjs';
import {items} from './public/items.mjs';
import {SPELLS,ULTIMATES} from './public/curse-spell-defs.mjs';
import {treeTalents} from './public/talent-tree.mjs';
import {CURSES,prepareMutations} from './public/hardcore-enemies.mjs';
import {invalidate} from './public/modifiers.mjs';
import {openMerchant} from './merchant.mjs';
import {refreshSky} from './weather.mjs';
import {activate} from './abyss.mjs';
import {rotateBlackMarket,offerAbyssDeal} from './curse-economy.mjs';
import {openSpellDraft} from './curse-spells.mjs';
const integer=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const booleanKeys=['hold','immortal','freeze','noCooldown','skipDraft','rich'];
export function enableLab(s){
 if(s.training||s.lab)return;
 if(s.curse?.spells?.draft?.wave===0){
  s.curse.spells.draft=null;
  for(const p of s.curse.spells.players)if(!p.normal.length)p.normal=["meteor","freeze","hole"].map(id=>({id,readyAt:0,upgrades:[],level:1}));
 }
 s.lab={hold:true,immortal:false,freeze:false,noCooldown:false,skipDraft:true,rich:false,speed:1,sky:null};
}
function restore(s,i){
 const h=s.curse?.spells;if(!h)return;
 const p=h.players[i];
 for(const spell of p.normal)spell.readyAt=0;
 if(p.ultimate)p.ultimate.charge=1;
 h.throneLockUntil=0;
}
function sustain(s){
 if(s.lab.rich)for(let i=0;i<s.n;i++){
  s.gold[i]=Math.max(s.gold[i],100000);
  s.crystals[i]=Math.max(s.crystals[i],500);
  s.permits[i]=Math.max(s.permits[i],25);
 }
 if(s.lab.noCooldown)for(let i=0;i<s.n;i++)restore(s,i);
}
export function labTick(s,tick){
 const speed=s.lab.speed;
 let done=0;
 for(let j=0;j<Math.ceil(speed);j++){
  const phase=s.phase;
  sustain(s);tick(s,.05*Math.min(1,speed));done++;
  if(s.phase!==phase)break;
 }
 return done;
}
function cancelChoice(s){
 if(!s.curse)return;
 s.curse.spells.draft=null;
 delete s.curse.checkpoint;
 if(s.curseEconomy.deal?.status==='pending')s.curseEconomy.deal=null;
}
function stage(s,w){
 // Preserve towers and loadouts. In-flight projectiles, area effects and choices belong to the old wave.
 cancelChoice(s);
 Object.assign(s,{phase:'prep',w:w-1,units:[],shots:[],effects:[],timer:0,left:0,countdown:15});
 delete s.abyss;delete s.merchant;delete s.aurumAt;
 if(s.curse){
  const h=s.curse.spells;h.fx=[];h.zones=[];h.jobs=[];h.throneUntil=0;
  s.curse.alerts=[];s.curse.combatEvents=[];s.curseEconomy.market=null;
  delete s.curse.curse;delete s.curse.mutations;prepareMutations(s,w);
 }
 for(const tower of Object.values(s.built)){
  tower.cd=0;
  for(const key of Object.keys(tower))if(key.startsWith('spell')||key.startsWith('boss')||key==='disabledUntil')delete tower[key];
 }
 invalidate(s);refreshSky(s);
}
function unpaused(s,fn){
 const paused=s.paused;s.paused=false;
 try{return fn();}finally{s.paused=paused;}
}
function equip(s,i,m){
 const p=s.curse.spells.players[i];
 if(m.slot===3){
  if(!Object.hasOwn(ULTIMATES,m.id))return false;
  p.ultimate={id:m.id,charge:1};
 }else{
  if(!integer(m.slot,0,2)||!Object.hasOwn(SPELLS,m.id)||!integer(m.level,1,5))return false;
  const d=SPELLS[m.id],choices=m.upgrades;
  if(!Array.isArray(choices)||choices.length!==m.level-1||new Set(choices).size!==choices.length||
   choices.some(k=>!d.upgrades.some(u=>u.id===k)&&k!==d.legendary?.id))return false;
  const q={id:m.id,level:m.level,upgrades:[...choices],readyAt:0};
  const at=p.normal.findIndex(v=>v.id===q.id);
  const target=Math.min(m.slot,p.normal.length);
  if(at>=0&&at!==target){
   if(target===p.normal.length)p.normal.splice(at,1);
   else p.normal[at]=p.normal[target];
  }
  p.normal[Math.min(target,p.normal.length)]=q;
 }
 s.curse.spells.draft=null;restore(s,i);invalidate(s);return true;
}
function addEnemies(s,i,m){
 if(!integer(m.kind,0,9)||!integer(m.count,1,24)||!integer(m.distance,0,85)||
   (m.kind===9&&(!integer(m.boss,0,chiefs.length-1)||m.count!==1))||
   s.units.length+m.count>256||s.abyss?.status==='active')return false;
 if(s.phase==='prep'){
  cancelChoice(s);delete s.abyss;
  if(!unpaused(s,()=>command(s,0,{op:'wave'})))return false;
  s.left=0;
 }
 const gate=s.gates[i],len=layouts[s.map].lengths[gate];
 for(let j=0;j<m.count;j++){
  spawnUnit(s,i,m.kind,m.kind===9?m.boss:undefined);
  const u=s.units.at(-1);u.d=Math.max(0,len*m.distance*.01-1.18*j);u.pos=point(gate,u.d,s.map);
 }
 return true;
}
export function labAction(s,m){
 if(!s.lab||s.sync||s.training||!['prep','fight'].includes(s.phase))return 'Начните новый матч';
 const a=m.action,v=m.value,i=m.seat??0,h=s.curse?.spells;
 if(!integer(i,0,s.n-1))return false;
 if(booleanKeys.includes(a)&&typeof v==='boolean'){
  s.lab[a]=v;sustain(s);return true;
 }
 if(a==='speed'&&[.25,.5,1,2,4].includes(v)){s.lab.speed=v;return true;}
 if(a==='pause')return command(s,0,{op:'pause'});
 if(a==='sky'&&['day','night','blood','auto'].includes(v)){
  s.lab.sky=v==='auto'?null:v;refreshSky(s);return true;
 }
 if(['prepare','jump','gates'].includes(a)){
  if(a==='gates'?!integer(v,1,3):!integer(v,1,40))return false;
  stage(s,a==='gates'?v*10+1:v);
  if(a==='prepare'){s.lab.hold=true;return true;}
  if(a==='gates'){
   s.abyss={wave:s.w,status:'offer',level:v,proposer:null,votes:Array(s.n).fill(true),eligible:Array.from({length:s.n},(_,j)=>j),remaining:0,mandatory:true};
   activate(s);refreshSky(s);return true;
  }
  return unpaused(s,()=>command(s,0,{op:'wave'}));
 }
 if(a==='spawn')return addEnemies(s,i,m);
 if(a==='clear'&&s.phase==='fight'){
  s.units=[];s.left=0;s.shots=[];
  if(s.abyss?.status==='active'){s.abyss.remaining=0;s.abyss.spawned=1000;}
  return true;
 }
 if(a==='win'||a==='lose'){
  s.phase=a==='win'?'won':'lost';if(a==='lose')s.hp=0;
  s.paused=false;s.finale=0;s.units=[];s.left=0;s.shots=[];cancelChoice(s);return true;
 }
 if(a==='health'&&integer(v,1,100000)){s.maxHp=Math.max(s.maxHp,v);s.hp=v;return true;}
 if(a==='heal'){s.hp=s.maxHp;return true;}
 if(a==='resources'&&integer(m.gold,0,10000000)&&integer(m.crystals,0,100000)&&integer(m.permits,0,999)){
  s.gold[i]=m.gold;s.crystals[i]=m.crystals;s.permits[i]=m.permits;return true;
 }
 if(a==='plots'){
  const gate=s.gates[i],slots=layouts[s.map].pads[gate];
  for(let j=initialPlots(s.map);j<slots.length;j++)s.unlocked[gate*strideOf(s.map)+j]??={at:s.elapsed,method:'token'};
  s.expanded[i]=Math.max(0,slots.length-initialPlots(s.map));return true;
 }
 if(a==='gallery')return unpaused(s,()=>{
  const gate=s.gates[i],ids=layouts[s.map].pads[gate].map((_,j)=>gate*strideOf(s.map)+j).filter(id=>!s.built[id]);
  if(ids.length<10)return 'Нужно 10 свободных мест. Начни новый матч или освободи площадки';
  if(Object.values(s.built).some(t=>t.i===i&&t.chaos))return 'Уже есть башня Хаоса';
  const backup=structuredClone(s),gold=s.gold[i],crystals=s.crystals[i];
  s.gold[i]=10000000;s.crystals[i]=500;s.lab.gallery=true;
  try{
    for(const [j,k] of [0,1,2,3,4,5,6,7,8,3].entries()){
      const id=ids[j];if(id%strideOf(s.map)>=initialPlots(s.map))s.unlocked[id]??={at:s.elapsed,method:'token'};
      if(!command(s,i,{op:'build',id,k,aura:0}))throw Error();
      for(let l=1;l<5;l++)if(!command(s,i,{op:'up',id,branch:1}))throw Error();
      if(j===9&&!command(s,i,{op:'ascend',id,uid:s.built[id].uid}))throw Error();
    }
    return true;
  }catch{Object.assign(s,backup);invalidate(s);return 'Размещение недоступно. Попробуй во время подготовки';}
  finally{s.gold[i]=gold;s.crystals[i]=crystals;delete s.lab.gallery}
 });
 if(a==='upgrade'&&[1,2].includes(v))return unpaused(s,()=>{
  const gold=s.gold[i];let n=0;s.gold[i]=10000000;
  try{
   for(const [id,t] of Object.entries(s.built))if(t.i===i){
    for(let j=0;j<5&&s.built[id].l<5;j++){
     if(!command(s,i,{op:'up',id:Number(id),branch:v}))break;n++;
    }
   }
  }finally{s.gold[i]=gold;}
  return n>0||'Нет башен для улучшения';
 });
 if(a==='item'&&integer(v,0,items.length-1)){
  if(s.bags[i].length>=60)return 'Сумка переполнена';
  const id=++s.nextItem;s.items[id]={id,k:v,owner:i};s.bags[i].push(id);return true;
 }
 if(a==='merchant')return openMerchant(s,true);
 if(a==='talents'){
  if(!Array.isArray(v)||v.length!==treeTalents.length||treeTalents.some((t,j)=>!integer(v[j],0,t.maxRank)))return false;
  const ranks=Object.fromEntries(treeTalents.map((t,j)=>[t.id,v[j]]));
  const prev=s.talents[i];
  s.talents[i]={...(typeof prev==='object'?prev:{xp:0}),ranks,labRanks:ranks};
  invalidate(s);return true;
 }
 if(!h)return 'Для заклинаний запустите «Проклятие Бездны»';
 if(a==='equip')return equip(s,i,m);
 if(a==='empty'){h.players[i].normal=[];h.players[i].ultimate=null;h.draft=null;return true;}
 if(a==='refresh'){restore(s,i);return true;}
 if(a==='draftOff'){cancelChoice(s);return true;}
 if(a==='draft'&&[0,5,10,15,20,25,30,35].includes(v)&&s.phase==='prep'){
  h.draft=null;h.seenWaves=h.seenWaves.filter(k=>k!==v);
  if(openSpellDraft(s,v))return true;
  h.draft=null;return 'Нет вариантов. Для первого дара освободи слоты.';
 }
 if(a==='curse'&&(v==='none'||Object.hasOwn(CURSES,v))){
  if(v==='none')delete s.curse.curse;
  else s.curse.curse={id:v,start:Math.max(1,s.w),end:40};
  refreshSky(s);invalidate(s);return true;
 }
 if(a==='market'||a==='deal'){
  if(s.phase!=='prep')return 'Откройте во время подготовки';
  const wave=s.w;s.w=a==='deal'?15:5;
  try{
   if(a==='deal'){s.curseEconomy.deal=null;return offerAbyssDeal(s);}
   s.curseEconomy.market=null;return rotateBlackMarket(s);
  }finally{s.w=wave;}
 }
 return false;
}
