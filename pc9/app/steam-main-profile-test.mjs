import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import {createRequire} from "node:module";

const body=await readFile(new URL("./main.cjs",import.meta.url),"utf8");
const req=createRequire(import.meta.url),root=path.dirname(new URL(import.meta.url).pathname);
const base=path.resolve("test-userData-no-files"),account="76561198027391269";
async function test(config,{subscribed=true}={}){
 let scope,error,enabled=false,listener,steamOpened=false;
 const noop=()=>{};
 class Window{webContents={on:noop,setWindowOpenHandler:noop};on=()=>{};once=()=>{};loadURL=()=>Promise.resolve()}
 const electron={
  app:{setName:noop,setAppUserModelId:noop,commandLine:{appendSwitch:noop},whenReady:()=>Promise.resolve(),getPath:()=>base,on:noop,quit:noop,exit:code=>{error=code}},
  BrowserWindow:Window,protocol:{registerSchemesAsPrivileged:noop,handle:noop},
  ipcMain:{handle:(name,fn)=>{if(name==="game:profile")listener=fn;},on:noop},
  session:{defaultSession:{setPermissionRequestHandler:noop,setPermissionCheckHandler:noop,webRequest:{onBeforeRequest:noop}}},
  Menu:{setApplicationMenu:noop},dialog:{showErrorBox:(_,msg)=>{error=msg}},clipboard:{}};
 const api={apps:{isSubscribedApp:()=>subscribed}};
 const sandbox={require:n=>{
  if(n==="electron")return electron;
  if(n==="node:fs")return{readFileSync:()=>JSON.stringify(config)};
  if(n===path.join(root,"steam-native"))return{init:()=>api,shutdown:noop};
  if(n==="./steam-service.mjs")return{SteamService:class{constructor(){this.self=account;steamOpened=true}close(){}}};
  if(n==="./steam-progress.mjs"){const actual=req(n);return{...actual,createSteamAchievementSync:args=>{enabled=args.enabled;return null}};}
  if(n==="./profile-store.mjs")return{openStore:dir=>{scope=dir;return{flush:noop}}};
  return req(n);
 },__dirname:root,console,URL,Response,setTimeout,clearInterval,setInterval,process:{argv:[],env:{}}};
 vm.runInNewContext(body,sandbox,{filename:"main.cjs"});
 await new Promise(setImmediate);assert.equal(error,undefined);assert.equal(typeof listener,"function");
 return{scope,enabled,steamOpened};
}
assert.deepEqual(await test({appId:null,achievementsEnabled:false}),{scope:base,enabled:false,steamOpened:false});
assert.deepEqual(await test({appId:123456,achievementsEnabled:true}),{scope:path.join(base,"steam-profiles",account),enabled:true,steamOpened:true});
assert.deepEqual(await test({appId:123456,achievementsEnabled:false}),{scope:path.join(base,"steam-profiles",account),enabled:false,steamOpened:true});
assert.deepEqual(await test({appId:123456,achievementsEnabled:true},{subscribed:false}),{scope:base,enabled:false,steamOpened:false});
assert.deepEqual(await test({appId:480,developmentAppId480:true,achievementsEnabled:true}),{scope:base,enabled:false,steamOpened:true});
console.log("Actual Electron main boot with narrow fake SDK: normal local path, authenticated per-account Steam path, enable gate, access-denied and 480 fallback PASS");
