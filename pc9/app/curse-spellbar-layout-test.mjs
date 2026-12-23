// Chromium layout regression: the same real match shell and spell UI components
// used by the game. No WebGL needed; geometry checks cover the HUD as rendered.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, extname } from "node:path";
import { game } from "./game.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "../../node_modules/playwright-core/index.mjs");
const root=fileURLToPath(new URL("./public/",import.meta.url));
const html=(await readFile(join(root,"index.html"),"utf8")).replace('<body class="title">','<body class="game">').replace('<script type="module" src="/boot.mjs"></script>',"");
const mime={".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".woff2":"font/woff2",".ogg":"audio/ogg"};
let old=process.env.BASELINE_HARDCORE_CSS?await readFile(process.env.BASELINE_HARDCORE_CSS,"utf8"):null;
const srv=createServer(async(req,res)=>{
 try{const u=new URL(req.url,"http://local");
  if(u.pathname==="/")return res.writeHead(200,{"Content-Type":"text/html"}).end(u.searchParams.has("old")?html.replace('href="/hardcore.css"','href="/hardcore.css?old"'):html);
  if(u.pathname==="/hardcore.css"&&u.searchParams.has("old")&&old)return res.writeHead(200,{"Content-Type":"text/css"}).end(old);
  const p=join(root,u.pathname);res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");res.end(await readFile(p));
 }catch{res.writeHead(404).end();}
});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
const url="http://127.0.0.1:"+srv.address().port;
let br;const results=[];
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--mute-audio"]});
 const s=game(1,{mode:"curse",map:"solo",difficulty:"normal"});s.sync=false;s.curse.spells.draft=null;
 s.curse.spells.players[0].normal=[{id:"meteor",level:1,upgrades:[],readyAt:0},{id:"freeze",level:1,upgrades:[],readyAt:0},{id:"overload",level:1,upgrades:[],readyAt:0}];
 const frame={mode:"curse",matchId:"curse-spellbar-layout",players:[{name:"Tester"}]};
 const setup=async(page,base)=>{
  await page.goto(url+(base?"?old":""));
  await page.evaluate(async([s,frame])=>{
   localStorage.valeSound="off";
   const {shell,fit,updateCompact}=await import("/lunar-shell.mjs");
   const {createHardcoreUI}=await import("/hardcore-ui.mjs");
   fit();window.addEventListener("resize",fit);
   document.querySelector("#ui").innerHTML=shell(s,0,1,false)+
    '<section class="radar"><div class="matchRank"></div><div id="map"></div><div class="row"><button data-a="home">P1 · Мой сектор</button><button data-a="all">Обзор</button></div></section>';
   updateCompact(document.querySelector("#ui"),{xp:0,name:"Tester"});
   const notices=document.createElement("div");notices.className="siegeLayer";notices.innerHTML='<div class="battle-notices"><div class="battle-notice">Боевой анонс</div></div>';document.body.append(notices);
   const ui=createHardcoreUI({send:()=>{},note:()=>{},groundAt:()=>[0,0],projectGround:()=>[100,100],enemyAt:()=>null});
   window.spellBarUI=ui;ui.update(s,frame,0,true);
   await document.fonts.ready;
  },[s,frame]);
  await page.locator("#curse-spellbar:not([hidden])").waitFor();
  await page.waitForTimeout(60);
 };
 const measure=async page=>page.evaluate(()=>{
  const box=sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {left:r.left,top:r.top,bottom:r.bottom,right:r.right,height:r.height,width:r.width};};
  const bar=box("#curse-spellbar"),dock=box(".moonHUD .dock"),radar=box(".radar"),mini=box(".moonHUD .mini"),mapname=box(".moonHUD .mapname"),notice=box(".battle-notices");
  const clickOk=[...document.querySelectorAll("#curse-spellbar .curse-slot")].every(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));});
  return {bar,dock,radar,mini,mapname,notice,clickOk};
 });
 const overlap=(a,b)=>a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5;
 for(const [width,height] of [[1920,1080],[1480,864],[1366,768],[1280,720],[1024,768],[2560,1440],[650,720]]){
  const page=await br.newPage({viewport:{width,height}});const errors=[];page.on("pageerror",e=>errors.push(e.message));
  let before=null;if(old){await setup(page,true);before=await measure(page);}
  await setup(page,false);const after=await measure(page);
  const {bar,dock,radar,mini,mapname,notice,clickOk}=after;
  assert(bar.left>=0&&bar.right<=width&&bar.top>=0&&bar.bottom<=height,"spell bar on screen");
  assert(dock.bottom<=height-2&&dock.top-bar.bottom>=5,"command dock separated and on screen");
  for(const panel of [radar,mini,mapname,notice])assert(!overlap(bar,panel),`spell bar overlap at ${width}x${height}: ${JSON.stringify(panel)}`);
  assert(clickOk,"all four spell buttons hit-test correctly");
  await page.locator("[data-curse-slot='0']").click();
  await page.locator("#curse-target:not([hidden])").waitFor();
  const hint=await page.locator("#curse-target>div").boundingBox();
  assert(hint.y+hint.height<=bar.top-8,"target hint clears bar");
  if(before)assert(after.bar.top-before.bar.top>=10,"bar should be at least 10px lower");
  assert.deepEqual(errors,[]);
  results.push({size:`${width}x${height}`,barTop:+bar.top.toFixed(1),barBottomMargin:+(height-bar.bottom).toFixed(1),dockGap:+(dock.top-bar.bottom).toFixed(1),dockBottomMargin:+(height-dock.bottom).toFixed(1),down:before?+(bar.top-before.bar.top).toFixed(1):undefined});
  if(process.env.LAYOUT_SCREENSHOT_DIR&&[1920,1280].includes(width)){
   await page.keyboard.press("Escape");
   await page.mouse.move(width-20,height/2);
   await page.screenshot({path:join(process.env.LAYOUT_SCREENSHOT_DIR,`spellbar-${width}.png`)});
  }
  // Classic must keep its original dock bottom margin and hide Curse UI.
  await page.evaluate(([s,frame])=>window.spellBarUI.update({...s,mode:"classic",curse:null},{...frame,mode:"classic"},0,true),[s,frame]);
  assert.equal(await page.locator("#curse-spellbar").isHidden(),true);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue("--dock-offset").trim()),"22px");
  await page.close();
 }
 console.log("Curse spellbar layout (real shell + spell UI; simulated map):",JSON.stringify(results,null,2));
}finally{await br?.close();srv.close();}
