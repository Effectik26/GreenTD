import assert from "node:assert/strict";
import {makeSteamTransport,STEAM_CHANNEL,MAX_STEAM_PACKET} from "./steam-transport.mjs";
import {SteamService,decodeLobby,normalizePreferences} from "./steam-service.mjs";
import {authority} from "./authority.mjs";
import {wireVersion,decode} from "./public/protocol.mjs";
import {setTimeout as delay} from "node:timers/promises";
const ids=["76561198000000001","76561198000000002","76561198000000003","76561198000000004","76561198000000005"];
const outsider=ids[4], hostId=ids[0];
const mockLobbies=new Map(), drivers=new Map();
let sequence=109775240000000000n;
function driver(self){
 const d={self,queue:[],request:null,failed:null,callback:null,invited:null};
 function view(l){
  return {id:BigInt(l.id),getOwner:()=>({steamId64:BigInt(l.owner)}),getMemberCount:()=>BigInt(l.members.size),getMemberLimit:()=>BigInt(l.limit),
   getMembers:()=>[...l.members].map(steamId64=>({steamId64:BigInt(steamId64)})),getData:k=>l.data[k]??null,
   setData(k,v){if(l.owner!==self)return false;l.data[k]=v;return true;},
   setJoinable(v){if(l.owner!==self)return false;l.joinable=v;return true;},
   openInviteDialog(){d.invited=l.id;},
   leave(){l.members.delete(self);if(l.owner===self){l.owner=[...l.members][0]??"0";l.joinable=false;}if(!l.members.size)mockLobbies.delete(l.id);}
  };
 }
 d.api={
  localplayer:{getSteamId:()=>({steamId64:BigInt(self)}),getName:()=>"User "+self.slice(-1)},
  networkingUtils:{initRelayNetworkAccess(){}},
  callback:{register(_k,fn){d.callback=fn;return{disconnect(){}};}},
  matchmaking:{
   async createLobby(type,limit){const l={id:String(++sequence),owner:self,type,limit,members:new Set([self]),joinable:true,data:{}};mockLobbies.set(l.id,l);return view(l);},
   async getLobbies(){return [...mockLobbies.values()].filter(l=>l.type===2).map(view);},
   async joinLobby(id){const l=mockLobbies.get(String(id));if(!l||!l.joinable||l.members.size>=l.limit)throw Error("full");l.members.add(self);return view(l);}
  },
  networkingMessages:{
   onSessionRequest(fn){d.request=fn;},onSessionFailed(fn){d.failed=fn;},
   sendMessageToUser(id,flags,data,channel){assert.equal(flags,8);assert.equal(channel,STEAM_CHANNEL);assert(data.length<=MAX_STEAM_PACKET);
    const target=drivers.get(String(id));if(!target)throw Error("offline");
    let accepted=false;target.request?.({steamId64:BigInt(self),accept(){accepted=true;return true;},reject(){accepted=false;}});
    if(accepted)target.queue.push({steamId64:BigInt(self),data:Buffer.from(data),channel});
   },
   receiveMessagesOnChannel(channel,max){assert.equal(channel,STEAM_CHANNEL);return d.queue.splice(0,max);}
  }
 };
 drivers.set(self,d);return d;
}
const hostDriver=driver(hostId),guestDrivers=ids.slice(1,4).map(driver),badDriver=driver(outsider);
const buses=new Map(),closed=[];
const serviceOf=(d)=>new SteamService(d,{onPacket:(peer,b)=>buses.get(d.self)?.receive(peer,b),onLost:(peer,c)=>buses.get(d.self)?.lost(peer,c),onClosed:m=>closed.push(m),onInvite:id=>{d.invited=id;}});
const h=serviceOf(hostDriver),guests=guestDrivers.map(serviceOf),bad=serviceOf(badDriver),all=[h,...guests,bad];
const awaitUntil=async(fn,label)=>{const end=Date.now()+7000;while(Date.now()<end){const v=fn();if(v)return v;await delay(15);}throw Error(label);};
const connect=async(end,initial)=>{
 const messages=[];end.on("message",s=>{const m=JSON.parse(s);messages.push(m);if(m.op==="snapshot"||m.op==="purchase")end.send(JSON.stringify({op:"received",seq:m.seq}));});
 end.once("open",()=>end.send(JSON.stringify({...initial,wire:wireVersion})));
 const welcome=await awaitUntil(()=>messages.find(x=>x.op==="welcome"),"welcome timeout");
 await awaitUntil(()=>messages.find(x=>x.op==="snapshot"),"snapshot timeout");
 return {messages,welcome,end};
};
let auth;
try{
 assert(normalizePreferences({n:4,map:"solo"}).map==="pass");
 const route=await h.create({n:4,map:"pass",mode:"curse",difficulty:"normal",visibility:"public",title:"Public test"});
 assert.equal((await bad.search()).length,0,"opening lobby not advertised");
 const hb=makeSteamTransport((p,b)=>h.send(p,b),{role:"host",owner:hostId,lobby:route.lobby,maxPeers:3});buses.set(hostId,hb);
 auth=await authority(4,{steamTransport:hb});assert.equal(auth.port,0,"no LAN listener for Steam");
 const local=await connect(auth.local(),{op:"create",n:4,map:"pass",mode:"curse",difficulty:"normal",name:"Host"});
 const snap=local.messages.find(m=>m.op==="snapshot");assert(snap.steam&&snap.lan);
 h.syncFrame(snap);
 let search=await guests[0].search({mode:"curse"});assert.equal(search.length,1);assert.equal(search[0].count,1);assert.equal(search[0].slots,4);assert.equal((await guests[0].search({mode:"classic"})).length,0);
 h.invite();assert.equal(hostDriver.invited,route.lobby);
 guestDrivers[0].callback({lobby_steam_id:BigInt(route.lobby)});assert.equal(guests[0].status().invite,route.lobby);
 const connected=[];
 for(let i=0;i<3;i++){
  const g=guests[i],r=i===0?await g.quick({n:4,map:"pass",mode:"curse",difficulty:"normal"}):await g.join(route.lobby);
  assert.equal(r.role,"guest");assert.equal(r.owner,hostId);
  const b=makeSteamTransport((p,payload)=>g.send(p,payload),{role:"guest",owner:hostId,lobby:route.lobby});buses.set(ids[i+1],b);
  connected.push(await connect(b.dial(),{op:"join",code:r.code,name:"Guest"+i}));
 }
 assert.equal((await bad.search()).length,0,"full lobby excluded");
 assert(!bad.send(hostId,new Uint8Array([1,2,3])),"nonmembers denied");
 const newSnap=()=>local.messages.filter(x=>x.op==="snapshot").at(-1);
 await awaitUntil(()=>newSnap()?.players?.length===4,"four players");
 for(const c of connected)c.end.send(JSON.stringify({op:"clientReady",wire:wireVersion}));
 await awaitUntil(()=>newSnap()?.players.every(p=>p.ready),"ready all");
 local.end.send(JSON.stringify({op:"start",wire:wireVersion}));
 const live=await awaitUntil(()=>newSnap()?.s&&newSnap(),"real match start");
 h.syncFrame(live);assert.equal((await bad.search()).length,0,"in-progress closed");
 const mid=live.matchId;
 for(const c of [local,...connected])c.end.send(JSON.stringify({op:"startAck",matchId:mid,wire:wireVersion}));
 await awaitUntil(()=>newSnap()?.s&&!newSnap()?.s.sync,"sync handshake");
 // Host and guests see the same real authoritative four-lane state.
 for(const c of connected){
  const f=await awaitUntil(()=>c.messages.filter(m=>m.op==="snapshot").find(m=>m.matchId===mid&&m.s&&!m.s.sync),"guest frame");
  const state=decode(structuredClone(f)).s;assert.equal(state.n,4);assert.equal(state.map,"pass");
 }
 // Build from actual guest, host validates owner and broadcasts purchase.
 const first=connected[0];
 first.end.send(JSON.stringify({op:"build",id:20,k:0,branch:0,opId:1,matchId:mid,wire:wireVersion}));
 await awaitUntil(()=>newSnap()?.s?.built?.["20"]||local.messages.find(m=>m.op==="purchase"&&m.edits?.["20"]),"guest tower purchase");
 // Deliberate reconnect reuses guest token and never duplicates seat.
 const session=first.welcome;first.end.close(1006);await delay(150);
 const rb=buses.get(ids[1]);const resumed=await connect(rb.dial(),{op:"join",code:session.code,i:session.i,token:session.token,name:"Guest0"});
 assert.equal(resumed.welcome.i,session.i);assert.equal(resumed.welcome.token,session.token);
 auth.stop();await delay(80);h.leave();await awaitUntil(()=>closed.length>=1,"owner departure");
 console.log("Steam fake SDK + real authority: search, public/full/in-progress filters, quick join, invite callback, no TCP, 4 peers, ready/sync, guest build, reconnect and owner departure passed.");
 const privateRoom=await bad.create({n:2,visibility:"private",mode:"classic",map:"duo"});
 assert(privateRoom.role==="host");assert.equal((await h.search()).length,0);
 bad.leave();
 // Quick play creates a public lobby when all compatible rooms are absent.
 const quick=await h.quick({n:2,map:"duo",mode:"classic",difficulty:"easy"});assert.equal(quick.role,"host");assert.equal(quick.map,"duo");
 h.leave();console.log("Private exclusion, settings validation and quick create fallback passed.");
}finally{auth?.stop();for(const v of all)v.close();for(const b of buses.values())b.stop();}
