import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';
import {randomUUID} from 'node:crypto';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
const root=process.env.APP_ROOT??fileURLToPath(new URL('.',import.meta.url)),dir=resolve(root,'public');
const {createProfile,edit,loadout,applyReceipt,cap}=await import(pathToFileURL(join(dir,'progression.mjs')));
const profile=createProfile(randomUUID(),'Talent QA');profile.xp=cap;
let calls=[];
const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.woff2':'font/woff2','.ogg':'audio/ogg','.webp':'image/webp','.glb':'model/gltf-binary','.png':'image/png','.svg':'image/svg+xml'};
const srv=createServer(async(req,res)=>{try{const path=resolve(dir,'.'+new URL(req.url,'http://local').pathname);assert(path.startsWith(dir+'/'));res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'}).end(await readFile(path));}catch{res.writeHead(404).end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));let worker,br;const errors=[];
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio']});
 const page=await br.newPage({viewport:{width:1920,height:1080}});page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message)});
 await page.exposeFunction('testSend',m=>{if(m.type==='init'&&!worker){worker=new Worker(pathToFileURL(join(root,'client.mjs')));worker.on('message',m=>{if(m.type==='progress'){if(applyReceipt(profile,m.receipt))page.evaluate(m=>window._testListen?.(m),{type:'profile',profile,fresh:true}).catch(()=>{});return;}page.evaluate(m=>window._testListen?.(m),m).catch(()=>{});});}if(m.type==='action'&&['create','join'].includes(m.action.op))m.action.profile=loadout(profile);worker?.postMessage(m);});
 await page.exposeFunction('testProfile',async(op,arg)=>{if(op==='init')return{profile,message:''};calls.push({op,arg});await new Promise(r=>setTimeout(r,80));edit(profile,op,arg);return structuredClone(profile)});
 await page.addInitScript(lang=>{localStorage.valeBackdrop='on';localStorage.valeQuality='0';localStorage.valeSound='off';localStorage.valeLanguage=lang;window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}}},process.env.TEST_LANG??'ru');
 await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html');await page.locator('.gateway.profile').click();await page.locator('.nt-tree').waitFor();
 await page.waitForFunction(()=>[...document.querySelectorAll('.nt-tree .nt-node img')].every(x=>x.complete&&x.naturalWidth>0));
 const setup=async()=>page.evaluate(()=>{
   window.qaRefs={main:document.querySelector('.nt-profile'),tree:document.querySelector('.nt-tree'),branches:[...document.querySelectorAll('.nt-branch')],nodes:[...document.querySelectorAll('.nt-tree .nt-node')],imgs:[...document.querySelectorAll('.nt-tree .nt-node img')],footer:document.querySelector('.nt-footer')};window.qaRemoved=[];
   window.qaObserver?.disconnect();window.qaObserver=new MutationObserver(ms=>{for(const m of ms)for(const n of m.removedNodes)if(n.nodeType===1&&(n.matches('.nt-tree,.nt-branch,.nt-node,.nt-profile,.nt-footer,img')||n.querySelector('.nt-tree,.nt-branch,.nt-node,.nt-profile,.nt-footer,img')))window.qaRemoved.push(n.className?.baseVal??n.className??n.tagName)});window.qaObserver.observe(document.querySelector('#ui'),{subtree:true,childList:true});
 });
 const stats=async()=>page.evaluate(()=>{const r=window.qaRefs;return{sameMain:r.main===document.querySelector('.nt-profile'),sameTree:r.tree===document.querySelector('.nt-tree'),sameBranches:r.branches.filter((x,i)=>x===document.querySelectorAll('.nt-branch')[i]).length,sameNodes:r.nodes.filter((x,i)=>x===document.querySelectorAll('.nt-tree .nt-node')[i]).length,sameImgs:r.imgs.filter((x,i)=>x===document.querySelectorAll('.nt-tree .nt-node img')[i]).length,sameFooter:r.footer===document.querySelector('.nt-footer'),removed:window.qaRemoved,focused:document.activeElement?.dataset.treeId,points:document.querySelector('.nt-points strong')?.textContent,opacity:getComputedStyle(document.querySelector('.nt-tree')).opacity}});
 const buy=async(id,rank,label)=>{const loc=page.locator('.nt-tree [data-tree-id="'+id+'"]');await loc.click();await page.waitForFunction(({id,rank})=>document.querySelector('.nt-tree [data-tree-id="'+id+'"] .nt-ranks small')?.textContent.startsWith(rank+'/'),{id,rank});await page.waitForTimeout(180);const r=await stats();console.log(label,JSON.stringify(r));return r;};
 await setup();const old=await buy('might',1,'first buy');
 if(process.env.BASELINE==='1'){assert(!old.sameTree&&old.sameNodes===0&&old.sameImgs===0);console.log('BASELINE: entire 30-node tree removed and remounted');}else{
 const check=(r,label)=>{assert(r.sameMain&&r.sameTree&&r.sameBranches===3&&r.sameNodes===30&&r.sameImgs===30&&r.sameFooter&&r.opacity==='1',label+JSON.stringify(r));assert.deepEqual(r.removed,[],label+' removed nodes');};
 check(old,'first buy');assert.equal(old.focused,'might');
 await setup();check(await buy('might',2,'second buy'),'second buy');
 await setup();check(await buy('might',3,'third buy, next tier unlock'),'unlock');
 assert.equal(await page.locator('[data-tree-id=precision]').getAttribute('aria-disabled'),'false');
 await setup();const before=calls.length;await page.locator('[data-tree-id=destroyer]').evaluate(x=>x.click());await page.waitForTimeout(180);assert.equal(calls.length,before);check(await stats(),'locked click no-op');
 await setup();const n=calls.length;await page.locator('[data-tree-id=precision]').evaluate(x=>{x.focus();x.click();x.click();x.click()});await page.waitForFunction(()=>document.querySelector('[data-tree-id=precision] .nt-ranks small')?.textContent.startsWith('1/'));await page.waitForTimeout(180);assert.equal(calls.length,n+1);check(await stats(),'rapid click only one pending action');
 const click=async(sel)=>{await page.locator(sel).first().click();await page.waitForTimeout(160);};
 await setup();await click('[data-tree-action=presets]');await page.locator('.nt-preset-row[data-slot="0"] input').fill('QA build');await click('.nt-preset-row[data-slot="0"] [data-tree-action=save]');assert.equal(profile.talentTree.presets[0].name,'QA build');check(await stats(),'preset save keeps tree');
 await setup();await click('[data-tree-action=askReset]');await click('[data-tree-action=reset]');assert.equal(Object.keys(profile.talentTree.ranks).length,0);check(await stats(),'reset keeps tree');
 await setup();await click('.nt-preset-row[data-slot="0"] [data-tree-action=load]');assert.equal(profile.talentTree.ranks.might,3);assert.equal(profile.talentTree.ranks.precision,1);check(await stats(),'load keeps tree');
 await setup();await click('.nt-popover [data-tree-action=presets]');await click('[data-tree-action=stats]');await page.locator('.nt-bonuses').waitFor();check(await stats(),'bonuses keeps tree');
 await setup();await page.setViewportSize({width:1280,height:720});check(await buy('precision',2,'buy 720p'),'720p');

 // Derived gates, ranks, a11y, lock toggles and all point totals must stay
 // exactly in sync with the authoritative account.
 const parity=await page.evaluate(async p=>{
  const {TREE,rankLock,treeSpent}=await import('/talent-tree.mjs'),{gauge}=await import('/progression.mjs');
  const ranks=p.talentTree.ranks,points=gauge(p.xp).points;
  return TREE.every(b=>b.talents.every(t=>{
   const btn=document.querySelector('#ui [data-tree-id="'+t.id+'"]'),cur=ranks[t.id]??0,why=rankLock(ranks,t.id,points),locked=!!why&&cur<t.maxRank&&!cur;
   return btn.querySelector('.nt-ranks small').textContent===cur+'/'+t.maxRank&&btn.querySelectorAll('.nt-ranks i.filled').length===cur&&btn.getAttribute('aria-disabled')===String(!!why||cur>=t.maxRank)&&!!btn.querySelector('.nt-lock')===locked;
  }))&&Number(document.querySelector('.nt-points strong').textContent)===points-treeSpent(ranks);
 },structuredClone(profile));assert(parity,'all 30 ranks, lock states, points and ARIA agree with account');
 // The in-match read-only controller must also preserve the existing tree on
 // a confirmed account receipt or a popover click, without spending points.
 const ro=await page.evaluate(async p=>{
  const {attachProfile}=await import('/lunar-profile.mjs');
  const dlg=document.createElement('dialog');dlg.id='qaLiveProfile';document.body.append(dlg);
  let account=structuredClone(p);const live=attachProfile(dlg,()=>({p:account,totals:{kills:1}}));
  live.open(1);const tree=dlg.querySelector('.nt-tree'),imgs=[...tree.querySelectorAll('.nt-node img')];
  dlg.querySelector('[data-tree-action=presets]').click();
  const same1=tree===dlg.querySelector('.nt-tree')&&imgs.every((x,i)=>x===tree.querySelectorAll('.nt-node img')[i]);
  account=structuredClone(account);account.talentTree.ranks={...account.talentTree.ranks,'quick-strike':1};live.update();
  const same2=tree===dlg.querySelector('.nt-tree')&&imgs.every((x,i)=>x===tree.querySelectorAll('.nt-node img')[i]);
  const btn=dlg.querySelector('[data-tree-id=quick-strike]'),readOnly=btn.getAttribute('aria-disabled')==='true';
  btn.click();const rank=btn.querySelector('.nt-ranks small').textContent;
  dlg.close();dlg.remove();return {same1,same2,readOnly,rank};
 },structuredClone(profile));assert.deepEqual(ro,{same1:true,same2:true,readOnly:true,rank:'1/3'});
 assert.deepEqual(errors,[]);console.log('TALENT_IN_PLACE_PASS: 3 branches, 30 icons and buttons retained, rank/lock/points, focus, locked and rapid click, reset/preset/bonuses at 1080p and 720p');
}}finally{await worker?.terminate();await br?.close();srv.close();}
