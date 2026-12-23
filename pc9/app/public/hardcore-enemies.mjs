import {recordCombatHeal} from './combat-events.mjs';
// Curse of the Abyss: host-authoritative enemy variants and environmental curses.
// Definitions are shared by simulation, HUD and Atlas; all durations are simulation seconds.
import { distance, point, layouts } from "./data.mjs";
import { GOLD_WAVE, MIDAS_WAVE, invisible } from "./special.mjs";
import { bossAt, count, profile } from "./waves.mjs";
import { CURSE_RULES } from "./curse-config.mjs";
import { curseEconomyModifiers } from "./curse-economy-config.mjs";
import { towerDisableTalent } from "./talent-resilience.mjs";
export const CURSES = Object.freeze({
  plague: { name:"Магическая чума", description:"Магический урон башен −30%", magic:.7, icon:"☣" },
  avarice: { name:"Проклятие алчности", description:"Стоимость строительства новых башен +20%", build:1.2, icon:"¤" },
  frenzy: { name:"Бешенство", description:"Скорость противников +25%", enemySpeed:1.25, icon:"⚡" },
  night: { name:"Вечная ночь", description:"Следующие две волны проходят ночью", duration:2, forceNight:true, icon:"☾" },
  silence: { name:"Молчание", description:"Перезарядка обычных заклинаний +30%", cooldown:1.3, icon:"◷" },
  regeneration: { name:"Регенерация", description:"Восстановление здоровья противников: 0,5% в секунду", heal:.005, icon:"✚" },
  forbid: { name:"Запрет строительства", description:"Нельзя строить новые башни во время следующей активной волны", duration:1, forbid:true, icon:"⊘" },
  rust: { name:"Ржавчина", description:"Физический урон башен −25%", phys:.75, icon:"⚒" },
  exhaustion: { name:"Истощение", description:"Скорость атаки башен −20%", rate:.8, icon:"⌛" },
  poverty: { name:"Бедность", description:"Награда золотом за убийства дополнительно −20%", gold:.8, icon:"◈" },
  distortion: { name:"Искажение", description:"Дальность атаки башен −20%", range:.8, icon:"◎" },
  bloodPact: { name:"Кровавый договор", description:"Здоровье противников +20%", health:1.2, icon:"♦" }
});
export const ELITES = Object.freeze({
  armored: { name:"Бронированный", description:"+22 п.п. сопротивления физическому урону", armor:.22, icon:"⛨" },
  berserker: { name:"Берсерк", description:"Скорость +12%; при здоровье ниже 35% +32%", speed:1.12, rageSpeed:1.32, threshold:.35, icon:"⚡" },
  regenerating: { name:"Регенерирующий", description:"Восстанавливает 0,8% максимального здоровья в секунду", heal:.008, icon:"✚" },
  desecrator: { name:"Осквернитель", description:"Ослабляет до трёх ближайших башен на 4 секунды", period:9, radius:3.5, power:.15, duration:4, icon:"☠" },
  ghostly: { name:"Призрачный", description:"На 35% меньше чувствителен к замедлению", slow:.65, icon:"♧" },
  magicShield: { name:"Магический щит", description:"Поглощает магический урон на сумму 18% максимального здоровья", shield:.18, icon:"✦" },
  volatile: { name:"Взрывоопасный", description:"При гибели ослабляет атаку до трёх башен поблизости", radius:3, rate:.2, duration:3, icon:"✺" },
  commander: { name:"Командир", description:"Ускоряет до шести ближайших рядовых врагов", radius:4.5, period:2, speed:1.12, duration:2.2, icon:"♜" },
  destroyer: { name:"Разрушитель", description:"Наносит трону два урона вместо одного", breach:2, icon:"♠" }
});
export const MUTATIONS = Object.freeze({
  vampire:{name:"Вампиризм",description:"Периодически восстанавливает 3% здоровья",period:14,heal:.03,icon:"✚"},
  suppression:{name:"Аура подавления",description:"Ослабляет урон ближайших башен",period:13,radius:4,power:.2,duration:4,count:4,icon:"☣"},
  shell:{name:"Магический панцирь",description:"Временное сопротивление магическому урону +20 п.п.",period:14,duration:5,res:.2,icon:"⛨"},
  fury:{name:"Ярость",description:"При здоровье ниже 35% скорость +22%",threshold:.35,speed:1.22,icon:"⚡"},
  summon:{name:"Призыв прислужников",description:"Призывает двух рядовых врагов; до четырёх живых одновременно",period:17,count:2,max:4,icon:"♜"},
  pulse:{name:"Энергетический импульс",description:"Отключает до двух башен на 2 секунды",period:18,radius:4.5,duration:2,count:2,icon:"ϟ"},
  barrier:{name:"Барьер Бездны",description:"Щит до 8% максимального здоровья на 7 секунд",period:20,duration:7,shield:.08,icon:"✦"},
  drain:{name:"Истощение",description:"Снижает скорость атаки ближайших башен на 20%",period:14,radius:4,rate:.2,duration:4,count:4,icon:"⌛"},
  adaptation:{name:"Адаптация",description:"На 5 секунд уменьшает преобладающий тип урона на 20%",period:15,duration:5,res:.2,icon:"◎"}
});
export const HARDCORE_VARIANTS = Object.freeze({
  curseDuration:5, eliteHealth:1.3, eliteGold:1.35, eliteChance:[.05,.1,.15,.2],
  bloodEliteChance:.05, bloodEliteHealth:1.1, bloodAttackRate:.9,
  bloodMutationStrength:1.1, bossWarning:1.5, towerDisableLock:8,
  maxArmor:.85, maxRes:.88, maxDynamicSpeed:1.85, maxTowerWeakening:.35,
  maxAlerts:48
});
export const isCurseMode = s => s?.mode === "curse" && !!s.curse;
const random = s => {
  const r=(s.random||Math.random)();
  return Number.isFinite(r)?Math.min(.999999999,Math.max(0,r)):.5;
};
const choice = (s,list) => list[Math.floor(random(s)*list.length)];
const eps=1e-6;
const blood = s => s.weather?.key<0;
const boss = u => u.k===9;
const sealed = (s,u) => u.spellSealUntil>s.elapsed;
const alert = (s,type,id,definition,meta={}) => {
  const events=s.curse.alerts??=[];
  events.push({id:++s.event,type,kind:id,name:definition.name,description:definition.description,
    at:s.elapsed,until:s.elapsed+4,...meta});
  if(events.length>HARDCORE_VARIANTS.maxAlerts) events.splice(0,events.length-HARDCORE_VARIANTS.maxAlerts);
};

