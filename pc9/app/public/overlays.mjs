import { abyssAppearance } from "./abyss-roster.mjs";
import { skyCards, arrivals } from "./battle-announcements.mjs";
import { bosses } from "./creatures.mjs";
import { MIDAS } from "./special.mjs";
import { colors, clean } from "./lobby.mjs";
import { layouts as fields, owner, isOpen, landPrice, initialPlots, slotOf } from "./data.mjs";
import { reel, turn, announceText, shade, permit } from "./reels.mjs";
import { specialNotice } from "./special.mjs";
import { prizes } from "./luck.mjs";
import { items } from "./items.mjs";
import { cue } from "./sound.mjs";
const element = (parent, cls, tag = "div") => {
  const el = document.createElement(tag);
  el.className = cls;
  parent.append(el);
  return el;
};
const layer = element(document.body, "siegeLayer");
const strips = element(layer, "strips"),
  notes = element(layer, "notices"),
  battle = element(layer, "battle-notices"),
  banner = element(layer, "triumph");
banner.innerHTML =
  "<small>СОРОК ВОЛН　 /　 ТРОН УСТОЯЛ</small><strong>ПОБЕДА</strong>";
battle.setAttribute("aria-live","polite");
banner.hidden = true;
const pool = Array.from({ length: 32 }, () => element(layer, "skyLabel"));
// Anchor follows camera projection. Only the compositor advances the text.
const bursts = Array.from({ length: 16 }, () => {
  const el = element(layer, "skyLabel critHit"),
    label = element(el, "", "span");
  el.hidden = true;
  return { el, label };
});
let lastCrit = 0;
function queueCritical(s) {
  if (!s.effects.length) return;
  const mode = localStorage.valeCrit,
    limit = mode === "off" ? 0 : mode === "few" ? 3 : 16;
  for (const e of s.effects) {
    if (e.k !== 13 || e.id <= lastCrit) continue;
    lastCrit = e.id;
    if (!limit) continue;
    const row = bursts.find((r, i) => i < limit && !r.active);
    if (!row) continue;
    row.active = true;
    row.pos = e.pos;
    row.started = false;
    row.label.textContent =
      "КРИТ! " +
      (e.amount >= 1 ? Math.round(e.amount) : e.amount).toLocaleString("ru");
  }
}
function clearBursts() {
  for (const r of bursts) {
    r.active = false;
    r.el.hidden = true;
    r.anim?.cancel();
  }
}
const tip = element(layer, "skyLabel landTip");
let room,
  mine,
  currentMatch,
  lastPause = 0,
  shown = new Set(),
  keys = "",
  lastStamp = 0;
let first = true, previousSky;
const ticks = new Map();
export function resetOverlays() {
  keys = "";
  lastCrit = 0;
  clearBursts();
  shown.clear();
  ticks.clear();
  strips.replaceChildren();
  notes.replaceChildren();
  battle.replaceChildren();
  previousSky = undefined;
  for (const el of [...pool, tip, banner]) el.hidden = true;
  currentMatch = null;
  first = true;
  room = null;
  lastPause = 0;
}
resetOverlays();
function notify(text, color, grand = false) {
  const el = element(notes, "dispatch" + (grand ? " grand" : ""));
  el.style.setProperty("--rare", color);
  if (text.startsWith("БАГРОВАЯ")) el.classList.add("omen");
  el.textContent = text;
  while (notes.children.length > 6) notes.firstChild.remove();
  setTimeout(() => el.remove(), grand ? 4700 : 3250);
}
function battleCard(kind,title,detail) {
  const el=element(battle,"battle-notice kind-"+kind,"article");
  const sigil=element(el,"battle-sigil","i");
  sigil.setAttribute("aria-hidden","true");
  sigil.textContent=kind==="night"?"☾":kind==="blood"?"◉":kind==="dawn"?"✷":"◆";
  const content=element(el,"battle-copy");
  element(content,"battle-title","strong").textContent=title;
  element(content,"battle-detail","span").textContent=detail;
  while(battle.querySelectorAll(".battle-notice").length>3) battle.querySelector(".battle-notice")?.remove();
  setTimeout(()=>el.remove(),kind==="boss" || kind==="blood" ? 6600 : 5300);
}
const chat = element(document.body, "teamChat", "form");
chat.innerHTML =
  '<section></section><input placeholder="Отряду · Enter отправить, Esc закрыть" maxlength="130" aria-label="Сообщение отряду">';
