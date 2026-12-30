import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { readdir, copyFile, unlink } from "node:fs/promises";

async function wait(check, ms, label) {
  const until=Date.now()+ms;
  let last;
  do {
    try { const value=await check(); if(value) return value; } catch(e) { last=e; }
    await delay(500);
  } while(Date.now()<until);
  throw new Error("Timed out: "+label,{cause:last});
}

const url=await wait(async()=>{
 const r=await fetch("http://127.0.0.1:9337/json/list",{signal:AbortSignal.timeout(2500)});
 return (await r.json()).find(t=>t.type==="page" && t.url.startsWith("vale://game/"))?.webSocketDebuggerUrl;
},45000,"native window debug endpoint");
const ws=new WebSocket(url);
await new Promise((resolve,reject)=>{
 ws.addEventListener("open",resolve,{once:true});
 ws.addEventListener("error",reject,{once:true});
});
let seq=0;
const pending=new Map(), errors=[];
ws.addEventListener("message",({data})=>{
 const message=JSON.parse(data);
 if(message.id) pending.get(message.id)?.(message);
 if(message.method==="Runtime.exceptionThrown") errors.push(message.params.exceptionDetails?.exception?.description ?? message.params.exceptionDetails?.text);
 if(message.method==="Runtime.consoleAPICalled" && message.params.type==="error") {
  const err=message.params.args.map(a=>a.value ?? a.description).join(" ");
  if(/Three\.WebGLProgram|WebGLRenderer|GLTFLoader/i.test(err))errors.push(err);
 }
});
function post(method,params={}) {
 return new Promise((resolve,reject)=>{
  const id=++seq,t=setTimeout(()=>{ pending.delete(id); reject(new Error(method+" did not respond")); },12000);
  pending.set(id,msg=>{
   clearTimeout(t); pending.delete(id);
   if(msg.error)reject(new Error(msg.error.message)); else resolve(msg.result);
  });ws.send(JSON.stringify({id,method,params}));
 });
}
async function js(expression) {
 const r=await post("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
 return r.result.value;
}
const moonfall = process.argv.includes("--moonfall");
const curse = process.argv.includes("--curse");
const field = moonfall ? "moonfall" : "south-study";
try {
 await post("Runtime.enable");
 await wait(()=>js("!!document.querySelector('[data-a=solo]')"),75000,"main menu");
 await wait(()=>js("document.querySelector('#crystal-loading')?.hidden && document.querySelector('#crystal-loading').dataset.result==='ready'"),45000,"loading screen released menu");
 const crystal=await js("fetch('/crystal.flac').then(r=>r.arrayBuffer()).then(data=>new OfflineAudioContext(2,1,48000).decodeAudioData(data)).then(b=>[b.numberOfChannels,b.sampleRate,b.length])");
 assert.deepEqual(crystal,[2,48000,1296000],"Crystal lossless stereo");
 console.log("Crystal start and lossless stereo decode passed");
 assert.ok(await js("document.title.includes('VOIDWARD TD')&&document.title==='VOIDWARD TD · 0.24.3'"), 'Wrong packaged window version');
 assert.equal(await js("document.querySelector('.valeMark')?.getAttribute('aria-label')"),'VOIDWARD TD');
 assert.ok(await js("document.querySelector('#voidwardLanguage')?.options.length>=12"),"Language picker available");
 assert.ok(await js("new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i.naturalWidth>=1600);i.onerror=()=>resolve(false);i.src='/voidward-menu.webp'})"),"New menu artwork decoded in native renderer");
 await wait(()=>js("document.querySelector('.voidward-logo')?.naturalWidth>1500"),10000,"native new logo decoded");
 await wait(()=>js("document.querySelector('.voidward-menu-frame')?.naturalWidth>500"),10000,"native new frame decoded");
 await wait(()=>js("document.querySelector('.voidward-avatar')?.naturalWidth>=300"),10000,"native avatar decoded");
 // Decode the exact packaged menu asset without needing a physical audio device.
 const menuTheme=await js("fetch('/theme.ogg').then(r=>r.arrayBuffer()).then(b=>new OfflineAudioContext(2,1,44100).decodeAudioData(b)).then(b=>({duration:b.duration,channels:b.numberOfChannels}))");
 assert.ok(Math.abs(menuTheme.duration-191.6865)<.1&&menuTheme.channels===2,"Packaged CC0 menu music did not decode");
 console.log("Packaged menu theme decoded (Joth CC0)",JSON.stringify(menuTheme));
 // Verify each exact B take has a non-silent, finite stereo waveform.
 const hd=await js("Promise.all([import('/combat-hd-bank.mjs'),fetch('/combat-hd.ogg').then(r=>r.arrayBuffer()).then(b=>new OfflineAudioContext(2,1,48000).decodeAudioData(b))]).then(([{hdClips},b])=>({duration:b.duration,channels:b.numberOfChannels,clips:Object.values(hdClips).flat().map(([s,d])=>{let sum=0,peak=0;for(let ch=0;ch<2;ch++){const a=b.getChannelData(ch);for(let i=Math.round(s*b.sampleRate);i<Math.round((s+d)*b.sampleRate);i++){sum+=a[i]*a[i];peak=Math.max(peak,Math.abs(a[i]));}}return {peak,rms:Math.sqrt(sum/(2*d*b.sampleRate))}})}))");
 assert.equal(hd.channels,2);assert.equal(hd.clips.length,8);assert.ok(hd.clips.every(x=>Number.isFinite(x.rms)&&x.peak>.1&&x.peak<1&&x.rms>.008));
 console.log("Packaged stereo combat B bank decoded (8 takes)",JSON.stringify(hd));


 // Native Chromium pointer hit-test through the actual packaged UI, not a
 // synthetic CSS class. Exactly one active rim, no idle/default glow.
 const selectedMenu=()=>js("Array.from(document.querySelectorAll('.voidward-haven nav .gateway')).filter(b=>getComputedStyle(b.querySelector('.voidward-active-rim')).stroke==='rgb(228, 180, 255)').map(b=>b.dataset.a)");
 const moveMenu=async key=>{
   const pt=await js(key
     ? `(()=>{const r=document.querySelector('.gateway.${key}').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`
     : "({x:innerWidth*.87,y:innerHeight*.78})");
   await post("Input.dispatchMouseEvent",{type:"mouseMoved",...pt});
   await wait(async()=>JSON.stringify(await selectedMenu())===JSON.stringify(key?[key]:[]),6000,"native pointer "+(key??"outside"));
 };
 const menuRects=()=>js("Array.from(document.querySelectorAll('.gateway')).map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})");
 await moveMenu(null);const stableMenu=await menuRects();
 for(const key of ["training","solo","coop","profile","book","options","leave","solo"]){
   await moveMenu(key);assert.deepEqual(await menuRects(),stableMenu,"native menu moved on hover");
 }
 await moveMenu(null);
 console.log("Packaged main menu: exact hit target, seven buttons, no idle glow or geometry drift");

 for(const [lang,button,script,sample] of [["en","Play solo",null,null],["zh-CN","单人游戏","Void zh","单人游戏"],["ar","لعب فردي","Void arabic","العربية"],["hi","एकल खेल","Void hindi","हिन्दी"],["ru","Одиночная игра",null,null]]){
   await js(`(()=>{const e=document.querySelector('#voidwardLanguage');e.value=${JSON.stringify(lang)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
   await wait(()=>js(`document.documentElement.lang===${JSON.stringify(lang)} && document.querySelector('.gateway.solo span').textContent===${JSON.stringify(button)}`),10000,"native locale "+lang);
   if(script)assert.ok(await js(`document.fonts.load('16px "${script}"',${JSON.stringify(sample)}).then(f=>f.length>0&&f.every(x=>x.status==='loaded'))`),"Missing shipped script font "+script);
 }


 const firstSettings=await js("(()=>{document.querySelector('.gateway.options').click();const e=document.querySelector('#ui>.haven');return {opacity:getComputedStyle(e).opacity,animation:getComputedStyle(e).animationName}})()");
 assert.equal(firstSettings.opacity,'1');assert.equal(firstSettings.animation,'none');
 console.log("Native title settings first frame opaque (no full-screen fade)");
 await wait(()=>js("!!document.querySelector('#menuFX')"),10000,"native settings");
 assert.ok(await js("(()=>{document.querySelectorAll('.slate .config details').forEach(x=>x.open=true);const s=document.querySelector('.slate'),c=s.querySelector('.config'),b=s.querySelector('.returnBtn');const r=s.getBoundingClientRect(),br=b.getBoundingClientRect();return c.scrollWidth<=c.clientWidth+2&&s.scrollWidth<=s.clientWidth+2&&br.bottom<=r.bottom+2&&br.top>=r.top})()"),"Native settings overflow or hidden Back");
 await js("(()=>{const e=document.querySelector('#menuFX');e.value='still';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.returnBtn').click()})()");
 await wait(()=>js("document.querySelector('.voidward-haven')?.dataset.motion==='still'"),10000,"static menu setting");
 assert.equal(await js("getComputedStyle(document.querySelector('.voidward-atmosphere')).display"),"none");
 await js("document.querySelector('.gateway.options').click()");
 await wait(()=>js("!!document.querySelector('#menuFX')"),10000,"native menu settings again");
 await js("(()=>{const e=document.querySelector('#menuFX');e.value='on';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.returnBtn').click()})()");
 await post("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
 await wait(()=>js("localStorage.valeBackdrop==='on'&&document.querySelector('.voidward-haven')?.dataset.motion==='on'&&document.getAnimations().filter(a=>a.effect?.target?.closest?.('.voidward-atmosphere')).length>=32"),20000,"native menu atmosphere animations");
 await post("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
 assert.equal(await js("getComputedStyle(document.querySelector('.voidward-atmosphere')).display"),"none","Native reduced motion respected");
 await post("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});

 await js("document.querySelector('.gateway.coop').click()");
 await wait(()=>js("document.querySelector('[data-steam-status]')?.textContent==='Не подключён'&&document.querySelector('[data-steam-message]')?.textContent.includes('AppID')"),15000,"packaged offline Steam fallback");
 assert.ok(await js("document.querySelector('[data-steam=quick]').disabled&&!document.querySelector('[data-a=create]').disabled&&!document.querySelector('[data-a=join]').disabled"),"Steam disabled, LAN still usable");
 await js("document.querySelector('.returnBtn').click()");
 await wait(()=>js("!!document.querySelector('.gateway.solo')"),10000,"return from Steam menu");
 if(!curse){
   await js("document.querySelector('.gateway.training').click()");
   await wait(()=>js("document.querySelector('#trainingGuide:not([hidden]) h2')?.textContent.includes('Добро пожаловать') && !document.querySelector('#trainingGuide button').disabled"),75000,"native offline tutorial");
   await js("document.querySelector('#trainingGuide button').click()");
   await wait(()=>js("document.querySelector('#trainingGuide h2')?.textContent==='Первая башня'"),15000,"native tutorial first objective");
   await js("document.querySelector('#trainingGuide button').click()");
   await wait(()=>js("!!document.querySelector('.forgeBuy[data-j=\"0\"]')"),20000,"native tutorial real forge");
   await js("document.querySelector('.forgeBuy').click()");
   await wait(()=>js("document.querySelector('#trainingGuide h2')?.textContent==='Замедление врагов'"),15000,"native tutorial build accepted");
   await js("document.querySelector('.operations [data-a=exit]').click()");
   await wait(()=>js("!!document.querySelector('#exitPanel[open]')"),10000,"native tutorial exit confirmation");
   await js("document.querySelector('#exitPanel .end').click()");
   await wait(()=>js("!!document.querySelector('.gateway.training')&&document.querySelector('#trainingGuide').hidden"),25000,"native tutorial returns to normal menu");
 }
 const firstProfile=await js("(()=>{document.querySelector('[data-a=profile]').click();const e=document.querySelector('#ui>.nt-sanctum');window.__smokeTitleProfileShell=e;const c=getComputedStyle(e);return {opacity:c.opacity,animation:c.animationName,backdrop:c.backdropFilter}})()");
 assert.deepEqual(firstProfile,{opacity:'1',animation:'none',backdrop:'none'});
 console.log("Native title talents first frame opaque; no repeated background blur");
 await wait(()=>js("document.querySelectorAll('.nt-node').length===30 && document.querySelectorAll('.nt-branch').length===3"),18000,"actual new talent tree in native client");
 assert.ok(await js("(()=>{const t=document.querySelector('#ui .nt-tree');window.__smokeTalentTree=t;window.__smokeTalentImages=[...t.querySelectorAll('.nt-node img')];const c=getComputedStyle(t);return c.opacity==='1'&&c.animationName==='none'&&window.__smokeTalentImages.length===30})()"),"Native talent tree must be opaque");

 await js("document.querySelector('[data-tree-action=presets]').click()");
 await wait(()=>js("!!document.querySelector('.nt-popover')"),10000,"native presets");
 assert.equal(await js("window.__smokeTitleProfileShell===document.querySelector('#ui>.nt-sanctum')"),true,"Title profile shell retained");
 assert.ok(await js("(()=>{const t=document.querySelector('#ui .nt-tree');return t===window.__smokeTalentTree&&window.__smokeTalentImages.every((im,i)=>t.querySelectorAll('.nt-node img')[i]===im)&&getComputedStyle(t).opacity==='1'})()"),"Talent tree and all 30 icons retained");
 console.log("Native talent tree is always opaque; all 30 icons retained during preset action");

 await js("document.querySelector('.nt-popover [data-tree-action=presets]').click()");
 await wait(()=>js("!document.querySelector('.nt-popover')"),10000,"native presets close");
 await js("document.querySelector('[data-tree-action=stats]').click()");
 await wait(()=>js("!!document.querySelector('.nt-tab-talents .nt-bonuses')"),10000,"native bonuses");
 await js("document.querySelector('[data-tree-action=stats]').click()");
 await wait(()=>js("!document.querySelector('.nt-tab-talents .nt-bonuses')"),10000,"native bonuses close");

 await wait(()=>js("Array.from(document.querySelectorAll('.nt-node img')).length===30 && Array.from(document.querySelectorAll('.nt-node img')).every(x=>x.complete&&x.naturalWidth>0)"),12000,"native talent artwork loaded");
 // Exercise every actual packaged WebP through the native vale:// renderer,
 // including CSS textures which are invisible to <img> selector smoke.
 const assetFolders=["talent-icons","talent-backdrops","achievement-icons","talent-ui-art","talent-ui-clean"];
 const artwork=(await Promise.all(assetFolders.map(async dir=>(await readdir("release22/VOIDWARD-TD/resources/app/public/"+dir)).filter(f=>f.endsWith(".webp")).map(f=>"/"+dir+"/"+f)))).flat();
 assert.equal(artwork.length,79);
 const artBad=await js(`Promise.all(${JSON.stringify(artwork)}.map(src=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img.naturalWidth>0?null:src);img.onerror=()=>resolve(src);img.src=src;}))).then(list=>list.filter(Boolean))`);
 assert.deepEqual(artBad,[],"Native renderer failed to load packaged WebP: "+JSON.stringify(artBad));
 console.log("Native renderer decoded all "+artwork.length+" nested talent/achievement assets.");


 await js("document.querySelector('[data-tree-action=tab][data-value=achievements]').click()");
 await wait(()=>js("document.querySelectorAll('.nt-ach-row').length>100"),18000,"actual achievement catalog in native client");
 await js("document.querySelector('[data-tree-action=achLayout][data-value=cards]').click()");
 await wait(()=>js("!!document.querySelector('.ac-list.is-cards')"),8000,"achievement card mode");
 await js("document.querySelector('[data-tree-action=achLayout][data-value=list]').click()");
 await wait(()=>js("!!document.querySelector('.ac-list.is-list')"),8000,"achievement list mode");

 await js("document.querySelector('[data-a=return]').click()");
 await wait(()=>js("!!document.querySelector('[data-a=solo]')"),10000,"return from talent profile");
 await js("document.querySelector('.gateway.book[data-a=book]').click()");
 await wait(()=>js("!!document.querySelector('#worldAtlas:not([hidden])') && document.querySelectorAll('[data-atlas-section]').length===14"),16000,"Atlas catalog in Windows client");
 await js("(()=>{const q=document.querySelector('#worldAtlas input[type=search]');q.value='Вейрон';q.dispatchEvent(new Event('input',{bubbles:true}));})()");
 await wait(()=>js("document.querySelector('#worldAtlas').textContent.includes('Вейрон')"),10000,"Atlas search");
 await js("document.querySelector('[data-atlas-action=close]').click()");
 await js("document.querySelector('[data-a=solo]').click()");
 await wait(()=>js(`!!document.querySelector('#field option[value=${field}]:not(:disabled)')`),20000,"available map");
 const nativeMaps=await js("Object.fromEntries(Array.from(document.querySelectorAll('#field option')).map(x=>[x.value,x.textContent]))");
 assert.deepEqual(Object.keys(nativeMaps),["solo","moonfall","duo","trio","pass","demo","south-study"]);
 assert.deepEqual(nativeMaps,{solo:"Каменный тракт · 1 игрок",duo:"Двойная застава · 1–2 игрока",trio:"Три перевала · 1–3 игрока",pass:"Южные врата · 1–4 игрока",demo:"Сумеречная переправа · 1–4 игрока","south-study":"Аметистовый рубеж · 1–4 игрока",moonfall:"Лунный водопад · 1 игрок"});

 await js(`(()=>{const e=document.querySelector('#field');e.value='${field}';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(()=>js(`!!document.querySelector('img[src=\"/${field}.webp\"]') && !document.querySelector('[data-a=start]').disabled`),25000,"Selected map lobby");
 if(curse){
   await js("document.querySelector('[data-curse-mode=curse]').click()");
   await wait(()=>js("document.querySelector('[data-curse-mode=curse]')?.getAttribute('aria-pressed')==='true'"),16000,"Curse lobby mode replicated");
 }
 await js("document.querySelector('[data-a=start]').click()");
 await wait(()=>js(`document.querySelector('.landStats')?.textContent.includes('/ ${moonfall ? 30 : 15}') && document.querySelector('#map svg polyline')!==null`),90000,"live selected map match");
 await wait(()=>js(`document.querySelectorAll('#map svg polyline[stroke-width=".89"]').length===${moonfall ? 1 : 5} && !!document.querySelector('canvas')`),45000,"real routes in the active match");
 await wait(()=>js("document.querySelector('canvas[data-map-ready=true]')?.dataset.mapBakes==='1'"),90000,"one complete 3D map bake");
 await wait(()=>js("document.querySelector('#crystal-loading')?.hidden && document.querySelector('#crystal-loading').dataset.scene==='solo' && document.querySelector('#crystal-loading').dataset.result==='ready'"),35000,"loading screen released match");
 const loadingSummary=await js("document.querySelector('#crystal-loading').shadowRoot.querySelector('#land .stats').textContent");
 assert.ok(loadingSummary.includes('40'),"Match-specific wave count");
 console.log("Crystal solo loading screen passed",loadingSummary);
 console.log("Native complete 3D map rendered once");
 if(curse){
   await wait(()=>js("document.querySelectorAll('[data-curse-card]').length===3 && !!document.querySelector('[data-curse-card]:not([disabled])')"),25000,"three real spell draft cards");
   await wait(()=>js("Array.from(document.querySelectorAll('[data-curse-card] img.curse-spell-illustration')).length===3 && Array.from(document.querySelectorAll('[data-curse-card] img.curse-spell-illustration')).every(im=>im.complete&&im.naturalWidth===256)"),15000,"three decoded spell portraits");
   const iconCheck=await post("Runtime.evaluate",{expression:"import('/curse-spell-art.mjs').then(async({spellArtIds,spellPortrait})=>{if(spellArtIds.length!==18)return false;return (await Promise.all(spellArtIds.map(id=>{const im=new Image();im.src=spellPortrait(id);return im.decode().then(()=>im.naturalWidth===256&&im.naturalHeight===256)}))).every(Boolean)})",returnByValue:true,awaitPromise:true});
   assert.equal(iconCheck.result?.value,true,"All 18 packaged spell portraits must decode");
   await js("document.querySelector('[data-curse-card]').click()");
   await wait(()=>js("!!document.querySelector('[data-curse-confirm]:not([disabled])')"),10000,"draft confirmation enabled");
   await js("document.querySelector('[data-curse-confirm]').click()");
   await wait(()=>js("!document.querySelector('dialog[open] [data-curse-card]') && !!document.querySelector('[data-curse-slot=\"0\"]:not([disabled])')"),16000,"host confirmed spell and live ability slot");
   assert.ok(await js("(()=>{const a=document.querySelector('.landStats'),b=document.querySelector('.effectBar'),c=document.querySelector('#curse-status');if(!a||!b||!c||a.parentElement!==c.parentElement)return false;const x=a.getBoundingClientRect(),y=b.getBoundingClientRect(),z=c.getBoundingClientRect();return z.height>0&&z.top>=x.bottom+3&&(!y.height||z.top>=y.bottom+3&&y.top>=x.bottom+3)})()"),"Curse HUD overlap");
   console.log("Native Curse HUD plot / boost / curse notices are stacked");
   await wait(()=>js("!!document.querySelector('[data-curse-slot] img.curse-spell-illustration')?.naturalWidth"),10000,"live spell hotbar portrait");
   // The player ZIP deliberately excludes test modules. Inject this diagnostic
   // only into the already staged CI copy and remove it immediately after use.
   const diag="release22/VOIDWARD-TD/resources/app/public/curse-fx-gpu-test.mjs";
   await copyFile("app/public/curse-fx-gpu-test.mjs",diag);
   let fxGpu;
   try { fxGpu=await post("Runtime.evaluate",{expression:"import('/curse-fx-gpu-test.mjs').then(m=>m.verifyCurseGpu())",returnByValue:true,awaitPromise:true}); }
   finally { await unlink(diag); }
   if(fxGpu.exceptionDetails)throw new Error(fxGpu.exceptionDetails.exception?.description??"Curse GPU test failed");
   const metrics=fxGpu.result?.value;
   assert(metrics?.draws>0&&metrics.draws<=10&&metrics.maxInstances<=240&&metrics.triangles<20000&&metrics.smoothFrames===6&&metrics.quality?.length===4&&metrics.quality.every((m,i)=>m.peak<=[42,100,180,240][i]),JSON.stringify(metrics));
   console.log("Packaged WebGL spell stress (not FPS)",JSON.stringify(metrics));
 }
 const ready=await post("Runtime.evaluate",{expression:`Promise.all([
 "/lunar-knight.webp","/lunar-runes.webp","/${field}.webp","/amethyst-portrait-0-0.webp","/amethyst-portrait-7-12.webp","/amethyst-portrait-8-7.webp"
 ].map(src=>{const im=new Image();im.src=src;return im.decode().then(()=>im.naturalWidth>0)})).then(all=>all.every(Boolean))`,returnByValue:true,awaitPromise:true});
 assert.equal(ready.result?.value,true,"Native assets did not decode");
 const assets=await post("Runtime.evaluate",{expression:
    "import('/GLTFLoader.js').then(async ({GLTFLoader})=>{const l=new GLTFLoader();const files=['possessed','possessed-low','brute','lord'];const all=await Promise.all(files.map(n=>l.loadAsync('/abyss-models/'+n+'.glb')));return all.every(a=>a.scene.children.length && ['idle','walk','death'].every(c=>a.animations.some(x=>x.name===c)))})",
    returnByValue:true,awaitPromise:true});
 if(assets.exceptionDetails) throw new Error(assets.exceptionDetails.exception?.description ??
    "Packaged GLB exception: "+JSON.stringify(assets.result));
 assert.equal(assets.result?.value,true,"Packaged Abyss GLBs or clips missing");
 assert.equal(await js("document.querySelectorAll('.moonHUD .dock button').length"),4);
 assert.ok(await js("!!document.querySelector('.moonHUD .mini strong')?.textContent"));
 assert.ok(await js("getComputedStyle(document.querySelector('.moonHUD .mini i')).backgroundImage.includes('voidward-avatar.webp')"),"HUD uses shared Voidwarden avatar");
 assert.ok(await js("getComputedStyle(document.querySelector('.moonHUD .mini em'),'::before').backgroundImage.includes('189, 116, 241')"),"HUD XP uses shared amethyst palette");
 // Check both announcement lanes against the actual scaled HUD without advancing the match.
 const clearances = await js(`(() => {
   const rail=document.querySelector(".siegeLayer .battle-notices");
   const side=document.querySelector(".siegeLayer .notices");
   const card=document.createElement("article"), hint=document.createElement("div");
   card.className="battle-notice kind-boss";
   card.textContent="Босс вышел";
   hint.className="dispatch grand";
   hint.textContent="Волна 7 · Невидимые враги! Постройте ауру «Обнаружение». Нужна и защита от воздуха.";
   rail.append(card);
   side.append(hint);
   try {
     const rect=el=>el.getBoundingClientRect();
     const dock=rect(document.querySelector(".moonHUD .dock"));
     const map=rect(document.querySelector(".moonHUD .mapname"));
     return [dock.top-rect(rail).bottom,map.top-rect(side).bottom,rect(side).left-rect(rail).right];
   } finally {card.remove();hint.remove()}
 })()`);
 assert.ok(clearances.every(gap=>gap>6),"Overlapping match notices: "+clearances.join(", "));
 await js("document.querySelector('[data-a=matchProfile]').click()");
 await wait(()=>js("!!document.querySelector('#matchProfile[open]')"),10000,"profile available in match");
 assert.equal(await js("document.querySelectorAll('#matchProfile [data-tree-action=tab]').length"),3);
 assert.ok(await js("!!document.querySelector('#matchProfile .nt-plinth small')?.textContent"));
 assert.ok(await js("getComputedStyle(document.querySelector('#matchProfile .nt-plinth>b')).backgroundImage.includes('voidward-logo.webp')"),"Live profile uses same logo");
 assert.ok(await js("getComputedStyle(document.querySelector('#matchProfile .nt-overview .nt-meter i')).backgroundImage.includes('164, 95, 230')"),"Live XP bar uses same amethyst palette");
 await js("document.querySelector('#matchProfile [data-tree-action=tab][data-value=talents]').click()");
 await wait(()=>js("document.querySelectorAll('#matchProfile .nt-node').length===30 && document.querySelectorAll('#matchProfile .nt-branch').length===3"),10000,"in-match talent tree");
 assert.equal(await js("document.querySelectorAll('#matchProfile .nt-node[aria-disabled=true]').length"),30);
 assert.ok(await js("document.querySelector('#matchProfile [data-tree-action=askReset]').disabled"));
 await js("document.querySelector('#matchProfile [data-tree-action=tab][data-value=achievements]').click()");
 await wait(()=>js("document.querySelectorAll('#matchProfile .nt-ach-row').length>100"),10000,"in-match achievement catalog");
 assert.ok(await js("document.querySelector('#matchProfile [data-tree-action=claimAll]').disabled"));
 await js("document.querySelector('[data-a=profileMatchClose]').click()");
 await wait(()=>js("!document.querySelector('#matchProfile[open]') && !!document.querySelector('#core-score')"),10000,"same match after profile close");
 await wait(()=>js("!!document.querySelector('[data-a=pause]')"),15000,"commands unlocked");
 await js("document.querySelector('[data-a=fieldSettings]').click()");
 await wait(()=>js("!!document.querySelector('#fieldSettings[open] .fieldSettingsBody')"),10000,"native match settings");
 if(curse){
   await js("document.querySelector('#fieldSettings .curse-juice-settings summary').click()");
   await js("document.querySelector('#fieldSettings .curse-setting summary').click()");
   await js("document.querySelector('#fieldSettings [data-curse-key=\"3\"]').scrollIntoView({block:'center'})");
   assert.ok(await js("document.querySelector('#fieldSettings .fieldSettingsBody').scrollTop>0"),"Expanded settings must scroll inside their viewport");
 }
 assert.ok(await js(`(()=>{const d=document.querySelector('#fieldSettings'),rect=x=>x.getBoundingClientRect(),b=rect(d),s=rect(d.querySelector('.fieldSettingsBody')),f=rect(d.querySelector('.fieldButtons'));return b.top>=0&&b.bottom<=innerHeight+1&&s.bottom<=f.top+1&&f.bottom<b.bottom&&d.querySelector('.fieldSettingsBody').scrollWidth<=d.querySelector('.fieldSettingsBody').clientWidth+1})()`),"Native settings overflow");
 await js("document.querySelector('#fieldSettings [data-action=dismiss]').click()");
 await wait(()=>js("!document.querySelector('#fieldSettings[open]')"),10000,"close native match settings");

 await js("document.querySelector('.dock [data-a=construct]').click()");
 assert.equal(await js("document.querySelectorAll('.forgeWindow .choices button').length"),9);
 await js("document.querySelector('.forgeWindow [data-a=close]').click()");
 await js("document.querySelector('.atlas-match-trigger[data-a=book]').click()");
 await wait(()=>js("!!document.querySelector('#worldAtlas:not([hidden])')&&!!document.querySelector('#core-score')"),16000,"Atlas opened from live match");
 await js("document.querySelector('[data-atlas-action=close]').click()");
 await delay(2500);
 assert.deepEqual(errors,[]);
 console.log("Packaged map, minimap, lobby, profile, Atlas and models verified",field);
} finally { ws.close(); }