export function activeCurse(s,w=s.w+Number(s.phase==="prep")) {
  if(!isCurseMode(s))return null;
  const c=s.curse.curse;
  if(!c||w<c.start||w>c.end||s.abyss?.status==="active")return null;
  return CURSES[c.id]??null;
}

export function chooseCurse(s) {
  if(!isCurseMode(s)||s.w<=0||s.w>=40||s.w%5||s.curse.curse?.start===s.w+1) return false;
  const id=choice(s,Object.keys(CURSES).filter(x=>x!==s.curse.curse?.id));
  const c=CURSES[id];
  s.curse.curse={id,start:s.w+1,end:Math.min(40,s.w+(c.duration??HARDCORE_VARIANTS.curseDuration))};
  alert(s,"curse",id,c,{until:s.elapsed+8});
  return true;
}
export const hardcoreForcedNight = s => !!activeCurse(s)?.forceNight;
export const hardcoreBuildBlocked = s => s.phase==="fight"&&!!activeCurse(s)?.forbid;
export const hardcoreBuildFactor = s => activeCurse(s)?.build??1;
export const hardcoreCooldownFactor = s => activeCurse(s)?.cooldown??1;
export const hardcoreKillFactor = (s,u) => isCurseMode(s)?
  CURSE_RULES.killGold*(activeCurse(s)?.gold??1)*(u.elite?HARDCORE_VARIANTS.eliteGold:1):1;
