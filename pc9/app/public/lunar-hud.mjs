import { cue } from "./sound.mjs";

// Play feedback on intentional input only. Re-rendering under a stationary
// pointer or receiving a replayed network frame cannot trigger hover.
export function panelSounds(){
 let last=null;
 document.addEventListener("pointermove",e=>{
  const b=e.target.closest(".game :is(.moonHUD,#fieldSettings,.commands,#matchProfile,#vault,#choose,.command,.radar,.orders) button:not(:disabled)");
  if(b&&b!==last)cue("hover");
  last=b;
 });
 document.addEventListener("click",e=>{
  const b=e.target.closest(".game :is(.moonHUD,#fieldSettings,.commands,#matchProfile,#vault,#choose,.command,.radar,.orders) button:not(:disabled)");
  if(!b||b.hasAttribute("data-aura")||["book","build","up","sell","sound","wave","merchant"].includes(b.dataset.a)||b.dataset.op==="spin")return;
  cue("choose");
 },true);
}
