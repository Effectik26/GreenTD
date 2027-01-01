import {isHeartFamily} from "./heart-family-maps.mjs";
// Client-only presentation. Read only committed authoritative rolls; never
// interpret the prize of an unsettled roll, modify RNG, or grant a reward.
import {prizes} from "./luck.mjs";
import {greetingPhase} from "./dealer-motion.mjs";
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function heartDealerPose(s,t){
 const clock=Number(s?.elapsed||0)+Number(s?.finale||0);
 let best=null;
 function take(clip,phase,priority,key,when){
   if(phase<0||phase>=1||!Number.isFinite(phase))return;
   if(!best || priority>best.priority || (priority===best.priority&&when>best.when))
     best={clip,phase,priority,key,when};
 }
 if(isHeartFamily(s?.map)){
   for(const history of s.history??[]){
     const r=history.at(-1);if(!r||!Number.isFinite(r.at)||!Number.isFinite(r.duration)||r.duration<=0)continue;
     if(!r.done){take("cast",(clock-r.at)/r.duration,2,"classic:"+r.rollId,r.at);continue;}
     const p=prizes[r.pid];if(!p)continue;
     const clip=p.type==="loss"?"loss":(p.type==="jackpot"||r.rank>=4||(p.type==="gold"&&p.value>=300))?"jackpot":"win";
     const duration=clip==="jackpot"?3.3:clip==="loss"?1.9:1.15;
     take(clip,(clock-r.at-r.duration)/duration,clip==="jackpot"?5:clip==="loss"?4:3,"classic:"+r.rollId,r.at);
   }
   if(s.mode==="curse")for(const [i,p] of (s.curseEconomy?.players??[]).entries()){
     const r=p?.lastSpin;if(!r||!Number.isFinite(r.at)||!Number.isFinite(r.revealAt)||r.revealAt<=r.at)continue;
     const key="curse:"+i+":"+r.order;
     if(!r.done){take("cast",(clock-r.at)/(r.revealAt-r.at),2,key,r.at);continue;}
     const clip=r.id==="jackpot"?"jackpot":r.id==="goldLoss"||r.id==="penalty"?"loss":"win";
     const duration=clip==="jackpot"?3.3:clip==="loss"?1.9:1.15;
     take(clip,(clock-r.revealAt)/duration,clip==="jackpot"?5:clip==="loss"?4:3,key,r.at);
   }
 }
 if(best)return best;
 const greet=greetingPhase();if(greet>=0&&greet<1)return {clip:"greet",phase:greet};
 // Idle activity is occasional, with smooth entrance and exit. Use the
 // render clock for gestures; committed wins and losses use match time.
 const k=((Number(s?.elapsed??t)||0)%26+26)%26;
 if(k>=6&&k<11)return {clip:"coins",phase:clamp((k-6)/5)};
 if(k>=17&&k<20.4)return {clip:"stretch",phase:clamp((k-17)/3.4)};
 return {clip:"idle",phase:0};
}