export const hardcoreBreachFactor = (s,u) => isCurseMode(s)?
  (ELITES[u.elite]?.breach??1):1;
// Use this in profile() after the mode base multipliers, so preview and weather scaling agree.
export function hardcoreProfile(s,p,w=s.w,k=p.k) {
  if(!isCurseMode(s))return p;
  const health=activeCurse(s,w)?.health??1;
  if(health===1)return p;
  const baseMax=Math.max(1,Math.round(p.baseMax*health));
  return {...p,baseMax,max:Math.max(1,Math.round(baseMax*(s.weather?.health??1)))};
}
export function eliteChance(s,w=s.w) {
  if(!isCurseMode(s)||w<6)return 0;
  return HARDCORE_VARIANTS.eliteChance[w<=10?0:w<=20?1:w<=30?2:3]+(blood(s)?HARDCORE_VARIANTS.bloodEliteChance:0);
}
// Only the host rolls the mutation roster, before the coming wave starts.
export function prepareMutations(s,w=s.w+1) {
  if(!isCurseMode(s)||w<1||w>40)return;
  if(s.curse.mutations?.wave===w)return;
  const byBoss={};
  if(w>36||w%6===0||w===MIDAS_WAVE) {
    const bosses=w>36?Array.from({length:count(w,s.laneSize)},(_,i)=>bossAt(w,count(w,s.laneSize)-i,s.laneSize)):
      [bossAt(w,1,s.laneSize)];
    for(const b of new Set(bosses)) {
      // The final warden has an explicit, readable three-phase combination.
      if(b===6)byBoss[b]=["barrier","pulse","fury"];
      else {
        const pool=Object.keys(MUTATIONS), selected=[];
        for(let i=0;i<(w>=24?2:1);i++) {
          const id=choice(s,pool);pool.splice(pool.indexOf(id),1);selected.push(id);
        }
        byBoss[b]=selected;
      }
    }
  }
  s.curse.mutations={wave:w,byBoss};
}
function addHealth(u,factor) {
  if(factor===1)return;
  u.baseMax=Math.max(1,Math.round(u.baseMax*factor));
  u.max=Math.max(1,Math.round(u.max*factor));
  u.hp=Math.max(1,Math.round(u.hp*factor));
}
export function decorateEnemy(s,u) {
  if(!isCurseMode(s)||u.curseDecorated)return u;
  u.curseDecorated=true;
  // Explicit special and summoned monsters keep their own special mechanics.
  // Mandatory gates use their dedicated profile without accidental extra rolls.
  if(u.summon||u.abyss)return u;
  if(boss(u)) {
    prepareMutations(s,s.w);
    u.mutations=[...(s.curse.mutations.byBoss[u.boss]??[])];
    u.curseNext={};
    for(const id of u.mutations)if(MUTATIONS[id].period)
      u.curseNext[id]=s.elapsed+MUTATIONS[id].period;
    if(u.mutations.length)alert(s,"mutation",u.mutations[0],MUTATIONS[u.mutations[0]],{
      name:u.mutations.map(id=>MUTATIONS[id].name).join(" · "),pos:u.pos,boss:u.boss,uid:u.id});
  }else if(s.w!==GOLD_WAVE&&!invisible(s.w)&&random(s)<eliteChance(s)) {
    u.elite=choice(s,Object.keys(ELITES));
    addHealth(u,HARDCORE_VARIANTS.eliteHealth*(blood(s)?HARDCORE_VARIANTS.bloodEliteHealth:1));
    const def=ELITES[u.elite];
    if(def.shield)u.curseArcaneShield=u.max*def.shield;
    if(def.period)u.curseNext={[u.elite]:s.elapsed+Math.min(def.period,4)};
  }
  return u;
}
const mutation = (s,u,id) => !sealed(s,u)&&u.mutations?.includes(id);
export function hardcoreSpeedFactor(s,u) {
  if(!isCurseMode(s))return 1;
  let f=activeCurse(s)?.enemySpeed??1;
  if(!sealed(s,u)){
    const d=ELITES[u.elite];
    if(d?.speed&&u.elite==="berserker")f*=u.hp<=u.max*d.threshold?d.rageSpeed:d.speed;
    if(u.curseCommandUntil>s.elapsed)f*=ELITES.commander.speed;
    const r=MUTATIONS.fury;
    if(mutation(s,u,"fury")&&u.hp/u.max<=r.threshold)f*=r.speed;
  }
  return Math.min(f,HARDCORE_VARIANTS.maxDynamicSpeed);
}
export function hardcoreEnemyModifiers(s,u,z) {
  if(!isCurseMode(s)||sealed(s,u))return z;
  const armor = u.elite==="armored"?Math.max(z.armor,Math.min(HARDCORE_VARIANTS.maxArmor,z.armor+ELITES.armored.armor)):z.armor;
  const res = u.curseArcaneUntil>s.elapsed?Math.max(z.res,Math.min(HARDCORE_VARIANTS.maxRes,z.res+MUTATIONS.shell.res)):z.res;
  return {...z,armor,res,slow:z.slow*(u.elite==="ghostly"?ELITES.ghostly.slow:1)};
}
export function hardcoreCombatStats(s,t,z) {
  if(!isCurseMode(s))return z;
  const c=activeCurse(s);
  const power=t.cursePowerUntil>s.elapsed?Math.min(HARDCORE_VARIANTS.maxTowerWeakening,t.cursePower||0):0;
  const rate=t.curseRateUntil>s.elapsed?Math.min(HARDCORE_VARIANTS.maxTowerWeakening,t.curseRate||0):0;
  const storm=blood(s)?HARDCORE_VARIANTS.bloodAttackRate:1;
  return {...z,phys:z.phys*(c?.phys??1)*(1-power),magic:z.magic*(c?.magic??1)*(1-power),
    delay:z.delay/Math.max(.4,(c?.rate??1)*(1-rate)*storm),range:z.range*(c?.range??1)};
}
export function hardcoreIncoming(s,u,power,magicShare=0) {
  if(!isCurseMode(s))return power;
  if(!Number.isFinite(power)||power<=0)return 0;
  if(sealed(s,u))return power;
  const share=Math.max(0,Math.min(1,Number(magicShare)||0));
  if(u.mutations?.includes("adaptation")) {
    // A bounded running estimate, updated by authoritative damage only.
    const recent=Number.isFinite(u.curseAdaptShare)?u.curseAdaptShare:share;
    u.curseAdaptShare=.85*recent+.15*share;
    if(u.curseAdaptUntil>s.elapsed)
      power*=1-MUTATIONS.adaptation.res*(u.curseAdaptMagic?share:1-share);
  }
  const absorb=Math.min(u.curseArcaneShield??0,power*share);
  if(absorb>0) { u.curseArcaneShield-=absorb;power-=absorb; }
  if(u.curseBarrierUntil>s.elapsed&&u.curseBarrier>0) {
    const blocked=Math.min(u.curseBarrier,power);
    u.curseBarrier-=blocked;power-=blocked;
  }
  return Math.max(0,power);
}
function nearTowers(s,pos,radius,count=3) {
  return Object.values(s.built).filter(t=>t.power>0&&distance(t.pos,pos)<=radius)
    .sort((a,b)=>distance(a.pos,pos)-distance(b.pos,pos)||a.uid-b.uid).slice(0,count);
}
function weaken(s,def,targets) {
  const strength=blood(s)?HARDCORE_VARIANTS.bloodMutationStrength:1;
  for(const t of targets){
    if(t.spellCleanseImmuneUntil>s.elapsed)continue;
    if(def.power) {
      t.cursePower=Math.max(t.cursePowerUntil>s.elapsed?t.cursePower||0:0,def.power*strength);
      t.cursePowerUntil=Math.max(t.cursePowerUntil||0,s.elapsed+def.duration);
    }
    if(def.rate) {
      t.curseRate=Math.max(t.curseRateUntil>s.elapsed?t.curseRate||0:0,def.rate*strength);
      t.curseRateUntil=Math.max(t.curseRateUntil||0,s.elapsed+def.duration);
    }
  }
}
function executeMutation(s,u,id,pos) {
  const d=MUTATIONS[id],strength=blood(s)?HARDCORE_VARIANTS.bloodMutationStrength:1;
  if(id==="vampire"){const hp=u.hp;u.hp=Math.min(u.max,u.hp+u.max*d.heal*strength);recordCombatHeal(s,u,u.hp-hp,u.originOwner??u.i);}
  else if(id==="shell")u.curseArcaneUntil=s.elapsed+d.duration;
  else if(id==="barrier"){
    // One replenishing barrier per mutation, not another layer per trigger.
    u.curseBarrier=Math.round(u.max*d.shield*strength);u.curseBarrierUntil=s.elapsed+d.duration;
  }else if(id==="adaptation"){
    u.curseAdaptUntil=s.elapsed+d.duration;u.curseAdaptMagic=(u.curseAdaptShare??.5)>=.5;
  }else if(id==="summon"){
    const g=u.originGate??s.gates[u.i],existing=s.units.filter(v=>v.hp>0&&v.curseSummoner===u.id).length;
    const p=profile(s,s.w,2);
    for(let j=0;j<Math.min(d.count,d.max-existing);j++) {
      const travel=Math.max(0,u.d-(j+1)*.6),baseMax=Math.max(1,Math.round(p.baseMax*.65));
      const max=Math.max(1,Math.round(baseMax*(s.weather?.health??1)));
      s.units.push({i:u.i,originOwner:u.originOwner??u.i,originGate:g,k:2,id:++s.uid,
        d:travel,pos:point(g,travel,s.map)??layouts[s.map].paths[g][0],baseMax,max,hp:max,
        speed:p.speed,armor:p.armor,res:p.res,slow:0,dot:0,summon:true,curseSummoner:u.id,curseDecorated:true});
    }
  }else if(id==="pulse"){
    for(const t of nearTowers(s,pos,d.radius,Infinity).filter(t=>!(t.spellCleanseImmuneUntil>s.elapsed)&&!(t.curseDisableLockUntil>s.elapsed)&&!(t.disabledUntil>s.elapsed)).slice(0,d.count)){
      t.disabledUntil=s.elapsed+d.duration*strength*curseEconomyModifiers(s,t).disableDuration*towerDisableTalent(s,t.i);t.curseDisableLockUntil=t.disabledUntil+HARDCORE_VARIANTS.towerDisableLock;
      // Do not leave projectiles from disabled towers in flight.
      s.shots=s.shots.filter(p=>p.tid!==t.uid);
      for(const v of s.units)if(v.dotTid===t.uid)v.dot=0;
    }
  }else if(id==="suppression"||id==="drain")weaken(s,d,nearTowers(s,pos,d.radius,d.count));
}
function triggerPeriodic(s,u,id,d) {
  const next=u.curseNext??={};
  if(!d.period)return;
  if(!Number.isFinite(next[id]))next[id]=s.elapsed+d.period;
  // If a mutation has been blocked or was waiting for the next story phase,
  // give it a fresh telegraph window rather than casting immediately on unseal.
  if(s.elapsed+eps>=next[id]&&!u.curseWarning?.[id]){
    next[id]=s.elapsed+HARDCORE_VARIANTS.bossWarning;
  }
  if(s.elapsed+eps>=next[id]-HARDCORE_VARIANTS.bossWarning&&s.elapsed+eps<next[id]){
    const warnings=u.curseWarning??={};
    if(!warnings[id]) {
      warnings[id]=[...u.pos];
      alert(s,"warning",id,d,{pos:warnings[id],radius:d.radius??0,uid:u.id,
        until:next[id]});
    }
  }
  if(s.elapsed+eps>=next[id]){
    const pos=u.curseWarning?.[id]??u.pos;
    delete u.curseWarning?.[id];
    next[id]=s.elapsed+d.period;
    executeMutation(s,u,id,pos);
    alert(s,"mutation-cast",id,d,{pos,radius:d.radius??0,uid:u.id,until:s.elapsed+2});
  }
}
export function hardcoreEnemyTick(s,dt) {
  if(!isCurseMode(s))return;
  if(s.curse.alerts)s.curse.alerts=s.curse.alerts.filter(e=>e.until>s.elapsed);
  if(s.phase!=="fight")return;
  const curse=activeCurse(s);
  for(const u of s.units.slice()){
    if(u.hp<=0)continue;
    // This includes existing boss-engine summons; the marker prevents double application.
    if(!u.curseDecorated)decorateEnemy(s,u);
    let heal=curse?.heal??0;
    const e=ELITES[u.elite];
    if(!sealed(s,u)) {
      if(e?.heal)heal+=e.heal;
      if(e?.period&&s.elapsed+eps>=(u.curseNext?.[u.elite]??Infinity)){
        u.curseNext[u.elite]=s.elapsed+e.period;
        if(u.elite==="desecrator") {
          weaken(s,e,nearTowers(s,u.pos,e.radius));
          alert(s,"elite-cast",u.elite,e,{pos:u.pos,radius:e.radius,uid:u.id,until:s.elapsed+1.5});
        }
        if(u.elite==="commander")
          for(const v of s.units.filter(v=>v!==u&&v.hp>0&&!v.elite&&!boss(v)&&distance(v.pos,u.pos)<=e.radius).slice(0,6))
            v.curseCommandUntil=Math.max(v.curseCommandUntil??0,s.elapsed+e.duration);
      }
      for(const id of u.mutations??[]) {
        // Final boss phases keep the classic mechanics and unlock an additional
        // mutation per stage, rather than changing the story-critical original casts.
        if(u.boss===6&&((id==="pulse"&&u.bossPhase<2)||(id==="barrier"&&u.bossPhase>=3)))continue;
        triggerPeriodic(s,u,id,MUTATIONS[id]);
      }
    }else if(u.curseWarning){
      // Pечать Бездны clears imminent mutation casts, but cannot cancel core boss phases.
      for(const id of Object.keys(u.curseWarning))if(u.curseNext?.[id]<=s.elapsed)
        u.curseNext[id]=s.elapsed+(MUTATIONS[id]?.period??8);
      u.curseWarning={};
    }
    if(heal){const hp=u.hp;u.hp=Math.min(u.max,u.hp+u.max*heal*dt);recordCombatHeal(s,u,u.hp-hp,u.originOwner??u.i,{aggregate:true});}
    if(u.curseBarrierUntil<=s.elapsed)u.curseBarrier=0;
  }
}
export function hardcoreOnDeath(s,u) {
  if(!isCurseMode(s)||u.curseDeathHandled)return;
  u.curseDeathHandled=true;
  if(u.elite==="volatile"&&!sealed(s,u)){
    const defs=ELITES.volatile;
    weaken(s,defs,nearTowers(s,u.pos,defs.radius));
    alert(s,"elite-cast",u.elite,defs,{pos:u.pos,radius:defs.radius,until:s.elapsed+2});
  }
}
