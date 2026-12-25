import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {randomUUID} from 'node:crypto';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
const root=process.env.APP_ROOT??fileURLToPath(new URL('.',import.meta.url)),dir=resolve(root,'public');
const {createProfile,edit,loadout,applyReceipt}=await import(pathToFileURL(join(dir,'progression.mjs')));
const profile=createProfile(randomUUID(),'Menu QA');
const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.woff2':'font/woff2','.ogg':'audio/ogg','.webp':'image/webp','.glb':'model/gltf-binary','.png':'image/png','.svg':'image/svg+xml'};
const srv=createServer(async(req,res)=>{try{const path=resolve(dir,'.'+new URL(req.url,'http://local').pathname);assert(path.startsWith(dir+'/'));res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream'}).end(await readFile(path));}catch{res.writeHead(404).end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
let worker,br;
const results=[],errors=[];
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio']});
 const p=await br.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>errors.push(e.message));
 await p.exposeFunction('testSend',m=>{if(m.type==='init'&&!worker){worker=new Worker(pathToFileURL(join(root,'client.mjs')));worker.on('message',m=>{if(m.type==='progress'){if(applyReceipt(profile,m.receipt))p.evaluate(m=>window._testListen?.(m),{type:'profile',profile,fresh:true}).catch(()=>{});return;}p.evaluate(m=>window._testListen?.(m),m).catch(()=>{});});}if(m.type==='action'&&['create','join'].includes(m.action.op))m.action.profile=loadout(profile);worker?.postMessage(m);});
 await p.exposeFunction('testProfile',(op,arg)=>{if(op==='init')return{profile,message:''};edit(profile,op,arg);return profile});
 await p.addInitScript(()=>{localStorage.valeBackdrop='on';localStorage.valeQuality='0';localStorage.valeSound='off';localStorage.valeLanguage='ru';window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}}});
 await p.goto('http://127.0.0.1:'+srv.address().port+'/index.html');
 await p.locator('.gateway.solo').waitFor();
 await p.waitForTimeout(250);
 async function sample(label,selector,expected){
  await p.locator(selector).waitFor();
  const data=await p.evaluate(async({selector,expected})=>{
    const rows=[];
    const read=()=>{
      const e=document.querySelector('#ui > :is(.haven,.sanctum,.menu)');
      if(!e)return;
      const c=getComputedStyle(e),rect=e.getBoundingClientRect();
      rows.push({cls:e.className,expected:!!document.querySelector(expected),opacity:Number(c.opacity),filter:c.filter,backdrop:c.backdropFilter,animation:c.animationName,w:rect.width,h:rect.height,body:getComputedStyle(document.body).backgroundImage,view:document.querySelector('#ui')?.className});
    };
    const shell=document.querySelector('#ui > .nt-sanctum');
    document.querySelector(selector).click();read();
    const nextShell=document.querySelector('#ui > .nt-sanctum');
    if(shell&&nextShell&&shell!==nextShell&&rows.length)rows[0].shellReplaced=true;
    await new Promise(r=>{const end=performance.now()+230;function tick(){read();if(performance.now()>end)r();else requestAnimationFrame(tick)}requestAnimationFrame(tick)});
    return rows;
  },{selector,expected});
  await p.locator(expected).waitFor();
  const relevant=data.filter(x=>x.expected);
  const min=Math.min(...relevant.map(x=>x.opacity));
  const result={label,min,frames:relevant.length,animation:[...new Set(relevant.map(x=>x.animation))],backdrop:[...new Set(relevant.map(x=>x.backdrop))],body:[...new Set(relevant.map(x=>x.body))]};
  results.push(result);console.log(JSON.stringify(result));
  assert(relevant.length>0,label);
  if(process.env.BASELINE!=='1'){assert.equal(min,1,label);assert(!relevant.some(x=>x.shellReplaced),label+' profile wrapper replaced');assert(relevant.every(x=>x.animation==='none'&&x.filter==='none'&&x.w>0&&x.h>0),label);if(label.includes('talent')||label.includes('achievement')||label.includes('profile'))assert(relevant.every(x=>x.backdrop==='none'),label+' backdrop');}
 }
 for(const [w,h] of [[1366,768],[1920,1080],[1280,720]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120);
  await sample('open talents '+w,'.gateway.profile','.nt-tree');
  await sample('achievement tab '+w,'[data-tree-action=tab][data-value=achievements]','.ac-layout');
  await sample('profile tab '+w,'[data-tree-action=tab][data-value=overview]','.nt-overview');
  await sample('talents tab '+w,'[data-tree-action=tab][data-value=talents]','.nt-tree');
  await sample('home from talents '+w,'[data-a=return]','.gateway.profile');
  await sample('settings '+w,'.gateway.options','.slate .config');
  await sample('home from settings '+w,'.returnBtn','.gateway.profile');
  await sample('co-op '+w,'.gateway.coop','.steam-coop-content');
  await sample('home from co-op '+w,'.returnBtn','.gateway.profile');
  await sample('exit '+w,'.gateway.leave','.slate [data-a=quit]');
  await sample('home from exit '+w,'.returnBtn','.gateway.profile');
  await sample('atlas '+w,'.gateway.book','#worldAtlas:not([hidden])');
  await sample('home from atlas '+w,'[data-atlas-action=close]','.gateway.profile');
 }
 assert.deepEqual(errors,[]);
 if(process.env.BASELINE==='1')assert(results.some(x=>x.min<.999&&x.animation.includes('veilOpen')),'expected old full-screen fade');
 else assert(results.every(x=>x.min===1));
 console.log('MENU_TEST_PASS',results.length,process.env.BASELINE==='1'?'baseline fade reproduced':'all transitions opaque');
}finally{await worker?.terminate();await br?.close();srv.close();}
