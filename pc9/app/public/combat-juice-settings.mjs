// Client-only presentation preferences for Curse mode. No authority reads this
// module, no values enter commands or change balance. Legacy Curse preference
// is migrated in memory; settings remain available offline.
const KEY="valeCombatJuice";
export const JUICE_DEFAULTS=Object.freeze({
 quality:2,particles:"normal",allies:true,shake:false,flash:false,
 deaths:true,damage:"all",streaks:true,ready:true,music:true,noticeVolume:.65
});
const keys=Object.keys(JUICE_DEFAULTS);
const valid=(key,v)=>{
 if(key==="quality")return Number.isInteger(v)&&v>=0&&v<=3;
 if(key==="particles")return ["low","normal","high"].includes(v);
 if(key==="damage")return ["all","critical","spells","off"].includes(v);
 if(key==="noticeVolume")return typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1;
 return keys.includes(key)&&typeof v==="boolean";
};
const storage=()=>{try{return globalThis.localStorage}catch{return undefined}};
let data;
function load(){
 let out={...JUICE_DEFAULTS};
 try{
  const s=storage(),old=s?.valeCurseFX??s?.getItem?.("valeCurseFX");
  if(old==="off")out.quality=0;else if(old==="reduced")out.quality=1;
  const raw=s?.getItem?.(KEY)??s?.[KEY];
  if(raw){const parsed=JSON.parse(raw);for(const k of keys)if(valid(k,parsed?.[k]))out[k]=parsed[k];}
 }catch{}
 return Object.freeze(out);
}
export function juiceSettings(){return data??=load();}
export function setJuiceSetting(key,value){
 if(!valid(key,value))return false;
 data=Object.freeze({...juiceSettings(),[key]:value});
 try{
  const s=storage();if(s){
   if(typeof s.setItem==="function")s.setItem(KEY,JSON.stringify(data));else s[KEY]=JSON.stringify(data);
   if(key==="quality"){s.valeCurseFX=value===0?"off":value===1?"reduced":"full";}
  }
 }catch{}
 return true;
}
export function resetJuiceSettings(){
 data=Object.freeze({...JUICE_DEFAULTS});
 try{const s=storage();if(s){if(typeof s.setItem==="function")s.setItem(KEY,JSON.stringify(data));else s[KEY]=JSON.stringify(data);s.valeCurseFX="full";}}catch{}
 return data;
}