const input = chat.querySelector("input");
let push,
  lastChat = 0;
export function compose() {
  if (!room?.s || room.s.sync || !["fight", "prep"].includes(room.s.phase))
    return;
  chat.classList.add("typing");
  input.focus();
}
chat.onsubmit = (e) => {
  e.preventDefault();
  if (input.value.trim()) push("chat", { text: input.value });
  input.value = "";
  input.blur();
};
input.onblur = () => chat.classList.remove("typing");
input.onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === "Escape") input.blur();
};
export function feed(r, i, send) {
  if (!r?.s) {
    chat.classList.remove("typing");
    chat.firstChild.replaceChildren();
    lastChat = 0;
    return resetOverlays();
  }
  if (r.matchId !== currentMatch) {
    resetOverlays();
    currentMatch = r.matchId;
    lastChat = 0;
    chat.firstChild.replaceChildren();
  }
  room = r;
  mine = i;
  push = send;
  lastStamp = performance.now();
  const s = r.s;
  if(s.guardianUsed&&!shown.has("talent-throne-guardian")){
    shown.add("talent-throne-guardian");
    if(!first||s.guardianUntil>s.elapsed)battleCard("gold","Хранитель трона","Трон спасён · 1 HP · неуязвимость 3 секунды");
  }
  if(s.mode!=="curse")queueCritical(s);
  const sky=skyCards(s,i,previousSky);
  previousSky=sky.current;
  for (const [key,kind,title,detail] of [...sky.cards,...arrivals(s)]) {
    if(shown.has(key))continue;
    shown.add(key);
    battleCard(kind,title,detail);
    if(key.startsWith("blood")) cue("moon");
    else if(key.startsWith("penalty") || kind==="night") cue("bell");
  }
  const spec = specialNotice(s);
  if(spec && !shown.has(spec[0])) {
    const [key,text,color]=spec;
    shown.add(key);
    if(key==="hoard" || key==="scout38" || key==="reveal38")
      battleCard(key==="hoard"?"gold":"boss",key==="hoard"?"Аурекс близко":"Невидимые боссы",text);
    else notify(text,color,true);
    cue(["gold","hoard"].includes(key)?"treasure":"bell");
  }
  if(s.aurumAt && (!first || s.elapsed-s.aurumAt<5) && !shown.has("aurum")) {
    shown.add("aurum");
    battleCard("gold","Аурекс вышел","Золотой сфинкс появился на каждой линии · награда ×3");
    cue("treasure");
  }
  for (const drop of s.aurumLoot) {
    const key = "treasury" + drop.id;
    if (shown.has(key)) continue;
    shown.add(key);
    if (first && s.elapsed - drop.at > 5) continue;
    battleCard("gold","Аурекс повержен",
      clean(r.players[drop.lane].name)+" · +"+drop.gold+" золота · +"+drop.crystals+" ♦");
    cue("treasure");
  }
  if (s.pauseChange > lastPause && !first) {
    notify(
      clean(r.players[s.pausedBy].name) +
        (s.paused ? " поставил игру на паузу" : " возобновил игру"),
      "#ffe4a6",
    );
  }
  lastPause = s.pauseChange;
  for (const msg of s.chat)
    if (msg.no > lastChat) {
      const row = element(chat.firstChild, "line");
      row.textContent = clean(room.players[msg.i].name) + "  ·  " + msg.text;
      row.style.color = colors[msg.i];
      setTimeout(() => row.classList.add("old"), 6500);
      lastChat = msg.no;
      if (chat.firstChild.children.length > 5)
        chat.firstChild.firstChild.remove();
    }
  for(const e of s.effects) {
    if(e.k!==9 || e.type!==9 || e.boss===MIDAS || !bosses[e.boss]) continue;
    // Aggregate per boss kind/wave instead of announcing four lane copies.
    const skin=abyssAppearance({abyss:e.abyss,k:e.type});
    const key=(skin?"abyss-defeated":"defeated")+s.w+"-"+e.boss;
    if(shown.has(key) || s.units.some(u=>u.k===9 && u.boss===e.boss && Boolean(u.abyss)===Boolean(e.abyss))) continue;
    shown.add(key);
    battleCard("boss","Босс повержен",skin ? skin.name+" · Врата бездны" : bosses[e.boss]+" · волна "+s.w);
  }
  for (const h of s.history)
    for (const roll of h) {
      if (roll.done && !shown.has(roll.rollId)) {
        shown.add(roll.rollId);
        if (first && s.elapsed - roll.at > 5.5) continue;
        const big = roll.rank >= 4;
        notify(announceText(roll, r.players), shade(roll), big);
        const type = prizes[roll.pid].type;
        if (roll.player === i || big)
          cue(
            type === "jackpot"
              ? "jackpot"
              : big
                ? "treasure"
                : type === "permit"
                  ? "stamp"
                  : type === "loss"
                    ? "miss"
                    : "loot",
          );
      }
    }
  first = false;
  banner.hidden =
    s.phase !== "won" ||
    s.finale >= 5 ||
    (s.fallenWardens?.at(-1)?.at === s.elapsed && s.finale < 3.4);
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let lastPaint = 0;
function animate(t) {
  requestAnimationFrame(animate);
  if (!room?.s || t - lastPaint < (strips.childElementCount ? 14 : 29)) return;
  lastPaint = t;
  const s = room.s;
  const clock =
    s.elapsed +
    s.finale +
    (s.paused || s.sync ? 0 : Math.min(0.12, (t - lastStamp) * 0.001));
  const live = s.history
    .flatMap((h) => h.slice(-1))
    .filter((r) => !r.done || clock - r.at < 5.48);
  const key = live.map((r) => r.rollId).join();
  if (keys !== key) {
    keys = key;
    strips.innerHTML = live
      .map(
        (r) =>
          `<section><strong style="color:${colors[r.player]}">P${r.player + 1} · ${clean(room.players[r.player].name)}</strong>${reel(r, true)}<span>Грум крутит барабан</span></section>`,
      )
      .join("");
  }
  if (!live.length) return;
  const personal = document.querySelector("#vault[open] .reel");
  for (const [j, r] of live.entries()) {
    const line = strips.children[j],
      el = line.querySelector(".reel");
    const k = turn(el, r, clock);
    if (personal && +personal.dataset.roll === r.rollId)
      turn(personal, r, clock);
    if (r.player === mine && !r.done && ticks.get(r.rollId) !== k) {
      ticks.set(r.rollId, k);
      cue("reel");
    }
    if (r.done && !line.dataset.finished) {
      line.dataset.finished = "yes";
      line.style.setProperty("--rare", shade(r));
      line.lastChild.textContent =
        r.k != null ? items[r.k].name : prizes[r.pid].name;
      if (r.rank >= 4) line.classList.add("goldRain");
    }
  }
}
requestAnimationFrame(animate);
export function renderOverlays(s, project, hover) {
  if (!room) return;
  const [x, y] = project(fields[s.map].ogre, 3.9);
  const n = strips.childElementCount;
  if (n) {
    const w = n > 1 ? 344 : 170,
      h = Math.ceil(n / 2) * 76;
    const limit =
      document.querySelector("#vault.isCasino[open]")?.getBoundingClientRect()
        .left ?? innerWidth;
    strips.style.width = w + "px";
    strips.style.transform = `translate3d(${clamp(Math.round(x - w / 2), 6, limit - w - 6)}px,${clamp(Math.round(y - h - 6), 52, innerHeight - h - 7)}px,0)`;
  }
  if (s.phase === "won" || s.phase === "lost") {
    tip.hidden = true;
    clearBursts();
    for (const el of pool) el.hidden = true;
    return;
  }
  let idx = 0;
  function place(e, p, y, extra = 0) {
    const [x, z] = project(p, y);
    e.hidden = x < 8 || x > innerWidth - 8 || z < 48 || z > innerHeight;
    if (!e.hidden)
      e.style.transform = `translate3d(${Math.round(x)}px,${Math.round(z - extra)}px,0) translate(-50%,-100%)`;
  }
  for (const t of Object.values(s.built))
    if (t.disabledUntil > s.elapsed && idx < pool.length) {
      const el = pool[idx++];
      el.textContent = "ϟ  " + Math.ceil(t.disabledUntil - s.elapsed) + " с";
      el.className = "skyLabel mutedTower";
      el.style.opacity = 1;
      place(el, t.pos, 3.15);
    }
  for (const r of bursts) {
    if (!r.active) continue;
    place(r.el, r.pos, 2.78);
    if (r.started) continue;
    r.started = true;
    r.anim = r.label.animate(
      [
        { opacity: 0, transform: "translateY(6px) scale(.76)" },
        { offset: 0.14, opacity: 1, transform: "translateY(-5px) scale(1.13)" },
        { offset: 0.31, opacity: 1, transform: "translateY(-15px) scale(1)" },
        { offset: 0.69, opacity: 1, transform: "translateY(-34px) scale(1)" },
        { opacity: 0, transform: "translateY(-53px) scale(.96)" },
      ],
      { duration: 1110, fill: "forwards" },
    );
    r.anim.onfinish = (e) => {
      if (e.target === r.anim) {
        r.active = false;
        r.el.hidden = true;
      }
    };
  }
  for (; idx < pool.length; idx++) pool[idx].hidden = true;
  tip.hidden = true;
  const ally = s.built[hover];
  if (ally && ally.i !== mine) {
    tip.textContent =
      "P" + (ally.i + 1) + " · " + clean(room.players[ally.i].name);
    place(tip, ally.pos, 3.48);
  } else if (hover >= 0 && owner(s, hover) === mine && !isOpen(s, hover)) {
    tip.textContent = "Открыть · " + landPrice(s, mine) + " зол. или 1 токен";
    place(tip, fields[s.map].pads.flat()[hover], 0.84);
  }
}
export function lockedCard(s, i, id) {
  return `<section class="commands claim"><button class="close" data-a="close">×</button><small>СЕКТОР P${i + 1}　/　УЧАСТОК ${slotOf(id, s.map) + 1}</small><h3>Расширить рубеж</h3>
 <p>Открыто ${initialPlots(s.map) + s.expanded[i]} из ${fields[s.map].pads[s.gates[i]].length}　·　Закрыто ${fields[s.map].pads[s.gates[i]].length - initialPlots(s.map) - s.expanded[i]}</p>
 <p>Башня оплачивается отдельно. Участок останется вашим до конца матча.</p>
 <button class="main wide" data-a="land" ${s.gold[i] < landPrice(s, i) ? "disabled" : ""}>Открыть за ${landPrice(s, i)} золота</button>
 <button class="wide" data-a="token" ${s.permits[i] ? "" : "disabled"}>${permit} Потратить токен · ${s.permits[i]}</button></section>`;
}
export function confirmLand(s, i, id, method, send) {
  const cost = landPrice(s, i);
  const d = element(document.body, "claimBox", "dialog");
  d.innerHTML = `<small>УЧАСТОК № ${slotOf(id, s.map) + 1}</small><h2>Открыть площадку?</h2><p>Будет списано ${method === "gold" ? cost + " золота" : "одно разрешение на строительство"}. Башню нужно построить отдельно.</p><div class="row"><button>Отмена</button><button class="main">Подтвердить</button></div>`;
  d.onclose = () => d.remove();
  d.onclick = (e) => {
    if (e.target.matches("button")) {
      if (e.target.matches(".main") && !room.s.paused)
        send("unlock", { id, method, cost });
      d.close();
    }
  };
  d.showModal();
}
