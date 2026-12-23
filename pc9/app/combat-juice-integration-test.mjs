/** Synthetic late-wave load, real authoritative game API, no renderer/GPU.
 * An optional source archive of the pinned TEST04 commit performs differential QA.
 * Never change live state outside the deliberate fixture setup.
 */
import assert from "node:assert/strict";
import {game,command,tick} from "./game.mjs";
import {profile} from "./public/waves.mjs";
import {layouts,capacity,point,isOpen,landPrice} from "./public/data.mjs";
import {encode,decode} from "./public/protocol.mjs";
import {decorateEnemy,prepareMutations} from "./public/hardcore-enemies.mjs";
import {initBoss} from "./boss-engine.mjs";
import {SPELLS} from "./public/curse-spell-defs.mjs";
import {COMBAT_EVENT_LIMITS} from "./public/combat-events.mjs";
import {mkdtempSync,rmSync,existsSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {deflateRawSync} from "node:zlib";
import {tmpdir} from "node:os";
import {dirname,join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

const BASE="7b81494b6c017004a869d56dbe334caced93a2fe";
const here=dirname(fileURLToPath(import.meta.url)),root=join(here,"../..");
const current={game,command,tick,profile,layouts,capacity,point,isOpen,landPrice,encode,decode,decorateEnemy,prepareMutations,initBoss,SPELLS};
const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32);
let archived=null,baseline=null;
async function loadBaseline() {
  let dir=process.env.CURSE_TEST04_APP;
  if(!dir) {
    // CI may use a shallow checkout. The ordinary integration suite still runs;
    // pass CURSE_TEST04_APP to opt in to a separately extracted baseline.
    const gitEnv={...process.env,GIT_NO_LAZY_FETCH:"1"};
    try {execFileSync("git",["cat-file","-e",BASE+"^{commit}"],{cwd:root,env:gitEnv,stdio:"ignore"});}
    catch {console.log("TEST04 differential skipped: pinned source is absent in this checkout.");return null;}
    const files=execFileSync("git",["ls-tree","-r","--name-only",BASE,"pc9/app"],{cwd:root,env:gitEnv,encoding:"utf8"}).split("\n").filter(x=>/\.(mjs|json)$/.test(x));
    archived=mkdtempSync(join(tmpdir(),"greentd-test04-baseline-"));
    try{
      const archive=execFileSync("git",["archive",BASE,...files],{cwd:root,env:gitEnv,maxBuffer:128*1024*1024});
      execFileSync("tar",["-xf","-","-C",archived],{input:archive,maxBuffer:128*1024*1024});
    }catch(error){console.log("TEST04 differential skipped: pinned source archive unavailable locally ("+error.message.split("\n")[0]+").");return null;}
    dir=join(archived,"pc9/app");
  }
  assert(existsSync(join(dir,"game.mjs")),"Invalid TEST04 path");
  const get=name=>import(pathToFileURL(join(dir,name)).href);
  const [g,w,d,p,e,b,s]=await Promise.all(["game.mjs","public/waves.mjs","public/data.mjs","public/protocol.mjs","public/hardcore-enemies.mjs","boss-engine.mjs","public/curse-spell-defs.mjs"].map(get));
  return {...g,...w,...d,...p,...e,...b,...s};
}
function fixture(api,n,{spell,ultimate,mixed=false,expanded=false,mode="curse"}={}) {
  // Initial choices and all runtime random draws follow identical independent seeds.
  const save=Math.random;Math.random=seed(9918+n);
  let s;try{s=api.game(n,{map:"south-study",mode});}finally{Math.random=save;}
  s.ordinary=s.weather={key:0,damage:1.04,speed:1,gold:1,health:1};
  s.random=seed(781+n);s.merchantRandom=seed(568);s.curseRandom=seed(251);
  for(let i=0;i<n;i++){
    s.gold[i]=500000;
    for(let j=0;j<(expanded?api.layouts[s.map].pads[s.gates[i]].length:15);j++){
      const id=s.gates[i]*api.capacity+j;
      if(expanded&&!api.isOpen(s,id))assert(api.command(s,i,{op:"unlock",id,method:"gold",cost:api.landPrice(s,i)}));
      if(!api.command(s,i,{op:"build",id,k:j%7}))continue;
      for(let u=0;u<4;u++)api.command(s,i,{op:"up",id,branch:1});
    }
  }
  s.w=39;s.phase="fight";s.elapsed=123.5;s.left=0;s.timer=0;s.units=[];
  s.weather={key:-39,damage:1,speed:.86,gold:1,health:1};
  if(mode==="curse"){
    s.curse.spells.draft=null;
    api.prepareMutations(s,s.w);
  }
  for(let i=0;i<n;i++){
    const gate=s.gates[i],pathLength=api.layouts[s.map].lengths[gate];
    for(let j=0;j<54;j++){
      const k=j===53?9:j%9,boss=k===9?i%5:undefined,d=Math.min(pathLength-8,1.5+j*.36),p=api.profile(s,s.w,k,boss);
      const u={id:++s.uid,i,k,...(boss!==undefined?{boss}:{}),originOwner:i,originGate:gate,d,pos:api.point(gate,d,s.map),max:p.max,baseMax:p.baseMax,hp:p.max,armor:p.armor,res:p.res,speed:p.speed,slow:0,dot:0};
      if(k===9){u.spawnAt=s.elapsed-20;api.initBoss(s,u);}
      if(mode==="curse")api.decorateEnemy(s,u);
      s.units.push(u);
    }
  }
  if(mode==="curse") {
    const normal=(id)=>({id,level:3,upgrades:[api.SPELLS[id].upgrades[0].id,"legend"],readyAt:s.elapsed});
    for(let i=0;i<n;i++){
      const p=s.curse.spells.players[i];
      p.normal=mixed?["hole","ash","overload"].map(normal):spell?[normal(spell)]:[];
      if(ultimate)p.ultimate={id:Array.isArray(ultimate)?ultimate[i%ultimate.length]:ultimate,charge:1};
    }
  }
  return s;
}
function casts(api,s,{spell,ultimate,mixed,mode="curse"}){
  if(mode==="classic")return;
  for(let i=0;i<s.n;i++){
    const p=s.curse.spells.players[i];
    for(let slot=0;slot<p.normal.length;slot++){
      const id=p.normal[slot].id;
      const candidates=s.units.filter(u=>u.i===i&&u.hp>0&&!u.hidden);
      const target=candidates.find(u=>u.d>5)||candidates[0];
      const ownTower=Object.values(s.built).find(t=>t.i===i);
      const pos=id==="overload"||id==="cleanse"?ownTower.pos:target.pos;
      assert(api.command(s,i,{op:"curseCast",slot,pos,target:target.id}),id+" player "+i);
      assert(!api.command(s,i,{op:"curseCast",slot,pos,target:target.id}),"duplicate cast");
    }
    if(ultimate){
      assert(api.command(s,i,{op:"curseCast",slot:3}),"ultimate player "+i+" "+p.ultimate.id);
      assert.equal(p.ultimate.charge,0);
      assert(!api.command(s,i,{op:"curseCast",slot:3}),"duplicate ultimate");
    }
  }
}
const gameplay=s=>{
  const obj=JSON.parse(JSON.stringify(s));
  // Existing compact visual events, authoritative presentation-only journal,
  // and the renderer-only spell effects are deliberately not equal requirements.
  delete obj.effects;delete obj.event;
  if(obj.curse){
    for(const k of Object.keys(obj.curse))if(/^combat(?:Event|Journal|Seq)/.test(k))delete obj.curse[k];
    delete obj.curse.spells.fx;
    for(const z of obj.curse.spells.zones??[])delete z.sourceSpell;
  }
  return obj;
};
const q=(times,percentage)=>times[Math.min(times.length-1,Math.floor(times.length*percentage))];
const stats=a=>{const t=[...a].sort((a,b)=>a-b);return {p50:+q(t,.5).toFixed(3),p95:+q(t,.95).toFixed(3),max:+t.at(-1).toFixed(3)};};
const metrics=[];
const seenKinds=new Set(),seenDamageTypes=new Set(),seenOwners=new Set(),seenSpells=new Set();
let maxJournal=0,totalObserved=0;
function journal(s,previous,ctx) {
  if(s.mode!=="curse"){assert.equal(s.curse,undefined);return previous;}
  const rows=s.curse.combatEvents;
  assert(Array.isArray(rows),"missing authoritative combat journal");
  assert(rows.length<=COMBAT_EVENT_LIMITS.maxEvents,"presentation event cap exceeded: "+rows.length);
  assert(rows.filter(e=>e.kind!=="kill").length<=COMBAT_EVENT_LIMITS.maxTransients,"transient cap exceeded");
  maxJournal=Math.max(maxJournal,rows.length);
  let id=0,max=previous;
  for(const e of rows){
    assert(Number.isSafeInteger(e.id)&&e.id>id,"duplicate or unordered journal IDs");id=e.id;
    assert(e.at<=s.elapsed+1e-6,"future event");
    assert(e.at>=s.elapsed-(e.kind==="kill"?COMBAT_EVENT_LIMITS.ttl:COMBAT_EVENT_LIMITS.transientTTL)-.051,"expired combat event not removed");
    assert(["hit","kill","heal","shield","immune"].includes(e.kind));
    assert(Number.isFinite(e.amount)&&e.amount>=0);
    assert(Number.isInteger(e.owner)&&e.owner>=0&&e.owner<s.n,"incorrect owner");
    assert(e.pos.length===2&&e.pos.every(Number.isFinite),"invalid event position");
    assert(typeof e.critical==="boolean");
    if(e.id<=previous)continue;
    ++totalObserved;seenKinds.add(e.kind);seenDamageTypes.add(e.damageType);seenOwners.add(e.owner);
    if(e.spell)seenSpells.add(e.spell);
    max=Math.max(max,e.id);
    if(e.kind==="kill"){
      assert(!ctx.killed.has(e.target),"unit death emitted twice");
      ctx.killed.add(e.target);
      assert(e.amount>0);
    }
  }
  return max;
}
async function stress(n,opts){
  const s=fixture(current,n,opts),b=baseline&&fixture(baseline,n,opts);
  const counts={units:s.units.length,towers:Object.keys(s.built).length};
  assert.equal(counts.units,54*n);assert(counts.towers>=10*n);
  if(opts.expanded)assert.equal(counts.towers,s.gates.reduce((a,g)=>a+current.layouts[s.map].pads[g].length,0));
  if(s.mode==="curse"){assert.equal(s.curse.combatEvents.length,0);assert.equal(s.curse.combatSeq,0);}
  casts(current,s,opts);if(b)casts(baseline,b,opts);
  if(b)assert.deepEqual(gameplay(s),gameplay(b),"before tick parity");
  const time=[],baselineTime=[],encodeTime=[],zipTime=[],zipSizes=[],baselineZipSizes=[];let bytes=0,bBytes=0,previous=0;
  const ctx={killed:new Set()};
  previous=journal(s,previous,ctx);
  for(let j=0;j<160&&s.phase==="fight";j++){
    const t=performance.now();current.tick(s,.05);time.push(performance.now()-t);
    if(b){
      const bt=performance.now();baseline.tick(b,.05);baselineTime.push(performance.now()-bt);
      assert.deepEqual(gameplay(s),gameplay(b),"gameplay mismatch "+JSON.stringify(opts)+" tick "+j);
    }
    previous=journal(s,previous,ctx);
    assert(s.units.every(u=>u.hp>=0&&u.pos?.every(Number.isFinite)));
    const et=performance.now(),encoded=current.encode({s});encodeTime.push(performance.now()-et);
    bytes=Math.max(bytes,Buffer.byteLength(encoded));assert(bytes<1024*1024);
    // Same actual level-2 DEFLATE framing as transport.mjs; 5-byte packet prefix.
    const zt=performance.now();zipSizes.push(deflateRawSync(encoded,{level:2}).byteLength+5);zipTime.push(performance.now()-zt);
    if(b){const be=baseline.encode({s:b});bBytes=Math.max(bBytes,Buffer.byteLength(be));baselineZipSizes.push(deflateRawSync(be,{level:2}).byteLength+5);}
    if(j%10===0){
      const snap=current.decode(JSON.parse(encoded)).s;
      if(s.mode==="curse"){
        assert.deepEqual(snap.curse.combatEvents,s.curse.combatEvents);
        assert.deepEqual(snap.curse.spells,s.curse.spells);
      }
      assert.deepEqual(snap.gold,s.gold);
      assert.equal(snap.hp,s.hp);
    }
    if(j===40){
      // Pause cannot run or advance existing effects, cooldowns, or simulation.
      assert(current.command(s,0,{op:"pause"}));
      const paused=JSON.stringify(s);
      current.tick(s,1.5);
      assert.equal(JSON.stringify(s),paused);
      assert(current.command(s,0,{op:"pause"}));
      if(b){assert(baseline.command(b,0,{op:"pause"}));baseline.tick(b,1.5);assert(baseline.command(b,0,{op:"pause"}));assert.deepEqual(gameplay(s),gameplay(b));}
    }
  }
  assert(!!time.length);
  if(s.mode==="curse"&&opts.spell!=="freeze")assert(previous>0,"empty journal in combat");
  return {n,spell:opts.spell||null,ultimate:opts.ultimate||null,mixed:!!opts.mixed,expanded:!!opts.expanded,mode:opts.mode||"curse",...counts,ticks:time.length,after:stats(time),before:baselineTime.length?stats(baselineTime):null,encode:stats(encodeTime),deflate:stats(zipTime),afterMaxBytes:bytes,beforeMaxBytes:bBytes||null,afterPacketBytes:stats(zipSizes),beforePacketBytes:baselineZipSizes.length?stats(baselineZipSizes):null,observedKills:ctx.killed.size};
}
try{
  baseline=await loadBaseline();
  // Group size coverage and four-player bursts of every requested spell type.
  for(const n of [1,2,3,4])metrics.push(await stress(n,{mixed:true}));
  for(const spell of ["meteor","hole","chain","freeze"])metrics.push(await stress(4,{spell}));
  metrics.push(await stress(4,{ultimate:"armageddon"}));
  metrics.push(await stress(4,{ultimate:["armageddon","permafrost","loop","fury"]}));
  metrics.push(await stress(4,{mode:"classic"}));
  metrics.push(await stress(4,{mixed:true,expanded:true}));
  assert(seenKinds.has("hit")&&seenKinds.has("kill"));
  assert.equal(seenOwners.size,4);
  assert(seenSpells.has("meteor")&&seenSpells.has("hole")&&seenSpells.has("chain")&&seenSpells.has("armageddon"));
  console.log("COMBAT_JUICE_INTEGRATION_PASS "+JSON.stringify({baseline:baseline?BASE:null,maxJournal,totalObserved,kind:[...seenKinds],damageTypes:[...seenDamageTypes],owners:[...seenOwners],spells:[...seenSpells],metrics}));
}finally{if(archived)rmSync(archived,{force:true,recursive:true});}
