// Presentation-only, match-scoped combat journal. All values come from the host's
// actual health/shield changes, never from client estimates or decorative effects.
export const COMBAT_EVENT_LIMITS=Object.freeze({maxEvents:288,maxTransients:144,ttl:5,transientTTL:1.1,aggregateSeconds:.25,maxPending:512});
const TYPES=new Set(['physical','magic','fire','ice','electric','poison','abyss']);
const KINDS=new Set(['hit','kill','heal','shield','immune']);
const SPELL_TYPES=Object.freeze({
 meteor:'fire',freeze:'ice',overload:'electric',rift:'magic',ward:'magic',death:'abyss',
 ash:'fire',cleanse:'magic',greed:'magic',distortion:'magic',chain:'electric',hole:'abyss',
 armageddon:'fire',permafrost:'ice',intervention:'magic',fury:'magic',loop:'magic',seal:'abyss',
});
const pendingByMatch=new WeakMap();
const dotSources=new WeakMap();
const validPos=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
const active=s=>s?.mode==='curse'&&!!s.curse;
export const spellDamageType=id=>SPELL_TYPES[id]||'magic';
export function towerDamageType(kind,magicShare){
 // These are existing elemental tower families, not new resistance classes.
 // A mixed hit is classified by its effective dominant component.
 if(magicShare===undefined)return ({2:'ice',3:'electric',4:'poison'})[kind]||'physical';
 if(magicShare<=.5)return 'physical';
 return ({2:'ice',3:'electric',4:'poison'})[kind]||'magic';
}
// Retain the existing DoT's actual attack family. An alchemist poisons;
// the existing item-based DoT on another tower is fire. Even selling the
// originating tower doesn't lose the original presentation attribution.
export function trackCombatDot(s,u,shot){
 if(!active(s)||!u||!shot)return;
 dotSources.set(u,{damageType:shot.k===4?'poison':'fire',tower:shot.tid,sourcePos:validPos(shot.from)?[...shot.from]:undefined,aggregate:true});
}
export function combatDotMeta(s,u){
 if(!active(s))return null;
 const prior=dotSources.get(u);
 if(prior&&prior.tower===u.dotTid)return prior;
 const tower=Object.values(s.built??{}).find(t=>t.uid===u.dotTid);
 return {damageType:tower&&tower.k!==4?'fire':'poison',tower:u.dotTid,sourcePos:tower?.pos,aggregate:true};
}
export function initCombatJournal(s){
 if(!active(s))return false;
 if(!Array.isArray(s.curse.combatEvents))s.curse.combatEvents=[];
 if(!Number.isSafeInteger(s.curse.combatSeq))s.curse.combatSeq=s.curse.combatEvents.at(-1)?.id??0;
 return true;
}
function push(s,event){
 event.id=++s.curse.combatSeq;
 const journal=s.curse.combatEvents;
 journal.push(event);
 // Kill/streak and crit events survive a dense ordinary-hit burst first.
 const removeTransient=()=>{
  let index=journal.findIndex(e=>e.kind==='hit'&&!e.critical);
  if(index<0)index=journal.findIndex(e=>e.kind!=='kill'&&!e.critical);
  if(index<0)index=journal.findIndex(e=>e.kind!=='kill');
  if(index<0)return false;
  journal.splice(index,1);return true;
 };
 // Ordinary floats have a separate budget; death/kill-streak facts retain
 // all remaining rows under the total cap.
 if(event.kind!=='kill'&&journal.length>COMBAT_EVENT_LIMITS.maxTransients&&
    journal.reduce((n,e)=>n+(e.kind!=='kill'),0)>COMBAT_EVENT_LIMITS.maxTransients)removeTransient();
 while(journal.length>COMBAT_EVENT_LIMITS.maxEvents)
  if(!removeTransient())journal.shift();
}
function prune(s,now){
 const journal=s.curse.combatEvents;
 let j=0;
 for(let i=0;i<journal.length;i++){
  const e=journal[i],ttl=e.kind==='kill'?COMBAT_EVENT_LIMITS.ttl:COMBAT_EVENT_LIMITS.transientTTL;
  if(now-e.at<=ttl+1e-6)journal[j++]=e;
 }
 journal.length=j;
}
function pending(s){
 let list=pendingByMatch.get(s);
 if(!list){list=new Map();pendingByMatch.set(s,list);}
 return list;
}
function flush(s,list,predicate){
 for(const [key,p] of list)if(predicate(p)){list.delete(key);push(s,p.event);}
}
function eventFor(s,u,kind,owner,amount,meta={}){
 if(!active(s)||!u||u.hidden||!validPos(u.pos)||!Number.isSafeInteger(u.id)||!KINDS.has(kind)||
   !Number.isFinite(amount)||(kind==='immune'?amount!==0:amount<=0)||
   !Number.isInteger(owner)||owner<0||owner>=s.n)return null;
 const e={id:0,at:s.elapsed,kind,owner,target:u.id,pos:[...u.pos],amount,
  damageType:TYPES.has(meta.damageType)?meta.damageType:'physical',
  critical:meta.critical===true,spell:typeof meta.spell==='string'?meta.spell:null,
  tower:Number.isSafeInteger(meta.tower)?meta.tower:null,elite:typeof u.elite==='string'?u.elite:null,
  boss:u.k===9&&Number.isSafeInteger(u.boss)?u.boss:null,unitKind:Number.isInteger(u.k)?u.k:-1};
 if(validPos(meta.sourcePos))e.sourcePos=[...meta.sourcePos];
 return e;
}
export function recordCombatEvent(s,u,kind,owner,amount,meta={}){
 const event=eventFor(s,u,kind,owner,amount,meta);
 if(!event||!initCombatJournal(s))return;
 // Periodic damage/healing from one source is summed before assigning an ID.
 // Once published, an event is immutable, so coalesced/repeated snapshots
 // cannot add the same amount again or change its identity.
 if(meta.aggregate&&(kind==='hit'||kind==='shield'||kind==='heal')){
  const list=pending(s),key=JSON.stringify([event.kind,event.owner,event.target,event.damageType,event.spell,event.tower]);
  const old=list.get(key);
  if(old&&s.elapsed-old.start<=COMBAT_EVENT_LIMITS.aggregateSeconds+1e-6){
   old.event.amount+=amount;old.event.at=event.at;old.event.pos=event.pos;
  }else{
   if(old){list.delete(key);push(s,old.event);}
   list.set(key,{start:s.elapsed,event});
   if(list.size>COMBAT_EVENT_LIMITS.maxPending){const first=list.keys().next().value;push(s,list.get(first).event);list.delete(first);}
  }
 }else{
  if(kind==='kill'){const list=pendingByMatch.get(s);if(list)flush(s,list,p=>p.event.target===event.target);}
  push(s,event);
 }
}
// Called on the authoritative game clock, never wall-clock time. Pending
// aggregates are local to that host match and the published rows are replicated.
export function tickCombatJournal(s,now=s.elapsed,terminal=false){
 if(!initCombatJournal(s))return;
 const list=pendingByMatch.get(s);
 if(list)flush(s,list,p=>terminal||s.elapsed-p.start>=COMBAT_EVENT_LIMITS.aggregateSeconds-1e-6);
 prune(s,now);
 if(terminal){
  if(list)pendingByMatch.delete(s);
  // Finale clock stops at five seconds; do not retain a last-frame kill forever.
  if(now-s.elapsed>=COMBAT_EVENT_LIMITS.ttl-1e-6)s.curse.combatEvents.length=0;
 }
}
export function combatShieldTotal(u){
 return Math.max(0,u.bossShield||0)+Math.max(0,u.curseArcaneShield||0)+Math.max(0,u.curseBarrier||0);
}
export function recordDamageChange(s,u,owner,healthBefore,shieldBefore,meta={}){
 // This function is invoked after the original damage math. The amount for
 // a hit is HP lost; a shield event is only actual consumed absorption.
 if(!active(s)||u.hidden)return;
 const shield=Math.max(0,shieldBefore-combatShieldTotal(u)),damage=Math.max(0,healthBefore-u.hp);
 if(shield>0)recordCombatEvent(s,u,'shield',owner,shield,meta);
 if(damage>0)recordCombatEvent(s,u,'hit',owner,damage,meta);
 if(healthBefore>0&&u.hp===0&&damage>0)
  recordCombatEvent(s,u,'kill',u.killer??owner,damage,{...meta,aggregate:false});
}
export function recordCombatHeal(s,u,amount,owner=u?.originOwner??u?.i,meta={}){
 if(amount>0)recordCombatEvent(s,u,'heal',owner,amount,{damageType:'magic',...meta});
}
export function recordThroneHeal(s,owner,amount,pos,spell=null){
 if(amount>0)recordCombatHeal(s,{id:-1,k:-1,pos},amount,owner,{spell,damageType:'magic'});
}
