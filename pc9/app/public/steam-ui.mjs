import {getLanguage,t} from "./i18n.mjs";
import {orderedMapEntries,mapName} from "./map-catalog.mjs";
import {levels} from "./data.mjs";
const ru=()=>getLanguage()==="ru";
const tr=(r,e)=>ru()?r:e;
const escape=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let prefs={visibility:"public",mode:"classic",difficulty:"normal",map:null},cached=null,rows=[],invite=null;
let busy=false;
const bridge=()=>typeof window.vale?.steam==="function"?window.vale.steam:null;
export function steamInviteReceived(id){invite=String(id??"");}
export function steamMenuHTML(n){
 const maps=orderedMapEntries().filter(([,m])=>m.paths.length>=n);
 if(!maps.some(([id])=>id===prefs.map))prefs.map=maps[0]?.[0]??"heart";
 const options=(pairs,v)=>pairs.map(([k,label])=>`<option value="${escape(k)}" ${k===v?"selected":""}>${escape(label)}</option>`).join("");
 return `<section class="steam-panel" aria-label="Steam">
 <div class="steam-head"><strong>Steam · ${tr("Совместная игра","Multiplayer")}</strong><span data-steam-status>${tr("Проверяем Steam…","Checking Steam…")}</span></div>
 <div class="steam-invite" data-steam-invite hidden><span>${tr("Приглашение от друга в Steam","Steam friend invitation")}</span><button data-steam="accept">${tr("Принять","Accept")}</button><button data-steam="dismiss">${tr("Отклонить","Dismiss")}</button></div>
 <div class="steam-grid">
 <label>${tr("Видимость","Visibility")}<select data-steam-pref="visibility">${options([["public",tr("Публичное","Public")],["friends",tr("Для друзей","Friends only")],["private",tr("По приглашению","Invite only")]],prefs.visibility)}</select></label>
 <label>${tr("Режим","Mode")}<select data-steam-pref="mode">${options([["classic",tr("Классика","Classic")],["curse",tr("Проклятие Бездны","Curse of the Abyss")]],prefs.mode)}</select></label>
 <label>${tr("Карта","Map")}<select data-steam-pref="map">${options(maps.map(([id])=>[id,mapName(id)]),prefs.map)}</select></label>
 <label>${tr("Сложность","Difficulty")}<select data-steam-pref="difficulty">${options(Object.entries(levels).map(([id,l])=>[id,t(l.name)]),prefs.difficulty)}</select></label>
 </div>
 <div class="steam-actions"><button class="main" data-steam="quick">${tr("Быстрая игра","Quick play")}</button><button data-steam="create">${tr("Создать лобби","Create lobby")}</button><button data-steam="search">${tr("Найти лобби","Find lobbies")}</button></div>
 <p class="steam-hint" data-steam-message aria-live="polite"></p>
 <div class="steam-lobbies" data-steam-results hidden></div>
 </section>`;
}
function render(panel,state){
 if(!panel?.isConnected)return;
 const connected=!!state?.available;
 const status=panel.querySelector("[data-steam-status]");
 const wasReady=status.dataset.ready==="true";
 status.textContent=connected?tr("В сети","Online"):tr("Не подключён","Offline");
 status.dataset.ready=String(connected);
 panel.querySelectorAll("[data-steam]:not([data-steam=dismiss])").forEach(b=>b.disabled=!connected||busy);
 panel.closest(".slate")?.querySelectorAll("[data-a=create],[data-a=join]").forEach(b=>b.disabled=busy);
 if(connected&&!wasReady)panel.querySelector("[data-steam-message]").textContent=tr("Выберите условия и создайте комнату или найдите игроков.","Choose your settings and create a room or find players.");
 if(!connected)panel.querySelector("[data-steam-message]").textContent=(state?.reason?t(state.reason):null)??tr("Для Steam нужен AppID и Steamworks. Игра по IP доступна ниже.","Steam AppID and Steamworks are required. IP play remains below.");
 if(state?.invite)invite=state.invite;
 panel.querySelector("[data-steam-invite]").hidden=!invite;
 const list=panel.querySelector("[data-steam-results]");
 if(rows.length){
  list.hidden=false;list.innerHTML=rows.map(r=>`<article><div><strong>${escape(r.title)}</strong><small>${escape(mapName(r.map))} · ${r.mode==="curse"?tr("Проклятие","Curse"):tr("Классика","Classic")} · ${escape(t(levels[r.difficulty]?.name??r.difficulty))} · ${Number(r.count)}/${Number(r.slots)}</small></div><button data-steam="join" data-id="${escape(r.id)}" ${!connected||busy?"disabled":""}>${tr("Войти","Join")}</button></article>`).join("");
 }else{list.hidden=true;list.innerHTML="";}
}
export function mountSteamMenu(root,n,nick){
 const panel=root.querySelector(".steam-panel");if(!panel)return;
 const ipc=bridge(),message=panel.querySelector("[data-steam-message]");
 render(panel,cached);
 if(ipc)ipc("status",{}).then(r=>{cached=r;render(panel,r);}).catch(()=>render(panel,{available:false}));
 panel.addEventListener("change",e=>{const k=e.target.dataset.steamPref;if(k&&Object.hasOwn(prefs,k)){prefs[k]=e.target.value;if(k==="mode"){rows=[];render(panel,cached);}}});
 panel.addEventListener("click",async e=>{
  const btn=e.target.closest("button[data-steam]");if(!btn)return;e.stopPropagation();
  const op=btn.dataset.steam;if(!ipc||busy)return;
  if(op==="dismiss"){invite=null;await ipc("dismissInvite",{}).catch(()=>{});if(cached)cached.invite=null;render(panel,cached);return;}
  if(!cached?.available)return;
  busy=true;render(panel,cached);message.textContent=tr("Подождите…","Working…");
  try{
   const action=op==="accept"?"join":op;
   const result=await ipc(action,{...prefs,n,nick,title:nick?nick+" · VOIDWARD TD":"VOIDWARD TD",id:op==="accept"?invite:btn.dataset.id});
   if(!result?.ok)throw Error(result?.message??tr("Steam не отвечает","Steam did not respond"));
   if(action==="search"){
    rows=Array.isArray(result.lobbies)?result.lobbies.filter(r=>r&&/^[1-9]\d{15,19}$/.test(r.id)&&levels[r.difficulty]):[];
    message.textContent=rows.length?tr("Найдено лобби: ","Lobbies found: ")+rows.length:tr("Публичных комнат нет. Создайте свою или нажмите «Быстрая игра».","No public rooms. Create one or use Quick play.");
   }else{invite=null;rows=[];if(cached)cached.invite=null;message.textContent=tr("Соединяемся с лобби…","Joining lobby…");}
  }catch(err){message.textContent=t(String(err.message??err));}
  finally{busy=false;render(panel,cached);}
 });
}
