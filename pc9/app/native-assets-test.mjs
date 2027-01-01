import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import vm from "node:vm";

// Run the actual production main process handler with only Electron window and
// IPC plumbing stubbed. Its actual file reads, URL parsing, policy, response
// headers and bytes are exercised; no parallel HTTP test server is used.
const root=path.dirname(fileURLToPath(import.meta.url)),req=createRequire(import.meta.url);
let handler,readyError;
const noop=()=>{};
class Window {
  webContents={on:noop,setWindowOpenHandler:noop};
  on=()=>{};once=()=>{};loadURL=()=>Promise.resolve();
}
const electron={
  app:{setName:noop,setAppUserModelId:noop,commandLine:{appendSwitch:noop},whenReady:()=>Promise.resolve(),getPath:()=>root,on:noop,quit:noop,exit:code=>{readyError=code}},
  BrowserWindow:Window,protocol:{registerSchemesAsPrivileged:noop,handle:(scheme,fn)=>{assert.equal(scheme,"vale");handler=fn}},
  ipcMain:{handle:noop,on:noop},session:{defaultSession:{setPermissionRequestHandler:noop,setPermissionCheckHandler:noop,webRequest:{onBeforeRequest:noop}}},
  Menu:{setApplicationMenu:noop},dialog:{showErrorBox:(_,msg)=>{readyError=msg}},clipboard:{}
};
const sandbox={require:n=>n==="electron"?electron:n==="./profile-store.mjs"?{openStore:()=>({flush:noop})}:req(n),__dirname:root,console,URL,Response,setTimeout,process:{argv:[],env:{}}};
vm.runInNewContext(await readFile(path.join(root,"main.cjs"),"utf8"),sandbox,{filename:"main.cjs"});
await new Promise(setImmediate);
assert.equal(readyError,undefined);
assert.equal(typeof handler,"function");
let count=0;
for(const dir of ["talent-icons","talent-backdrops","achievement-icons","talent-ui-art","talent-ui-clean"]){
 for(const f of await readdir(path.join(root,"public",dir))){
  assert.match(f,/^[\w-]+\.webp$/);
  const result=await handler({method:"GET",url:"vale://game/"+dir+"/"+f});
  assert.equal(result.status,200,dir+"/"+f);
  assert.equal(result.headers.get("content-type"),"image/webp");
  assert.equal(result.headers.get("x-content-type-options"),"nosniff");
  assert.match(result.headers.get("content-security-policy"),/default-src 'none'/);
  assert.deepEqual(Buffer.from(await result.arrayBuffer()),await readFile(path.join(root,"public",dir,f)));
  count++;
 }
}
assert.equal(count,79);
for(const [url,method] of [
 ["vale://other/talent-icons/might.webp","GET"],
 ["vale://game/talent-icons/might.webp","POST"],
 ["vale://game/talent-icons/missing.webp","GET"],
 ["vale://game/talent-icons/main.cjs","GET"],
 ["vale://game/talent-icons/extra/might.webp","GET"],
 ["vale://game/talent-icons/%2e%2e%2fmain.cjs","GET"],
 ["vale://game/talent-icons%2fmight.webp","GET"],
 ["vale://game/no-such-dir/might.webp","GET"],
 ["vale://game/achievement-icons/%2e%2e%2f%2e%2e%2fmain.cjs","GET"]
])assert.equal((await handler({method,url})).status,404,url);
const track=await handler({method:"GET",url:"vale://game/crystal.flac"});
assert.equal(track.status,200);
assert.equal(track.headers.get("content-type"),"audio/flac");
const recording=Buffer.from(await track.arrayBuffer());
assert.equal(recording.slice(0,4).toString(),"fLaC");
assert.equal((await import("node:crypto")).createHash("sha256").update(recording).digest("hex"),"1234952a21a7520249dfdccf537efda67416dcc6ed4e6db9b07b3f2a3ba0fc5b");
const flat=await handler({method:"GET",url:"vale://game/index.html"});
assert.equal(flat.status,200);
for(const f of ["voidward-menu.webp","voidward-logo.webp","voidward-frame.webp","voidward-avatar.webp","voidward-menu.css","voidward-screens.css","training.css","training-ui.mjs","steam-ui.css","steam-ui.mjs","i18n.mjs","i18n-content-en.mjs","localization-fonts.css","locale-latin-ext.woff2","locale-arabic.woff2","locale-hindi.woff2","locale-thai.woff2","locale-ja.woff2","locale-ko.woff2","locale-zh.woff2"]){
 const result=await handler({method:"GET",url:"vale://game/"+f});
 assert.equal(result.status,200,f);
 assert.deepEqual(Buffer.from(await result.arrayBuffer()),await readFile(path.join(root,"public",f)));
}
for(const f of ["boss-models/boss-0.glb","abyss-models/lord.glb"]){
 const result=await handler({method:"GET",url:"vale://game/"+f});
 // Some model files are materialized by stage.py, not present in a bare source checkout.
 const expected=await readFile(path.join(root,"public",f)).catch(e=>{if(e.code==="ENOENT")return null;throw e;});
 assert.equal(result.status,expected?200:404,f);
 if(expected)assert.deepEqual(Buffer.from(await result.arrayBuffer()),expected);
}
console.log("Native vale:// production handler: "+count+" actual UI WebP files with exact bytes; nine blocked path/method/origin cases and existing flat/model assets verified.");
