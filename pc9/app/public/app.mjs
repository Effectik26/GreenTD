import { updateHUD, updateInspection } from "./hud-reconcile.mjs";
import {ownsHeart} from "./chaos.mjs";
import { keepTowerPortraitNodes, restoreTowerPortraitNodes } from "./amethyst-variants.mjs";
import { openMatch, cancelLoading, loadingMatch } from "./crystal.mjs";
import { mapName as loadingTitle } from "./map-catalog.mjs";
import { matchWaves } from "./playtest.mjs";
import {mountSteamMenu,steamInviteReceived} from "./steam-ui.mjs";
import {createTrainingGuide} from "./training-ui.mjs";
import { t as tr, getLanguage, setLanguage, localizeStatic } from "./i18n.mjs";
import { createHardcoreUI } from "./hardcore-ui.mjs";
import { hardcoreBuildFactor, hardcoreBuildBlocked, CURSES } from "./hardcore-enemies.mjs";
import { curseConstructionFactor } from "./curse-economy-config.mjs";
import { groundAt, projectGround, enemyAt, prepareWardenArt } from "./scene.mjs";
import {createLabUI} from "./lab-ui.mjs";
import { shell,updateCompact,fit,forge,inspect,sites,controls } from "./lunar-shell.mjs";
import { attachProfile } from "./lunar-profile.mjs";
import { panelSounds } from "./lunar-hud.mjs";
import { createAtlasUI } from "./atlas-ui.mjs";
import { createMerchantUI, merchantButton, merchantVisit } from "./merchant-ui.mjs";
import { abyssConfig } from "./abyss-config.mjs";
import { abyssAppearance } from "./abyss-roster.mjs";
import { createAbyssUI } from "./abyss-ui.mjs";
import { phase as sunPhase } from "./sky.mjs";
import { updateDial } from "./sky-ui.mjs";
import { feed, lockedCard, confirmLand, compose } from "./overlays.mjs";
import { initialPlots, slotOf, isOpen, landPrice, layouts as gameLayouts, position } from "./data.mjs";
import {
  changes,
  openGear,
  refreshGear,
  chooseAura,
  results,
} from "./gear-ui.mjs";
import { buffs } from "./panels.mjs";
import { scout, waveUI } from "./wave-ui.mjs";
import { gatesCard, clean } from "./lobby.mjs";
import { captureFamilyLobby, bindFamilyLobby } from "./heart-lobby-map.mjs";
import { front, soundLabel } from "./front.mjs";
import { luckCrystal } from "./talent-art.mjs";
import { auras } from "./auras.mjs";
import { talents, towerPrice, gauge } from "./progression.mjs";
import { profileScreen, profileBody, profileAction, profileSelection, ascend, matchRank } from "./profile-ui.mjs";
import { treeSpent } from "./talent-tree.mjs";
import { refreshTalentProfile } from "./talent-tree-ui.mjs";
import { achievementRows } from "./achievements.mjs";
const initial = await window.vale.profile("init", clean(localStorage.valeName));
let account = initial.profile,
  selectedTalent = Math.min(account.learned, talents.length - 1),
  resetting = false,
  flash = -1;
const matchProfile = document.createElement("dialog");
matchProfile.id = "matchProfile";
matchProfile.setAttribute("aria-label",tr("Профиль"));
document.body.append(matchProfile);
const liveProfile=attachProfile(matchProfile,()=>({
 p:account,totals:s.totals[me.i],count:s.talents[me.i]
}));
panelSounds();
fit();
addEventListener("resize",fit);
const fieldSettings=document.createElement("dialog");
fieldSettings.id="fieldSettings";
document.body.append(fieldSettings);
fieldSettings.oninput=e=>ui.oninput(e);
fieldSettings.onclick=e=>{
  const b=e.target.closest("button"),a=b?.dataset.action;
  if(!a)return;
  if(a==="sound"){toggleSound();b.textContent=tr("Звук")+" · "+tr(soundOn()?"вкл":"выкл");return}
  fieldSettings.close();
  if(a!=="dismiss")ui.querySelector('[data-a="'+a+'"]')?.click();
};
const vault=document.querySelector("#vault");
let selection=0;
function priceOf(k){
 const base=towerPrice(s.talents[me.i], k===7?Math.min(...auras.map(a=>a.cost)):towers[k][1]);
 return s.mode==="curse"?Math.ceil(base*hardcoreBuildFactor(s)*curseConstructionFactor(s,me.i)):base;
}
function resetPlot(){
 if(ui.querySelector(".forgeWindow")){id=-1;draw()}
}
function changePanel(a){
 if(a!=="matchProfile"&&a!=="matchTalents")matchProfile.close();
 if(vault.open)vault.close();
 if(a!=="construct")resetPlot();
}

function showMatchProfile(tab=0) {
  if(!s || document.querySelector("dialog[open]:not(#matchProfile)"))return;
  liveProfile.open(tab);
}
matchProfile.addEventListener("close", () => {
  if (!document.querySelector("dialog[open],.forgeWindow") && (s?.phase === "fight" || s?.phase === "prep"))
    ui.querySelector('[data-a="matchProfile"]')?.focus({preventScroll: true});
});
let nick = account.name,
  page = "",
  postMatch = "",
  partySize = 3;
const talentPoints=xp=>gauge(xp).points;
const specializationIcon=type=>({power:"might",control:"long-reach",resilience:"defender"}[type]);
const specializationName=type=>tr(({power:"Сила",control:"Контроль",resilience:"Устойчивость"}[type]??"Гибрид"));
function menuPage(next, focus) {
  resetting = false;
  page = next;
  draw();
  const el = focus && ui.querySelector(focus);
  el?.focus();
  el?.select?.();
}
function menuBack() {
  const old = page;
  menuPage("", '[data-a="' + (old || "solo") + '"]');
}
import { signal, meter, setAddresses, invitation } from "./connection-ui.mjs";
import { enterRoom, joining, joinResult, confirmExit } from "./desktop.mjs";
const worker = { postMessage: (m) => window.vale.send(m) };
window.vale.listen((data) => worker.onmessage?.({ data }));
let connected = false;
import { icon, speaker } from "./library.mjs";
import {
  soundOn,
  toggleSound,
  cue,
  volume,
  setVolume,
  menuMusic,
  environment,
  setMatchAudioState,
} from "./sound.mjs";
import { battleAudio } from "./battle-audio.mjs";
import { bosses, bossId } from "./creatures.mjs";
import { names } from "./towers.mjs";
import { setup, center, navigate, radar } from "./scene.mjs";
import {
  settings,
  unitCard,
  towerCard,
  refreshUnit,
  refreshBank,
  openBank,
  showNetwork,
  report,
} from "./panels.mjs";
import {
  towers,
  monsters,
  isSquad,
  owner,
  levels,
  onCauseway,
} from "./data.mjs";
const ui = document.querySelector("#ui"),
  toast = document.querySelector("#toast"),
  colors = ["#67ebff", "#ffbc65", "#ed9cff", "#7fffa4"];
