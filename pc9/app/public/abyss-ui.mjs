import { abyssRoster } from "./abyss-roster.mjs";
import { abyssConfig } from "./abyss-config.mjs";

const formatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const integer = n => formatter.format(Number(n) || 0);
const multiplier = n => "×" + integer(n);
const specialty = level => ({elite: "Последний на линии: " + abyssRoster.brute.name, boss: "Последний на линии: " + abyssRoster.lord.name}[level.special] ?? abyssRoster.possessed.name);
const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const levelFor = id => abyssConfig.levels.find(l => Number(l.id) === Number(id));
const rune = '<svg aria-hidden="true" viewBox="0 0 72 72"><circle cx="36" cy="36" r="29"/><circle cx="36" cy="36" r="24" stroke-dasharray="1 5"/><path d="M36 4 51 30 36 61 21 30Z M36 12V54 M15 22 57 22 M11 41 61 41 M5 36H13 M59 36H67 M36 64V69"/><path class="abyss-rune-center" d="M36 25 43 36 36 47 29 36Z"/></svg>';
const difficulty = ["I", "II", "III"];
const stat = (name, value, scale = false) => `<div><dt>${name}</dt><dd>${scale ? multiplier(value) : integer(value)}</dd></div>`;

function challenge(level, selected) {
  const id = Number(level.id);
  return `<button type="button" class="abyss-tier" data-abyss-tier="${id}" aria-pressed="${selected === id}" aria-describedby="abyss-tier-info-${id}"><span class="abyss-tier-seal" aria-hidden="true">${difficulty[id - 1] || id}</span><strong>${escape(level.title)}</strong><dl>${stat("Врагов на линии", level.count)}${stat("Здоровье", level.health, true)}${stat("Скорость", level.speed, true)}</dl><span id="abyss-tier-info-${id}" class="abyss-tier-detail">${specialty(level)}</span><span class="abyss-rewards" title="Золото за убийства сохраняется при прорыве. Кристаллы фарта и опыт выдаются только за победу.">${multiplier(level.gold)} золото за врага · ${integer(level.crystals)} кр. · ${integer(level.xp)} опыта</span></button>`;
}
function rewardValue(entry, i) {
  return Array.isArray(entry) ? entry[i] : entry;
}

