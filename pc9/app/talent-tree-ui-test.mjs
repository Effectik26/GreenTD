// Real main menu and in-match profile rendering; fixture profile is created
// through production profile APIs with test XP/stats, no fabricated HTML cards.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,extname} from "node:path";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
const root=fileURLToPath(new URL("./public/",import.meta.url));
let html=(await readFile(join(root,"index.html"),"utf8")).replace('<script type="module" src="/boot.mjs"></script>',"");
if(!html.includes('talent-tree.css'))html=html.replace("</head>",'<link rel="stylesheet" href="/talent-tree.css"></head>');
const mime={".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".woff2":"font/woff2",".ogg":"audio/ogg"};
const srv=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://local");if(u.pathname==="/")return res.writeHead(200,{"Content-Type":"text/html"}).end(html);const p=join(root,u.pathname);res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");res.end(await readFile(p));}catch{res.writeHead(404).end();}});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
let br;
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--mute-audio"]});
 const page=await br.newPage({viewport:{width:1920,height:1080}});const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto("http://127.0.0.1:"+srv.address().port);
 await page.evaluate(async()=>{
   const {createProfile,cap,edit}=await import("/progression.mjs");
   const {TREE,treeSpent}=await import("/talent-tree.mjs");
   const {profileScreen,profileAction}=await import("/profile-ui.mjs");
   const {migrateAchievements}=await import("/achievements.mjs");
   const p=window.p=createProfile(crypto.randomUUID(),"QA Герой");p.xp=cap;
   p.stats.npc=1800;p.stats.boss=34;p.stats.waves=142;p.stats.built=180;p.stats.wins=6;p.stats.matches=9;p.stats.upgrades=50;
   migrateAchievements(p,0);
   const ui=document.querySelector("#ui");
   window.draw=()=>ui.innerHTML=profileScreen(p);
   ui.addEventListener("click",e=>{const result=profileAction(e.target,p);if(result){if(result.op)edit(p,result.op,result.arg);draw();}});
   window.spent=()=>treeSpent(p.talentTree.ranks);
   window.draw();await document.fonts.ready;
 });
 const node=page.locator("[data-tree-id='might']");
 assert.equal(await page.locator(".nt-node").count(),30);
 assert.equal(await page.locator(".nt-branch").count(),3);
 const locked=page.locator("[data-tree-id='destroyer']");
 assert.equal(await locked.getAttribute("aria-disabled"),"true");
 await locked.click({force:true});assert.equal(await page.evaluate(()=>spent()),0);
 await node.click();await node.click();await node.click();
 assert.equal(await page.evaluate(()=>spent()),3);
 assert.equal(await node.getAttribute("aria-label"),"Могущество, ранг 3 из 3");
 assert.equal(await page.locator("[data-tree-id='precision']").getAttribute("aria-disabled"),"false");
 await page.locator("[data-tree-id='precision']").hover();
 assert(await page.locator(".nt-node-wrap:hover .nt-tip").isVisible());
 assert((await page.locator(".nt-node-wrap:hover .nt-tip").innerText()).includes("1,5"));
 await page.locator('[data-tree-action="presets"]').click();await page.locator(".nt-preset-row[data-slot='0'] input").fill("Пробный билд");
 await page.locator('[data-tree-action="save"][data-slot="0"]').click();
 assert.equal(await page.evaluate(()=>p.talentTree.presets[0].name),"Пробный билд");
 await page.locator('[data-tree-action="askReset"]').click();await page.locator('[data-tree-action="reset"]').click();assert.equal(await page.evaluate(()=>spent()),0);
 await page.locator('[data-tree-action="load"][data-slot="0"]').click();assert.equal(await page.evaluate(()=>spent()),3);
 await page.locator('[data-tree-action="presets"]').first().click();
 // Advance actual tree ranks using edit; prepare distinct high-rank nodes.
 await page.evaluate(async()=>{
   const {edit}=await import("/progression.mjs"),{TREE}=await import("/talent-tree.mjs");
   for(const b of TREE){const want={power:17,control:6,resilience:3}[b.id];let count=Object.entries(p.talentTree.ranks).reduce((n,[k,v])=>n+(b.talents.some(t=>t.id===k)?v:0),0);for(const t of b.talents)while(count<want&&edit(p,"treeBuy",t.id)){count++;}}
   window.draw();
 });
 assert.equal(await page.evaluate(()=>spent()),26);
 for(const [w,h] of [[1920,1080],[2560,1440],[1366,768],[1280,720]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(120);
   const r=await page.evaluate(()=>{
     const rect=el=>{const r=el.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height};};
     const nodes=[...document.querySelectorAll(".nt-node")],boxes=nodes.map(rect),footer=rect(document.querySelector(".nt-footer"));
     return {branch:rect(document.querySelector(".nt-branch")),tree:rect(document.querySelector(".nt-tree")),list:rect(document.querySelector(".nt-tier-list")),last:rect(document.querySelector(".nt-tier:last-child")),bad:boxes.filter(x=>x.b>footer.t+.5||x.r>innerWidth),overflow:boxes.some(x=>x.b>footer.t+.5||x.r>innerWidth),overlap:boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.l<b.r-.5&&a.r>b.l+.5&&a.t<b.b-.5&&a.b>b.t+.5)),footer,loaded:nodes.every(x=>x.querySelector("img").complete&&x.querySelector("img").naturalWidth>0)};
   });
   assert.equal(r.overflow,false,JSON.stringify({w,h,r}));assert.equal(r.overlap,false,JSON.stringify({w,h,r}));assert(r.loaded);assert(r.footer.b<=h+1,JSON.stringify({w,h,r}));
   console.log("Tree viewport",w,h,"all 30 nodes visible and separate");
   if(process.env.SHOT_DIR){await page.mouse.move(0,0);await page.screenshot({path:process.env.SHOT_DIR+"/TEST10-talents-"+w+".png"});}
 }
 await page.setViewportSize({width:1920,height:1080});await page.locator('[data-tree-action="tab"][data-value="achievements"]').click();
 const initial=await page.locator(".nt-ach-row").count();assert(initial>=100);
 for(const [w,h] of [[1920,1080],[1280,720],[2560,1440]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150);
   const r=await page.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return {f:q(".ac-footer").bottom,l:q(".ac-list").height,a:q(".ac-nav").right,b:q(".ac-collection").left,c:q(".ac-collection").right,d:q(".ac-side").left};});
   assert(r.f<=h+1 && r.l>100 && r.a<=r.b+1 && r.c<=r.d+1,JSON.stringify({w,h,r}));
   if(process.env.SHOT_DIR){await page.mouse.move(0,0);await page.screenshot({path:process.env.SHOT_DIR+"/TEST10-achievements-"+w+".png"});}
 }
 await page.setViewportSize({width:1920,height:1080});
 await page.locator('[data-tree-action="achLayout"][data-value="cards"]').click();
 assert(await page.locator(".ac-list.is-cards").isVisible());
 assert.equal(await page.locator(".nt-ach-row").count(),initial);
 await page.locator('[data-tree-action="category"][data-value="boss"]').click();
 await page.locator('[data-tree-action="achSelect"]').nth(1).click();
 assert.equal(await page.locator(".ac-detail h2").innerText(),await page.locator(".ac-entry.chosen h3").innerText());
 await page.locator('[data-tree-action="achPanel"][data-value="bonuses"]').click();
 assert(await page.locator(".ac-bonus-stack").isVisible());
 if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+"/TEST10-achievements-cards.png"});
 await page.locator('[data-tree-action="achPanel"][data-value="detail"]').click();
 await page.locator('[data-tree-action="category"][data-value="all"]').click();
 await page.locator('[data-tree-action="achLayout"][data-value="list"]').click();
 assert(await page.locator(".ac-list.is-list").isVisible());

 await page.locator('[data-tree-action="filter"][data-value="earned"]').click();
 assert((await page.locator(".nt-ach-row.earned").count())>0);
 const claim=page.locator('[data-tree-action="claim"]').first(),id=await claim.getAttribute("data-tree-id");
 await claim.click();assert(await page.evaluate(id=>p.achievements.claimed.includes(id),id));
 await page.locator('[data-tree-action="filter"][data-value="all"]').click();
 assert.equal(await page.locator(".nt-ach-row").count(),initial);
 await page.waitForTimeout(200);

 await page.locator('[data-tree-action="category"][data-value="combat"]').click();
 assert((await page.locator(".nt-ach-row").count())<initial);
 await page.locator('[data-tree-action="sort"]').click();assert((await page.locator('[data-tree-action="sort"]').innerText()).includes("Категория"));
 await page.evaluate(async()=>{document.body.className="game";const d=document.createElement("dialog");d.id="matchProfile";document.body.append(d);const {attachProfile}=await import("/lunar-profile.mjs");window.live=attachProfile(d,()=>({p,count:0,totals:{kills:7,deployed:2,earned:200}}));live.open(1);});
 const before=await page.evaluate(()=>spent());
 await page.locator("#matchProfile [data-tree-id='might']").click({force:true});assert.equal(await page.evaluate(()=>spent()),before);
 assert(await page.locator("#matchProfile [data-tree-action='askReset']").isDisabled());
 await page.locator("#matchProfile [data-tree-action='tab'][data-value='achievements']").click();assert(await page.locator("#matchProfile [data-tree-action='claimAll']").isDisabled());
 await page.locator("#matchProfile [data-a='profileMatchClose']").click();assert.equal(await page.locator("#matchProfile").evaluate(d=>d.open),false);
 assert.deepEqual(errors,[]);
 console.log("Actual UI: locked ranks, spending, preset save/reset/load, achievement filter/sort/claim, match read-only, 4 resolutions passed.");
}finally{await br?.close();srv.close();}
