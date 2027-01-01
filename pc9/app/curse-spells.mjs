import {recordCombatEvent,recordThroneHeal,spellDamageType} from './public/combat-events.mjs';
import {SPELLS,ULTIMATES,SYNERGIES,SPELL_TUNING as C,spellSpec,spellIncoming} from './public/curse-spell-defs.mjs';
import {curseSpellModifiers} from './public/curse-economy-config.mjs';
import {recordCurse,trackCurseSpell,trackCurseSynergy} from './public/curse-career.mjs';
import {distance as dist,layouts,point} from './public/data.mjs';
import {profile} from './public/waves.mjs';
import {enemyModifiers,invalidate} from './public/modifiers.mjs';
import {damage} from './treasury.mjs';
import {hardcoreCooldownFactor} from './public/hardcore-enemies.mjs';
import {recordAchievementEvent} from './career.mjs';
import {modePercent} from './public/talent-combat.mjs';
import {throneHealTalent} from './public/talent-resilience.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const get=s=>s.mode==='curse'?s.curse?.spells:null;
const active=(s,o,k)=>o?.[k]>s.elapsed;
const live=u=>u.hp>0&&Array.isArray(u.pos);
const nearby=(pos,r,u)=>Array.isArray(u.pos)&&dist(pos,u.pos)<=r;
const rnd=s=>clamp((s.random||Math.random)(),0,.99999999999);
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const fields=s=>layouts[s.map];
const allUnits=s=>s.units.filter(live);
const unitsAt=(s,pos,r)=>allUnits(s).filter(u=>nearby(pos,r,u));
const towersAt=(s,pos,r)=>Object.values(s.built).filter(t=>nearby(pos,r,t));
const core=s=>fields(s).core;
export function initSpells(s){
 if(s.mode!=='curse')return null;
 s.curse??={};
 if(!s.curse.spells)s.curse.spells={players:list(s.n,()=>({normal:[],ultimate:null,rerolls:0,damage:0,kills:0,synergies:[],synergyAt:{}})),draft:null,seenWaves:[],fx:[],zones:[],jobs:[],nextId:0,throneUntil:0,throneLockUntil:0};
 return s.curse.spells;
}
const kindOf=w=>w===0||w===5||w===10?'learn':w===15||w===20||w===25?'upgrade':w===30?'ultimate':w===35?'legendary':null;
function details(s,i,slot){return spellSpec(slot,get(s).players[i],curseSpellModifiers(s,i,slot.id));}
function card(s,i,slot,kind,u){
 const d=details(s,i,u?{...slot,level:Math.min(C.maxLevel,slot.level+1),upgrades:[...slot.upgrades,u.id]}:slot);
 return {id:kind==='learn'||kind==='ultimate'?slot.id:`${slot.id}:${u.id}`,spell:slot.id,name:u?`${d.name} · ${u.name}`:d.name,description:u?u.description:d.description,rarity:kind==='legendary'?'legendary':d.rarity,icon:d.icon,cooldown:d.cooldown??0,radius:d.radius??0,duration:d.duration??0,boss:d.boss,level:d.level};
}
function eligible(s,i,kind){
 const p=get(s).players[i];
 if(kind==='learn')return p.normal.length<C.normalSlots?Object.values(SPELLS).filter(x=>!p.normal.some(q=>q.id===x.id)).map(d=>card(s,i,{id:d.id,level:1,upgrades:[]},kind)):[];
 if(kind==='ultimate')return p.ultimate?[]:Object.values(ULTIMATES).map(d=>card(s,i,{id:d.id,level:1,upgrades:[]},kind));
 return p.normal.filter(slot=>slot.level<C.maxLevel).flatMap(slot=>{
  const d=SPELLS[slot.id];
  return (kind==='legendary'?[d.legendary]:d.upgrades).filter(u=>u&&!slot.upgrades.includes(u.id)).map(u=>card(s,i,slot,kind,u));
 });
}
function selectCards(s,pool,kind){
 const remaining=[...pool],out=[];
 while(remaining.length&&out.length<3){
  let choices=remaining;
  if(kind==='learn'||kind==='upgrade'){
   const groups=Object.keys(C.rarity).filter(r=>remaining.some(x=>x.rarity===r));
   let roll=rnd(s)*groups.reduce((n,r)=>n+C.rarity[r],0),rarity=groups.at(-1);
   for(const r of groups){roll-=C.rarity[r];if(roll<0){rarity=r;break;}}
   choices=remaining.filter(x=>x.rarity===rarity);
  }
  const picked=choices[Math.floor(rnd(s)*choices.length)];out.push(picked);remaining.splice(remaining.indexOf(picked),1);
 }
 return out;
}
const price=p=>p.rerolls===0?0:Math.round(C.rerollBase*C.rerollGrowth**(p.rerolls-1));
export function openSpellDraft(s,w){
 const h=get(s),kind=kindOf(w);
 if(!h||!kind||h.seenWaves.includes(w)||spellDraftPending(s))return false;
 h.seenWaves.push(w);
 h.draft={wave:w,kind,deadline:s.elapsed+C.draftSeconds,players:list(s.n,i=>{
  const cards=selectCards(s,eligible(s,i,kind),kind);return {cards,chosen:cards.length?null:'skip',rerolls:0,cost:price(h.players[i])};
 })};
 return spellDraftPending(s);
}
export function spellDraftPending(s){const d=get(s)?.draft;return !!d&&d.players.some(p=>p.chosen===null);}
function picked(s,i,c){
 const h=get(s),d=h.draft,p=h.players[i],q=d.players[i];
 if(q.chosen!==null)return false;
 const offer=q.cards.find(x=>x.id===c);if(!offer)return false;
 if(d.kind==='learn'){
  if(p.normal.length>=C.normalSlots||p.normal.some(x=>x.id===offer.spell)||!SPELLS[offer.spell])return false;
  p.normal.push({id:offer.spell,level:1,upgrades:[],readyAt:s.elapsed});trackCurseSpell(s,i,offer.spell);
 }else if(d.kind==='ultimate'){
  if(p.ultimate||!ULTIMATES[offer.spell])return false;
  p.ultimate={id:offer.spell,charge:1};trackCurseSpell(s,i,offer.spell);
 }else{
  const x=p.normal.find(x=>x.id===offer.spell),id=offer.id.slice(offer.spell.length+1),def=SPELLS[offer.spell];if(!x||x.level>=C.maxLevel||x.upgrades.includes(id)||![...def.upgrades,def.legendary].some(u=>u.id===id))return false;
  const old=details(s,i,x);x.upgrades.push(id);x.level++;
  const now=details(s,i,x);if(x.readyAt>s.elapsed&&old.cooldown>now.cooldown)x.readyAt=s.elapsed+(x.readyAt-s.elapsed)*now.cooldown/old.cooldown;
  if(x.level===C.maxLevel)recordCurse(s,i,'levelV');
 }
 q.chosen=c;
 if(!spellDraftPending(s))d.resolvedAt=s.elapsed;
 fx(s,offer.spell,core(s),0,.9,{kind:'draft',owner:i,rarity:offer.rarity});return true;
}
function reroll(s,i){
 const h=get(s),d=h.draft,p=h.players[i],q=d.players[i];
 if(!['learn','upgrade'].includes(d.kind)||q.chosen!==null||q.rerolls>=C.rerollsPerDraft||s.gold[i]<price(p))return false;
 const pool=eligible(s,i,d.kind);if(pool.length<=q.cards.length)return false;
 const prior=new Set(q.cards.map(x=>x.id));let cards;
 for(let attempt=0;attempt<8;attempt++){
  cards=selectCards(s,pool,d.kind);if(cards.some(x=>!prior.has(x.id)))break;
 }
 if(!cards.some(x=>!prior.has(x.id)))cards=[...cards.slice(0,-1),pool.find(x=>!prior.has(x.id))];
 const cost=price(p);s.gold[i]-=cost;if(s.totals?.[i])s.totals[i].spent+=cost;
 p.rerolls++;q.rerolls++;q.cards=cards;q.cost=price(p);return true;
}
function fx(s,spell,position,radius,duration,extra={}){
 const h=get(s);if(!h||!position)return;
 h.fx.push({id:++h.nextId,spell,position:[...position],radius,at:s.elapsed,until:s.elapsed+duration,...extra});
 if(h.fx.length>C.maxEffects)h.fx.splice(0,h.fx.length-C.maxEffects);
}
function synergy(s,i,id,pos){
 const p=get(s).players[i];if(!p.synergies.includes(id))p.synergies.push(id);trackCurseSynergy(s,i,id);
 if(s.elapsed-(p.synergyAt[id]??-999)>.9){p.synergyAt[id]=s.elapsed;fx(s,id,pos??core(s),0,1.5,{kind:'synergy',name:SYNERGIES[id].name,owner:i});}
}
function status(s,o,untilKey,valueKey,duration,value){
 if(duration<=0)return;
 const end=s.elapsed+duration;
 if(active(s,o,untilKey))value=Math.max(o[valueKey]||0,value);
 o[untilKey]=Math.max(o[untilKey]??0,end);o[valueKey]=value;
}
const slow=(s,u,value,duration)=>status(s,u,'spellSlowUntil','spellSlow',duration,clamp(value,0,u.k===9?C.bossSlowCap:C.ordinarySlowCap));
const haste=(s,t,value,duration)=>status(s,t,'spellHasteUntil','spellHaste',duration,value);
const power=(s,t,value,duration)=>status(s,t,'spellPowerUntil','spellPower',duration,value);
function baseHealth(s){return profile(s,clamp(Number(s.w)||1,1,40),0).baseMax;}
function hurt(s,i,u,ratio,{pierce=0,physical=0,ultimate=false,spell=null,sourcePos,aggregate=false}={}){
 if(!live(u)||!(ratio>0)||(u.boss===6&&!u.abyss&&s.elapsed-(u.spawnAt??-99)<1.35))return 0;
 const resistance=enemyModifiers(s,u),magic=1-resistance.res*(1-clamp(pierce,0,.65));
 const arcane=magic*(1-physical),kinetic=(1-resistance.armor)*physical,combined=arcane+kinetic;
 let strike=baseHealth(s)*ratio*combined;
 if(u.k===9){
  strike*=C.bossDamageScale;
  // Upper bound includes existing vulnerability, and leaves a margin for talent multipliers.
  const cap=u.max*(ultimate ? .19 : C.bossHitCap)/1.65;
  strike=Math.min(strike,cap/Math.max(1,spellIncoming(s,u,1)));
  if(ultimate)strike=Math.min(strike,Math.max(0,u.hp-1)/2.8);
 }
 const combat={damageType:spellDamageType(spell),spell,sourcePos,aggregate};
 if(combined<=0)recordCombatEvent(s,u,'immune',i,0,combat);
 const prior=u.hp;damage(s,u,strike,i,0,combined>0?arcane/combined:0,combat);const dealt=Math.max(0,prior-u.hp),p=get(s).players[i];p.damage+=dealt;recordCurse(s,i,'spellDamage',dealt);
 if(prior>0&&!u.hp){p.kills++;recordCurse(s,i,'spellKills');}
 return dealt;
}
function freeze(s,u,d){
 if(u.k===9)return slow(s,u,C.bossSlowCap,Math.min(4,d.duration));
 if(!active(s,u,'spellFrozenUntil')){delete u.spellFrozenDamage;delete u.spellAfterFreezeUntil;}
 u.spellFrozenUntil=Math.max(u.spellFrozenUntil??0,s.elapsed+d.duration);u.stun=Math.max(u.stun||0,d.duration);u.lock=Math.max(u.lock||0,d.duration+.25);
 if(d.vulnerability)u.spellFrozenDamage=Math.max(u.spellFrozenDamage||0,d.vulnerability);
 if(d.after)u.spellAfterFreezeUntil=Math.max(u.spellAfterFreezeUntil||0,u.spellFrozenUntil+d.after);
}
function rewind(s,u,amount){
 if(u.k===9)return;
 const gate=u.originGate??s.gates[u.i];u.d=clamp(u.d-amount,0,Math.max(0,fields(s).lengths[gate]-.001));u.pos=point(gate,u.d,s.map);delete u.attack;
}
function closestOnRoute(path,pos){
 let base=0,best={d:0,distance:Infinity};
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(!len)continue;
  const t=clamp(((pos[0]-a[0])*dx+(pos[1]-a[1])*dy)/(len*len),0,1);
  const distance=Math.hypot(pos[0]-a[0]-dx*t,pos[1]-a[1]-dy*t);
  if(distance<best.distance)best={distance,d:base+len*t};base+=len;
 }
 return best;
}
const roadNear=(s,pos,r)=>s.gates.some(g=>closestOnRoute(fields(s).paths[g],pos).distance<=r+1.1);
function validPos(s,pos){
 if(!Array.isArray(pos)||pos.length!==2||!pos.every(Number.isFinite))return false;
 const all=[...fields(s).paths.flat(),...fields(s).pads.flat(),core(s)];
 for(const k of [0,1]){const axis=all.map(x=>x[k]);if(pos[k]<Math.min(...axis)-2||pos[k]>Math.max(...axis)+2)return false;}
 return true;
}
function zone(s,i,kind,pos,d,extra={}){
 const h=get(s);if(h.zones.length>=C.maxZones)h.zones.shift();
 const z={id:++h.nextId,owner:i,kind,pos:[...pos],radius:d.radius,at:s.elapsed,until:s.elapsed+d.duration,next:s.elapsed+.5,done:0,power:d.power??0,dpsDuration:d.dpsDuration??(kind==='ash'?10:kind==='hole'?6:d.duration),slow:d.burnSlow??d.slow??0,burst:d.burst??0,finishPower:d.finishPower??0,pull:d.pull??0,gold:d.gold??1,pierce:d.pierce??0,bursts:0,...extra};
 if(kind==='hole')z.routes=Object.fromEntries(s.gates.map(g=>[g,closestOnRoute(fields(s).paths[g],z.pos).d]));
 h.zones.push(z);fx(s,kind,z.pos,z.radius,d.duration,{kind:'zone',owner:i});return z;
}
function job(s,i,kind,pos,d,delay,extra={}){const params=Object.fromEntries(Object.entries(d).filter(([,v])=>typeof v==='number'));get(s).jobs.push({i,kind,pos:[...pos],d:params,at:s.elapsed+delay,...extra});}
function applyMeteor(s,i,pos,d,scale){
 fx(s,'meteor',pos,d.radius,1.15,{kind:'impact',owner:i});
 for(const u of unitsAt(s,pos,d.radius)){
  let ratio=d.power*scale;if(active(s,u,'spellFrozenUntil')){ratio*=1.25;synergy(s,i,'thermal',u.pos);}
  hurt(s,i,u,ratio,{pierce:d.pierce,physical:.2,spell:'meteor',sourcePos:pos});
 }
 if(d.burn)zone(s,i,'ash',pos,{...d,power:.3*scale*(1+modePercent(s,i,'spellDamage')),duration:d.burn,dpsDuration:d.burn,burst:0,slow:0},{sourceSpell:'meteor'});
}
function applyRift(s,i,pos,d){
 fx(s,'rift',pos,d.radius,1.15,{kind:'impact',owner:i});
 for(const u of unitsAt(s,pos,d.radius)){
  if(u.k===9)slow(s,u,.3,4);else {rewind(s,u,u.speed*d.rewind);u.spellRiftUntil=Math.max(u.spellRiftUntil||0,s.elapsed+10);if(d.after)slow(s,u,.35,d.after);}
  if(d.power)hurt(s,i,u,d.power,{spell:'rift',sourcePos:pos});
 }
}
function curseEnemy(s,i,u,d,depth=0){
 if(!active(s,u,'spellDeathUntil')){delete u.spellShred;delete u.spellSpread;}
 status(s,u,'spellDeathUntil','spellVulnerability',d.duration,d.vulnerability);
 u.spellShred=Math.max(u.spellShred||0,d.shred||0);
 if(d.spread&&depth<(d.spreadDepth||1))u.spellSpread={i,depth,remaining:d.spreadDepth||1,count:Math.min(d.spread,2),duration:d.duration,vulnerability:d.vulnerability,shred:d.shred||0};
}
function cleanTower(s,t,d){
 for(const k of ['disabledUntil','bossPowerUntil','bossPower','bossSlowUntil','bossSlow','cursePowerUntil','cursePower','curseRateUntil','curseRate'])delete t[k];
 t.spellCleanseUntil=Math.max(t.spellCleanseUntil||0,s.elapsed+8);
 if(d.immune)t.spellCleanseImmuneUntil=Math.max(t.spellCleanseImmuneUntil||0,s.elapsed+d.immune);
 if(d.haste)haste(s,t,d.haste,5);
}
export function reduceSpellCooldowns(s,i,factor=.75){
 const p=get(s)?.players[i];if(!p||!Number.isFinite(factor)||factor<.2||factor>1)return false;
 let changed=false;for(const q of p.normal)if(q.id!=='distortion'&&q.readyAt>s.elapsed){q.readyAt=s.elapsed+(q.readyAt-s.elapsed)*factor;changed=true;}
 return changed;
}
function lightning(s,i,first,d){
 const hit=new Set();let from=first.pos;
 function chain(start,scale,n){let u=start,ratio=d.power*scale;
  for(let j=0;j<n&&u;j++){
   hit.add(u.id);let strike=ratio;
   if(active(s,u,'spellHoleUntil')||get(s).zones.some(z=>z.kind==='hole'&&z.until>s.elapsed&&nearby(z.pos,z.radius,u))){strike*=1.2;synergy(s,i,'electric',u.pos);}
   fx(s,'chain',u.pos,.4,.55,{kind:'beam',owner:i,from:[...from],to:[...u.pos]});hurt(s,i,u,strike,{spell:'chain',sourcePos:from});
   if(d.stun&&u.k!==9){u.stun=Math.max(u.stun||0,d.stun);u.lock=Math.max(u.lock||0,d.stun+.25);}
   from=u.pos;ratio*=d.falloff;
   u=allUnits(s).filter(x=>!x.hidden&&!hit.has(x.id)&&nearby(from,d.radius,x)).sort((a,b)=>dist(a.pos,from)-dist(b.pos,from)||a.id-b.id)[0];
  }
 }
 chain(first,1,Math.min(18,d.jumps));
 if(d.extra){const next=allUnits(s).filter(x=>!x.hidden&&!hit.has(x.id)&&nearby(first.pos,d.radius,x)).sort((a,b)=>dist(a.pos,first.pos)-dist(b.pos,first.pos)||a.id-b.id)[0];from=first.pos;chain(next,.5,Math.min(8,d.jumps));}
}
function heal(s,f,i,spell){const healed=throneHealTalent(s,i,Math.round(s.maxHp*f));recordThroneHeal(s,i,healed,core(s),spell);}
function cast(s,i,m){
 const h=get(s),p=h.players[i];if(!Number.isInteger(m.slot)||m.slot<0||m.slot>3||spellDraftPending(s)||!['prep','fight'].includes(s.phase))return false;
 const ultimate=m.slot===3,q=ultimate?p.ultimate:p.normal[m.slot];if(!q|| (ultimate?q.charge!==1:q.readyAt>s.elapsed+1e-6))return false;
 const d=details(s,i,q);if(!d)return false;
 const alive=allUnits(s);let pos=core(s),target=null;
 if(d.target==='area'){
  if(!validPos(s,m.pos))return false;pos=[...m.pos];
  if(['overload','cleanse'].includes(q.id)){if(!d.globalCleanse&&!towersAt(s,pos,d.radius).length)return false;}
  else if(!roadNear(s,pos,d.radius))return false;
 }else if(d.target==='enemy'){
  if(!Number.isSafeInteger(m.target))return false;target=alive.find(u=>u.id===m.target&&!u.hidden);if(!target)return false;pos=target.pos;
 }else if(d.target==='self'){
  if(q.id==='distortion'){
   pos=fields(s).views?.[s.gates[i]]??Object.values(s.built).find(t=>t.i===i)?.pos??fields(s).paths[s.gates[i]][0];
   const nearbyTowers=towersAt(s,pos,d.radius);
   const hasCooldown=record=>record.normal.some(x=>x.id!=='distortion'&&x.readyAt>s.elapsed);
   if(!s.lab?.noCooldown&&!hasCooldown(p)&&!(d.allies&&h.players.some((x,j)=>j!==i&&hasCooldown(x)&&nearbyTowers.some(t=>t.i===j)))&&!(d.haste&&nearbyTowers.length))return false;
  }
 }
 if(q.id==='ward'&&(h.throneLockUntil>s.elapsed||s.hp<=0))return false;
 if(ultimate&&(['armageddon','permafrost','loop','seal'].includes(q.id)&&!alive.some(u=>q.id!=='loop'||u.k!==9)||q.id==='intervention'&&(s.hp<=0||s.hp>=s.maxHp)||q.id==='fury'&&!Object.values(s.built).some(t=>t.power)))return false;
 if(ultimate){q.charge=0;recordCurse(s,i,'ultimateUses');}
 else q.readyAt=s.elapsed+d.cooldown*hardcoreCooldownFactor(s);
 recordAchievementEvent(s,i,'spellCasts');
 fx(s,q.id,pos,d.radius??0,ultimate?2.4:1.2,{kind:ultimate?'ultimate':'cast',owner:i,legendary:!!q.upgrades?.includes('legend')});
 switch(q.id){
  case 'meteor':{
   if(d.rain){[0,1,2].forEach((_,j)=>job(s,i,'meteor',[pos[0]+(j===1?-.75:j===2?.75:0),pos[1]],d,1+j*.55,{scale:.6}));}
   else job(s,i,'meteor',pos,d,1,{scale:1});
   if(d.extra)job(s,i,'meteor',pos,d,d.rain?2.65:1.65,{scale:.5});
   break;
  }
  case 'freeze':for(const u of unitsAt(s,pos,d.radius))freeze(s,u,d);break;
  case 'overload':for(const t of towersAt(s,pos,d.radius)){
   let bonus=d.haste;if(active(s,t,'spellCleanseUntil')){bonus+=.25;synergy(s,i,'second-wind',t.pos);}haste(s,t,bonus,d.duration);if(d.towerPower)power(s,t,d.towerPower,d.duration);
  }break;
  case 'rift':applyRift(s,i,pos,d);if(d.echo)job(s,i,'rift',pos,d,2);break;
  case 'ward':h.throneUntil=s.elapsed+d.duration;h.throneLockUntil=h.throneUntil+C.wardLock;if(d.heal)heal(s,d.heal,i,'ward');if(d.power)for(const u of unitsAt(s,pos,d.radius))hurt(s,i,u,d.power,{spell:'ward',sourcePos:pos});if(d.wardSlow)zone(s,i,'ward',pos,{radius:d.radius,duration:d.duration,slow:d.wardSlow});break;
  case 'death':for(const u of unitsAt(s,pos,d.radius))curseEnemy(s,i,u,d);break;
  case 'ash':{
   zone(s,i,'ash',pos,d);if(d.spreadFire){
    const gate=s.gates.reduce((a,b)=>closestOnRoute(fields(s).paths[a],pos).distance<=closestOnRoute(fields(s).paths[b],pos).distance?a:b);
    const d0=closestOnRoute(fields(s).paths[gate],pos).d;
    for(const delta of [-d.radius*1.35,d.radius*1.35]){const p2=point(gate,clamp(d0+delta,0,fields(s).lengths[gate]-.001),s.map);if(p2&&dist(pos,p2)>1)zone(s,i,'ash',p2,{...d,power:d.power*.65,radius:d.radius*.7,burst:0});}
   }break;
  }
  case 'cleanse':for(const t of d.globalCleanse?Object.values(s.built):towersAt(s,pos,d.radius))cleanTower(s,t,d);break;
  case 'greed':{
   const follow=d.follow?unitsAt(s,pos,d.radius).filter(x=>x.k!==9).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos)||a.id-b.id)[0]?.id??null:null;
   zone(s,i,'greed',pos,d,{follow,followPending:!!d.follow&&!follow});break;
  }
  case 'distortion':{
   reduceSpellCooldowns(s,i,Math.max(.25,1-d.reduction));
   if(d.allies)for(let j=0;j<s.n;j++)if(j!==i&&towersAt(s,pos,d.radius).some(t=>t.i===j))reduceSpellCooldowns(s,j,Math.max(.45,1-d.allies));
   if(d.haste)for(const t of towersAt(s,pos,d.radius))haste(s,t,d.haste,5);break;
  }
  case 'chain':lightning(s,i,target,d);break;
  case 'hole':zone(s,i,'hole',pos,d);break;
  case 'armageddon':for(const u of alive)hurt(s,i,u,d.power,{ultimate:true,pierce:.25,physical:.3,spell:'armageddon'});break;
  case 'permafrost':for(const u of alive)freeze(s,u,d);break;
  case 'intervention':heal(s,d.heal,i,'intervention');break;
  case 'fury':for(const t of Object.values(s.built))t.spellFuryUntil=Math.max(t.spellFuryUntil||0,s.elapsed+d.duration);break;
  case 'loop':for(const u of alive)if(u.k!==9)rewind(s,u,u.d);break;
  case 'seal':for(const u of alive)status(s,u,'spellSealUntil','spellSealVulnerability',d.duration,d.vulnerability);break;
 }
 invalidate(s);return true;
}
export function spellCommand(s,i,m){
 const h=get(s);if(!h||!Number.isInteger(i)||i<0||i>=s.n||s.paused||s.sync||!['prep','fight'].includes(s.phase))return false;
 if(m.op==='curseCast')return cast(s,i,m);
 if(!h.draft||h.draft.deadline<=s.elapsed||m.wave!==h.draft.wave)return false;
 if(m.op==='cursePick')return typeof m.card==='string'&&picked(s,i,m.card);
 if(m.op==='curseReroll')return reroll(s,i);
 return false;
}
export function spellOnDeath(s,u){
 const h=get(s);if(!h)return;
 if(active(s,u,'spellDeathUntil')&&u.spellSpread){
  const q=u.spellSpread;delete u.spellSpread;
  const targets=allUnits(s).filter(x=>x!==u&&!active(s,x,'spellDeathUntil')&&nearby(u.pos,3.1,x)).sort((a,b)=>dist(a.pos,u.pos)-dist(b.pos,u.pos)||a.id-b.id).slice(0,q.count);
  for(const x of targets){curseEnemy(s,q.i,x,{duration:Math.min(5,q.duration),vulnerability:q.vulnerability,shred:q.shred,spread:q.count,spreadDepth:q.remaining},q.depth+1);fx(s,'death',x.pos,.5,.6,{kind:'spread'});}
 }
 const z=h.zones.find(z=>z.id===u.spellBurnZone&&z.burst&&z.bursts<4&&z.until+.5>=s.elapsed);
 if(z){const radius=1.6*(1+modePercent(s,z.owner,'spellRadius'));z.bursts++;delete u.spellBurnZone;fx(s,'ash',u.pos,radius,.7,{kind:'impact'});for(const x of unitsAt(s,u.pos,radius))if(x!==u)hurt(s,z.owner,x,.2*(1+modePercent(s,z.owner,'spellDamage')),{spell:z.sourceSpell??'ash',sourcePos:u.pos});}
}
function zoneTick(s,z,period){
 if(z.kind==='greed')return;
 const ratio=z.power*period/Math.max(.5,z.dpsDuration);
 for(const u of unitsAt(s,z.pos,z.radius)){
  if(!live(u))continue;
  if(z.kind==='ash'){
   let p=ratio;if(active(s,u,'spellDeathUntil')){p*=1.25;synergy(s,z.owner,'cursed-flame',u.pos);}
   if(z.burst)u.spellBurnZone=z.id;if(z.slow)slow(s,u,z.slow,period+.2);hurt(s,z.owner,u,p,{pierce:z.pierce,spell:z.sourceSpell??'ash',sourcePos:z.pos,aggregate:true});
  }else if(z.kind==='hole'){
   u.spellHoleUntil=Math.max(u.spellHoleUntil||0,s.elapsed+period+.2);
   let v=z.slow;if(active(s,u,'spellRiftUntil')){v+=.2;synergy(s,z.owner,'space-break',u.pos);}
   slow(s,u,v,period+.2);
   if(u.k!==9){const gate=u.originGate??s.gates[u.i],target=z.routes[gate];if(Number.isFinite(target)&&target<u.d)rewind(s,u,Math.min(u.d-target,z.pull*period));}
   hurt(s,z.owner,u,ratio,{pierce:z.pierce,spell:'hole',sourcePos:z.pos,aggregate:true});
  }else if(z.kind==='ward')slow(s,u,z.slow,period+.2);
 }
}
export function tickSpells(s,dt=.05){
 const h=get(s);if(!h)return;
 if(s.phase==='lost'||s.phase==='won'){
  if(!h.finished){h.finished=true;h.zones=[];h.jobs=[];h.fx=[];h.throneUntil=0;h.throneLockUntil=0;h.draft=null;for(const o of [...s.units,...Object.values(s.built)])for(const k of Object.keys(o))if(k.startsWith('spell'))delete o[k];}return;
 }
 if(s.paused||s.sync)return;
 const d=h.draft;
 if(spellDraftPending(s)&&d.deadline<=s.elapsed+1e-6)for(let i=0;i<s.n;i++)if(d.players[i].chosen===null){const cards=d.players[i].cards;if(cards.length)picked(s,i,cards[Math.floor(rnd(s)*cards.length)].id);else d.players[i].chosen='skip';}
 h.fx=h.fx.filter(x=>x.until>s.elapsed);
 const jobs=h.jobs.filter(j=>j.at<=s.elapsed+1e-6);h.jobs=h.jobs.filter(j=>j.at>s.elapsed+1e-6);
 for(const j of jobs)if(j.kind==='meteor')applyMeteor(s,j.i,j.pos,j.d,j.scale);else if(j.kind==='rift')applyRift(s,j.i,j.pos,j.d);
 for(const z of h.zones){
  if(z.followPending){const candidate=unitsAt(s,z.pos,z.radius).filter(x=>x.k!==9).sort((a,b)=>dist(a.pos,z.pos)-dist(b.pos,z.pos)||a.id-b.id)[0];if(candidate){z.follow=candidate.id;z.followPending=false;}}
  if(z.follow){const u=s.units.find(x=>x.id===z.follow&&live(x));if(u)z.pos=[...u.pos];else z.follow=null;}
  const end=Math.min(z.until,s.elapsed);let loops=0;
  while(z.next<=end+1e-6&&loops++<50){zoneTick(s,z,.5);z.done+=.5;z.next+=.5;}
  if(end>=z.until-1e-6){const left=z.until-z.at-z.done;if(left>.0001){zoneTick(s,z,left);z.done+=left;}
   if(z.finishPower&&!z.finished){fx(s,'hole',z.pos,z.radius,1.2,{kind:'impact',owner:z.owner});for(const u of unitsAt(s,z.pos,z.radius))hurt(s,z.owner,u,z.finishPower,{spell:'hole',sourcePos:z.pos});z.finished=true;}
  }
 }
 h.zones=h.zones.filter(z=>z.until>s.elapsed);
 for(const u of s.units){if(!active(s,u,'spellDeathUntil')){delete u.spellSpread;delete u.spellShred;}if(!active(s,u,'spellFrozenUntil'))delete u.spellFrozenDamage;}
}
