import assert from "node:assert/strict";
import {resolve,join} from "node:path";
import {mkdtempSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {steamAccountDirectory,steamAchievementDefinitions,createSteamAchievementSync} from "./steam-progress.mjs";
import {openStore} from "./profile-store.mjs";
import {achievementDefinitions} from "./public/achievements.mjs";

const ACCOUNT="76561198027391269",OTHER="76561200000000001",APP=123456;
const base=mkdtempSync(join(tmpdir(),"vtd-steam-profile-"));
try {
 const a=steamAccountDirectory(base,APP,ACCOUNT),b=steamAccountDirectory(base,APP,OTHER);
 assert.equal(a,join(base,"steam-profiles",ACCOUNT));assert.equal(b,join(base,"steam-profiles",OTHER));
 for(const bad of ["../escape","7656119802739126x","99999999999999999","1234",null])assert.equal(steamAccountDirectory(base,APP,bad),null);
 for(const bad of [480,0,null,APP+.1])assert.equal(steamAccountDirectory(base,bad,ACCOUNT),null);
 const local=openStore(base),one=openStore(a),two=openStore(b);
 const lp=local.init("Local"),p1=one.init("One"),p2=two.init("Two");
 assert.equal(new Set([lp.id,p1.id,p2.id]).size,3);assert.equal(one.change("name","Changed").name,"Changed");
 assert.equal(openStore(a).init().name,"Changed");assert.equal(openStore(b).init().name,"Two");assert.equal(openStore(base).init().name,"Local");
 for(const d of [base,a,b])assert.ok(existsSync(join(d,"profile.json"))&&existsSync(join(d,"profile.backup.json")));
 assert.equal(achievementDefinitions.length,121);assert.equal(steamAchievementDefinitions.length,100);
 assert.equal(new Set(steamAchievementDefinitions.map(d=>d.apiName)).size,100);
 const rows=steamAchievementDefinitions.slice(0,6),names=rows.map(r=>r.apiName),activated=[],state=new Set();
 let id=ACCOUNT,ready=false,t=1000,accept=true;
 const api={localplayer:{getSteamId:()=>({steamId64:BigInt(id)})},achievement:{
  names:()=>ready?names:[],
  getInfo:n=>({unlocked:state.has(n)}),activate:n=>{activated.push(n);return accept;}
 }};
 assert.equal(createSteamAchievementSync({api,appId:480,authenticatedId:ACCOUNT,enabled:true}),null);
 assert.equal(createSteamAchievementSync({api,appId:APP,authenticatedId:ACCOUNT,enabled:false}),null);
 const sync=createSteamAchievementSync({api,appId:APP,authenticatedId:ACCOUNT,enabled:true,now:()=>t,retryMs:60000,batch:2});
 sync.observe({achievements:{earned:[rows[0].id,rows[1].id,rows[2].id,rows[3].id,"legacy-1","not-a-real-id"],claimed:[rows[4].id]}});
 assert.equal(sync.tick().submitted,0);ready=true;
 assert.equal(sync.tick().submitted,2);assert.deepEqual(activated,names.slice(0,2));
 assert.equal(sync.tick().submitted,2);assert.deepEqual(activated,names.slice(0,4));
 assert.equal(sync.tick().submitted,0);state.add(names[0]);assert.equal(sync.tick().confirmed,1);
 // The second Steam account cannot send this account's earned progress.
 id=OTHER;t+=61000;assert.equal(sync.tick().submitted,0);assert.equal(activated.length,4);
 id=ACCOUNT;accept=false;assert.equal(sync.tick().submitted,0);assert.equal(activated.length,6);
 assert.equal(sync.tick().submitted,0);assert.equal(activated.length,7);
 assert.equal(sync.tick().submitted,0);assert.equal(activated.length,7);
 assert.ok(!activated.includes(names[4]));
} finally { rmSync(base,{recursive:true,force:true}); }
console.log("Steam account-scoped saves: isolated 2 Steam accounts + local, valid IDs, backup and reload. Steam achievements: 100 stable mappings, only earned, asynchronous confirmation, throttling, retry, wrong-account & 480/disabled guards PASS (fake SDK).");
