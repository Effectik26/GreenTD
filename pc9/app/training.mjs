// Local tutorial only. Ordinary classic/Curse matches never acquire this state.
// With prep time frozen, a newcomer may read or experiment at their own pace.
export const trainingMap = Object.freeze({ id:"training", base:"heart-solo", difficulty:"easy", waves:2 });
export function initTraining(s){
 s.training={id:trainingMap.id,stage:"intro",total:trainingMap.waves};
 s.gold[0]=500;
 s.countdown=0;
}
export function trainingCommand(s,m){
 const stage=s.training.stage;
 if(m.op==="trainingNext"){
  const next={intro:"archer",scout:"wave2",recap:"done"}[stage];
  if(!next||s.phase!=="prep")return false;
  s.training.stage=next;return true;
 }
 return null;
}
export function trainingAllows(s,m){
 if(!s.training)return true;
 const stage=s.training.stage;
 if(["pause","chat"].includes(m.op))return true;
 if(stage==="done"||stage==="recap"||stage==="intro"||stage==="scout")return false;
 if(m.op==="build")return stage==="archer"?m.k===0:stage==="ice"?m.k===2:true;
 if(m.op==="up")return ["upgrade","wave2","fight2","fight1"].includes(stage);
 if(m.op==="wave")return (stage==="wave1"&&Object.values(s.built).some(t=>t.k===0)&&Object.values(s.built).some(t=>t.k===2))||(stage==="wave2"&&Object.values(s.built).some(t=>t.l>=2));
 return ["repair","unlock"].includes(m.op);
}
export function trainingTower(s,m){
 if(!s.training)return;
 if(s.training.stage==="archer"&&m.op==="build"&&m.k===0)s.training.stage="ice";
 else if(s.training.stage==="ice"&&m.op==="build"&&m.k===2)s.training.stage="wave1";
 else if(s.training.stage==="upgrade"&&m.op==="up")s.training.stage="scout";
}
export function trainingFight(s){
 if(!s.training)return;
 s.training.stage=s.w===1?"fight1":"fight2";
}
export function trainingCleared(s){
 if(!s.training)return;
 s.training.stage=s.w===1?"upgrade":"recap";
 s.countdown=0;
}
