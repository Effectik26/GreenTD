import { cue } from "./sound.mjs";

// Play feedback on intentional input only. Re-rendering under a stationary
// pointer or receiving a replayed network frame cannot trigger hover.
// The same talent tree is rendered both on the title screen and in the
// live match dialog. Capture before tree actions can redraw/remove a button.
const panelButton=".title .nt-profile button,.game :is(.moonHUD,#fieldSettings,.commands,#matchProfile,#vault,#choose,.command,.radar,.orders) button";
function enabledPanelButton(target){
 const b=target?.closest?.(panelButton);
 return b&&!b.disabled&&b.getAttribute("aria-disabled")!=="true"?b:null;
}
export function panelSounds(){
 let last=null;
 document.addEventListener("pointermove",e=>{
  const b=enabledPanelButton(e.target);
  if(b&&b!==last)cue("hover");
  last=b;
 });
 document.addEventListener("focusin",e=>{
  const b=enabledPanelButton(e.target);
  if(b&&document.documentElement.dataset.menuInput==="keyboard"&&b.matches(":focus-visible"))cue("hover");
 });
 document.addEventListener("click",e=>{
  const b=enabledPanelButton(e.target);
  if(!b||b.hasAttribute("data-aura")||["book","build","up","sell","sound","wave","merchant"].includes(b.dataset.a)||b.dataset.op==="spin")return;
  cue("choose");
 },true);
}
