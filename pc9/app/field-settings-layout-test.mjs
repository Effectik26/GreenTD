// Real controls and settingsHTML, rendered as the production match modal.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,extname} from "node:path";
import {game} from "./game.mjs";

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
   const s=game(1,{mode,map:"solo",difficulty:"normal"});s.sync=false;s.phase="prep";
   const page=await br.newPage({viewport:{width,height}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto("http://127.0.0.1:"+server.address().port);
   await page.evaluate(async(s)=>{
    localStorage.valeSound="off";const {shell,fit,controls}=await import("/lunar-shell.mjs");
    const {createHardcoreUI}=await import("/hardcore-ui.mjs");
    fit();document.querySelector("#ui").innerHTML=shell(s,0,1,false);
    const hc=createHardcoreUI({send:()=>{},note:()=>{},groundAt:()=>[0,0],projectGround:()=>[100,100],enemyAt:()=>null});
    const dlg=document.createElement("dialog");dlg.id="fieldSettings";document.body.append(dlg);
    dlg.innerHTML=controls(s,s.mode==="curse"?hc.settingsHTML():"");dlg.showModal();
    dlg.addEventListener("click",e=>{if(e.target.closest('[data-action="dismiss"]'))dlg.close()});
   },JSON.parse(JSON.stringify(s)));
   const dlg=page.locator("#fieldSettings");
   await dlg.waitFor();
   if(mode==="curse"){
     await dlg.locator(".curse-juice-settings summary").click();
     await dlg.locator(".curse-setting summary").click();
   }
   const geometry=await dlg.evaluate(el=>{
    const rect=x=>{const r=x.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom}};
    const scroll=el.querySelector(".fieldSettingsBody");
    return {panel:rect(el),body:rect(scroll),title:rect(el.querySelector(".title")),buttons:rect(el.querySelector(".fieldButtons")),scrollHeight:scroll.scrollHeight,clientHeight:scroll.clientHeight,scrollWidth:scroll.scrollWidth,clientWidth:scroll.clientWidth,overflow:getComputedStyle(scroll).overflowY,viewport:[innerWidth,innerHeight]};
   });
   const {panel,body,title,buttons}=geometry;
   assert(panel.top>=0&&panel.left>=0&&panel.bottom<=height+1&&panel.right<=width+1,JSON.stringify(geometry));
   assert(body.top>=title.bottom-1&&body.bottom<=buttons.top+1&&buttons.bottom<panel.bottom,JSON.stringify(geometry));
   assert(geometry.scrollWidth<=geometry.clientWidth+1,JSON.stringify(geometry));assert.equal(geometry.overflow,"auto");
   if(mode==="curse"){
    assert(geometry.scrollHeight>geometry.clientHeight,JSON.stringify(geometry));
    const quality=dlg.locator('[data-juice-setting="quality"]');await quality.selectOption("3");assert.equal(await quality.inputValue(),"3");
    const key=dlg.locator('[data-curse-key="3"]');await key.scrollIntoViewIfNeeded();
    assert(await key.evaluate(el=>{const r=el.getBoundingClientRect(),p=el.closest(".fieldSettingsBody").getBoundingClientRect();return r.top>=p.top-1&&r.bottom<=p.bottom+1}));
    assert(await dlg.locator(".fieldSettingsBody").evaluate(el=>el.scrollTop>0));
    if(width===1920&&height===1080&&process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+"/TEST10-Hotfix2-settings.png"});
   }
   await dlg.locator('[data-action="dismiss"]').click();assert(!(await dlg.evaluate(el=>el.open)));
   assert.deepEqual(errors,[]);console.log("Field settings",mode,width,height,JSON.stringify(geometry));await page.close();
  }
 }
}finally{await br?.close();server.close();}
