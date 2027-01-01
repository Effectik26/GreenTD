import {merchantSite} from "./merchant-site.mjs";
import { cue } from "./sound.mjs";
import { items, colors, rarities } from "./items.mjs";
import { icon as itemIcon } from "./sigils.mjs";
import { merchantConfig } from "./merchant-config.mjs";
import { merchantTalentPrice } from "./talent-resilience.mjs";

const nf = new Intl.NumberFormat("ru-RU");
const qty = n => nf.format(Number(n) || 0);
const safe = value => String(value ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const art = (path, cls = "") => `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><path d="${path}"/></svg>`;
const emblem = art("M4 34H36 M7 31V20M33 31V20 M4 16 10 8h20l6 8v4h-7l-2-4-3 4h-8l-3-4-2 4H4Z M20 8V4l8 1-8 3 M15 31v-7h10v7 M4 34l4-3m28 3-4-3", "merchant-symbol");
const gold = art("M20 3 36 13v14L20 37 4 27V13Z M20 11 28 20 20 29 12 20Z", "merchant-coin");
const servicePaths = {
  power: "M8 33 31 6 35 5 33 10 12 36 M7 23l11 11m-5-5L6 36",
  speed: "M24 3 7 24h11l-2 14 17-21H22z",
  reveal: "M3 20Q20 1 37 20Q20 39 3 20Z M20 11a9 9 0 1 0 .1 0",
  slow: "M12 5h16M12 35h16 M14 6c0 12 13 15 13 22v7 M26 6c0 12-13 15-13 22v7 M16 29h8",
  xp: "M4 10 19 5v30L4 29Z M36 10 21 5v30l15-6Z M8 15l7-2m-7 8 7-2m10-6 7 2m-7 4 7 2",
  heal: "M20 34 5 20C-3 9 12 2 20 13c8-11 23-4 15 7Z M20 16v11m-5-5h10",
};
const scopes = {
  power: "Ваши башни",
  speed: "Ваши башни",
  reveal: "Весь отряд",
  slow: "Враги на вашей линии",
  xp: "Ваш профиль",
  heal: "Общая цитадель",
};
const serviceOf = id => merchantConfig.services.find(s => s.id === id);
const clock = remaining => {
  const sec = Math.max(0, Math.ceil(remaining - 1e-6));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};
export function merchantVisit(s) {
  const m = s?.merchant;
  return merchantConfig.enabled && m && Array.isArray(m.offers) && m.offers.length &&
    !s.sync && !["lost", "won"].includes(s.phase) &&
    Number.isFinite(m.until) && m.until > s.elapsed + 1e-6 ? m : null;
}
export function merchantButton(s) {
  const m = merchantVisit(s);
  if (!m) return "";
  return `<button class="merchant-trigger" data-a="merchant" aria-haspopup="dialog" title="Открыть лавку странствующего торговца">${emblem}<span>Торговец</span><time>${clock(m.until - s.elapsed)}</time></button>`;
}
function card(offer, slot) {
  const gear = offer.type === "gear";
  const thing = gear ? items[offer.k] : serviceOf(offer.id);
  if (!thing) return "";
  const tint = gear ? colors[thing.rank] : "#8ad9c1";
  const kind = gear ? rarities[thing.rank] + (thing.unique ? " · уникальный" : "") : "Услуга · " + (scopes[thing.id] ?? "В матче");
  const duration = gear ? "В сумку" : Number.isFinite(thing.duration) && thing.duration > 0 ? `${qty(thing.duration)} с` : "Сразу";
  const info = gear ? thing.desc : thing.description;
  const picture = gear ? itemIcon(thing) : art(servicePaths[thing.id] ?? servicePaths.power, "merchant-service-icon");
  return `<article class="merchant-card" data-slot="${slot}" style="--offer-color:${tint}"><div class="merchant-card-head"><i aria-hidden="true">${picture}</i><div><small>${safe(kind)}</small><h3>${safe(thing.name)}</h3></div></div><p>${safe(info)}</p><div class="merchant-card-foot"><span>${safe(duration)}</span><button type="button" data-buy="${slot}" aria-label="Купить: ${safe(thing.name)}, ${qty(offer.price)} золота"><span data-buy-label>${gold} ${qty(offer.price)}</span></button></div></article>`;
}
export function createMerchantUI(send) {
  const dialog = document.createElement("dialog");
  dialog.id = "merchant-dialog";
  dialog.setAttribute("aria-labelledby", "merchant-title");
  const announcement = document.createElement("div");
  announcement.id = "merchant-arrival";
  announcement.hidden = true;
  announcement.setAttribute("role", "status");
  announcement.innerHTML = `<i>${emblem}</i><span><small>Сообщение · торговец</small><strong>Торговец прибыл</strong></span><button aria-haspopup="dialog" type="button">Открыть лавку</button>`;
  document.body.append(announcement, dialog);
  let visit, key = "", frame, seat, rebound, announcedUntil = 0, confirmed = new Set(), pending = new Map(), timeout;
  const finish = () => {
    clearTimeout(timeout);
    announcement.hidden = true;
    if (dialog.open) dialog.close();
    key = "";
    confirmed.clear();
    pending.clear();
  };
  const show = () => {
    if (!visit || dialog.open || document.querySelector("dialog[open]")) return false;
    dialog.showModal();cue("shop",merchantSite(frame.s.map));
    dialog.querySelector("h2").focus({preventScroll:true});
    announcement.hidden = true;
    return true;
  };
  announcement.querySelector("button").addEventListener("click", show);
  dialog.addEventListener("click", e => {
    if (e.target.closest("[data-merchant-close]")) { dialog.close(); return; }
    const b = e.target.closest("button[data-buy]");
    if (!b || b.disabled || !visit || !frame?.connected || frame.s.paused) return;
    const slot = Number(b.dataset.buy);
    pending.set(slot, performance.now() + 2500);
    dialog.querySelector(".merchant-feedback").textContent = "Ждём подтверждение покупки…";
    send("merchantBuy", { wave: visit.wave, slot });
    refresh();
  });
  dialog.addEventListener("close", () => {
    if (rebound?.isConnected) rebound.focus({preventScroll:true});
    rebound = null;
  });
  const paint = () => {
    const list = visit.offers.map((offer,slot)=>card({...offer,price:merchantTalentPrice(frame.s,seat,offer,offer.type==="gear"?items[offer.k]?.sale:0)},slot)).join("");
    const rise = Math.max(0, Math.round((visit.pricePercent ?? 100) - 100));
    const stage = rise ? ` · цены +${qty(rise)}%` : "";
    dialog.innerHTML = `<button type="button" class="merchant-x" data-merchant-close aria-label="Закрыть лавку">×</button><header class="merchant-cover"><i>${emblem}</i><div><small>Путевая лавка · после волны ${qty(visit.wave)}${stage}</small><h2 id="merchant-title" tabindex="-1">Странствующий торговец</h2><p>Ассортимент на этот визит. Каждое предложение доступно вам один раз.</p></div></header><div class="merchant-meter"><b>${gold}<span data-balance></span></b><span data-time></span></div><div class="merchant-grid">${list}</div><footer><span class="merchant-feedback" role="status"></span><button type="button" data-merchant-close>Вернуться к бою</button></footer>`;
  };
  const refresh = () => {
    const s = frame.s;
    const seconds = visit.until - s.elapsed;
    const balance = s.gold?.[seat] ?? 0;
    const bought = new Set(visit.bought?.[seat] ?? []);
    const timer = clock(seconds);
    const trigger = frame.parent?.querySelector(".merchant-trigger time");
    if (trigger && trigger.textContent !== timer) trigger.textContent = timer;
    dialog.querySelector("[data-balance]").textContent = qty(balance) + " золота";
    dialog.querySelector("[data-time]").textContent = (s.paused ? "Пауза · " : "Уходит через ") + timer;
    for (const [slot, end] of pending) if (end < performance.now()) {
      pending.delete(slot);
      if (!bought.has(slot)) dialog.querySelector(".merchant-feedback").textContent = "Покупка не подтверждена.";
    }
    for (const c of dialog.querySelectorAll("[data-slot]")) {
      const slot = +c.dataset.slot, raw = visit.offers[slot];
      const offer={...raw,price:merchantTalentPrice(s,seat,raw,raw.type==="gear"?items[raw.k]?.sale:0)};
      const b = c.querySelector("button"), label = b.querySelector("[data-buy-label]");
      const wasBought = bought.has(slot);
      const waiting = pending.has(slot) && !wasBought;
      const insufficient = balance < offer.price;
      const full = offer.type === "service" && offer.id === "heal" && Number.isFinite(s.hp) && s.hp >= s.maxHp;
      b.disabled = !frame.connected || s.paused || wasBought || waiting || insufficient || full;
      c.toggleAttribute("data-bought", wasBought);
      b.title = wasBought ? "Уже куплено" : waiting ? "Ждём ответа" : insufficient ? "Недостаточно золота" : s.paused ? "Матч на паузе" : full ? "Трон уже цел" : "";
      const newLabel = wasBought ? "✓ Куплено" : waiting ? "…" : `${gold} ${qty(offer.price)}`;
      if (label.dataset.label !== newLabel) { label.dataset.label = newLabel; label.innerHTML = newLabel; }
      if (wasBought && pending.has(slot) && !confirmed.has(slot)) {
        pending.delete(slot);
        confirmed.add(slot);
        const thing = offer.type === "gear" ? items[offer.k] : serviceOf(offer.id);
        dialog.querySelector(".merchant-feedback").textContent = `Куплено: ${thing?.name ?? "предложение"} · −${qty(offer.price)} зол.`;
      }
    }
    if (!dialog.open && s.elapsed > announcedUntil) announcement.hidden = true;
  };
  return {
    open(button) {
      rebound = button;
      return show();
    },
    update(s, room, i, connected, parent) {
      visit = i != null ? merchantVisit(s) : null;
      if (!visit) { finish(); return; }
      frame = { s, connected, parent };
      seat = i;
      const found = JSON.stringify([room?.matchId, room?.round, visit.wave, visit.until, i]);
      if (found !== key) {
        key = found;
        confirmed.clear(); pending.clear();
        paint();
        const firstElapsed = visit.until - merchantConfig.visitSeconds;
        const announce = s.elapsed <= firstElapsed + 7;
        announcement.hidden = !announce || dialog.open;
        announcedUntil = firstElapsed + 7;
        clearTimeout(timeout);
        if (announce) timeout = setTimeout(() => { announcement.hidden = true; }, 7500);
      }
      refresh();
    },
  };
}