export function createAbyssUI(send) {
  const dialog = document.createElement("dialog");
  dialog.id = "abyss-dialog";
  dialog.setAttribute("aria-labelledby", "abyss-title");
  const hud = document.createElement("aside");
  hud.id = "abyss-hud";
  hud.hidden = true;
  hud.setAttribute("aria-label", "Врата бездны");
  let state, seat, room, context, cachedResult, waveKey = "", signature = "", status = "", selected = 1,
    hidden = false, pending = false, noticeDeadline = 0, startAnnouncement = false, chipsMarkup = "";

  function close() {
    if (dialog.open) dialog.close();
  }
  function show() {
    if (!state || dialog.open || document.querySelector("dialog[open]")) return;
    dialog.showModal();
    dialog.querySelector("h2").focus({ preventScroll: true });
  }
  const header = (eyebrow, subtitle) =>
    `<button type="button" class="abyss-dismiss" data-abyss-do="hide" aria-label="Свернуть окно">×</button><div class="abyss-emblem">${rune}</div><small>${eyebrow}</small><h2 id="abyss-title" tabindex="-1">Врата бездны</h2><p class="abyss-subtitle">${subtitle}</p>`;
  const participant = id => `P${id + 1}${room?.players?.[id]?.name ? " · " + escape(room.players[id].name) : ""}`;
  const eligible = () => state.eligible ?? Array.from({length: room?.n ?? 1}, (_, i) => i);
  const tierName = l => l ? `${difficulty[l.id - 1]}. ${l.title}` : "";
  function voteLabel(id, brief = false) {
    const value = state.votes?.[id];
    const tier = levelFor(state.level), n = difficulty[tier?.id - 1];
    if (value === true) return brief ? "За" : id === state.proposer ? `Предложил ${n} · за` : `За ${n}`;
    if (value === false) return brief ? "Против" : `Против ${n}`;
    if (room?.players?.[id]?.online === false) return "Не в сети";
    return state.status === "vote" ? "Ждём ответа" : "Не голосовал";
  }
  function roster() {
    if (!optional() || !state.level) return "";
    return `<section class="abyss-vote-log" aria-label="Голоса игроков"><div class="abyss-vote-heading"><span>Голоса игроков</span><b data-abyss-tally></b></div><ul class="abyss-roster">${eligible().map(id => `<li><span>${participant(id)}${id === seat ? " (вы)" : ""}</span><b data-vote-seat="${id}"></b></li>`).join("")}</ul></section>`;
  }
  const myVote = () => state.votes?.[seat];
  const voting = () => eligible().includes(seat) && myVote() == null;
  const optional = () => eligible().length > 1;
  const reason = result =>
    ({ refused: "Предложение отклонено.", rejected: "Предложение отклонено.", veto: "Предложение отклонено.", declined: "Предложение отклонено.", timeout: "Время истекло.", skip: "От испытания отказались.", skipped: "От испытания отказались.", offline: "Один из игроков отключился.", disconnect: "Один из игроков отключился." }[result.reason] ?? "Испытание не началось.");
  function template() {
    const l = levelFor(state.level);
    if (state.status === "offer") return header((optional() ? "Побочное испытание" : "Одиночное испытание") + " · волна " + state.wave, optional()
      ? "Предложите уровень. Врата откроются, если все участники согласятся."
      : "Выберите сложность и начните сразу, без голосования. Награда за победу: кристаллы фарта и опыт профиля.") +
      `<div class="abyss-tiers" role="group" aria-label="Сложность испытания">${abyssConfig.levels.map(l => challenge(l, selected)).join("")}</div><div class="abyss-footer"><span class="abyss-deadline" data-abyss-clock></span>${seat === 0 ? '<button type="button" data-abyss-do="skip">Пропустить</button>' : '<button type="button" data-abyss-do="hide">Свернуть</button>'}<button type="button" data-abyss-do="propose" class="main">${optional() ? "Предложить" : "Начать испытание"}</button></div>`;
    if (state.status === "vote") return header("Голосование отряда · волна " + state.wave,
      `${participant(state.proposer)} предлагает: <b>${escape(tierName(l))}</b>. Голосуем за или против этого варианта.`) +
      (l ? `<dl class="abyss-vote-stats">${stat("Врагов на линии", l.count)}${stat("Здоровье", l.health, true)}${stat("Скорость", l.speed, true)}</dl><p>${specialty(l)}<br><b>${multiplier(l.gold)} золото за врага · ${integer(l.crystals)} кр. · ${integer(l.xp)} опыта</b></p>` : "") +
      roster() + `<div class="abyss-footer"><span class="abyss-deadline" data-abyss-clock></span><button type="button" data-abyss-do="no">Против ${difficulty[l?.id - 1] ?? ""}</button><button type="button" data-abyss-do="yes" class="main">За ${difficulty[l?.id - 1] ?? ""}</button></div>`;
    if (state.status === "active")
      return header("Голосование завершено · волна " + state.wave, `Отряд выбрал <b>${escape(tierName(l))}</b>. Бой продолжается, пока открыто это окно.`) +
        roster() + '<div class="abyss-footer"><button type="button" data-abyss-do="hide" class="main">К бою</button></div>';
    const result = state.result ?? {};
    const held = result.success === true, aborted = result.success == null || result.cancelled || !state.level || ["skipped", "declined", "timeout", "offline"].includes(result.reason);
    const title = held ? "Испытание пройдено" : aborted ? "Врата не открылись" : "Испытание не пройдено";
    return header(title, held ? `Враги повержены. Награда за испытание «${escape(l?.title ?? "")}»:` :
      aborted ? (l ? `${escape(tierName(l))} · ` : "") + reason(result) + " Матч продолжается." : `Прорвавшиеся враги: ${integer(result.leaked)}. ${context.fatal ? "Цитадель пала." : "Матч продолжается."}`) +
      (!aborted ? `<dl class="abyss-result-stats">${stat("Золото", rewardValue(result.gold, seat))}${stat("Кристаллы фарта", rewardValue(result.crystals, seat))}${stat("Опыт профиля", rewardValue(result.xp, seat))}</dl>` : "") +
      roster() + `<div class="abyss-footer"><button type="button" data-abyss-do="hide" class="main">${context.fatal ? "Закрыть" : "К бою"}</button></div>`;
  }
  function refresh() {
    const timed = ["offer", "vote"].includes(state.status);
    const seconds = Number.isFinite(state.deadline) ? Math.max(0, Math.ceil(state.deadline - context.elapsed - 1e-5)) : null;
    const clock = dialog.querySelector("[data-abyss-clock]");
    if (clock) clock.textContent = context.paused ? "Матч на паузе" : seconds == null ? "" : `Осталось ${seconds} с`;
    for (const b of dialog.querySelectorAll("[data-abyss-tier]"))
      b.setAttribute("aria-pressed", Number(b.dataset.abyssTier) === selected);
    for (const b of dialog.querySelectorAll("[data-vote-seat]")) {
      const id = Number(b.dataset.voteSeat), vote = state.votes?.[id];
      const style = vote === true ? "yes" : vote === false ? "no" : "pending";
      const label = voteLabel(id);
      if (b.dataset.vote !== style) b.dataset.vote = style;
      if (b.textContent !== label) b.textContent = label;
    }
    const yes = eligible().filter(id => state.votes?.[id] === true).length;
    const tally = dialog.querySelector("[data-abyss-tally]");
    const summary = `За: ${yes} из ${eligible().length}`;
    if (tally && tally.textContent !== summary) tally.textContent = summary;
    for (const b of dialog.querySelectorAll("[data-abyss-do]:not([data-abyss-do=hide])"))
      b.disabled = pending || !context.connected || context.paused || seconds === 0 ||
        (state.status === "vote" && !voting()) || (state.status === "offer" && !eligible().includes(seat));
    const l = levelFor(state.level);
    const active = state.status === "active";
    const result = state.status === "result";
    hud.hidden = result && !context.fatal && context.elapsed > noticeDeadline && !dialog.open;
    const title = context.fatal ? "Врата бездны · цитадель пала" : active && startAnnouncement ? "Испытание началось" :
      active ? `Врата бездны · ${l?.title ?? ""}` : timed ? (state.status === "vote" ? "Врата бездны · голосование" : "Врата бездны · испытание") :
      state.result?.success ? "Врата бездны · испытание пройдено" : "Врата бездны · итог";
    const message = active ? `Осталось врагов: ${integer(state.remaining)}` : timed ?
      (context.paused ? "На паузе" : seconds == null ? "" : `${seconds} с`) : state.result?.success ?
      `+${integer(rewardValue(state.result.gold, seat))} зол. · +${integer(rewardValue(state.result.crystals, seat))} кр. · +${integer(rewardValue(state.result.xp, seat))} опыта` :
      state.result?.leaked ? `Прорвались: ${integer(state.result.leaked)}` : reason(state.result ?? {});
    const text = hud.querySelector("strong");
    if (text.textContent !== title) text.textContent = title;
    const sub = hud.querySelector(".abyss-hud-detail");
    const detail = state.status === "vote" ? `${tierName(l)} · ${summary} · ${message}` : message;
    if (sub.textContent !== detail) sub.textContent = detail;
    const chips = hud.querySelector(".abyss-vote-chips");
    chips.hidden = state.status !== "vote";
    if (!chips.hidden) {
      const items = eligible().map(id => {
        const label = voteLabel(id, true);
        return `<li data-state="${state.votes?.[id] === true ? "yes" : state.votes?.[id] === false ? "no" : "pending"}"><span>${participant(id)}</span><b>${label}</b></li>`;
      }).join("");
      if (chipsMarkup !== items) {
        chipsMarkup = items;
        chips.innerHTML = items;
      }
    }
    hud.dataset.abyssStatus = state.status;
    hud.toggleAttribute("data-fatal", context.fatal);
    const openButton = hud.querySelector("button");
    openButton.hidden = active && !optional();
    const openLabel = active || state.status === "vote" ? "Голоса" : state.status === "result" ? "Итог" : "Открыть";
    if (openButton.textContent !== openLabel) openButton.textContent = openLabel;
  }
  function fold() {
    hidden = true;
    close();
    hud.querySelector("button").focus({preventScroll: true});
  }
  hud.innerHTML = `<i aria-hidden="true">${rune}</i><div><strong aria-live="polite"></strong><span class="abyss-hud-detail"></span></div><button type="button" aria-haspopup="dialog">Открыть</button><ul class="abyss-vote-chips" aria-label="Голоса игроков" hidden></ul>`;
  hud.querySelector("button").addEventListener("click", () => { hidden = false; show(); });
  dialog.addEventListener("cancel", e => { e.preventDefault(); fold(); });
  dialog.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b || b.disabled || !state) return;
    if (b.dataset.abyssTier) {
      selected = Number(b.dataset.abyssTier);
      refresh(); return;
    }
    const action = b.dataset.abyssDo;
    if (action === "hide") { fold(); return; }
    if (!action || pending) return;
    pending = true;
    if (action === "propose") send("abyssPropose", { wave: state.wave, level: selected });
    else if (action === "skip") send("abyssSkip", { wave: state.wave });
    else send("abyssVote", { wave: state.wave, yes: action === "yes" });
    refresh();
  });
  document.body.append(hud, dialog);

  return (s, r, i, connected) => {
    const fatal = s?.phase === "lost" && s.abyss?.status === "result" && s.abyss.result?.reason === "leak";
    const live = abyssConfig.enabled && i != null && s && !s.sync && (fatal || !["lost", "won"].includes(s.phase));
    const elapsed = s?.elapsed ?? 0;
    const match = JSON.stringify([r?.matchId, r?.round]);
    if (!live || cachedResult?.match !== match || elapsed > noticeDeadline)
      cachedResult = null;
    if (live && s.abyss?.status === "result")
      cachedResult = { match, state: s.abyss };
    state = live ? (s.abyss ?? cachedResult?.state) : null;
    if (!state) {
      waveKey = status = signature = "";
      close();
      hud.hidden = true;
      return;
    }
    room = r;
    seat = i;
    context = { elapsed, paused: s.paused, connected, fatal };
    const event = JSON.stringify([match, state.wave]);
    if (event !== waveKey) {
      waveKey = event;
      selected = Number(abyssConfig.levels[0]?.id ?? 1);
      status = signature = "";
      hidden = pending = false;
    }
    if (status !== state.status) {
      const previous = status;
      status = state.status;
      pending = false;
      // Votes are a new decision; an active battle or a result never steals focus.
      if (status === "vote") hidden = false;
      if (status === "active") {
        close();
        startAnnouncement = true;
        noticeDeadline = context.elapsed + 4;
      } else if (status === "result") {
        if (previous !== "result") noticeDeadline = context.elapsed + 15;
        close();
      }
    }
    if (status === "active") startAnnouncement = context.elapsed < noticeDeadline;
    if (!connected) pending = false;
    if (status === "vote" && myVote() != null) pending = false;
    const key = JSON.stringify([status, state.level, state.proposer, eligible(), room?.n, seat,
      eligible().map(id => room?.players?.[id]?.name), status === "result" ? state.result : null, fatal]);
    if (key !== signature) {
      signature = key;
      dialog.innerHTML = template();
      if (dialog.open) dialog.querySelector("h2").focus({ preventScroll: true });
    }
    refresh();
    if (!hidden && !context.paused && ["offer", "vote"].includes(status)) show();
  };
}
