import {readCurseProfile,curseAchievements,curseCosmetic,curseSpellNames} from "./curse-career.mjs";
import {t as tr,formatNumber} from "./i18n.mjs";
const fmt=n=>formatNumber(n);
const duration=seconds=>seconds ? [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60].map(v=>String(v).padStart(2,"0")).join(":") : "—";
const pair=(k,v)=>`<div class="lineage"><span>${tr(k)}</span><b>${v}</b></div>`;
const colors={amethyst:"#c59af5",sapphire:"#90cef8",ruby:"#eb8db4",gold:"#f7d38b",none:"#a18bb8"};
export function curseBadge(p) {
  const {title,frame}=curseCosmetic(p);
  if (frame==="none") return "";
  const color=colors[frame];
  return `<span class="curse-profile-title" style="color:${color};border:1px double ${color};background:linear-gradient(#22132a,#100b18);display:inline-block;padding:.2em .7em;margin-top:.35em;box-shadow:0 0 9px ${color}55">◆ ${tr(title)}</span>`;
}
export function curseProfileDetails(p) {
  const st=readCurseProfile(p);
  const favorite=Object.entries(st.choices).filter(([,v])=>v)
    .sort((a,b)=>b[1]-a[1]).slice(0,3);
  return `<details class="curse-profile-section" style="padding:1.15em 1.45em;background:linear-gradient(150deg,#332047b8,#10101c);border:1px solid #a181bf;border-radius:4px">
 <summary style="cursor:pointer;color:#ead4ff;display:flex;justify-content:space-between;gap:.7em"><b>◆ Проклятие Бездны — отдельная летопись</b><span>${tr("{matches} матчей · {earned} / {total} достижений",{matches:fmt(st.matches),earned:st.achievements.length,total:curseAchievements.length})}</span></summary>
 ${curseBadge(p)}
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(19em,100%),1fr));gap:1.2em;margin-top:.9em">
  <div><h3 style="color:#ddc5fc">Статистика режима</h3>
   ${pair("Матчей",fmt(st.matches))}${pair("Победы / поражения",fmt(st.wins)+" / "+fmt(st.losses))}
   ${pair("Лучшая достигнутая волна",st.maxWave+" / 40")}
   ${pair("Убийств заклинаниями",fmt(st.spellKills))}${pair("Урон заклинаниями",fmt(st.spellDamage))}
   ${pair("Элитные враги / боссы",fmt(st.eliteKills)+" / "+fmt(st.bossKills))}
   ${pair("Лучшее время победы",duration(st.bestTime))}
   <h3 style="color:#ddc5fc;margin-top:.65em">Любимые заклинания</h3>
   ${favorite.map(([id,v])=>pair(curseSpellNames[id],fmt(v))).join("")||"<small>Ещё не изучены</small>"}
  </div>
  <div><h3 style="color:#ddc5fc">Рекорды отрядов</h3>
   ${[1,2,3,4].map(n=>{const r=st.records[n];return `<div style="margin:.5em 0;padding:.4em .65em;border-left:2px solid #8665ae"><b>${n===1?tr("Соло"):n+" "+tr("игрока")}</b>
   ${pair("Матчей · побед",fmt(r.matches)+" · "+fmt(r.wins))}${pair("Максимум волны",r.maxWave+" / 40")}${pair("Лучшее время",duration(r.bestTime))}</div>`}).join("")}
  </div>
 </div>
 <h3 style="color:#ddc5fc;margin:.8em 0 .4em">Достижения и знаки отличия</h3>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(17em,100%),1fr));gap:.4em">
 ${curseAchievements.map(a=>{const yes=st.achievements.includes(a.id);return `<div title="${tr(a.description)}" style="padding:.5em .75em;background:${yes?"#352244":"#12121c"};border:1px solid ${yes?colors[a.frame]:"#625772"};color:${yes?"#ffe5b7":"#9d91aa"}">
 <b>${yes?"◆":"◇"} ${tr(a.name)}</b><small style="display:block;line-height:1.35;text-transform:none;letter-spacing:normal;color:inherit">${tr(a.description)}</small>${yes?`<small style="display:block;color:${colors[a.frame]};margin-top:.2em">${tr(a.title)}</small>`:""}</div>`}).join("")}</div></details>`;
}
export function curseEarnedText(ids=[]) {
  return curseAchievements.filter(a=>ids.includes(a.id)).map(a=>tr(a.name)).join(", ") || "—";
}
