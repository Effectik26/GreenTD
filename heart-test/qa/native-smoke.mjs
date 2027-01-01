import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
const [map='heart-solo',mode='classic',difficulty='normal']=process.argv.slice(2);
async function wait(fn,timeout,label){const until=Date.now()+timeout;let last;do{try{const x=await fn();if(x)return x}catch(e){last=e}await delay(500)}while(Date.now()<until);throw Error('Timed out '+label,{cause:last})}
const url=await wait(async()=>{let r=await fetch('http://127.0.0.1:9337/json/list',{signal:AbortSignal.timeout(2500)});return(await r.json()).find(t=>t.type==='page'&&t.url.startsWith('vale://game/'))?.webSocketDebuggerUrl},90000,'native window');
const ws=new WebSocket(url);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});let seq=0;const pending=new Map(),errors=[];
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.id)pending.get(m.id)?.(m);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description??m.params.exceptionDetails?.text);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'){const err=m.params.args.map(a=>a.value??a.description).join(' ');if(/WebGL|GLTFLoader|shader|Failed to load|TypeError/i.test(err))errors.push(err)}});
function post(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error(method+' unresponsive'))},120000);pending.set(id,m=>{clearTimeout(t);pending.delete(id);m.error?reject(Error(m.error.message)):resolve(m.result)});ws.send(JSON.stringify({id,method,params}))})}
async function js(expression){const r=await post('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value}
async function click(selector){await wait(()=>js(`!!document.querySelector(${JSON.stringify(selector)})`),90000,selector);await js(`document.querySelector(${JSON.stringify(selector)}).click()`)}
async function select(selector,value){await wait(()=>js(`!!document.querySelector(${JSON.stringify(selector)})`),90000,selector);await js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));return e.value})()`)}
try{
 await post('Runtime.enable');await wait(()=>js("!!document.querySelector('.gateway.solo')"),120000,'main menu');
 assert.equal(await js('document.title'),'VOIDWARD TD · Heart Family V17 Test');
 await wait(()=>js("!document.querySelector('#crystal-loading') || document.querySelector('#crystal-loading').hidden"),90000,'intro finished');
 if(map==='heart-solo'){
  await click('[data-a="book"]');await wait(()=>js("!!document.querySelector('[data-atlas-entry=\"towers:tower-0\"]')"),90000,'tower atlas');
  const ids=await js("Array.from(document.querySelectorAll('[data-atlas-entry^=\"towers:tower-\"]'),e=>e.dataset.atlasEntry)");assert.equal(new Set(ids).size,10,'nine towers plus Chaos');
  for(const id of ids){let t=Date.now();await click(`[data-atlas-entry="${id}"]`);await wait(()=>js("!!document.querySelector('#worldAtlas .atlas-detail img')?.naturalWidth"),90000,'Atlas icon '+id);console.log('ATLAS',id,'icon ready ms',Date.now()-t)}
  const rapid=await js(`(async()=>{
    const root=document.querySelector('#worldAtlas');let count=0,leaks=0;
    const check=()=>{if(root.hasAttribute('data-preview-pending')&&getComputedStyle(root).backgroundColor==='rgba(0, 0, 0, 0)')leaks++};
    for(let i=0;i<24;i++){const k=i%3===0?'npcs':i%3===1?'bosses':'towers';const section=root.querySelector('[data-atlas-section="'+k+'"]');section?.click();const buttons=[...root.querySelectorAll('[data-atlas-entry]')];if(buttons.length)buttons[i%buttons.length].click();const variant=root.querySelector('[data-atlas-variant]');if(variant?.options.length){variant.value=String(i%variant.options.length);variant.dispatchEvent(new Event('change',{bubbles:true}))}check();count++;await new Promise(r=>setTimeout(r,25));}
    root.querySelector('[data-atlas-section=towers]').click();root.querySelector('[data-atlas-entry="towers:tower-8"]').click();const v=root.querySelector('[data-atlas-variant]');v.value='7';v.dispatchEvent(new Event('change',{bubbles:true}));check();return {count,leaks}
  })()`);assert.equal(rapid.count,24);assert.equal(rapid.leaks,0,'Atlas preview leaked through pending panel');
  await wait(()=>js(`(()=>{const root=document.querySelector('#worldAtlas'),stage=root.querySelector('.atlas-stage');return root.dataset.previewPainted&&root.dataset.previewPainted===stage?.dataset.previewRequest&&!root.hasAttribute('data-preview-pending')&&root.querySelector('[data-atlas-entry="towers:tower-8"]').getAttribute('aria-pressed')==='true'&&root.querySelector('[data-atlas-variant]').value==='7'&&root.querySelector('.atlas-detail-head img').getAttribute('src').endsWith('amethyst-portrait-8-7.webp')})()`),180000,'latest requested Atlas model painted');
  console.log('PASS native rapid Atlas selection: 24 switches, exact final request painted');
  await click('#worldAtlas .atlas-close');
 }
 await click('.gateway.solo');await wait(()=>js("!!document.querySelector('#field')"),90000,'solo lobby');
 assert.deepEqual(await js("Array.from(document.querySelectorAll('#field option'),o=>o.value)"),['heart-solo','heart-duo','heart-trio','heart']);
 assert.deepEqual(await js("Array.from(document.querySelectorAll('#difficulty option'),o=>o.value)"),['easy','normal','hard','siege']);
 await select('#field',map);await wait(()=>js(`document.querySelector('#field')?.value===${JSON.stringify(map)}`),60000,'map selection');
 await select('#difficulty',difficulty);await click(`[data-curse-mode="${mode}"]`);await wait(()=>js(`document.querySelector('[data-curse-mode="${mode}"]')?.getAttribute('aria-pressed')==='true'`),60000,'mode selected');
 // Enter the authorized local test mode before start so the preparation
 // timer is held and software-rendered screenshot/UI delays cannot lose the
 // match before the controlled first wave or defeat.
 await click('#lab-open');await wait(()=>js("!!document.querySelector('#a-pin')"),90000,'lobby lab login');
 await js("document.querySelector('#a-pin').value='5291'");
 await click('#lab-panel [data-do=login]');
 await wait(()=>js("!!document.querySelector('#lab-panel [data-do=lock]')"),90000,'lobby lab authenticated');
 await click('#lab-panel [data-do=close]');
 await wait(()=>js("!document.querySelector('[data-a=start]')?.disabled"),90000,'start enabled');
 let t=Date.now();await click('[data-a=start]');
 // A lobby lab match starts with its test preset spell choices, but support
 // the ordinary draft if this profile needs it.
 if(mode==='curse'&&await js("!!document.querySelector('.curse-draft-card')")){await click('.curse-draft-card');await click('[data-curse-confirm]')}
 await wait(()=>js("!!document.querySelector('canvas[data-map-ready=true]')"),600000,'real map first paint '+map);console.log('MAP',map,mode,difficulty,'first-paint ms',Date.now()-t);
 await wait(()=>js("document.querySelector('.waveTag')?.textContent?.includes('/40')"),90000,'40-wave HUD');
 const count=map==='heart'?16:24,open=map==='heart'?8:12;
 await wait(async()=>{const hud=await js("document.querySelector('.landStats')?.textContent??''");return hud.split(' ').join('').includes(`${open}/${count}`)?hud:false},90000,'new pad count in HUD');
 console.log('PAD HUD',map,await js("document.querySelector('.landStats')?.textContent??''"));
 await wait(()=>js("!document.querySelector('#map-render-status') || document.querySelector('#map-render-status').hidden"),90000,'no map loading error');
 // Hold and protect the test match during native UI interactions.
 await click('#lab-open');
 if(await js("!!document.querySelector('#a-pin')")){
  await js("document.querySelector('#a-pin').value='5291'");await click('#lab-panel [data-do=login]');
 }
 await click('#lab-panel [data-do=tab][data-v=battle]');
 await wait(()=>js("!!document.querySelector('#lab-panel [data-do=toggle][data-v=immortal]')"),90000,'immortal control');
 if(await js("document.querySelector('#lab-panel [data-do=toggle][data-v=immortal]').getAttribute('aria-pressed')!=='true'")){
  await click('#lab-panel [data-do=toggle][data-v=immortal]');
  await wait(()=>js("document.querySelector('#lab-panel [data-do=toggle][data-v=immortal]')?.getAttribute('aria-pressed')==='true'"),90000,'immortal enabled');
 }
 await click('#lab-panel [data-do=close]');
 await click('[data-a=all]');
 await click('[data-a=wave]');
 await wait(()=>js("!!document.querySelector('#leftCount') || /[2-9]\\/40/.test(document.querySelector('.waveTag')?.textContent||'')"),120000,'first active wave');
 console.log('PASS first active native wave',map);
 await click('#lab-open');await click('#lab-panel [data-do=tab][data-v=battle]');
 await click('#lab-panel [data-do=lose]');await click('#lab-panel [data-do=lose]');
 await wait(()=>js("!document.querySelector('#lab-panel')?.open"),90000,'loss closes test panel');
 await wait(()=>js("!!document.querySelector('.panel.summary')&&getComputedStyle(document.querySelector('.panel.summary')).visibility==='visible'"),120000,'loss result after finale');
 await delay(500);
  assert.deepEqual(errors,[]);console.log('PASS native',map,mode,difficulty,'wave and defeat finale');
}finally{ws.close()}