const keys = "QWEASDZXF";
let me,
  room,
  s,
  id = -1,
  selectedUnit = null,
  n = 3,
  timeout,
  last = "";
const achievementQueue=[];let achievementShowing=false;
function enqueueAchievements(rows){
 for(const row of rows)if(achievementQueue.length<24)achievementQueue.push(row);
 if(achievementShowing)return;
 const next=()=>{
  const row=achievementQueue.shift();
  if(!row){achievementShowing=false;return;}
  achievementShowing=true;
  const card=document.createElement("aside");card.className="achievement-corner-notice";card.setAttribute("role","status");
  const icon=document.createElement("img");icon.alt="";icon.src="/achievement-icons/"+(row.icon??"challenges")+".webp";icon.onerror=()=>{icon.onerror=null;icon.src="/talent-icons/guardian.webp";};
  const title=document.createElement("strong");title.textContent=tr(row.name);
  const label=document.createElement("small");label.textContent=tr("Достижение открыто")+(row.rarity?" · "+tr(row.rarity):"");
  const text=document.createElement("div");text.append(label,title);
  const reward=document.createElement("small"),parts=[];
  if(row.reward?.xp)parts.push("+"+row.reward.xp+" XP");
  if(row.reward?.gems)parts.push("+"+row.reward.gems+" "+tr("крист."));
  if(row.reward?.mods&&Object.keys(row.reward.mods).length)parts.push(tr("постоянный бонус"));
  if(row.reward?.title)parts.push(tr(row.reward.title));
  if(parts.length){reward.textContent=tr("Награда:")+" "+parts.join(" · ");text.append(reward);}
  card.append(icon,text);document.body.append(card);
  cue("talent");setTimeout(()=>{card.remove();next();},3700);
 };next();
}
function note(t) {
  toast.textContent = tr(t);
  clearTimeout(timeout);
  timeout = setTimeout(() => (toast.textContent = ""), 3500);
}
function send(op, data = {}) {
  if (s?.paused && !["chat", "pause","lab"].includes(op))
    return note("Матч на паузе");
  if (!connected && !["create", "join"].includes(op)) {
    note("Соединяемся с ведущим…");
    return;
  }
  if (["create", "join"].includes(op)) joining(op);
  if (op === "pause") data.want = !s.paused;
  worker.postMessage({
    type: "action",
    action: { op, name: nick, matchId: room?.matchId, ...data },
  });
}
const updateTraining = createTrainingGuide(action=>{
 if(!s?.training||s.sync||s.paused)return;
 if(action==="next")send("trainingNext");
 else if(action==="wave"){id=-1;selectedUnit=null;draw();send("wave");}
 else if(action==="focus"){
  const step=s.training.stage;
  const free=sites(s,me.i).filter(n=>isOpen(s,n));
  const suggested=step==="archer"?0:1;
  id=step==="upgrade"?+(Object.keys(s.built).find(n=>s.built[n].k===0)??Object.keys(s.built)[0]):free.includes(suggested)?suggested:free[0];
  if(!Number.isInteger(id)){id=-1;return;}
  selectedUnit=null;selection=step==="ice"?2:0;navigate(position(s,id));draw();
 }else if(action==="scout"){scout(s,true);send("trainingNext");}
 else if(action==="exit"){worker.postMessage({type:"leave"});}
 else if(action==="again"){send("again");}
});
const updateAbyssUI = createAbyssUI(send);
const merchantUI = createMerchantUI(send);
const atlasUI = createAtlasUI({onClose:()=>queueMicrotask(()=>{if(s&&!atlasUI.isOpen())draw();})});
const hardcoreUI = createHardcoreUI({send,note,groundAt,projectGround,enemyAt,closeAtlas:()=>atlasUI.close({restore:false}),isAtlasOpen:()=>atlasUI.isOpen()});
async function leave(message) {
  cancelLoading();
  const oldRoom = room;
  connected = false;
  for (const d of document.querySelectorAll("dialog[open]")) d.close();

  const { profile } = await window.vale.profile("init", nick);
  account = profile;
  selectedTalent = Math.min(account.learned, talents.length - 1);
  atlasUI.close({restore:false});
  me = room = s = null;
  id = -1;
  selectedUnit = null;
  last = "";
  feed(null, 0, send);
  document.documentElement.classList.remove("panorama");
  delete toast.dataset.network;
  toast.textContent = "";
  const next = postMatch;
  postMatch = "";
  menuPage(
    next,
    next ? null : oldRoom?.lan ? ".gateway.coop" : ".gateway.solo",
  );
  worker.postMessage({ type: "init" });
  if (message) note(message);
}
function connect() {
  worker.onmessage = ({ data: e }) => {
    if (
      [
        "stats",
        "quality",
        "open",
        "offline",
        "recovering",
        "waiting",
        "receiving",
      ].includes(e.type)
    )
      report(e);
    switch (e.type) {
      case "profileWarning":
        note(e.message);
        break;
      case "profile": {
        const before = account.xp;
        account = e.profile;
        if (s)updateCompact(ui,account);
        if(!s&&page==="profile")draw();
        if (s && matchProfile.open) liveProfile.update();
        const announcement = s && matchRank(ui, account, before);
        if (!announcement && !e.fresh.length) break;
        let stack = document.getElementById("quests");
        if (!stack) {
          stack = document.createElement("div");
          stack.id = "quests";
          stack.setAttribute("role", "status");
          document.body.append(stack);
        }
        if (announcement) {
          stack.querySelector(".rankNotice")?.remove();
          stack.prepend(announcement);
          announcement.addEventListener("animationend", () => announcement.remove(), { once: true });
        }
        if (e.fresh.length) {
          const rows=achievementRows(account);
          enqueueAchievements(e.fresh.map(j=>typeof j==="number"?{name:talents[j]?.name??"Испытание"}:rows.find(a=>a.id===j)??{name:String(j)}));
        }
        break;
      }
      case "steamInvite":
        steamInviteReceived(e.id);if(!room&&!s)menuPage("coop");else note(getLanguage()==="ru"?"Приглашение Steam ожидает выхода из матча.":"Steam invitation waiting until you leave the match.");
        break;
      case "idle":
        connected = true;
        break;
      case "failed":
        connected = true;
        joinResult(false, e.message);
        for(const b of ui.querySelectorAll(".solo,.training"))b.disabled=false;
        note(e.message);
        break;
      case "left":
        leave();
        break;
      case "expired":
        leave(e.message);
        break;
      case "labReply": labUI.reply(e);break;
      case "notice":
        note(e.message);
        break;
      case "receiving":
      case "quality":
        signal(e);
        if (connected && toast.dataset.network) {
          toast.textContent = "";
          delete toast.dataset.network;
        }
        break;
      case "recovering":
      case "waiting":
      case "offline":
        if (e.type === "offline") {
          connected = false;
          updateAbyssUI(s, room, me?.i, connected);
          merchantUI.update(s, room, me?.i, connected, ui);
          hardcoreUI.update(s,room,me?.i,connected);
        }
        signal(e);
        clearTimeout(timeout);
        toast.dataset.network = "yes";
        toast.textContent =
          e.type === "offline"
            ? tr("Связь потеряна · переподключение…")
            : e.type === "recovering"
              ? tr("Обновляем состояние матча…")
              : tr("Ждём данные от хоста…");
        break;
      case "open":
        connected = !e.restoring;
        signal(e);
        if (e.restoring) toast.textContent = tr("Восстановление состояния…");
        break;
      case "welcome":
        me = e.session;
        setAddresses(e.addresses);
        joinResult(true);
        document.querySelector("#network .host").textContent = e.host;
        break;
      case "frame": {
        let applied = false;
        try {
          let m = e.frame;
          if (e.profile) account = e.profile;
          if (m.code !== me?.code || (room && m.round < room.round)) break;
          if (connected && room && m.seq <= room.seq) break;
          if (room && m.round !== room.round) {
            last = "";
            atlasUI.close({restore:false});
            s = null;
            id = -1;
            selectedUnit = null;
            document.querySelectorAll("dialog[open]").forEach((d) => d.close());
          }
          if (m.s && !s) {
            const state=m.s;
            openMatch({
              state, seat:me.i, layout:gameLayouts[state.map], name:loadingTitle(state.map),
              difficulty:tr(levels[state.difficulty]?.name),
              total:matchWaves(state)
            },()=>{ if(s&&room?.matchId===m.matchId)hardcoreUI.update(s,room,me?.i,connected); });
            center(null, state, m.map);
          } else if(loadingMatch() && (!m.s || m.s.phase!=="prep" || m.s.w>0)) cancelLoading();
          const priorAudio = connected && s ? room : null;
          changes(s, m.s, me.i, note);
          if (!connected || toast.dataset.network) {
            toast.textContent = "";
            delete toast.dataset.network;
          }
          connected = true;
          if (s && m.s) {
            for (const pay of m.s.receipts)
              if (pay.order > s.payments[pay.from]) {
                if (pay.to === me.i)
                  note(
                    clean(m.players[pay.from].name) +
                      " передал вам " +
                      pay.amount +
                      " зол.",
                  );
                else if (pay.from === me.i)
                  note(
                    "Вы передали " +
                      clean(m.players[pay.to].name) +
                      " · " +
                      pay.amount +
                      " зол.",
                  );
              }
            if (id >= 0 && owner(m.s, id) !== me.i && !m.s.built[id]) id = -1;
          }
          setMatchAudioState(m.s,m.matchId);
          battleAudio(priorAudio, m, me.i, cue, environment);
          room = m;
          s = m.s;
          if (s) s.step = m.step;
          feed(room, me.i, send);
          draw();
          applied = true;
        } finally {
          worker.postMessage({
            type: "drawn",
            applied,
            generation: e.generation,
          });
        }
        break;
      }
    }
  };

  worker.postMessage({ type: "init" });
  if (initial.message) note(initial.message);
}
const labUI=createLabUI(send);
let menuState,finaleUiKey=null;
function draw() {
  labUI.update(room,me?.i,connected);
  const view = s ? "match" : room ? "lobby" : page || "home";
  if (menuState !== view) {
    if (menuState === "match") document.getElementById("quests")?.remove();
    menuState = view;
    menuMusic(!s);
  }
  // Never toggle a full-screen opacity animation on a title transition.
  // Avoid writing the same title class on repeated profile/lobby repaints.
  if (s || document.body.className !== "title") document.body.className = s ? "game" : "title";
  if (!s) { updateTraining(null,ui); fieldSettings.close();if(matchProfile.open)matchProfile.close(); updateAbyssUI(null); merchantUI.update(null); hardcoreUI.update(null,room,me?.i,connected); }
  const finaleKey=["lost","won"].includes(s?.phase)?room?.matchId+"/"+room?.round+"/"+s.phase:null;
  if(finaleKey!==finaleUiKey){
    finaleUiKey=finaleKey;
    document.body.toggleAttribute("data-finale-playing",!!finaleKey);
    // A real local finale should finish before results conceal the animation,
    // but never strand the player on a context-loss or a slow device.
    if(finaleKey)setTimeout(()=>{if(finaleUiKey===finaleKey)document.body.removeAttribute("data-finale-playing")},12000);
  }
  if(finaleKey&&atlasUI.isOpen())atlasUI.close({restore:false});

  let i = me?.i;
  if (!s) {
    document.getElementById("core").hidden = true;
    if (!room || page === "profile") {
      // Preserve position in the real achievement collection when a reward is
      // claimed, a row is inspected, or an authoritative receipt repaints it.
      const oldList=page==="profile"?ui.querySelector(".ac-list"):null;
      const oldSide=oldList?ui.querySelector(".ac-side-scroll"):null;
      const scroll=oldList?.scrollTop??0, sideScroll=oldSide?.scrollTop??0;
      const signature=()=>["category","filter","achLayout"].map(a=>ui.querySelector('[data-tree-action="'+a+'"][aria-pressed="true"]')?.dataset.value).join("|");
      const oldSig=oldList?signature():null;
      // The stable title profile shell is retained during tab changes and
      // progress receipts; only the live content needs to be replaced.
      const profileShell=page==="profile"&&ui.firstElementChild?.matches(".sanctum.nt-sanctum")?ui.firstElementChild:null;
      if(profileShell){
        const markup=profileBody(account);
        if(!refreshTalentProfile(profileShell,markup))profileShell.innerHTML=markup;
      }
      else ui.innerHTML =
        page === "profile"
          ? profileScreen(account, selectedTalent, resetting, flash)
          : front(page, nick, partySize, account);
      if(oldList&&oldSig===signature()){
        const list=ui.querySelector(".ac-list"),side=ui.querySelector(".ac-side-scroll");
        if(list)list.scrollTop=scroll;if(side)side.scrollTop=sideScroll;
      }
      flash = -1;
      if(page==="options")ui.querySelector(".config")?.insertAdjacentHTML("beforeend",hardcoreUI.settingsHTML());
      if(page!=="profile")localizeStatic(ui.querySelector(".haven.sub"));
      else if(getLanguage()!=="ru")localizeStatic(ui.querySelector(".nt-profile"));
      if(page==="coop")mountSteamMenu(ui,partySize,nick);
      return;
    }
    prepareWardenArt();
    const previousFamilyLobby=captureFamilyLobby(ui);
    ui.innerHTML =
      '<div class="menu"><div class="left lobby">' +
      `<small class="rc-lobby-kicker">${tr("VOIDWARD TD · HEART V17 TEST")}</small><h1>${tr("Совет героев")}</h1><p>${i ? tr("Проверьте условия и подтвердите готовность.") : room.steam ? (getLanguage()==="ru"?"Пригласите друзей через Steam или дождитесь игроков.":"Invite your Steam friends or wait for other players.") : room.lan && room.n > 1 ? tr("Выберите сеть и скопируйте приглашение для друзей.") : tr("Выберите карту и сложность.")}</p>${!room.lan ? `<small>${tr("Одиночная игра · без сети")}</small>${room.mode==="classic" && abyssConfig.enabled ? `<p class="abyss-solo-note">${getLanguage()==="ru"?"Врата бездны доступны после 10-й, 20-й и 30-й волн.":"Abyss Gates open after waves 10, 20 and 30."}</p>` : ''}` : `<div class="lobby-net"><small>${tr("Код комнаты")}</small>${meter()}</div><h2 style="letter-spacing:.24em;color:#ffda82">${room.code}</h2>`}${room.steam ? `<button class="wide" data-a="steamInvite">Steam · ${getLanguage()==="ru"?"Пригласить друзей":"Invite friends"}</button>` : !i && room.n > 1 ? '<div id="invitation"></div>' : ""}` +
      settings(room, i) + hardcoreUI.lobby(room,i) +
      Array.from({ length: room.n }, (_, j) => room.players[j])
        .map(
          (l, j) =>
            `<div class="slot" style="color:${colors[j]}">P${j + 1} · ${l ? (specializationIcon(l.specialization)?`<img class="lobby-specialization" src="/talent-icons/${specializationIcon(l.specialization)}.webp" title="${specializationName(l.specialization)}" alt="${specializationName(l.specialization)}"> `:"")+clean(l.name) + " · "+tr("Ур.")+" " + l.level : tr("Свободно")} ${i == j ? tr("(вы)") : ""}<span>${!room.players[j]?.online ? tr("Ожидание") : room.players[j].ready ? tr("✓ Готов") : tr("В лобби")}</span></div>`,
        )
        .join("") +
      `<br><button class="wide" data-a="lobbyProfile">${tr("Таланты и достижения")} · ${Math.max(0, (account.xp!=null?talentPoints(account.xp):0)-treeSpent(account.talentTree?.ranks??{}))} ${tr("свободн.")}</button><button class="wide main" data-a="${i ? "clientReady" : "start"}" ${i ? (room.players[i].ready || room.players[i].gate < 0 ? "disabled" : "") : room.players.some((p) => p.online && (!p.ready || p.gate < 0)) ? "disabled" : ""}>${i ? tr("Готов к бою") : tr("Начать матч")} · ${room.players.filter((p) => p.ready && p.online).length}/${room.players.filter((p) => p.online).length}</button><button class="wide" data-a="exit">${tr("В главное меню")}</button>` +
      "</div>" +
      gatesCard(room, i, previousFamilyLobby) +
      "</div>";
    if (room) {
      if(!room.steam)invitation(room.code);
      const map = ui.querySelector("#field"),
        level = ui.querySelector("#difficulty");
      if (!i)
        map.onchange = level.onchange = () => {
          send("settings", { map: map.value, difficulty: level.value });
          if (map.value === "moonfall" && room.players[0].gate < 0) send("gate", { gate: 0 });
        };
    }
    bindFamilyLobby(ui,previousFamilyLobby);
    signal();
    return;
  }
  let t = s.built[id],
    prep = s.phase == "prep",
    wave = Math.min(matchWaves(s),s.w + (prep ? 1 : 0));
  let boss = s.units.find((u) => u.k === 9 && u.i === i);
  const unit = s.units.find((u) => !u.hidden && u.id === selectedUnit);
  if (!unit) selectedUnit = null;
  document.body.classList.toggle("paused", s.paused);
  if (s.paused) document.querySelector(".claimBox[open]")?.close();
  if (s.paused && document.querySelector("#bank[open]"))
    document.querySelector("#bank").close();
  if (s.sync || ["lost", "won"].includes(s.phase))
    document
      .querySelectorAll("dialog[open]:not(#network):not(#exitPanel)" +
        (!s.sync && s.phase === "lost" && s.abyss?.result?.reason === "leak" ? ":not(#abyss-dialog)" : ""))
      .forEach((d) => d.close());
  refreshBank(room, i, connected && !s.paused);
  refreshGear(room);
  if(atlasUI.isOpen()){
    // Keep authority, vote/reward dialogs and match active without rebuilding
    // the hidden match HUD on every kill and shot.
    updateAbyssUI(s,room,i,connected);
    merchantUI.update(s,room,i,connected,ui);
    if(!loadingMatch())hardcoreUI.update(s,room,i,connected);
    if(atlasUI.isOpen())return;
  }

  let key = JSON.stringify([
    id,
    selectedUnit,
    t?.k,
    t?.l,
    t?.branch,
    t?.chaos, t?.charge, t?.k===3 && ownsHeart(s,i),
    t?.k===3 && s.abyss?.status,
    t?.slots,
    t?.aura,
    s.crystals[i],
    s.bags[i].length,
    s.finale >= 5,
    s.expanded[i],
    s.permits[i],
    t?.disabledUntil,
    s.pausedBy,
    s.buffs.map((b) => Object.keys(b)),
    t
      ? Object.entries(s.built)
          .filter(([k, b]) => b.k === 7)
          .map(([k, b]) => [k, b.aura, b.boost, b.range])
      : null,
    s.sync,
    s.paused,
    s.hp,
    id >= 0 ? s.gold[i] : 0,
    s.phase,
    s.training?.stage,
    merchantVisit(s)?.wave,
    sunPhase(s),
    s.weather.key,
    s.w,
    s.walls,
    ...(s.mode==="curse"?[s.curse?.curse,s.curse?.spells?.draft?.wave,s.curseEconomy?.players?.[i]?.deals,t?.curseBoost]:[]),
    room.players,
    boss?.id,
    soundOn(),
  ]);
  if (key !== last) {
    const wasOpen = Array.from(ui.querySelectorAll("#towerCard details")).map(
      (d) => d.open,
    );
    last = key;
    let target =
      abyssAppearance(boss)?.name ?? (boss?.boss === 6
        ? "Вейрон · Хранитель затмения"
        : boss
          ? bosses[boss.boss ?? bossId(s.w)]
          : "");
    const previousPanel=ui.querySelector(".commands"),portraitNodes=keepTowerPortraitNodes(previousPanel);
    const rank = ui.querySelector(".matchRank");
    const previousSolar = ui.querySelector(".solar");
    const solarFocused = previousSolar && document.activeElement === previousSolar;
    let scroll = ui.querySelector(".commands")?.scrollTop || 0;
    const markup =
      `${["lost","won"].includes(s.phase)?"":shell(s,i,wave,room.lan)}
   <aside class="operations">
    ${s.walls.length?`<strong title="${tr("Прочность баррикады")}">${icon("wall")} ${s.walls[i]}</strong>`:""}
    ${merchantButton(s)}
    ${room.n===1?"":meter()+`<button class="team" data-a="team" title="${tr("Отряд")}">${room.players.map((p,j)=>`<span style="color:${colors[j]}">P${j+1} ${p.online?"●":"×"}</span>`).join(" ")}</button>`}
    ${s.sync?"":`<button data-a="pause" title="${tr("Пауза · Pause")}">${s.paused?"▶":"Ⅱ"}</button>`}
    ${speaker()}<button data-a="exit" title="${tr("Выйти")}" aria-label="${tr("Выйти")}">${icon("exit")}</button>
   </aside>
   <div class="moonShade" data-dismiss></div>
   ${s.sync || s.paused ? `<div class="stopped">${s.sync ? tr("Синхронизация")+" · " + room.players.filter((p) => p.ack).length + " / " + room.n : tr("Пауза")+" · " + clean(room.players[s.pausedBy].name)}${s.sync && !i ? `<button data-a="lobby">${tr("В лобби")}</button>` : ""}</div>` : ""}
   ${boss ? `<div class="boss">${target}<div></div></div>` : ""}

   <section class="radar"><div class="matchRank" role="button" tabindex="0" aria-label="${tr("Открыть профиль")}"></div><div id="map" title="${tr("Переместить камеру")}"></div><div class="row"><button data-a="home" style="color:${colors[i]}">P${i + 1} · ${tr("Мой сектор")}</button><button data-a="all">${tr("Обзор")}</button></div></section>
   <aside class="landStats" title="${tr("Открытые и закрытые площадки · Токены строительства")}">${tr("Участки")}　${initialPlots(s.map) + s.expanded[i]} / ${gameLayouts[s.map].pads[s.gates[i]].length} · ${tr("закрыто")} ${gameLayouts[s.map].pads[s.gates[i]].length - initialPlots(s.map) - s.expanded[i]}　|　${tr("Токены")} ${s.permits[i]}${s.n > 1 ? "　·　"+tr("Чат")+" ↵" : ""}</aside><div class="boosts effectBar" data-i="${i}"></div><aside class="orders">${prep && s.walls.length && s.walls[i] < 120 ? `<button data-a="repair">${tr("Починить заслон · 25")}</button>` : ""}
   ${prep ? '<span id="clock"></span>' + (i ? "" : '<button class="main" data-a="wave">' + icon("play") + " "+tr("Начать сейчас")+"</button>") : `<span id="leftCount">${tr("Идёт бой")}</span>`}</aside>` +
      (["lost", "won"].includes(s.phase)
        ? (s.training?"":results(room, i, account))
        : unit
          ? unitCard(s, unit)
          : t
            ? towerCard(s, t, i)
            : id < 0
              ? ""
              : !isOpen(s, id)
                ? lockedCard(s, i, id)
                : forge(s,i,id,keys,priceOf,selection));
    const commandIdentity=unit?"unit/"+unit.id:t?"tower/"+id+"/"+t.k+"/"+t.l+"/"+t.branch+"/"+t.aura+"/"+!!t.chaos:"plot/"+id;
    updateHUD(ui,markup,commandIdentity,getLanguage()!=="ru"?localizeStatic:null);
    // Gold/kill updates recreate other HUD cards. Keep the same day/night dial
    // (and its in-flight progress transition) until phase/effect/locale changes.
    const currentSolar = ui.querySelector(".solar");
    if(previousSolar && currentSolar && previousSolar.dataset.solarKey===currentSolar.dataset.solarKey){
      if(currentSolar!==previousSolar)currentSolar.replaceWith(previousSolar);
      if(solarFocused)previousSolar.focus({preventScroll:true});
    }
    // Updating gold and wave data recreates the HUD. Keep the backdrop steady.
    if(previousPanel?.classList.contains("forgeWindow")||matchProfile.open||vault.open)
      ui.querySelector(".moonShade").style.animation="none";
    const picker=ui.querySelector("#forgePlot");
    if(picker)picker.onchange=()=>{id=+picker.value;draw()};
    const panel=ui.querySelector(".commands");
    if(panel!==previousPanel)restoreTowerPortraitNodes(panel,portraitNodes);
    if(panel&&getLanguage()!=="ru")localizeStatic(panel);
    if(panel && !previousPanel && !matchMedia("(prefers-reduced-motion:reduce)").matches)
      panel.animate([{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{duration:200,easing:"ease-out"});
    if (rank) {const currentRank=ui.querySelector(".matchRank");if(currentRank&&currentRank!==rank)currentRank.replaceWith(rank);}
    if (s.finale >= 5) ascend(ui, account, room.matchId);
    signal();
    ui.querySelectorAll("#towerCard details").forEach(
      (d, j) => (d.open = !!wasOpen[j]),
    );
    if (ui.querySelector(".commands"))
      ui.querySelector(".commands").scrollTop = scroll;
    if (s.phase === "lost" || s.phase === "won")
      ui.querySelectorAll(
        ".operations,.radar,.orders,.boss,.effectBar,.landStats",
      ).forEach((el) => (el.hidden = true));
    let map = ui.querySelector("#map");
    if (map) radar(s, performance.now() / 1000);
    if (map)
      map.onpointerdown = (e) => {
        const m = map.querySelector("svg")?.getScreenCTM();
        if (m) {
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            m.inverse(),
          );
          navigate([p.x, p.y]);
        }
      };
  }
  matchRank(ui, account);
  updateCompact(ui,account);
  if(matchProfile.open)liveProfile.update();
  const gold = ui.querySelector(".balanceGold");
  if (gold && gold.textContent!==s.gold[i].toLocaleString("ru"))gold.textContent=s.gold[i].toLocaleString("ru");
  updateDial(ui, s);
  buffs(s);
  updateAbyssUI(s, room, i, connected);
  merchantUI.update(s, room, i, connected, ui);
  if(!loadingMatch())hardcoreUI.update(s,room,i,connected);
  updateTraining(s,ui);
  if (["lost", "won"].includes(s.phase)) return;
  scout(s);
  if (unit) refreshUnit(s, unit);
  const clock = ui.querySelector("#clock");
  if(s.mode==="curse"){const b=ui.querySelector("[data-a=wave]");if(b){const pending=s.curse?.spells?.draft?.players?.some(p=>p.chosen===null)||s.curse?.checkpoint||s.curseEconomy?.deal?.status==="pending";b.disabled=!!pending||b.dataset.rush==="1"&&s.countdown<=s.sky?.warning;}}
  if (clock&&!s.training)
    clock.textContent = ["offer", "vote"].includes(s.abyss?.status)
      ? tr("Врата бездны · выбор отряда")
      : s.mode==="curse"&&s.curse?.spells?.draft?.players?.some(p=>p.chosen===null) ? tr("Дар Бездны · выбор отряда") : tr("Волна через")+" " + Math.ceil(s.countdown - 1e-6) + " "+tr("с");
  if (boss)
    ui.querySelector(".boss div").style.width =
      (100 * boss.hp) / boss.max + "%";
  let count = ui.querySelector("#leftCount");
  if (count && s.abyss?.status === "active")
    count.textContent = tr("Врата бездны · вне основной волны");
  else if (count && s.w === 40 && s.phase === "fight")
    count.textContent =
      ""+tr("На линии")+" · " +
      (s.left + s.units.filter((u) => u.i === i).length) +
      "　"+tr("Всего")+" · " +
      (s.left * s.n + s.units.length);
  else if (count)
    count.textContent =
      isSquad(s.map)
        ? ""+tr("Ваш путь")+" · " +
          (s.left + s.units.filter((u) => u.i === i).length) +
          "　"+tr("У ворот")+" · " +
          s.units.filter((u) => onCauseway(s, u)).length
        : ""+tr("На подходе")+" · " + (s.left + s.units.filter((u) => u.i === i).length);
}
import { changeQuality } from "./scene.mjs";
ui.oninput = (e) => {
  if (e.target.id === "crits") localStorage.valeCrit = e.target.value;
  if (e.target.id === "graphics") changeQuality(+e.target.value);
  if (e.target.id === "panSpeed") localStorage.valePan = e.target.value;
  if (e.target.id === "menuFX") localStorage.valeBackdrop = e.target.value;
  if (e.target.dataset.mix) {
    const channel = e.target.dataset.mix;
    setVolume(+e.target.value, channel);
    const readout = e.target.parentElement.querySelector("output");
    if (readout) readout.textContent = volume(channel) + "%";
  }
};
// One source of visual menu selection: pointer or keyboard. Do not write
// the attribute on every motion frame, and never move/scale a hitbox.
const menuInput = mode => {
  if(document.documentElement.dataset.menuInput!==mode)
    document.documentElement.dataset.menuInput=mode;
};
menuInput("pointer");
document.addEventListener("pointermove",()=>menuInput("pointer"),{capture:true,passive:true});
document.addEventListener("pointerdown",()=>menuInput("pointer"),{capture:true,passive:true});
document.addEventListener("pointerout",e=>{
  if(!e.relatedTarget&&document.documentElement.dataset.menuInput==="pointer")menuInput("inactive");
},{capture:true,passive:true});
document.addEventListener("keydown",e=>{
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&["Tab","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Enter"," ","Escape","Home","End"].includes(e.key))
    menuInput("keyboard");
},{capture:true});
window.addEventListener("blur",()=>menuInput("inactive"));
function menuHover(e) {
  const b = e.target.closest(".haven button,.title .lobby button");
  if (e.type === "focusin" && (document.documentElement.dataset.menuInput!=="keyboard" || !b?.matches(":focus"))) return;
  if (b && !b.disabled && !b.contains(e.relatedTarget)) cue("hover");
}
ui.addEventListener("pointerover", menuHover);
ui.addEventListener("focusin", menuHover);
let profileActionPending=false;
async function treeAction(el){
 if(s||page!=="profile"||profileActionPending)return;
 const result=profileAction(el,account);
 if(!result)return;
 if(result.op){
  // A pending profile write is serialized without disabling the focused
  // talent button (native disabled toggles focus and tooltip compositing).
  profileActionPending=true;
  try {
   const before=treeSpent(account.talentTree?.ranks??{});
   account=await window.vale.profile(result.op,result.arg);
   if(treeSpent(account.talentTree?.ranks??{})>before)cue("talent");
  }catch(error){console.warn("Profile action failed",error);note("Не удалось сохранить профиль.");}
  finally{profileActionPending=false;}
 }
 // Preserve the selected achievements list and the live talent tree.
 if(!s&&page==="profile"){
  if(!result.op&&el.dataset.treeAction==="achSelect"&&profileSelection(ui,account))return;
  draw();
 }
}
function refreshDialogLocale(){
 for(const id of ["joinPanel","exitPanel","bank","network","core"])
  localizeStatic(document.getElementById(id));
 matchProfile.setAttribute("aria-label",tr("Профиль"));
}
refreshDialogLocale();
ui.addEventListener("change",e=>{
 if(e.target.id==="voidwardLanguage"){
   if(!s && !room && setLanguage(e.target.value)){
     last="";
     refreshDialogLocale();
     draw();
     ui.querySelector("#voidwardLanguage")?.focus({preventScroll:true});
   }
   return;
 }
 if(e.target.matches("[data-tree-action]")&&page==="profile"&&!s)void treeAction(e.target);
});
ui.onclick = async (e) => {
  if(s&&e.target.hasAttribute("data-dismiss"))return changePanel("");
  if (e.target.closest(".matchRank")) return ui.querySelector(".profileLive")?.click();
  if (e.target.closest(".ping")) return showNetwork(worker);
  let el = e.target.closest("button");
  if (!el) return;
  let a = el.dataset.a,
    j = +el.dataset.j;
  if(s && (el.closest(".moonHUD")||a==="fieldSettings")){
    const same=(a==="construct"&&ui.querySelector(".forgeWindow"))||(a==="bag"&&vault.open&&vault.dataset.tab==="bag");
    changePanel(same?"":a);
    if(same)return;
    if(a==="fieldSettings"){
      fieldSettings.innerHTML=controls(s,s.mode==="curse"?hardcoreUI.settingsHTML():"");
      localizeStatic(fieldSettings);
      return fieldSettings.showModal();
    }
    if(a==="construct"){
      if(s.sync||s.paused)return note("Строительство доступно после возобновления боя");
      if(hardcoreBuildBlocked(s))return note("Проклятие: строительство запрещено на этой волне.");
      const free=sites(s,me.i);
      if(!free.length)return note("Все участки заняты");
      selectedUnit=null;
      id=free.find(n=>isOpen(s,n))??free[0];
      return draw();
    }
  }
  if(a==="previewTower"){
    if(selection===j)return;
    selection=j;
    ui.querySelectorAll(".choices button").forEach((b,k)=>b.setAttribute("aria-pressed",k===j));
    updateInspection(ui.querySelector(".inspection"),inspect(s,me.i,j,priceOf(j)),getLanguage()!=="ru"?localizeStatic:null);
    return;
  }
  if (a === "book") {
    if (atlasUI.open({difficulty:s?.difficulty ?? room?.difficulty,players:s?.n ?? 1,inMatch:!!s,state:s,trigger:el})) cue("bell");
    return;
  }
  if (a === "matchProfile" || a === "matchTalents") return showMatchProfile(a==="matchTalents"?1:0);
  if (a === "merchant") return merchantUI.open(el);
  if(a==="steamInvite"&&!s){const r=await window.vale.steam?.("invite",{});if(!r?.ok)note(r?.message??"Steam недоступен.");return;}
  if(a==="lobbyProfile"&&!s)return menuPage("profile");
  if(a==="treeAction"&&!s)return treeAction(el);
  if(a==="return"&&page==="profile"&&!s)return menuBack();
  // Profile buttons are already covered by the capture-phase panel sound handler.
  if (!s && !el.closest(".nt-profile")) cue("choose");
  if (!room && !s) {
    if (["options", "coop", "profile", "leave"].includes(a)) {
      return menuPage(a);
    }
    if (a === "return") return menuBack();
    if (a === "saveName") {
      const input = ui.querySelector("#heroName"),
        name = clean(input.value).trim();
      if (!name || name !== input.value.trim()) {
        note("Введите имя из букв, цифр, пробелов, дефисов или подчёркиваний.");
        input.focus();
        return;
      }
      account = await window.vale.profile("name", name);
      nick = localStorage.valeName = account.name;
      note("Имя сохранено");
      return draw();
    }
    if (a === "size") {
      partySize = j;
      return menuPage("coop", '[data-j="' + j + '"]');
    }
    if (a === "training") {
      el.disabled=true;n=1;return send("create",{n,training:true});
    }
    if (a === "solo") {
      el.disabled = true;
      n = 1;
      return send("create", { n });
    }
    if (a === "create") {
      n = partySize;
      return send("create", { n });
    }
  }
  if (
    s &&
    (s.sync || s.paused) &&
    ![
      "team",
      "bag",
      "scout",
      "casino",
      "close",
      "lobby",
      "exit",
      "pause",
      "sound",
      "home",
      "all",
    ].includes(a)
  )
    return;
  if (["bag", "casino", "team"].includes(a))
    return openGear(a, room, me.i, send, id, +el.dataset.uid);
  if (a === "ascend") return send(a,{id,uid:Number(el.dataset.uid)});
  if (a === "land" || a === "token")
    return confirmLand(s, me.i, id, a === "land" ? "gold" : "token", send);
  if(a==="build" && hardcoreBuildBlocked(s))return note("Проклятие: строительство запрещено на этой волне.");
  if (a === "build" && j === 7) { cue("choose");return chooseAura(s, me.i, id, send); }
  if (a === "full") return window.vale.window("fullscreen");
  if (a === "quit") return window.vale.window("quit");
  if(a==="atlasMap"&&!s&&room){
    if(me.i||el.disabled)return;
    const field=ui.querySelector("#field"),next=el.dataset.map;
    if(field&&!field.disabled&&field.value!==next&&[...field.options].some(o=>o.value===next&&!o.disabled)){field.value=next;field.dispatchEvent(new Event("change",{bubbles:true}));}
    return;
  }
  if (a === "gate") return send("gate", { gate: j });
  if (a === "scout") {scout(s,true);if(s.training?.stage==="scout")send("trainingNext");return;}
  if (a === "give" && s.paused) return;
  if (a === "give")
    return openBank(
      () => room,
      me.i,
      send,
      () => connected,
    );
  if (a === "sound") {
    toggleSound();
    el.innerHTML =
      page === "options" && !room
        ? soundLabel()
        : icon(soundOn() ? "sound" : "mute");
    el.setAttribute("aria-pressed", soundOn());
    return;
  }
  if (a === "wave" || a === "home" || a === "all") {
    id = -1;
    selectedUnit = null;
    draw();
  }
  if ((a === "toProfile" || a === "toMenu") && s?.finale >= 5) {
    if (a === "toProfile") postMatch = "profile";
    return worker.postMessage({ type: "leave" });
  }
  if (a == "exit") {
    const exit = () => worker.postMessage({ type: "leave" });
    if (s || room?.lan) confirmExit(!me.i && room?.lan, exit);
    else exit();
  } else if (a === "join")
    enterRoom(
      (ip, port, code) => send("join", { ip, port, code }),
      () => worker.postMessage({ type: "cancel" }),
    );
  else if (a == "home" || a == "all")
    center(a == "home" ? s.gates[me.i] : null);
  else if (a == "close") {
    id = -1;
    selectedUnit = null;
    draw();
  } else send(a, { id, k: j, branch: j, n });
};
onkeydown = (e) => {
  if(hardcoreUI.onKey(e)) return;
  if (atlasUI.isOpen() && !document.querySelector("dialog[open]")) {
    if (e.key === "Escape") { e.preventDefault(); atlasUI.close(); }
    return;
  }
  if (
    !s &&
    room &&
    e.key === "Escape" &&
    !document.querySelector("dialog[open]")
  )
    return ui.querySelector('[data-a="exit"]')?.click();
  if (!s && !room && !document.querySelector("dialog[open]")) {
    if (e.key === "Escape" && page) {
      e.preventDefault();
      return menuBack();
    }
    if (e.target.id === "heroName" && e.key === "Enter") {
      e.preventDefault();
      ui.querySelector('[data-a="saveName"]').click();
      return;
    }
    if (!page && e.key === "Enter" && e.target === document.body && !e.altKey) {
      e.preventDefault();
      return ui.querySelector(".gateway.solo")?.click();
    }
    if (!page && ["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      const all = [...ui.querySelectorAll(".gateway")],
        k = all.indexOf(document.activeElement);
      all[
        (k < 0
          ? e.key === "ArrowDown"
            ? 0
            : all.length - 1
          : k + all.length + (e.key === "ArrowDown" ? 1 : -1)) % all.length
      ].focus();
      return;
    }
  }
  if(e.target.matches(".matchRank") && ["Enter","Space"].includes(e.code)){ e.preventDefault();return e.target.click(); }
  if (e.key !== "Escape" && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) return;
  const popup = document.querySelector("dialog[open]");
  if(s && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !["won","lost"].includes(s.phase) && (!popup||popup===vault||popup===matchProfile)){
    const action={KeyP:"matchProfile",KeyT:"matchTalents",KeyB:"bag",KeyI:"bag",KeyC:"construct"}[e.code];
    if(action){e.preventDefault();return ui.querySelector('.dock [data-a="'+action+'"]')?.click()}
    if(e.code==="Pause"&&!s.sync){e.preventDefault();return send("pause")}
  }
  if (popup && e.key === "Escape" && (popup===vault||popup===matchProfile)) {
    popup.close();
    return;
  }
  if (popup && popup.id !== "vault") return;
  if (popup && e.code !== "Enter") return;
  if (
    s &&
    s.n > 1 &&
    e.code === "Enter" &&
    !e.altKey &&
    !e.target.closest(".ping") &&
    !e.repeat
  ) {
    e.preventDefault();
    compose();
    return;
  }
  if (e.target.closest(".ping") && ["Enter", "Space"].includes(e.code)) {
    e.preventDefault();
    showNetwork(worker);
    return;
  }
  if (!e.repeat && e.code === "KeyG" && s)
    ui.querySelector('[data-a="give"]')?.click();

  if (e.target.matches("input,select") || e.repeat) return;

  if (s && (s.sync || ["lost", "won"].includes(s.phase))) return;
  if (s && ["KeyI", "KeyR"].includes(e.code))
    { cue("choose");return openGear(e.code === "KeyI" ? "bag" : "casino", room, me.i, send, id); }
  if (s && e.code === "KeyV") {scout(s,true);if(s.training?.stage==="scout")send("trainingNext");return;}
  if (e.code === "KeyM") {
    const b = ui.querySelector('[data-a="sound"]');
    if (b) b.click();
    else toggleSound();
  }
  if(s && id>=0 && !s.built[id] && e.code.startsWith("Key")){
    const button=ui.querySelectorAll(".build")[keys.indexOf(e.code.slice(3))];
    if(button){button.click();ui.querySelector(".forgeBuy")?.click()}
  }
  if (e.code === "Space" && s && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    center(s.gates[me.i]);
  }
  if (!s && !room && e.key === "Escape") return;
  if (e.key == "Escape") {
    id = -1;
    selectedUnit = null;
    draw();
  }
};
setup(
  () => ({ s, id, book: atlasUI.preview(), atlasOpen:atlasUI.isOpen(), selectedUnit, localPlayer: me?.i ?? 0 }),
  (j) => {
    if (atlasUI.isOpen() || !s || s.sync || ["lost", "won"].includes(s.phase)) return;
    if (j === "merchant") return merchantUI.open(ui.querySelector(".merchant-trigger"));
    if (j === -1000000) return openGear("casino", room, me.i, send, id);
    selectedUnit = j < -1 ? -j - 1 : null;
    if (j < -1) j = -1;
    if (j >= 0 && owner(s, j) !== me.i && !s.built[j]) {
      note("Это территория другого сектора");
      j = -1;
    }
    id = j;
    draw();
  },
);
waveUI(() => s);
draw();
connect();
