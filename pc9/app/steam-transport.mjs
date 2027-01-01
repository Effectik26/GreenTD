// SteamNetworkingMessages is reliable and message-oriented. Adapt it to the
// same bounded EventEmitter contract used by the existing host and client.
// No IP socket is opened for Steam rooms and no network ID is trusted from JS
// in the renderer. The main process supplies authenticated lobby member IDs.
import {EventEmitter} from "node:events";
import {randomBytes} from "node:crypto";
import {deflateRawSync,inflateRawSync} from "node:zlib";
import {wireVersion} from "./public/protocol.mjs";
export const STEAM_CHANNEL=4242;
export const MAX_STEAM_PACKET=480*1024;
const MAX_STATE=1024*1024, MAX_CMD=3072, HEADER=31;
const MAGIC=Buffer.from([0x56,0x54,0x44,0x53,wireVersion]);
const OPEN=1,ACK=2,DATA=3,ZIP=4,CLOSE=5;
const validPeer=s=>typeof s==="string"&&/^[1-9]\d{15,19}$/.test(s);
function frame(kind,nonce,lobby,bytes=Buffer.alloc(0)){
 const b=Buffer.allocUnsafe(HEADER+bytes.length);MAGIC.copy(b);b[5]=kind;
 Buffer.from(nonce,"hex").copy(b,6);b[22]=0;b.writeBigUInt64BE(BigInt(lobby),23);bytes.copy(b,HEADER);
 return b;
}
function parse(raw,lobby){
 const b=Buffer.from(raw);
 if(b.length<HEADER||b.length>MAX_STEAM_PACKET||!b.subarray(0,5).equals(MAGIC)||b[22]!==0||b.readBigUInt64BE(23)!==BigInt(lobby))return null;
 const kind=b[5],nonce=b.subarray(6,22).toString("hex"),body=b.subarray(HEADER);
 if(kind<OPEN||kind>CLOSE)return null;
 if((kind===OPEN||kind===ACK)&&body.length!==0)return null;
 if(kind===CLOSE&&body.length>4)return null;
 return {kind,nonce,body};
}
class SteamEnd extends EventEmitter{
 constructor(bus,peer,nonce,host){super();this.bus=bus;this.peer=peer;this.nonce=nonce;this.host=host;this.local=false;this.connected=true;this.readyState=host?1:0;this.bufferedAmount=0;}
 send(text,done){
  if(this.readyState!==1)return;
  let payload=Buffer.from(text),kind=DATA;
  if(!payload.length||payload.length>(this.host?MAX_STATE:MAX_CMD)){this.terminate();return;}
  if(this.host&&payload.length>=650){payload=deflateRawSync(payload,{level:2});kind=ZIP;}
  if(payload.length+HEADER>MAX_STEAM_PACKET){this.terminate();return;}
  this.bus.transmit(this.peer,frame(kind,this.nonce,this.bus.lobby,payload));
  queueMicrotask(()=>done?.());
 }
 close(code=1000){if(this.readyState>=2)return;this.bus.transmit(this.peer,frame(CLOSE,this.nonce,this.bus.lobby,Buffer.from(String(code))));this.finish(code);}
 terminate(){this.close(1006);}
 finish(code=1006){if(this.readyState>=2)return;this.readyState=3;this.bus.drop(this);queueMicrotask(()=>this.emit("close",code));}
 receive(packet){
  if(packet.kind===CLOSE){this.finish(Number(packet.body.toString())||1000);return;}
  if(!this.host&&packet.kind===ACK&&this.readyState===0){this.readyState=1;this.emit("open");return;}
  if(this.readyState!==1||![DATA,ZIP].includes(packet.kind))return;
  try{
   if(this.host&&packet.kind===ZIP)throw Error("compressed client command");
   const limit=this.host?MAX_CMD:MAX_STATE;
   const b=packet.kind===ZIP?inflateRawSync(packet.body,{maxOutputLength:limit}):packet.body;
   if(!b.length||b.length>limit)throw Error("oversize");
   this.emit("message",b.toString("utf8"));
  }catch{this.terminate();}
 }
}
export function makeSteamTransport(send,{role,owner,lobby,maxPeers=3}){
 if(!["host","guest"].includes(role)||!validPeer(owner)||!validPeer(lobby)||BigInt(lobby)>0xffffffffffffffffn)throw Error("Invalid Steam route");
 const sockets=new Map();let accept=null,stopped=false;
 const bus={lobby,
  transmit(peer,bytes){if(!stopped)send(peer,new Uint8Array(bytes));},
  drop(end){if(sockets.get(end.peer)===end)sockets.delete(end.peer);},
  receive(peer,raw){
   if(stopped||!validPeer(peer))return;
   const p=parse(raw,lobby);if(!p)return;
   const old=sockets.get(peer);
   if(role==="host"&&accept&&p.kind===OPEN){
    if(old?.nonce===p.nonce){bus.transmit(peer,frame(ACK,p.nonce,lobby));return;}
    if(!old&&sockets.size>=maxPeers){bus.transmit(peer,frame(CLOSE,p.nonce,lobby,Buffer.from("4003")));return;}
    old?.finish(4001);const end=new SteamEnd(bus,peer,p.nonce,true);sockets.set(peer,end);
    accept(end);bus.transmit(peer,frame(ACK,p.nonce,lobby));return;
   }
   if(role==="guest"&&peer!==owner)return;
   if(old?.nonce===p.nonce)old.receive(p);
  },
  lost(peer,code=1006){sockets.get(peer)?.finish(code);},
  async listen(onAccept){if(role!=="host"||accept||stopped)throw Error("Steam host already started");accept=onAccept;return{port:0,server:{close(){bus.stop();}}};},
  dial(){if(role!=="guest"||stopped)throw Error("Steam route is closed");sockets.get(owner)?.finish();const end=new SteamEnd(bus,owner,randomBytes(16).toString("hex"),false);sockets.set(owner,end);queueMicrotask(()=>bus.transmit(owner,frame(OPEN,end.nonce,lobby)));return end;},
  stop(){if(stopped)return;for(const end of [...sockets.values()])end.close(4003);stopped=true;accept=null;sockets.clear();}
 };
 return bus;
}
