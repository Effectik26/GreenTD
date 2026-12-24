import { t } from "./i18n.mjs";
import { wireVersion } from "./protocol.mjs";
let state = { type: "open" },
  addresses = [],
  selected;
const ms = (x) => (x < 1 ? "<1 мс" : Math.round(x) + " мс");
export function meter() {
  return `<span class="ping" role="button" tabindex="0" aria-label="${t("Состояние сети")}"><svg viewBox="0 0 20 16" aria-hidden="true"><path d="M2 14v-2 M7 14V9 M12 14V6 M17 14V2"/></svg><span>${t("Пинг")}</span><b>…</b></span>`;
}
export function signal(msg = state) {
  state = msg;
  const element = document.querySelector(".ping");
  if (!element) return;
  const live = msg.type === "quality";
  let grade = !live
    ? "wait"
    : msg.rtt < 90
      ? "good"
      : msg.rtt < 180
        ? "fair"
        : "slow";
  let text = live
    ? ms(msg.rtt)
    : msg.type === "offline"
      ? t("Нет связи")
      : msg.type === "receiving"
        ? "—"
        : msg.type === "recovering"
          ? t("Сверка")
          : msg.type === "waiting"
            ? t("Тайм-аут")
            : "…";
  element.dataset.quality = grade;
  element.querySelector("b").textContent = text;
  element.title = live
    ? "До ведущего и обратно. Последний замер " +
      text +
      ". Медиана до 5 замеров " +
      ms(msg.median) +
      "."
    : t("Ждём ответа ведущего");
}
export function setAddresses(list) {
  addresses = list || [];
  if (!addresses.find((a) => a.url === selected)) selected = addresses[0]?.url;
}
export function invitation(code) {
  const box = document.querySelector("#invitation");
  if (!box || !addresses.length) return;
  const picker = document.createElement("select");
  picker.title = t("Выберите адрес общей сети");
  picker.setAttribute("aria-label", t("Адрес для гостей"));
  for (let a of addresses)
    picker.add(new Option(a.label + " · " + a.url, a.url));
  picker.value = selected;
  picker.onchange = () => (selected = picker.value);
  const copy = document.createElement("button");
  copy.textContent = t("Копировать");
  copy.title = t("Скопировать IP, порт и код комнаты");
  copy.onclick = async () => {
    const link = picker.value + "#" + code;
    const done = await window.vale.copy(link);
    copy.textContent = done ? t("Скопировано") : t("Повторить");
    setTimeout(() => (copy.textContent = t("Копировать")), 1750);
  };
  const protocol = document.createElement("small");
  protocol.textContent = "TCP · "+t("протокол")+" " + wireVersion;
  protocol.title = t("Для подключения нужна та же версия VOIDWARD TD");
  box.append(picker, copy, protocol);
}
