import { t as tr, getLanguage, formatNumber, localizeStatic } from "./i18n.mjs";
import {gauge,GEM} from "./progression.mjs";
import {createTreeView,renderTreeProfile,handleTreeAction,refreshTalentProfile} from "./talent-tree-ui.mjs";
export function attachProfile(dialog,state){
 const view=createTreeView("overview");let revision=null,previousTab="overview",lastPaint=0,treeSignature="";
 dialog.classList.add("nt-dialog");
 const paint=(background=false)=>{
  const {p,totals}=state();
  const oldList=dialog.querySelector(".ac-list"), scroll=oldList?.scrollTop??0, sideScroll=dialog.querySelector(".ac-side-scroll")?.scrollTop??0;
  const signature=()=>["category","filter","achLayout"].map(a=>dialog.querySelector('[data-tree-action="'+a+'"][aria-pressed="true"]')?.dataset.value).join("|");
  const oldSig=oldList?signature():null;
  const panelScroll=dialog.querySelector(".nt-profile")?.scrollTop??0;
  dialog.dataset.tab=view.tab==="talents"?"1":view.tab==="achievements"?"2":"0";
  const markup=renderTreeProfile(p,view,{readOnly:true,totals});
  const main=dialog.querySelector(".nt-profile");
  // Keep the live title, tabs and return button mounted during receipt-driven
  // refreshes. A match can issue receipts while the player is clicking a tab.
  if(previousTab===view.tab&&view.tab==="talents"&&refreshTalentProfile(dialog,markup)){
    // Read-only ranks/receipts and popup actions use the same stable tree.
  }else if(background&&previousTab===view.tab&&main){
    const tpl=document.createElement("template");tpl.innerHTML=markup;
    const fresh=tpl.content.querySelector(".nt-profile");
    const level=main.querySelector(".nt-plinth small");
    if(level)level.textContent=fresh.querySelector(".nt-plinth small")?.textContent??"";
    [...main.children].slice(2).forEach(e=>e.remove());
    main.append(...[...fresh.children].slice(2));
  }else dialog.innerHTML=markup;
  if(getLanguage()!=="ru")localizeStatic(dialog.querySelector(".nt-profile"));
  const list=dialog.querySelector(".ac-list"),side=dialog.querySelector(".ac-side-scroll");
  if(list&&oldList&&signature()===oldSig){list.scrollTop=scroll;if(side)side.scrollTop=sideScroll;}
  if(previousTab===view.tab)dialog.querySelector(".nt-profile").scrollTop=panelScroll;
  previousTab=view.tab;revision=p;lastPaint=performance.now();treeSignature=JSON.stringify([gauge(p.xp).points,p.talentTree?.ranks,p.achievements?.claimed]);
 };
 dialog.addEventListener("click",e=>{
   const btn=e.target.closest("button");
   if(e.target===dialog||btn?.dataset.a==="profileMatchClose"){dialog.close();return;}
   if(btn&&handleTreeAction(btn,state().p,view,true)){e.stopPropagation();paint();}
 });
 return {open(tab=0){
   view.tab=tab===1?"talents":tab===2?"achievements":"overview";paint();
   if(!dialog.open)dialog.show();dialog.querySelector("[data-a=profileMatchClose]")?.focus({preventScroll:true});
 },update(){
   if(!dialog.open)return;
   // Profile snapshots are authoritative. Avoid a complete replacement every
   // animation frame; update when the profile changed, or once a second on
   // overview so match counters are current without disturbing tree tooltips.
   const {p,totals}=state();
   if(view.tab==="talents"){
     const sig=JSON.stringify([gauge(p.xp).points,p.talentTree?.ranks,p.achievements?.claimed]);
     if(treeSignature!==sig){paint();return;}
     const info=dialog.querySelector(".nt-plinth small");if(info)info.textContent=tr("Уровень")+" "+gauge(p.xp).level+" · "+formatNumber(Math.floor(p.gems/GEM))+" "+tr("кр. уник.");
     return;
   }
   if(performance.now()-lastPaint<400)return;
   // Avoid replacing an inspected row or action underneath the pointer.
   if(dialog.querySelector(".nt-overview button:hover,.ac-layout button:hover,.ac-footer button:hover,.nt-tip:hover"))return;
   if(revision!==p){paint(true);return;}
   if(view.tab==="overview"){
     const key=[totals?.kills,totals?.deployed,totals?.earned].join("/");
     if(dialog.dataset.matchTotals!==key){dialog.dataset.matchTotals=key;paint(true);}
   }
 }};
}
