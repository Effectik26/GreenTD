import { t as tr, getLanguage, localizeStatic } from "./i18n.mjs";
import { buildAtlas } from "./atlas-registry.mjs";
import { previewCached,prepareTowerPreviewAssets,prepareTowerPreview, cancelTowerPreview } from "./imported-towers.mjs";
import { warmTowerPortraits } from "./amethyst-variants.mjs";
import { levels } from "./economy.mjs";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const language = value => String(value ?? "").toLocaleLowerCase(getLanguage()).replaceAll("ё","е").normalize("NFKC").trim();
const featured = e => e.badge === "Новое" || e.badge === "Обновлено";
function icon(d) {return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;}
const motifs = [
 "M3 21h18M5 21V8h3V4h3v4h2V4h3v4h3v13m-8 0v-5h2v5",
 "M3 18l5-7 3 4 4-10 6 13M9 20h7M5 7l2 2m12-3-2 2",
 "M3 7l4 6 5-8 5 8 4-6-2 11H5zm2 14h14",
 "M5 4h14l2 4v9l-4 3H7l-4-3V8zm3 7h2m4 4h2m-5-3h2",
 "M3 20h18M5 19v-7m14 7v-7M3 9l4-5h10l4 5-2 3h-3l-2-3-2 3h-2L8 9l-2 3H4z",
 "M12 2l8 9-8 11-8-11zm0 4v13M6 12h12",
 "M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2m7-10a3 3 0 1 1-.1 0z",
 "M12 2 21 8v8l-9 6-9-6V8zm0 5 4 5-4 5-4-5z",
 "M12 3l3 5h-6zm0 5v6M5 20v-5h14v5m-14 0-2-2m16 2 2-2M9 20h6",
 "M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zm7-2v15m6-12v15",
 "M3 5h18v16H3zm4-3v6m10-6v6M3 10h18m-13 4h1m3 0h1m3 0h1",
 "M12 6C8 3 5 4 2 5v14c3-1 6-2 10 1 4-3 7-2 10-1V5c-3-1-6-2-10 1zm0 0v14",
];
const bookIcon = icon(motifs[11]);
function manifestIcon(entry, fallback = 0) { return entry.icon ? (String(entry.icon).startsWith("<svg") ? entry.icon : esc(entry.icon)) : icon(motifs[fallback % motifs.length]); }
function badge(e) {return e.badge ? `<span class="atlas-badge" data-new="${e.badge === "Новое"}">${esc(e.badge)}</span>` : "";}
function art(e,s,eager=false) {return e.portrait ? `<img loading="${eager||e.preview?.tab===0?"eager":"lazy"}" decoding="async" width="256" height="256" alt="" src="${esc(e.portrait)}">` : manifestIcon(e,s);}
function textStats(rows) {
 return rows?.length ? `<dl class="atlas-stats">${rows.map((s,i)=>`<div><dt>${esc(s.label)}${s.hint ? `<span class="atlas-help" tabindex="0" aria-label="${esc(s.hint)}">?<span role="tooltip">${esc(s.hint)}</span></span>` : ""}</dt><dd>${esc(s.value)}</dd></div>`).join("")}</dl>` : "";
}
function mapView(map) {
  const paths = map?.paths ?? [], pads = (map?.pads ?? []).flat(1).filter(p=>Array.isArray(p)&&p.length >= 2);
  const valid = p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);
  const positions = (map?.positions ?? []).map((p,i) => ({i,pos:Array.isArray(p) ? p : (p.pos ?? p.position), label:p.label})).filter(p=>valid(p.pos));
  const all = [...paths.flat().filter(valid), ...pads.filter(valid), ...positions.map(p=>p.pos)];
  if (!all.length) return "";
  const x = all.map(p=>p[0]), z=all.map(p=>p[1]), x0=Math.min(...x)-2,x1=Math.max(...x)+2,z0=Math.min(...z)-2,z1=Math.max(...z)+2;
  let width=x1-x0,height=z1-z0;
  const side = Math.max(width,height)*.055;
  const colors=["#69dec0","#eab66e","#c9a2f3","#8dbbff"];
  const pathString=paths.map((p,i)=>`<polyline fill="none" points="${p.filter(valid).map(v=>v.slice(0,2).join(",")).join(" ")}" stroke="${colors[i%4]}" stroke-width="${side*.37}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  const circles=pads.filter(valid).map(([x,z])=>`<circle cx="${x}" cy="${z}" r="${side*.23}" fill="#a18d73" opacity=".63"/>`).join("");
  const pos=positions.map(({i,pos:[x,z],label})=>`<circle cx="${x}" cy="${z}" r="${side*.57}" fill="#1a2c36" stroke="${colors[i%4]}" stroke-width="${side*.16}"/><text x="${x}" y="${z+side*.25}" text-anchor="middle" font-size="${side*.65}" fill="#fff4d1">${esc(label ?? ("P"+(i+1)))}</text>`).join("");
  const throne = valid(map?.core) ? `<circle cx="${map.core[0]}" cy="${map.core[1]}" r="${side*.48}" fill="#efe0ad" stroke="#272438" stroke-width="${side*.15}"><title>Трон</title></circle>` : "";
  return `<figure class="atlas-map"><svg role="img" aria-label="Мини-карта: маршруты, площадки и позиции игроков" viewBox="${x0} ${z0} ${width} ${height}">${circles+pathString+throne+pos}</svg><figcaption>Цветные линии — пути врагов · точки — площадки · P — позиции игроков</figcaption></figure>`;
}
const clipNames = [["idle","Ожидание"],["walk","Движение"],["attack","Атака"],["cast","Способность"],["hit","Урон"],["death","Гибель"]];
const abyssName=id=>[null,"possessed","brute","lord"][id]??id;
function paintPreview(entry, variant) {
 if (!entry.preview) return entry.mapPreview ? mapView(entry.mapPreview) : "";
 const choices=entry.variants, portrait=choices?.[variant]?.portrait??entry.portrait;
 return `<div class="atlas-stage" data-preview-wait><figure id="atlas-preview-frame"><div class="atlas-preview-loading" role="status">${portrait?`<img class="atlas-preview-placeholder" src="${esc(portrait)}" aria-hidden="true" alt="">`:""}<span>Загрузка модели…</span></div><figcaption>Зажмите и потяните для вращения · колесо для приближения</figcaption></figure><div class="atlas-model-controls">
  ${choices?.length ? `<label>Модель и улучшение<select data-atlas-variant>${choices.map((v,i)=> `<option value="${i}" ${i===variant ? "selected" : ""}>${esc(v.label)}</option>`).join("")}</select></label>` : ""}
  <label>Анимация<select data-atlas-clip>${(entry.preview.chaos || (entry.preview.tab===0&&[0,1,2,3,4,5,6].includes(entry.preview.j)) ? [["idle","Ожидание"],["attack","Атака"]] : entry.preview.tab===0 ? [["idle","Ожидание"]] : clipNames).map(([c,n]) => `<option value="${c}">${n}</option>`).join("")}</select></label>
  <div class="atlas-model-actions"><button type="button" data-atlas-action="replay" aria-label="Повторить анимацию" title="Повторить анимацию">↻</button><button type="button" data-atlas-action="minus" aria-label="Отдалить">−</button><button type="button" data-atlas-action="plus" aria-label="Приблизить">+</button></div>
 </div></div>`;
}
export function createAtlasUI({onClose}={}) {
 const root=document.createElement("section");
 root.id="worldAtlas";root.hidden=true;root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-labelledby", "atlas-title");
 root.innerHTML=`<header class="atlas-header"><i>${bookIcon}</i><div><small>Справочник цитадели</small><h1 id="atlas-title">Атлас мира</h1></div><button type="button" class="atlas-close" data-atlas-action="close" aria-label="Закрыть атлас">×</button></header><div class="atlas-layout">
  <nav class="atlas-nav" aria-label="Разделы атласа"></nav>
  <section class="atlas-list" aria-label="Каталог"><div class="atlas-search"><label>Общий поиск<input type="search" maxlength="80" placeholder="Например: молния, волна 20, золото" autocomplete="off"></label><div class="atlas-filters"><label>Фильтр<select data-atlas-filter></select></label><label>Сортировка<select data-atlas-sort><option value="default">По порядку</option><option value="az">По названию</option><option value="version">Сначала изменения</option></select></label></div><label>Сложность<select data-atlas-difficulty>${Object.entries(levels).map(([id,l])=>`<option value="${id}">${esc(l.name)}</option>`).join("")}</select></label></div><div class="atlas-results" role="status"></div><div class="atlas-rows"></div></section>
  <article class="atlas-detail" aria-label="Подробности" tabindex="-1"></article>
 </div><footer class="atlas-footer">Выберите карточку, чтобы открыть подробности</footer>`;
 document.body.append(root);
 const $=q=>root.querySelector(q);
 const nav=$(".atlas-nav"), rows=$(".atlas-rows"), detail=$(".atlas-detail"), input=$("input"), filter=$("[data-atlas-filter]"), sort=$("[data-atlas-sort]"), difficulty=$("[data-atlas-difficulty]");
 let contents=[], flat=[], selected="", section="", variant=0, preview=null, requestedPreview=null, previewTimer=0, prevTrigger=null, players=1,inMatch=false,seq=0,live=null;
 function viewList() {
   const terms=language(input.value).split(/\s+/).filter(Boolean), global=Boolean(terms.length);
   const source=global ? flat : flat.filter(x=>x.s.id===section);
   const chosen=filter.value;
   const tags=[...new Set(source.flatMap(({e})=>[e.rarity,...(e.tags??[])].filter(Boolean)))].sort((a,b)=>a.localeCompare(b,"ru"));
   filter.innerHTML=`<option value="">Все записи</option><option value=":new">Новое и обновлённое</option>${tags.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join("")}`;
   filter.value = chosen && Array.from(filter.options).some(o=>o.value===chosen) ? chosen : "";
   let seen=source.filter(({e,s}) => {
    if (filter.value === ":new" ? !featured(e) : filter.value && ![e.rarity,...(e.tags??[])].includes(filter.value)) return false;
    // Browsing a section without a query never needs to construct the
    // translated full-text search document for every record.
    if(!terms.length)return true;
    const termsForEntry=[s.title,e.name,e.summary,e.rarity,e.kind,...(e.tags??[]),...(e.stats??[]).flatMap(q=>[q.label,q.value]),...(e.sections??[]).flatMap(q=>[q.title,q.text])];const haystack=language([...termsForEntry,...termsForEntry.map(v=>tr(v))].join(" "));
    return terms.every(word=>haystack.includes(word));
   });
   if (sort.value==="az") seen.sort((a,b)=>tr(a.e.name).localeCompare(tr(b.e.name),getLanguage(),{numeric:true}));
   if (sort.value==="version") seen.sort((a,b)=>Number(featured(b.e))-Number(featured(a.e)));
   $(".atlas-results").textContent=tr(global?"Поиск во всём атласе":"В разделе")+" · "+seen.length;
   if (!seen.some(x=>x.key===selected) && selected) { selected="";variant=0;paintDetail(); }
   rows.innerHTML = seen.length ? seen.map(({e,s,k,key})=>`<button type="button" data-atlas-entry="${esc(key)}" aria-pressed="${key===selected}"><i>${art(e,k)}</i><span><small>${esc(global?s.title:e.kind??e.rarity??"")}</small><strong>${esc(e.name)}</strong></span>${badge(e)}</button>`).join("") : '<p class="atlas-empty">Ничего не найдено. Попробуйте изменить запрос или сбросить фильтр.</p>';
   nav.innerHTML=contents.map((s,k)=>`<button type="button" data-atlas-section="${esc(s.id)}" aria-current="${!global&&s.id===section?"page":"false"}">${icon(motifs[k] || motifs[11])}<span>${esc(s.title)}</span></button>`).join("");
   localizeStatic(nav);localizeStatic(rows);localizeStatic(filter);
 }
 function hardRefresh(){
  contents=buildAtlas(difficulty.value || "normal",players,live ?? undefined);
  flat=contents.flatMap((s,k)=>s.entries.map((e,i)=>({e,s,k,key:`${s.id}:${e.id ?? i}`})));
  section=contents.some(s=>s.id===section)?section:contents[0]?.id;
  const saved=requestedPreview;
  viewList();
  if (selected) paintDetail(saved);
 }
 function paintDetail(preserve=null) {
    const value=flat.find(row=>row.key===selected);
    if (!value) {
      clearPreview(); root.removeAttribute("data-model");
      detail.innerHTML=`<div class="atlas-empty-state"><i>${bookIcon}</i><h2>Летопись VOIDWARD TD</h2><p>Выберите запись слева. Здесь можно рассмотреть башню или врага, изучить карту и проверить, что ждёт на следующей волне.</p></div>`;
      localizeStatic(detail);return;
    }
    const {e,s,k}=value, vv=e.variants?.[variant], render=vv?.preview ?? e.preview;
    root.toggleAttribute("data-model",!!render);
    const entryType=e.rarity??e.kind??s.title;
    const description = e.sections?.map(row=>`<section><h3>${row.icon ? `<i aria-hidden="true">${row.icon}</i>` : ""}${esc(row.title)}</h3><p>${esc(row.text)}</p></section>`).join("") ?? "";
    detail.innerHTML=`<div class="atlas-detail-head"><i>${art(vv?.portrait?vv:e,k,true)}</i><div><small>${esc(entryType)} ${badge(e)}</small><h2>${esc(e.name)}</h2></div></div>
      ${paintPreview(e,variant)}
      <div class="atlas-reading"><div class="atlas-details-body">${e.summary?`<p class="atlas-summary">${esc(e.summary)}</p>`:""}${textStats(vv?.stats ?? e.stats)}${description}</div></div>`;
    localizeStatic(detail);detail.scrollTop=0;
    const c=$("[data-atlas-clip]");
    if(c&&preserve&&[...c.options].some(v=>v.value===preserve.previewClip))c.value=preserve.previewClip;
    setPreview(render,preserve?{...preserve,previewClip:c?.value??"idle"}:null);
 }
 function clearPreview(){
    ++seq;clearTimeout(previewTimer);cancelTowerPreview();preview=requestedPreview=null;
    root.removeAttribute("data-preview-pending");delete root.dataset.previewPainted;
 }
 function setPreview(render,preserve=null){
    if(!render){clearPreview();return;}
    clearTimeout(previewTimer);cancelTowerPreview();
    const token=++seq;
    const next={...render,atlas:true,k:render.j,tab:render.abyss ? 1 : render.tab,abyss:abyssName(render.abyss),zoom:preserve?.zoom??1,previewClip:preserve?.previewClip??"idle",previewSeq:token,requestId:token};
    requestedPreview=next;
    const stage=$(".atlas-stage");
    stage?.setAttribute("data-preview-request",String(token));
    stage?.setAttribute("data-preview-wait","");
    root.setAttribute("data-preview-pending","");delete root.dataset.previewPainted;
    const tower=next.tab===0;
    preview=null;
    if(tower&&previewCached(next)){preview=next;return;}
    // The selected portrait and stats update instantly; only the final
    // stable selection starts costly geometry or actor rendering.
    previewTimer=setTimeout(async()=>{
      if(root.hidden||requestedPreview!==next)return;
      if(!tower){preview=next;return;}
      // A previous same-key request may have been cancelled between A→B→A.
      // Retry once when the still-current selection was not prepared.
      let ok=await prepareTowerPreview(next);
      if(!ok&&!root.hidden&&requestedPreview===next)ok=await prepareTowerPreview(next);
      if(root.hidden||requestedPreview!==next)return;
      if(ok)preview=next;
      else {
        const msg=stage?.querySelector(".atlas-preview-loading span");
        if(msg){msg.textContent=tr("Не удалось загрузить модель. Нажмите на карточку ещё раз.");msg.parentElement.dataset.failed="true";}
      }
    },tower?38:25);
 }
 // Only a rendered frame for this exact request may reveal the WebGL canvas.
 // In particular, preparation of geometry is not a paint acknowledgement.
 document.addEventListener("vale-atlas-context-lost",()=>{
    if(root.hidden||!requestedPreview)return;
    root.setAttribute("data-preview-pending","");delete root.dataset.previewPainted;
    $(".atlas-stage")?.setAttribute("data-preview-wait","");
 });
 document.addEventListener("vale-atlas-painted",event=>{
    const next=requestedPreview;
    if(root.hidden||!next||event.detail?.requestId!==next.requestId||
       event.detail?.previewSeq!==next.previewSeq||preview!==next)return;
    root.removeAttribute("data-preview-pending");
    root.dataset.previewPainted=String(next.requestId);
    $(".atlas-stage")?.removeAttribute("data-preview-wait");
 });
 // All upgrade options remain mounted. In particular, an aura has 69 rank/
 // type choices: rebuilding the entire detail panel on each change used to
 // discard the dropdown, preview pane and already decoded portrait nodes.
 function changeVariant(){
    const value=flat.find(row=>row.key===selected),vv=value?.e.variants?.[variant];
    if(!vv||!value?.e.preview){paintDetail();return;}
    const heading=$(".atlas-detail-head img"),photo=$(".atlas-preview-placeholder"),stage=$(".atlas-stage");
    if(vv.portrait&&heading){
      // Reusing an img with a different src can keep displaying the old
      // decoded bitmap while the new image is pending. Replace only the
      // portrait node; the dropdown/list and current controls stay mounted.
      const nextHeading=heading.cloneNode(false);
      nextHeading.src=vv.portrait;heading.replaceWith(nextHeading);
    }else if(vv.portrait)$(".atlas-detail-head i").innerHTML=art(vv,value.k,true);
    if(photo&&vv.portrait){
      const nextPhoto=photo.cloneNode(false);
      nextPhoto.src=vv.portrait;photo.replaceWith(nextPhoto);
    }
    if(stage)stage.setAttribute("data-preview-wait","");
    const existing=$(".atlas-stats");
    if(existing){existing.outerHTML=textStats(vv.stats);const stats=$(".atlas-stats");if(stats)localizeStatic(stats);}
    const saved={zoom:requestedPreview?.zoom??1,previewClip:$("[data-atlas-clip]")?.value??"idle"};
    setPreview(vv.preview,saved);
 }
 const open = ({difficulty:requested="normal",players:count=1,inMatch:running=false,state=null,trigger=null}={}) => {
   if (!root.hidden || document.querySelector("dialog[open]")) return false;
   localizeStatic(root.querySelector(".atlas-header"));localizeStatic(root.querySelector(".atlas-search"));localizeStatic(root.querySelector(".atlas-footer"));
   players=Number(count)||1;inMatch=running;live=state;prevTrigger=trigger;
   root.hidden=false;document.documentElement.classList.add("atlas-active");document.querySelector("#ui")?.setAttribute("inert","");
   $(".atlas-footer").textContent=tr(inMatch ? "Бой продолжается. Esc — вернуться к матчу." : "Esc — закрыть атлас.");
   input.value=""; filter.value=""; sort.value="default"; selected=""; variant=0;
   difficulty.value=Object.hasOwn(levels,requested)?requested:"normal";
   hardRefresh(); paintDetail();input.focus({preventScroll:true});
   void warmTowerPortraits();void prepareTowerPreviewAssets();return true;
 };
 const close = ({restore=true}={}) => {
   if (root.hidden) return;
   clearPreview();root.hidden=true;root.removeAttribute("data-model");document.documentElement.classList.remove("atlas-active");document.querySelector("#ui")?.removeAttribute("inert");
   if(restore)(prevTrigger?.isConnected ? prevTrigger : document.querySelector('[data-a="book"]'))?.focus({preventScroll:true});
   prevTrigger=live=null;onClose?.();
 };
 function updateZoom(delta){if(requestedPreview)requestedPreview.zoom=Math.min(1.8,Math.max(.61,requestedPreview.zoom*delta));}
 root.addEventListener("click",e=>{
   const b=e.target.closest("button");if(!b)return;
   const action=b.dataset.atlasAction;
   if(action==="close")return close();
   if(action==="replay"&&requestedPreview){requestedPreview.previewSeq=++seq;return;}
   if(action==="minus")return updateZoom(1/1.13);
   if(action==="plus")return updateZoom(1.13);
   if(b.dataset.atlasSection){
     section=b.dataset.atlasSection;input.value="";filter.value="";selected=""; variant=0;
     viewList();paintDetail();[...nav.querySelectorAll("button")].find(x=>x.dataset.atlasSection===section)?.focus();return;
   }
   if (b.dataset.atlasEntry) {
     if(selected===b.dataset.atlasEntry){
       if(root.hasAttribute("data-preview-pending")&&!preview&&$(".atlas-preview-loading")?.dataset.failed==="true")paintDetail(requestedPreview);
       return;
     }
     selected=b.dataset.atlasEntry; variant=0;
     for(const n of rows.querySelectorAll("button"))n.setAttribute("aria-pressed",n===b?"true":"false");
     paintDetail();
   }
 });
 input.addEventListener("input",viewList);
 filter.addEventListener("change",viewList);
 sort.addEventListener("change",viewList);
 difficulty.addEventListener("change",hardRefresh);
 root.addEventListener("change",e=>{
   if(e.target.matches("[data-atlas-variant]")){variant=Number(e.target.value);changeVariant();}
   if(e.target.matches("[data-atlas-clip]")&&requestedPreview){requestedPreview.previewClip=e.target.value;requestedPreview.previewSeq=++seq;}
 });
 root.addEventListener("keydown",e=>{
  if(e.key!=="Tab")return;
  const hits=[...root.querySelectorAll("button:not(:disabled), input, select, [tabindex='0']")].filter(n=>n.offsetParent);
  const first=hits[0], last=hits.at(-1);
  if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){
   e.preventDefault();(e.shiftKey?last:first)?.focus();
  }
 });
 return {open,close,preview:()=>preview,isOpen:()=>!root.hidden};
}
