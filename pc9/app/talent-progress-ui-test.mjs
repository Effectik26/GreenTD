// Browser DOM of the actual in-match profile. The host advances an actual
// game with controlled lethal damage; validated receipts are delivered to the
// live panel exactly as the desktop main process sends profile updates.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,extname} from "node:path";
import {randomUUID} from "node:crypto";
import {createProfile,applyReceipt,profileStats} from "./public/progression.mjs";
import {game,command,tick} from "./game.mjs";
import {damage} from "./treasury.mjs";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
const root=fileURLToPath(new URL("./public/",import.meta.url));
const html=(await readFile(join(root,"index.html"),"utf8")).replace('<body class="title">','<body class="game">').replace('<script type="module" src="/boot.mjs"></script>',"");
const mime={".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".woff2":"font/woff2",".ogg":"audio/ogg"};
const srv=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://local");if(u.pathname==="/")return res.writeHead(200,{"Content-Type":"text/html"}).end(html);const p=join(root,u.pathname);res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");res.end(await readFile(p));}catch{res.writeHead(404).end();}});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--mute-audio"]});
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto("http://127.0.0.1:"+srv.address().port);
 const s=game(1,{mode:"curse",map:"solo",difficulty:"normal"}),p=createProfile(randomUUID(),"Tester"),matchId=randomUUID();s.sync=false;
 s.curse.spells.draft=null;
 const data=()=>({p,totals:s.totals[0],count:0});
 await page.evaluate(async state=>{
  window.profileState=state;const d=document.createElement("dialog");d.id="matchProfile";document.body.append(d);
  const {attachProfile}=await import("/lunar-profile.mjs");window.liveProfile=attachProfile(d,()=>window.profileState);window.liveProfile.open(2);
 },JSON.parse(JSON.stringify(data())));
 const goal=page.locator(".nt-ach-row").filter({has:page.locator("h3",{hasText:"Оружейник"})}).locator(".nt-ach-meter b");assert.equal((await goal.textContent()).split("/")[0].trim(),"0");
 assert(command(s,0,{op:"build",id:0,k:0}));assert(command(s,0,{op:"wave"}));
 const credit=()=>{
  const c=structuredClone(s.career[0]);if(c.seq)applyReceipt(p,{id:matchId,map:s.map,d:s.difficulty,n:0,mode:"curse",party:1,c,curse:structuredClone(s.curseCareer[0])});
 };
 for(let j=0;j<180&&s.career[0].normal<5;j++){
  tick(s,.25);for(const u of s.units)if(u.hp>0)damage(s,u,1e12,u.i,0);credit();
 }
 assert(s.career[0].normal>=5);
 const projected=profileStats(p);assert(projected.npc>=5);assert.equal(p.stats.npc,0);
 await page.evaluate(state=>{window.profileState=state;window.liveProfile.update();},JSON.parse(JSON.stringify(data())));
 // TEST09 renders fast enough that the first update can fall inside the
 // production 400ms refresh throttle. Simulate the next game snapshot.
 await page.waitForTimeout(450);
 await page.evaluate(()=>window.liveProfile.update());
 assert.equal((await goal.textContent()).split("/")[0].trim(),String(projected.npc));
 // Toggle to the actual talents screen and back; the progress persists.
 await page.locator("#matchProfile [data-tree-action=tab][data-value=talents]").click();
 assert.equal(await page.locator("#matchProfile .nt-node").count(),30);
 await page.locator("#matchProfile [data-tree-action=tab][data-value=achievements]").click();
 assert.equal((await goal.textContent()).split("/")[0].trim(),String(projected.npc));
 if(process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT});
 assert.deepEqual(errors,[]);
 console.log("Actual host Curse NPC deaths update open achievement goal immediately:",0,"→",projected.npc,"; classic stats unchanged");
}finally{await browser?.close();srv.close();}
