import { lunarIcon } from "./lunar-art.mjs";

import { cue } from "./sound.mjs";

export function dock(count){
 return `<nav class="lunarDock" aria-label="Командная панель">
 <button data-a="matchProfile" class="profileLive" aria-haspopup="dialog" title="Профиль · матч продолжается">${lunarIcon("shield")}Профиль</button>
 <button data-a="matchTalents" aria-haspopup="dialog" title="Посмотреть таланты">${lunarIcon("star")}Таланты</button>
 <button data-a="bag" title="Снаряжение · I">${lunarIcon("bag")}Сумка <b>${count}</b></button>
 <button data-a="book" class="atlas-match-trigger" aria-haspopup="dialog" title="Атлас мира">${lunarIcon("crown")}Атлас</button>
 </nav>`;
}

// Play feedback on intentional input only. Re-rendering under a stationary
// pointer or receiving a replayed network frame cannot trigger hover.
export function panelSounds(){
 let last=null;
 document.addEventListener("pointermove",e=>{
  const b=e.target.closest(".game :is(.lunarDock,.commands,#matchProfile,#vault,#choose,.command,.radar,.orders) button:not(:disabled)");
  if(b&&b!==last)cue("hover");
  last=b;
 });
 document.addEventListener("click",e=>{
  const b=e.target.closest(".game :is(.lunarDock,.commands,#matchProfile,#vault,#choose,.command,.radar,.orders) button:not(:disabled)");
  if(!b||b.hasAttribute("data-aura")||["book","build","up","sell","sound","wave","merchant"].includes(b.dataset.a)||b.dataset.op==="spin")return;
  cue("choose");
 },true);
}
