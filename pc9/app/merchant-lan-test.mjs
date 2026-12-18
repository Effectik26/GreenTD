import assert from "node:assert/strict";
import { once } from "node:events";
import { registerHooks } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";
import { dial } from "./transport.mjs";
import { decode, wireVersion } from "./public/protocol.mjs";
const authorityURL=new URL("./authority.mjs",import.meta.url).href;
const hook=registerHooks({load(url,context,next){
 const entry=next(url,context);
 if(url!==authorityURL)return entry;
 const source=String(entry.source);
 assert(source.includes("r.s.sync = true;"));
 return {...entry,source:source.replace("r.s.sync = true;","r.s.sync = true; globalThis.traderQaState = r.s;")};
}});
const {authority}=await import("./authority.mjs");hook.deregister();
const poll=async(fn,label)=>{
 const end=Date.now()+5000;
 do{if(fn())return;await sleep(15);}while(Date.now()<end);
 throw Error("Timeout: "+label);
};
function peer(ws){
 const c={ws,errors:[],serial:0,send:m=>ws.send(JSON.stringify(m))};
 ws.on("message",raw=>{
  const m=decode(JSON.parse(raw));
  if(m.op==="snapshot"){ c.frame=m;c.send({op:"received",seq:m.seq}); }
  else if(m.op==="welcome")c.welcome=m;
  else if(m.op==="error")c.errors.push(m.message);
 });
 c.act=(op,args={})=>c.send({op,opId:++c.serial,matchId:c.frame.matchId,...args});
 c.s=()=>c.frame?.s;
 return c;
}
const server=await authority(4);
try {
 const host=peer(server.local());await once(host.ws,"open");
 host.send({op:"create",wire:wireVersion,n:4,map:"south-study",name:"Ведущий"});
 await poll(()=>host.welcome && host.frame,"host lobby");
 const guest=peer(dial("127.0.0.1",server.port));await once(guest.ws,"open");
 guest.send({op:"join",wire:wireVersion,code:host.welcome.code,name:"Гость"});
 await poll(()=>guest.frame,"guest joins");
 guest.send({op:"gate",gate:3});
 await poll(()=>host.frame.players[1]?.gate===3,"non-adjacent gate");
 guest.send({op:"clientReady"});
 await poll(()=>host.frame.players[1]?.ready,"ready");
 host.send({op:"start"});
 await poll(()=>host.s()?.sync&&guest.s()?.sync,"server match");
 const s=globalThis.traderQaState;
 Object.assign(s,{w:5,phase:"fight",left:0,merchantRandom:()=>.13});
 s.gold.fill(2500);
 for(const c of [host,guest])c.send({op:"startAck",matchId:c.frame.matchId});
 await poll(()=>host.s()?.merchant?.wave===5&&guest.s()?.merchant?.wave===5,"stock shared");
 const first=host.s().merchant, previous=first.offers.map(x=>x.type+(x.id??x.k));
 assert.deepEqual(first,guest.s().merchant);
 assert.equal(first.offers.length,5);
 assert.equal(first.pricePercent,100);
 assert.equal(first.offers.filter(x=>x.type==="gear").length,3);
 const slot=first.offers.findIndex(x=>x.type==="gear");
 const listing=first.offers[slot], gold=[...s.gold];
 host.act("merchantBuy",{wave:5,slot});
 guest.act("merchantBuy",{wave:5,slot});
 await poll(()=>[host,guest].every(c=>c.s()?.merchant.bought.every(x=>x.includes(slot))),"both buyers saw confirmation");
 for(const c of [host,guest]){
  assert.deepEqual(c.s().gold,gold.map(v=>v-listing.price));
  assert.deepEqual(c.s().bags.map(x=>x.length),[1,1]);
  for(const [i,ids] of c.s().bags.entries())assert.deepEqual(c.s().items[ids[0]],{id:ids[0],k:listing.k,owner:i});
 }
 guest.act("merchantBuy",{wave:5,slot});
 await poll(()=>guest.errors.length===1,"same player cannot buy twice");
 assert.deepEqual(s.gold,gold.map(v=>v-listing.price));
 const elapsed=s.elapsed;
 await poll(()=>guest.s().elapsed>=elapsed+.75,"visit timer replicated outside combat");
 Object.assign(s,{w:10,phase:"fight",left:0,units:[],elapsed:s.merchant.until+.25});
 await poll(()=>[host,guest].every(c=>c.s()?.merchant?.wave===10),"next merchant and abyss");
 const next=guest.s().merchant;
 assert.equal(guest.s().abyss?.status,"offer");
 assert.equal(next.pricePercent,110);
 assert(next.offers.every(x=>!previous.includes(x.type+(x.id??x.k))));
 assert.deepEqual(next.bought,[[],[]]);
 guest.act("merchantBuy",{wave:5,slot});
 await poll(()=>guest.errors.length===2,"stale visit rejected");
 assert.equal(s.bags[1].length,1);
 console.log("Merchant in real two-seat TCP: shared stock, independent same-slot purchases, gold and item sync, no replay, live timer, next stock +10%, with Abyss");
} finally{server.stop();}
