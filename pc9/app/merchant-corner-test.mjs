// Browser testing of actual game HUD and merchant arrival component.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,extname} from "node:path";
import {game} from "./game.mjs";
import {openMerchant} from "./merchant.mjs";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
const root=fileURLToPath(new URL("./public/",import.meta.url));
const html=(await readFile(join(root,"index.html"),"utf8")).replace('<body class="title">','<body class="game">').replace('<script type="module" src="/boot.mjs"></script>',"");
const mime={".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".woff2":"font/woff2",".ogg":"audio/ogg"};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,"http://local");if(u.pathname==="/")return res.writeHead(200,{"Content-Type":"text/html"}).end(html);const pathname=join(root,u.pathname);res.setHeader("Content-Type",mime[extname(pathname)]??"application/octet-stream");res.end(await readFile(pathname));}catch{res.writeHead(404).end();}});
await new Promise((r,j)=>server.listen(0,"127.0.0.1",r).once("error",j));
let br;
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--mute-audio"]});
 for(const [width,height] of [[1920,1080],[2560,1440],[1280,720],[1024,768]]){
  for(const mode of ["classic","curse"]){
   const s=game(1,{mode,map:"solo",difficulty:"normal"});s.w=5;s.sync=false;s.phase="prep";s.elapsed=100;assert(openMerchant(s));
   const page=await br.newPage({viewport:{width,height}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto("http://127.0.0.1:"+server.address().port);
   await page.evaluate(async(s)=>{
    localStorage.valeSound="off";const {shell,fit}=await import("/lunar-shell.mjs");
    const {createMerchantUI}=await import("/merchant-ui.mjs");const {createHardcoreUI}=await import("/hardcore-ui.mjs");
    fit();document.querySelector("#ui").innerHTML=shell(s,0,1,false);
    const frame={matchId:"merchant-corner",round:1,players:[{name:"Tester"}],mode:s.mode};
    const hc=createHardcoreUI({send:()=>{},note:()=>{},groundAt:()=>[0,0],projectGround:()=>[100,100],enemyAt:()=>null});hc.update(s,frame,0,true);
    if(document.querySelector("dialog[open]"))document.querySelector("dialog[open]").close();
    window.shop=createMerchantUI(()=>{});shop.update(s,frame,0,true,document.querySelector("#ui"));
   },JSON.parse(JSON.stringify(s)));
   const notice=page.locator("#merchant-arrival");await notice.waitFor();
   assert((await notice.textContent()).includes("Сообщение"));
   const b=await notice.boundingBox(),other=await page.locator(".moonHUD .ribbon").evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};}));
   const collision=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
   assert(b.y<height*.3&&b.x>width*.5&&b.x+b.width<=width,"upper right card");
   assert(other.every(r=>!collision(b,r)),"card overlaps top game ribbon");
   await notice.locator("button").click();assert(await page.locator("#merchant-dialog").evaluate(d=>d.open));
   assert(await notice.isHidden());assert.deepEqual(errors,[]);
   console.log("Merchant corner",mode,width,height,JSON.stringify(b));await page.close();
  }
 }
}finally{await br?.close();server.close();}
