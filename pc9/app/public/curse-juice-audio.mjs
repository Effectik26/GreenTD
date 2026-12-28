// Local presentation controller for the host's compact combat journal.
// Only audio state lives here: it never changes a command, cooldown or reward.
import { cueCurse,setCurseMusic,setCurseSustain,resetCurseAudio,perspective } from "./sound.mjs";
import { juiceSettings } from "./combat-juice-settings.mjs";
import { layouts } from "./data.mjs";
const ACTIVE_MODES=new Set(["prep","fight","won","lost"]);
const TYPES=new Set(["physical","magic","fire","ice","electric","poison","abyss"]);
const validPos=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const finite=n=>Number.isFinite(n)?n:0;
export const JUICE_AUDIO_LIMITS=Object.freeze({
  hitTTL:.58,killTTL:.85,priorityGapMs:95,sustainUpdateMs:100,musicDwell:2.0,
  intensityMinHold:5,heartbeatStart:.22,heartbeatEnd:.32,maxPending:3,
});
const defaultMixer={cue:cueCurse,music:setCurseMusic,sustain:setCurseSustain,reset:resetCurseAudio,perspective};
// Uses actual events. Cues use the host's final-hit element, not unit skin or
// the most recent local spell. Strong enemy deaths can never become hits.
export function combatCueFor(event,seat,prefs=juiceSettings(),persp=perspective) {
  if(!event||!Number.isFinite(event.at)||!Number.isSafeInteger(event.id)||typeof event.kind!=="string")return null;
  const ally=Number.isInteger(event.owner)&&event.owner!==seat;
  const boss=event.kind==="kill"&&(Number.isInteger(event.boss)||event.unitKind===9);
  const elite=event.kind==="kill"&&!!event.elite;
  if(ally&&!prefs.allies&&!boss)return null;
  const type=TYPES.has(event.damageType)?event.damageType:"physical",
    [distance]=persp(validPos(event.pos)?event.pos:undefined,ally);
  if(distance<.06&&!boss)return null;
  let key,priority,group="hit",urgent=false;
  if(event.kind==="kill"){
    group="death";
    if(boss){key="boss-death"+(Number.isInteger(event.boss)&&event.boss>=0&&event.boss<=7?event.boss:6);priority=100;urgent=true;group="boss";}
    else if(elite){key="death-elite";priority=82;}
    else{key="death-"+type;priority=45;}
  }else if(event.kind==="hit"){
    key=event.critical?"strike-critical":"strike-"+type;priority=event.critical?72:event.spell?58:30;
  }else if(event.kind==="heal"){key="strike-heal";priority=event.target===-1?62:22;}
  else if(event.kind==="shield"){key="strike-shield";priority=39;}
  else if(event.kind==="immune"){key="strike-immune";priority=19;}
  else return null;
  const weight=priority+Math.min(6,Math.log1p(Math.max(0,finite(event.amount))))+distance*6-(ally&&!boss?5:0);
  const strength=Math.max(.57,Math.min(1.25,.70+Math.log1p(Math.max(0,finite(event.amount)))/22));
  return {event,group,key,weight,options:{pos:boss?undefined:event.pos,ally,urgent,strength:boss?(ally?.88:1.2):strength},};
}
// Actual long effects: one nearest candidate per status family; zone owners
// remain authoritative and ally status selection is spatial, not a player claim.
export function sustainRows(s,seat,persp=perspective,prefs=juiceSettings()) {
  if(s?.mode!=="curse"||s.paused||s.sync||!["prep","fight"].includes(s.phase))return [];
  const h=s.curse?.spells;
  if(!h)return [];
  const now=s.elapsed;
  const grouped=new Map();
  const add=(spell,pos,ally=false)=>{
    if(!validPos(pos)||(!prefs.allies&&ally))return;
    const [d]=persp(pos,ally);
    if(d<.06)return;
    if((grouped.get(spell)?.audible??-1)<d)grouped.set(spell,{spell,pos,ally,audible:d});
  };
  for(const z of h.zones??[])if(z.until>now)add(z.kind,z.pos,z.owner!==seat);
  if(h.throneUntil>now)add("ward",layouts[s.map]?.core);
  for(const u of s.units??[]){
    if(u.hidden||u.hp<=0)continue;
    const ally=(u.originOwner??u.i)!==seat;
    if(u.spellFrozenUntil>now)add("freeze",u.pos,ally);
    if(u.spellDeathUntil>now||u.spellSealUntil>now)add("death",u.pos,ally);
    if(u.spellRiftUntil>now)add("rift",u.pos,ally);
  }
  for(const t of Object.values(s.built??{})){
    if(t.spellHasteUntil>now||t.spellFuryUntil>now||t.spellPowerUntil>now)add("overload",t.pos,t.i!==seat);
    if(t.spellCleanseImmuneUntil>now)add("ward",t.pos,t.i!==seat);
  }
  return [...grouped.values()];
}
export function createCombatJuiceAudio(mixer=defaultMixer,clock=()=>performance.now(),settings=juiceSettings) {
  let baseline=false,lastId=0,lastElapsed=-Infinity,lastWave=0,lastScan=-Infinity,
    firstMusic=true,mode="",intense=false,tensionSince=null,modeAt=-Infinity,critical=false,
    pending=[],lastCue=-Infinity,lastSustain=-Infinity;
  let active=false;
  const reset=()=>{
    if(active)mixer.reset();
    baseline=false;lastId=0;lastElapsed=-Infinity;lastWave=0;lastScan=-Infinity;
    firstMusic=true;mode="";intense=false;tensionSince=null;modeAt=-Infinity;critical=false;
    pending=[];lastCue=-Infinity;lastSustain=-Infinity;active=false;
  };
  function update(s,seat=0) {
    if(s?.mode!=="curse"||!s.curse||!ACTIVE_MODES.has(s.phase)){reset();return;}
    const now=Number.isFinite(s.elapsed)?s.elapsed:0,t=clock(),prefs=settings(),wave=finite(s.w);
    if(active&&(now<lastElapsed-.25 || wave<lastWave || (wave===0&&lastWave>0))){reset();}
    active=true;
    const rows=Array.isArray(s.curse.combatEvents)?s.curse.combatEvents:[];
    const eventsChanged=now!==lastScan||!baseline||rows.length>0&&rows[rows.length-1].id>lastId;
    if(!baseline){
      // Reconnect/new scene snapshot may contain a five-second journal. Never
      // replay it, but restore ongoing loops and current music immediately.
      for(const e of rows)if(Number.isSafeInteger(e.id))lastId=Math.max(lastId,e.id);
      baseline=true;
    }else if(eventsChanged){
      const oldId=lastId;
      const fresh=new Map();
      for(const e of rows){
        if(!Number.isSafeInteger(e.id)||e.id<=oldId)continue;
        lastId=Math.max(lastId,e.id);
        // The host also sends typed projectile contacts and creature deaths in
        // s.effects. Give those, and spell impacts, exactly one owner.
        if(Array.isArray(s.effects)&&(e.kind==="kill" || (e.kind==="hit"&&(e.tower!=null||e.spell))))continue;
        const age=now-e.at;
        if(s.paused||s.sync||age<-.10||age>(e.kind==="kill"?JUICE_AUDIO_LIMITS.killTTL:JUICE_AUDIO_LIMITS.hitTTL))continue;
        const candidate=combatCueFor(e,seat,prefs,mixer.perspective);
        if(candidate&&(!fresh.has(candidate.group)||fresh.get(candidate.group).weight<candidate.weight))
          fresh.set(candidate.group,candidate);
      }
      // At most one fresh candidate per group; coalesced/dense frames do not
      // start a sound for every particle or every increment of periodic DPS.
      for(const row of fresh.values()){
        const existing=pending.find(x=>x.group===row.group);
        if(!existing||row.weight>existing.weight){pending=pending.filter(x=>x.group!==row.group);pending.push(row);}
      }
      pending=pending.filter(row=>now-row.event.at<=(row.group==="hit"?JUICE_AUDIO_LIMITS.hitTTL:JUICE_AUDIO_LIMITS.killTTL)).sort((a,b)=>b.weight-a.weight).slice(0,JUICE_AUDIO_LIMITS.maxPending);
    }
    lastScan=now;
    if(s.phase==="lost"){
      pending=[];
      if(mode!=="defeat"||firstMusic){mode="defeat";firstMusic=false;mixer.sustain([]);mixer.music("defeat");}
      lastElapsed=now;lastWave=wave;return;
    }
    if(s.paused||s.sync){
      pending=[];mixer.sustain([]);mixer.music("paused");firstMusic=true;
    }else{
      // Choose a single strongest audible event every 95ms at most. A critical
      // finishing blow and its death can both play, never the entire volley.
      if(t-lastCue>=JUICE_AUDIO_LIMITS.priorityGapMs){
        const next=pending.shift();
        if(next && now-next.event.at<=(next.group==="hit"?JUICE_AUDIO_LIMITS.hitTTL:JUICE_AUDIO_LIMITS.killTTL)){
          mixer.cue(next.key,next.options);lastCue=t;
        }
      }
      // Calm/normal/boss/final/terminal states switch on real game events.
      // Density alone has hysteresis + a dwell + hold, not a noisy threshold.
      let wanted;
      if(s.phase==="won")wanted="victory";
      else if(s.phase==="lost")wanted="defeat";
      else if(s.phase==="prep")wanted="prep";
      else if(wave===40)wanted="final";
      else if(s.units?.some(u=>u.k===9&&u.hp>0))wanted="boss";
      else{
        const count=(s.units??[]).length,n=Math.max(1,finite(s.n)),
          threshold=Math.max(18,n*15);
        const target=intense?count>threshold*.65:count>=threshold;
        if(target===intense)tensionSince=null;
        else if(tensionSince===null)tensionSince=now;
        else if(now-tensionSince>=JUICE_AUDIO_LIMITS.musicDwell && (now-modeAt>=JUICE_AUDIO_LIMITS.intensityMinHold||firstMusic)){
          intense=target;tensionSince=null;
        }
        wanted=intense?"tension":"battle";
      }
      if(s.phase!=="fight"||wanted==="boss"||wanted==="final"){intense=false;tensionSince=null;}
      if(firstMusic||wanted!==mode){mode=wanted;modeAt=now;firstMusic=false;}
      const hp=s.maxHp>0?s.hp/s.maxHp:1;
      if(critical?hp>=JUICE_AUDIO_LIMITS.heartbeatEnd:hp<=JUICE_AUDIO_LIMITS.heartbeatStart)critical=!critical;
      mixer.music(mode,{critical:critical&&s.phase==="fight"});
      if(t-lastSustain>=JUICE_AUDIO_LIMITS.sustainUpdateMs || s.phase==="won"||s.phase==="lost"){
        mixer.sustain(sustainRows(s,seat,mixer.perspective,prefs));lastSustain=t;
      }
    }
    lastElapsed=now;lastWave=wave;
  }
  return {update,reset};
}
const controller=createCombatJuiceAudio();
export const updateCombatJuiceAudio=(s,seat)=>controller.update(s,seat);
export const resetCombatJuiceAudio=()=>controller.reset();
