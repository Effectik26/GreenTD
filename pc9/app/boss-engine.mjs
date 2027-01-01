import { isCurseMode, decorateEnemy, HARDCORE_VARIANTS } from "./public/hardcore-enemies.mjs";
import { curseEconomyModifiers } from "./public/curse-economy-config.mjs";
import {bossAbilities,bossPhases,bossAbilityScales,bossWarningSeconds} from "./public/boss-abilities.mjs";
import {distance,point} from "./public/data.mjs";
import {profile} from "./public/waves.mjs";
import {invalidate} from "./public/modifiers.mjs";
import {towerDisableTalent} from "./public/talent-resilience.mjs";
const eps=1e-6;
const live=u=>u.k===9&&!u.abyss&&u.hp>0&&bossAbilities[u.boss];
const scale=s=>bossAbilityScales[s.difficulty]??1;
const round=v=>+v.toFixed(6);
const state=new WeakMap();
function record(s,u,stage,skill,until,targets=[],pos=u.pos,radius=0) {
  const rows=s.bossEvents??=[];
  rows.push({id:++s.event,boss:u.boss,uid:u.id,stage,skill,pos:[...pos],radius,at:s.elapsed,until,targets,phase:u.bossPhase??null});
  if(rows.length>128)rows.splice(0,rows.length-128);
}
export function initBoss(s,u){
  if(!live(u)||state.has(u))return;
  const skill=bossAbilities[u.boss][0];
  const a={seen:new Set(),pending:[],next:!skill.phase&&skill.period?s.elapsed+skill.period:null};
  state.set(u,a);
  if(u.boss===6){
    u.bossPhase=1;
    record(s,u,"phase","veyron-phase",s.elapsed+3);
  }
}
function warning(s,u,a,skill,when=s.elapsed+bossWarningSeconds){
  const pos=[...u.pos];
  const targets=skill.radius?Object.values(s.built)
    .filter(t=>t.power>0&&distance(t.pos,pos)<=skill.radius)
    .sort((x,y)=>distance(x.pos,pos)-distance(y.pos,pos)||x.uid-y.uid)
    .slice(0,skill.count??Infinity).map(t=>t.uid):[];
  a.pending.push({skill,when,targets,pos});
  record(s,u,"warning",skill.id,when,targets,pos,skill.radius??0);
}
function cast(s,u,{skill,targets,pos}){
  if(skill.phase&&u.bossPhase!==skill.phase)return;
  const cursed=isCurseMode(s);
  if(cursed&&u.boss!==6&&u.spellSealUntil>s.elapsed)return;
  // Blood moon slightly intensifies classic boss control, but never the key
  // final-boss phase mechanics; sealed mutations cannot cancel the story phases.
  const bloodStrength=cursed&&u.boss!==6&&s.weather?.key<0?HARDCORE_VARIANTS.bloodMutationStrength:1;
  const duration=(skill.duration??0)*(["chain","veil"].includes(skill.id)?scale(s):1),until=round(s.elapsed+duration),value=(skill.value??0)*scale(s)*bloodStrength;
  if(skill.id==="nature"&&u.stun>0)return;
  const affected=[];
  const rows=new Map(Object.values(s.built).map(t=>[t.uid,t]));
  if(skill.id==="eruption"||skill.id==="suppression"||skill.id==="chain"){
    for(const id of targets){
      const t=rows.get(id);
      if(!t||(cursed&&(t.spellCleanseImmuneUntil>s.elapsed||
        (skill.id==="chain"&&(t.curseDisableLockUntil>s.elapsed||t.disabledUntil>s.elapsed)))))continue;
      affected.push(id);
      if(skill.id==="chain"){
        const deadline=round(s.elapsed+duration*(cursed?curseEconomyModifiers(s,t).disableDuration:1)*towerDisableTalent(s,t.i));
        t.disabledUntil=Math.max(t.disabledUntil??0,deadline);
        if(cursed)t.curseDisableLockUntil=deadline+HARDCORE_VARIANTS.towerDisableLock;
        s.shots=s.shots.filter(p=>p.tid!==id);
        for(const v of s.units)if(v.dotTid===id)v.dot=0;
      }else{
        const k=skill.id==="eruption"?"bossSlow":"bossPower";
        t[k]=Math.max(t[k+"Until"]>s.elapsed?t[k]:0,value);
        t[k+"Until"]=Math.max(t[k+"Until"]??0,until);
      }
    }
    if(affected.length)invalidate(s);
  }else if(skill.id==="undead"){
    const p=profile(s,s.w,skill.summonKind),g=u.originGate??s.gates[u.i];
    const baseMax=Math.round(p.baseMax*scale(s)),max=Math.round(p.max*scale(s));
    for(let i=0;i<skill.count;i++){
      const d=Math.max(0,u.d-(i+1)*.28);
      const summoned={i:u.i,originOwner:u.originOwner??u.i,originGate:g,
        k:skill.summonKind,id:++s.uid,pos:point(g,d,s.map),d,baseMax,max,hp:max,
        speed:p.speed,armor:p.armor,res:p.res,slow:0,dot:0,summon:true};
      if(cursed)decorateEnemy(s,summoned);
      s.units.push(summoned);
    }
  }else if(skill.id==="greed"){
    u.bossShield=Math.round(u.max*value);
    u.bossSkill={id:skill.id};
  }else if(duration)u.bossSkill={id:skill.id,until,value};
  record(s,u,"cast",skill.id,Math.max(s.elapsed+1,until),affected,pos,skill.radius??0);
}
export function tickBossAbilities(s){
  const alive=new Set(s.units.filter(live).map(u=>u.id));
  if(s.bossEvents)s.bossEvents=s.bossEvents.filter(e=>e.until>s.elapsed&&
    (e.stage!=="warning"||alive.has(e.uid)));
  let changed=false;
  for(const t of Object.values(s.built))for(const k of ["bossSlow","bossPower"])
    if(t[k+"Until"]!==undefined&&t[k+"Until"]<=s.elapsed+eps){
      delete t[k+"Until"];delete t[k];changed=true;
    }
  if(changed)invalidate(s);
  for(const u of s.units.slice()){
    if(!live(u))continue;
    initBoss(s,u);
    const a=state.get(u), skill=bossAbilities[u.boss][0];
    if(u.boss===6){
      let p=u.bossPhase;
      if(u.hp<=u.max*bossPhases[2].threshold)p=3;
      else if(u.hp<=u.max*bossPhases[1].threshold)p=Math.max(p,2);
      if(p!==u.bossPhase){
        u.bossPhase=p;
        a.next=p===2?s.elapsed+skill.period:null;
        a.pending=[];
        if(s.bossEvents)s.bossEvents=s.bossEvents.filter(e=>e.uid!==u.id||e.stage!=="warning");
        record(s,u,"phase","veyron-phase",s.elapsed+3);
      }
    }
    if(u.bossSkill?.until!==undefined&&u.bossSkill.until<=s.elapsed+eps)delete u.bossSkill;
    for(const threshold of skill.thresholds??[]){
      if(u.hp<=threshold*u.max&&!a.seen.has(threshold)){
        a.seen.add(threshold);warning(s,u,a,skill);
      }
    }
    if(a.next!==null&&s.elapsed>=a.next-bossWarningSeconds-eps){
      warning(s,u,a,skill,Math.max(a.next,s.elapsed+bossWarningSeconds));
      a.next+=skill.period;
    }
    const due=a.pending.filter(x=>x.when<=s.elapsed+eps);
    if(due.length)a.pending=a.pending.filter(x=>x.when>s.elapsed+eps);
    for(const job of due)cast(s,u,job);
  }
}
export function bossSpeedFactor(s,u){
  if(u.abyss)return 1;
  if(u.boss===6&&u.bossPhase===3)return 1+bossPhases[2].value*scale(s);
  return u.bossSkill?.id==="predator"&&u.bossSkill.until>s.elapsed?1+u.bossSkill.value:1;
}
export function bossHealing(s,u,dt){
  if(u.bossSkill?.id!=="nature")return;
  if(u.stun>0){delete u.bossSkill;return;}
  if(u.bossSkill.until>s.elapsed)u.hp=Math.min(u.max,u.hp+u.max*u.bossSkill.value*dt);
}
export function bossIncoming(s,u,power){
  if(u.abyss)return power;
  if(u.boss===6&&(u.bossPhase??1)===1&&u.hp>u.max*bossPhases[1].threshold)power*=1-bossPhases[0].value*scale(s);
  return power;
}
