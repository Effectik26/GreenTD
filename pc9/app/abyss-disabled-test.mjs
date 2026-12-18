import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const configURL=new URL("./public/abyss-config.mjs",import.meta.url).href;
const hook=registerHooks({load(url,ctx,next){
 const value=next(url,ctx);
 if(url!==configURL)return value;
 const source=String(value.source);
 assert(source.includes("enabled: true"));
 return {...value,source:source.replace("enabled: true","enabled: false")};
}});
const { game, tick, command }=await import("./game.mjs");
const { abyssConfig }=await import("./public/abyss-config.mjs");
hook.deregister();
assert(!abyssConfig.enabled);
for(const w of abyssConfig.checkpoints){
 const s=game(1);
 Object.assign(s,{w,phase:"fight",left:0});
 tick(s);
 assert.equal(s.phase,"prep");
 assert.equal(s.abyss,undefined);
 assert.equal(s.countdown,15);
 assert(!command(s,0,{op:"abyssPropose",level:1,wave:w}));
 assert(command(s,0,{op:"wave"}));
 assert.equal(s.w,w+1);
}
console.log("Abyss disabled: no offer or new commands after 10/20/30; untouched prep and wave progression");
