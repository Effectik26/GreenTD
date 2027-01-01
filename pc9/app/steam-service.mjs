import { GAME_KEY, validPlayMode, defaultMap } from "./public/playtest.mjs";
// Steam-specific orchestration runs only in Electron's trusted main process.
// The renderer is never allowed to call native packet APIs or choose a peer.
import {wireVersion} from "./public/protocol.mjs";
import {catalog,available} from "./public/map-catalog.mjs";
import {levels} from "./public/data.mjs";
import {STEAM_CHANNEL,MAX_STEAM_PACKET} from "./steam-transport.mjs";
export {GAME_KEY};
export const STEAM_SCHEMA=1;
const VISIBILITY={private:0,friends:1,public:2};
const sid=v=>{const s=String(v?.steamId64??v??"");return /^[1-9]\d{15,19}$/.test(s)?s:null;};
const safeName=x=>String(x??"").replace(/[\x00-\x1f<>]/g,"").trim().slice(0,40)||"VOIDWARD TD";
export function normalizePreferences(value={}){
 const n=[2,3,4].includes(Number(value.n))?Number(value.n):3;
 const mode=validPlayMode(value.mode)?value.mode:"classic";
 const difficulty=Object.keys(levels).includes(value.difficulty)?value.difficulty:"normal";
 const map=available(value.map,n)?value.map:defaultMap(n);
 return {n,mode,difficulty,map,visibility:Object.hasOwn(VISIBILITY,value.visibility)?value.visibility:"public",title:safeName(value.title)};
}
export function decodeLobby(lobby,requireOpen=true){
 try{
  const m=JSON.parse(lobby.getData("vtd")??"null");
  const id=sid(lobby.id),nativeOwner=requireOpen?null:sid(lobby.getOwner()),owner=sid(m?.owner),count=Number(lobby.getMemberCount()),limit=Number(lobby.getMemberLimit()??(requireOpen?m?.slots:0));
  if(!m||m.game!==GAME_KEY||m.schema!==STEAM_SCHEMA||m.wire!==wireVersion||!id||!owner||(nativeOwner&&nativeOwner!==owner)||(!requireOpen&&nativeOwner!==owner)||
     ![2,3,4].includes(m.slots)||!available(m.map,m.slots,m.lab===true)||!(Object.keys(levels).includes(m.difficulty)||m.lab===true&&m.difficulty==="siege")||!validPlayMode(m.mode)||
     !Object.hasOwn(VISIBILITY,m.visibility)||!Number.isSafeInteger(count)||count<1||count>4||
     !Number.isSafeInteger(limit)||limit<2||limit>4||m.slots>limit||!["opening","open","playing","closed"].includes(m.state))return null;
  if(requireOpen&&(m.state!=="open"||count>=m.slots||!/^[A-F0-9]{5}$/.test(m.code)))return null;
  return{id,owner,title:safeName(m.title),count,slots:m.slots,map:m.map,mode:m.mode,difficulty:m.difficulty,visibility:m.visibility,state:m.state,code:m.code};
 }catch{return null;}
}
export function selectQuick(rows,prefs){
 return rows.filter(r=>r.visibility==="public"&&r.mode===prefs.mode&&r.difficulty===prefs.difficulty&&r.state==="open"&&r.count<r.slots)
 .sort((a,b)=>Number(b.map===prefs.map)-Number(a.map===prefs.map)||Number(b.slots===prefs.n)-Number(a.slots===prefs.n)||b.count-a.count||a.id.localeCompare(b.id));
}
export class SteamService {
 constructor(driver,{onPacket=()=>{},onLost=()=>{},onInvite=()=>{},onClosed=()=>{}}={}){
  this.driver=driver;this.api=driver.api;this.onPacket=onPacket;this.onLost=onLost;this.onInvite=onInvite;this.onClosed=onClosed;
  this.self=sid(this.api.localplayer.getSteamId());if(!this.self)throw Error("Steam identity missing");
  this.lobby=null;this.route=null;this.meta=null;this.pending=false;this.lastMeta="";this.canJoin=null;this.members=new Set();this.lastMembers=0;this.pendingInvite=null;
  this.api.networkingUtils?.initRelayNetworkAccess?.();
  this.api.networkingMessages.onSessionRequest(req=>{
   const peer=sid(req.steamId64);
   if(peer&&this.allowed(peer,true))req.accept();else req.reject();
  });
  this.api.networkingMessages.onSessionFailed(f=>{const peer=sid(f.steamId64);if(peer&&this.route)this.onLost(peer,1006);});
  const cb=this.driver.SteamCallback?.GameLobbyJoinRequested??this.api.callback?.SteamCallback?.GameLobbyJoinRequested??8;
  this.invites=this.api.callback.register(cb,row=>{const id=sid(row.lobby_steam_id);if(id){this.pendingInvite=id;this.onInvite(id);}});
  this.timer=setInterval(()=>this.poll(),22);this.timer.unref?.();
 }
 status(){return{available:true,player:safeName(this.api.localplayer.getName()),lobby:this.route?.lobby??null,invite:this.pendingInvite,overlay:true};}
 async exclusive(fn){if(this.pending||this.route)throw Error("Сначала завершите текущую комнату.");this.pending=true;try{return await fn();}finally{this.pending=false;}}
 describe(l){const d=decodeLobby(l);if(!d)return null;const {code,owner,...view}=d;return view;}
 async search(filter={}){
  const list=await this.api.matchmaking.getLobbies();
  const mode=validPlayMode(filter.mode)?filter.mode:null;
  return list.map(l=>this.describe(l)).filter(r=>r&&r.visibility==="public"&&(!mode||r.mode===mode)).sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id)).slice(0,50);
 }
 setMeta(m){
  if(!this.lobby||this.route?.role!=="host")return;
  this.meta={...this.meta,...m};const json=JSON.stringify(this.meta);
  if(json!==this.lastMeta){if(!this.lobby.setData("vtd",json))throw Error("Steam не сохранил данные лобби");this.lastMeta=json;}
  const joinable=this.meta.state==="open"&&Number(this.lobby.getMemberCount())<this.meta.slots;
  if(joinable!==this.canJoin){if(!this.lobby.setJoinable(joinable))throw Error("Steam не изменил доступность лобби");this.canJoin=joinable;}
 }
 async createInternal(preferences){
  const p=normalizePreferences(preferences);
  const l=await this.api.matchmaking.createLobby(VISIBILITY[p.visibility],p.n);
  try{
   this.lobby=l;this.route={role:"host",lobby:sid(l.id),owner:this.self,n:p.n,map:p.map,mode:p.mode,difficulty:p.difficulty};
   if(!this.route.lobby||sid(l.getOwner())!==this.self)throw Error("Steam не назначил владельца комнаты");
   this.members=new Set([this.self]);this.lastMeta="";this.canJoin=null;this.meta={game:GAME_KEY,schema:STEAM_SCHEMA,wire:wireVersion,owner:this.self,title:p.title,slots:p.n,map:p.map,mode:p.mode,difficulty:p.difficulty,visibility:p.visibility,state:"opening",code:""};
   this.setMeta({});return {...this.route};
  }catch(e){this.leave();throw e;}
 }
 create(p){return this.exclusive(()=>this.createInternal(p));}
 async joinInternal(id){
  if(!sid(id))throw Error("Некорректный ID Steam-лобби");
  const l=await this.api.matchmaking.joinLobby(BigInt(id));
  try{
   // Steam prevents joining unjoinable/private lobbies without an invitation.
   // Still validate all metadata after joining, and always validate owner.
   const d=decodeLobby(l,false);
   if(!d||d.state!=="open"||d.count>d.slots||!/^[A-F0-9]{5}$/.test(d.code)||d.owner===this.self)throw Error("Комната закрыта, заполнена или другой версии.");
   this.lobby=l;this.route={role:"guest",lobby:d.id,owner:d.owner,code:d.code,n:d.slots,map:d.map,mode:d.mode,difficulty:d.difficulty};
   this.pendingInvite=null;this.refreshMembers();return {...this.route};
  }catch(e){try{l.leave();}catch{}this.lobby=null;this.route=null;this.members.clear();throw e;}
 }
 join(id){return this.exclusive(()=>this.joinInternal(id));}
 quick(p){return this.exclusive(async()=>{
  const prefs=normalizePreferences({...p,visibility:"public"});
  const rooms=selectQuick(await this.search({mode:prefs.mode}),prefs);
  for(const r of rooms){try{return await this.joinInternal(r.id);}catch{}}
  return this.createInternal(prefs);
 });}
 invite(){if(!this.lobby||!this.route)throw Error("Создайте или войдите в Steam-лобби.");if(this.meta?.state==="playing")throw Error("Приглашения доступны до начала матча.");this.lobby.openInviteDialog();return true;}
 refreshMembers(){
  if(!this.lobby||!this.route)return;
  const owner=sid(this.lobby.getOwner());
  const prev=this.members;this.members=new Set(this.lobby.getMembers().map(sid).filter(Boolean));
  if(owner!==this.route.owner||!this.members.has(this.self)||!this.members.has(owner)){
   // Existing authority cannot migrate safely. Never elect new simulation host.
   this.leave();this.onClosed("Ведущий покинул Steam-лобби. Создайте новую комнату.");return;
  }
  for(const peer of prev)if(peer!==this.self&&!this.members.has(peer))this.onLost(peer,4003);
  if(this.route?.role==="host"&&this.meta)this.setMeta({});
 }
 allowed(peer,fresh=false){
  if(!this.route||!peer||peer===this.self)return false;
  if(fresh){try{this.refreshMembers();}catch{return false;}}
  return !!this.route&&this.members.has(peer)&&(this.route.role==="host"||peer===this.route.owner);
 }
 poll(){
  if(!this.route)return;
  try{
   const now=Date.now();if(now-this.lastMembers>=300){this.lastMembers=now;this.refreshMembers();}
   if(!this.route)return;
   const rows=this.api.networkingMessages.receiveMessagesOnChannel(STEAM_CHANNEL,32);
   for(const r of rows){
    const peer=sid(r.steamId64);const bytes=Buffer.from(r.data??[]);
    if(bytes.length>MAX_STEAM_PACKET||bytes.length===0||!this.allowed(peer,!this.members.has(peer)))continue;
    this.onPacket(peer,new Uint8Array(bytes));
   }
  }catch(e){if(this.route){this.leave();this.onClosed("Связь со Steam прервана. Создайте комнату заново.");}}
 }
 send(peer,bytes){
  if(!this.allowed(peer,!this.members.has(peer)))return false;
  const b=Buffer.from(bytes);if(!b.length||b.length>MAX_STEAM_PACKET)return false;
  try{this.api.networkingMessages.sendMessageToUser(BigInt(peer),8,b,STEAM_CHANNEL);return true;}catch{this.onLost(peer,1006);return false;}
 }
 syncFrame(f){
  if(this.route?.role!=="host"||!f?.steam)return;
  try{
   const slots=Math.min(this.route.n,f.n??this.route.n);
   // Never advertise more seats than the lobby capacity.
   this.setMeta({state:f.s?"playing":"open",code:f.code,map:f.map,mode:f.mode,difficulty:f.difficulty,slots,lab:!!f.lab});
  }catch{this.leave();this.onClosed("Не удалось обновить Steam-лобби.");}
 }
 leave(){
  const l=this.lobby,route=this.route;
  this.lobby=null;this.route=null;this.meta=null;this.lastMeta="";this.canJoin=null;this.members.clear();
  if(l){if(route?.role==="host"){try{l.setJoinable(false);l.setData("vtd",JSON.stringify({game:GAME_KEY,state:"closed"}));}catch{}}
   try{l.leave();}catch{}}
 }
 close(){clearInterval(this.timer);this.leave();try{this.invites?.disconnect();}catch{}try{this.driver.shutdown?.();}catch{}}
}
