exec(open('../hooks19.py').read().split('change("game.mjs"')[0])
change('public/app.mjs','let nick = clean(localStorage.valeName).trim() || "Странник",\n  page = "",','''import {talents} from "./progression.mjs";
import {profileScreen,ascend} from "./profile-ui.mjs";
const initial=await window.vale.profile("init",clean(localStorage.valeName));
let account=initial.profile, selectedTalent=Math.min(account.learned,talents.length-1),resetting=false, flash=-1;
let nick=account.name,
 page=sessionStorage.openProfile?"profile":"",''','function menuPage(next, focus) {','''delete sessionStorage.openProfile;
function menuPage(next, focus) {
 resetting=false;''','next === "profile"','next === "rename"','switch (e.type) {','''switch (e.type) {
      case "profileWarning":note(e.message);break;
      case "profile":{
        account=e.profile;
        if(e.fresh.length){
          const msg=document.createElement("div");
          msg.className="questNotice";
          msg.textContent="Испытание выполнено · "+e.fresh.map(j=>talents[j].name).join(", ");
          document.body.append(msg);setTimeout(()=>msg.remove(),4500);
        }
        break;
      }''','let m = e.frame;', 'let m = e.frame;if(e.profile)account=e.profile;', 'if (sessionStorage.valeMessage) {','if(initial.message)note(initial.message);\n  if (sessionStorage.valeMessage) {','ui.innerHTML = front(page, nick, partySize);','''ui.innerHTML = page==="profile"?profileScreen(account,selectedTalent,resetting,flash):front(page, nick, partySize,account);flash=-1;''','l ? clean(l.name) :','l ? clean(l.name)+" · Ур. "+l.level :','results(room, i)','results(room, i,account)','    signal();\n    ui.querySelectorAll','    if(s.finale>=5)ascend(ui,account,room.matchId);\n    signal();\n    ui.querySelectorAll','ui.onclick = (e) =>','ui.onclick = async (e) =>','if (a === "saveName") {','''if(page==="profile"){
      if(a==="talent"){selectedTalent=j;resetting=false;return draw()}
      if(a==="reset"||a==="cancelReset"){resetting=a==="reset";return draw()}
      if(a==="learn"||a==="resetYes"&&resetting){
        el.disabled=true;
        const previous=account.learned;
        account=await window.vale.profile(a==="learn"?"learn":"reset",a==="learn"?selectedTalent:true);
        if(account.learned>previous){flash=previous;cue("bell")}
        if(a==="resetYes")selectedTalent=0;
        resetting=false;return draw();
      }
    }
    if (a === "saveName") {''','nick = localStorage.valeName = name;\n      return menuBack();','''account=await window.vale.profile("name",name);
      nick=localStorage.valeName=account.name;
      note("Имя сохранено");return draw();''','if (a == "exit") {','''if ((a==="toProfile"||a==="toMenu")&&s?.finale>=5){
      if(a==="toProfile")sessionStorage.openProfile="1";
      return worker.postMessage({type:"leave"});
  }
  if (a == "exit") {''')
change('public/front.mjs','0.18.0','0.19.0','export function front(page, nick, n) {','''import {gauge} from "./progression.mjs";
import {insignia,engraving} from "./talent-art.mjs";
import {stake} from "./luck.mjs";
export function front(page, nick, n,account) {
 const g=gauge(account.xp);''','aria-label="Изменить имя игрока"','aria-label="Профиль"','<img src="/insignia.png" alt=""><span><b>${nick}</b><small>Профиль игрока</small>', '${engraving()}${insignia(g.rank)}<span><b>${nick}</b><small>Профиль · Ур. ${g.level}</small>','pageContent(page, nick, n)}','pageContent(page, nick, n).replace("берёт 3 ♦","берёт "+stake(account.learned)+" ♦")}')
f=Path('public/gear-ui.mjs')
s=f.read_text().replace('export function results(room, i) {','import {summaryBlock} from "./profile-ui.mjs";\nexport function results(room, i,account) {')
s=s[:s.index('  const sum =',s.index('export function results'))]+'''  return `<section class="panel center summary">${summaryBlock(room,account,i)}<details><summary>Статистика отряда</summary>${s.totals
'''+s[s.index('    .map((t, j) => {',s.index('export function results')):]
s=s.replace(')}<div class="flex">${i ? ""', ' )}</details><div class="flex">${i ? ""').replace('<button data-a="exit">В меню</button>', '<button data-a="toProfile">Профиль</button><button data-a="toMenu">В меню</button>')
f.write_text(s)
