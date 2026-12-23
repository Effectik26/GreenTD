// Real Chromium DOM smoke with authoritative game command handler. No WebGL
// dependency: this verifies the local UI/compositor, not renderer performance.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { game, command, tick } from "./game.mjs";
import { layouts, point, distance } from "./public/data.mjs";
import { encode, decode } from "./public/protocol.mjs";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
const root=fileURLToPath(new URL("./public/",import.meta.url));
const html='<html><head><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/regalia.css"><link rel="stylesheet" href="/hardcore.css"></head><body class="game"><canvas style="position:fixed;inset:0;width:100%;height:100%"></canvas><section id="ui"></section><div class="siegeLayer"><div class="battle-notices"></div></div></body></html>';
const mime={".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".woff2":"font/woff2",".ogg":"audio/ogg"};
const srv=createServer(async(req,res)=>{try{const path=new URL(req.url,"http://local").pathname;if(path==="/")return res.writeHead(200,{"Content-Type":"text/html"}).end(html);let p=join(root,path);await stat(p);res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
let br;const errors=[],actions=[];
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--mute-audio"]});
 const page=await br.newPage({viewport:{width:1920,height:1080}});
 page.on("pageerror",e=>errors.push(e.message));
 const s=game(1,{mode:"curse",map:"solo",difficulty:"normal"});s.sync=false;
 // Isolated deterministic build for a real host cast; gameplay rules unchanged.
 s.curse.spells.draft=null;s.curse.spells.players[0].normal=[{id:"meteor",level:1,upgrades:[],readyAt:0}];
 const copy=x=>JSON.parse(JSON.stringify(x));
 const frame={mode:"curse",matchId:"c-juice-test",players:[{name:"Tester"}]};
 const road=layouts.solo.paths[0][0];
 const sync=()=>page.evaluate(([ss,f])=>window.testUI.update(ss,f,0,true),[copy(s),frame]);
 await page.goto("http://127.0.0.1:"+srv.address().port);
 await page.exposeFunction("hostSend",async(op,m)=>{actions.push([op,m]); if(op==="mode")return;const ok=command(s,0,{op,...m});assert(ok,"Host refused "+op);await sync();});
 await page.evaluate(async([s,f,road])=>{
  localStorage.valeSound="off";window.ground=[999,999];window.toast=[];
  const {createHardcoreUI}=await import("/hardcore-ui.mjs");
  window.testUI=createHardcoreUI({send:(op,data)=>window.hostSend(op,data),note:t=>toast.push(t),groundAt:()=>ground,projectGround:([x,z])=>[900+x*7,540+z*7],enemyAt:()=>null});
  document.querySelector("#ui").innerHTML=window.testUI.settingsHTML();
  window.testUI.update(s,f,0,true);
 },[copy(s),frame,road]);
 const slot=page.locator("[data-curse-slot='0']");
 await slot.click();
 await page.locator("#curse-target:not([hidden])").waitFor();
 await page.locator("canvas").dispatchEvent("pointermove",{clientX:900,clientY:420});
 assert.equal(await page.locator("#curse-target").getAttribute("data-invalid"),"");
 await page.locator("canvas").dispatchEvent("pointerup",{button:0,clientX:900,clientY:420});
 assert.equal(actions.length,0);
 await page.evaluate(road=>window.ground=road,road);
 await page.locator("canvas").dispatchEvent("pointermove",{clientX:900,clientY:420});
 assert.equal(await page.locator("#curse-target").getAttribute("data-invalid"),null);
 assert((await page.locator(".curse-target-outer").getAttribute("points")).length>100);
 await page.locator("canvas").dispatchEvent("pointerup",{button:0,clientX:900,clientY:420});
 await page.waitForFunction(()=>document.querySelector("[data-curse-slot='0']").classList.contains("burst-cast"));
 assert.equal(actions.at(-1)[0],"curseCast");assert(s.curse.spells.players[0].normal[0].readyAt>0);
 assert.equal(await page.locator("#curse-target").getAttribute("hidden"),"");
 const before=parseFloat(await slot.evaluate(el=>el.style.getPropertyValue("--cool")));
 await page.waitForTimeout(350);
 const after=parseFloat(await slot.evaluate(el=>el.style.getPropertyValue("--cool")));
 assert(after<before,"cooldown should smooth between snapshots");
 s.paused=true;await sync();const frozen=await slot.evaluate(el=>el.style.getPropertyValue("--cool"));
 await page.waitForTimeout(200);assert.equal(await slot.evaluate(el=>el.style.getPropertyValue("--cool")),frozen);
 s.paused=false;s.elapsed=s.curse.spells.players[0].normal[0].readyAt+.01;await sync();
 assert(await slot.evaluate(el=>el.classList.contains("burst-ready")));
 // Cancellation removes all markers and sends no command.
 await slot.click();await page.locator("canvas").dispatchEvent("pointermove",{clientX:900,clientY:420});
 await page.locator("canvas").dispatchEvent("pointerdown",{button:2,clientX:900,clientY:420});
 assert(await page.locator("#curse-target").isHidden());assert.equal(actions.length,1);
 // Settings: all four levels, all damage filters and separate toggles are present.
 await page.locator(".curse-juice-settings").evaluate(el=>el.open=true);
 assert.equal(await page.locator("[data-juice-setting]").count(),11);
 await page.locator("[data-juice-setting=quality]").selectOption("3");
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.valeCombatJuice).quality),3);
 await page.locator("[data-juice-setting=quality]").selectOption("2");
 await page.locator("[data-juice-setting=noticeVolume]").evaluate(el=>{el.value="45";el.dispatchEvent(new Event("input",{bubbles:true}));});
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.valeCombatJuice).noticeVolume),.45);
 await page.evaluate(async()=>{
  const m=await import("/combat-juice-ui.mjs");
  const {setJuiceSetting}=await import("/combat-juice-settings.mjs");
  const tracker=m.createStreakTracker(),thresholds=[];
  for(let j=1;j<=50;j++){const q=tracker.push({kind:"kill",owner:0,at:j*.01});if(q)thresholds.push(q.count);}
  if(JSON.stringify(thresholds)!==JSON.stringify([2,3,5,10,20,35,50]))throw Error("streak thresholds");
  if(tracker.push({kind:"kill",owner:0,at:5})!==null||tracker.push({kind:"kill",owner:0,at:5.1})?.count!==2)throw Error("streak gap");
  if(tracker.push({kind:"kill",owner:1,at:5.2})!==null||tracker.push({kind:"kill",owner:1,at:5.3})?.count!==2)throw Error("streak ownership");
  window.juice=m;window.pref=setJuiceSetting;window.renderCom=(s,t,seat=0)=>m.renderCombatJuice(s,t,seat,([x,z])=>[900+x*7,540+z*7],[{name:"Tester"},{name:"Ally"}]);
  window.cState={mode:"curse",phase:"fight",elapsed:0,paused:false,curse:{combatEvents:[],spells:{fx:[]}}};
  window.event=(id,kind,amount,damageType="physical",extra={})=>({id,at:.1,kind,owner:0,target:1,pos:[0,0],amount,damageType,unitKind:0,...extra});
  renderCom(cState,0);
  cState.elapsed=.1;cState.curse.combatEvents=[event(1,"hit",12),event(2,"hit",8),event(3,"hit",30,"fire",{critical:true}),event(4,"heal",3),event(5,"shield",7),event(6,"immune",0),event(7,"hit",9,"ice",{spell:"freeze"})];
  renderCom(cState,.1);renderCom(cState,.2);
 });
 const nums=page.locator(".curse-juice-number:not([hidden])");
 assert.equal(await nums.count(),6);assert.equal(await page.locator('.curse-juice-number[data-type=physical]:not([hidden])').textContent(),"20");
 const crit=page.locator(".curse-juice-number[data-type=critical]:not([hidden])");
 assert.equal(await crit.textContent(),"КРИТ! 30");
 assert.equal(await page.locator(".curse-juice-number:not([hidden])").filter({hasText:"КРИТ!"}).count(),1);
 assert.equal(await page.locator(".curse-juice-number[data-type=shield]:not([hidden])").textContent(),"БЛОК 7");
 const transform=await crit.evaluate(el=>el.style.transform);
 await page.evaluate(()=>renderCom(cState,.32));
 assert.notEqual(await crit.evaluate(el=>el.style.transform),transform);
 await page.evaluate(()=>{cState.paused=true;renderCom(cState,.5);});
 const frozenTransform=await crit.evaluate(el=>el.style.transform);await page.evaluate(()=>renderCom(cState,.9));assert.equal(await crit.evaluate(el=>el.style.transform),frozenTransform);
 await page.evaluate(()=>{cState.paused=false;pref("damage","critical");renderCom(cState,1);});
 assert.equal(await nums.count(),1);await page.evaluate(()=>{pref("damage","off");renderCom(cState,1.1);});assert.equal(await nums.count(),0);
 await page.evaluate(()=>{
  pref("damage","all");cState.elapsed=.5;cState.curse.combatEvents=Array.from({length:50},(_,i)=>event(8+i,"kill",1,"physical",{at:.5,target:2+i}));
  renderCom(cState,1.2);
 });
 assert.equal(await page.locator(".curse-juice-copy strong").textContent(),"GODLIKE");
 await page.evaluate(()=>{cState.elapsed=.6;cState.curse.spells.fx=[{id:1,at:.6,until:3,kind:"ultimate",spell:"armageddon",owner:1}];renderCom(cState,1.3);});
 assert.equal(await page.locator(".curse-juice-copy small").textContent(),"Ally");assert.equal(await page.locator(".curse-juice-copy strong").textContent(),"Армагеддон");
 // No replay when repeated snapshot or reconnect; fixed pool is never expanded.
 await page.evaluate(()=>{cState.sync=true;renderCom(cState,1.4);cState.sync=false;renderCom(cState,1.5);});
 assert.equal(await page.locator(".curse-juice-card").count(),0);
 await page.evaluate(()=>{juice.resetCombatJuice();renderCom(cState,1.6);});
 assert.equal(await page.locator(".curse-juice-card").count(),0);
 assert.equal(await page.locator(".curse-juice-number").count(),64);
 // Exercise the real host's tower roll, projectile collision and protocol
 // round-trip, then render the resulting event on the client. The legacy
 // crit animation must remain Classic-only, including when both events exist.
 function criticalTowerFixture(mode){
  const match=game(1,{map:"solo",mode,talents:[9]});
  if(match.curse)match.curse.spells.draft=null;
  match.sync=false;match.phase="fight";match.w=1;match.left=0;match.timer=100;match.elapsed=10;
  match.gold[0]=20000;match.random=()=>0;
  assert(command(match,0,{op:"build",id:0,k:0}));
  const tower=match.built[0],gate=match.gates[0],len=layouts[match.map].lengths[gate];
  let best={d:0,dist:Infinity};
  for(let d=0;d<len;d+=.08){const pos=point(gate,d,match.map),dist=distance(tower.pos,pos);if(dist<best.dist)best={d,dist};}
  assert(best.dist<tower.range);
  const u={id:++match.uid,i:0,k:0,originOwner:0,originGate:gate,d:best.d,pos:point(gate,best.d,match.map),speed:0,armor:0,res:0,stun:0,slow:0,dot:0,max:100,baseMax:100,hp:1,curseDecorated:true};
  match.units.push(u);
  const before=decode(JSON.parse(encode({s:match}))).s;
  for(let i=0;i<120&&match.units.some(v=>v.id===u.id);i++)tick(match,.05);
  assert(!match.units.some(v=>v.id===u.id));
  return {before,after:decode(JSON.parse(encode({s:match}))).s};
 }
 const authoritative=criticalTowerFixture("curse"),classic=criticalTowerFixture("classic");
 assert(authoritative.after.curse.combatEvents.some(e=>e.kind==="hit"&&e.critical&&e.tower!==null&&e.amount===1));
 assert(authoritative.after.effects.some(e=>e.k===13)&&classic.after.effects.some(e=>e.k===13));
 await page.evaluate(async({before,after})=>{
  window.legacy=await import("/overlays.mjs");
  localStorage.valeCrit="all";
  juice.resetCombatJuice();pref("damage","all");
  renderCom(before,2);renderCom(after,2.1);renderCom(after,2.22);
  legacy.feed({s:after,matchId:"curse-crit-real",players:[{name:"Tester"}]},0,()=>{});
  legacy.renderOverlays(after,([x,z])=>[900+x*7,540+z*7],-1);
 },authoritative);
 assert.equal(await crit.textContent(),"КРИТ! 1");
 assert.equal(await page.locator(".critHit:not([hidden])").count(),0);
 await page.evaluate(({after})=>{renderCom(after,2.33);},authoritative);
 assert.equal(await crit.count(),1);
 await page.evaluate(({after})=>{
  juice.resetCombatJuice();
  legacy.feed({s:after,matchId:"classic-crit-real",players:[{name:"Tester"}]},0,()=>{});
  legacy.renderOverlays(after,([x,z])=>[900+x*7,540+z*7],-1);
 },classic);
 assert.equal(await page.locator(".critHit:not([hidden]) span").textContent(),"КРИТ! 1");
 assert.equal(await crit.count(),0);
 assert.deepEqual(errors,[]);
 console.log("Combat Juice UI · real host cast, valid/invalid targeting, cancellation, interpolated/paused cooldown, readiness, settings, exact aggregated damage, all streak thresholds, named ally ultimate, deduplicated reconnect and real host critical hit label in both modes passed.");
}finally{await br?.close();srv.close();}
