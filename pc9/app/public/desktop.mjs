import {t} from "./i18n.mjs";
const formBox = document.getElementById("joinPanel");
const form = formBox.querySelector("form");
const host = form.querySelector("#address"),
  key = form.querySelector("#code");
const hint = form.querySelector("output"),
  button = form.querySelector("button");
const end = document.getElementById("exitPanel");
let cancel,
  waiting = false;
function lock(value) {
  waiting = value;
  host.readOnly = key.readOnly = button.disabled = value;
  button.textContent = value ? t("Подключаемся…") : t("Подключиться");
}
export function joining(op) {
  if (op === "create") {
    const btn = document.querySelector("[data-a=create]");
    if (btn) btn.disabled = true;
  } else {
    lock(true);
    hint.textContent = t("Ожидаем ответ ведущего…");
  }
}
export function joinResult(ok, message) {
  const btn = document.querySelector("[data-a=create]");
  if (btn) btn.disabled = false;
  lock(false);
  if (ok) {
    if (formBox.open) {
      localStorage.valeServer = host.value;
      formBox.close();
    }
  } else if (formBox.open) hint.textContent = t(message);
}
host.oninput = () => {
  const invitation = host.value
    .trim()
    .match(/^(\d{1,3}(?:\.\d{1,3}){3}(?::\d{1,5})?)\s*[# ]\s*([a-f\d]{5})$/i);
  if (invitation) {
    host.value = invitation[1];
    key.value = invitation[2].toUpperCase();
  }
  hint.textContent = "";
};
formBox.querySelector(".close").onclick = () => formBox.close();
formBox.onclose = () => {
  if (waiting) {
    lock(false);
    cancel?.();
  }
};
export function enterRoom(start, abort) {
  cancel = abort;
  lock(false);
  host.value = localStorage.valeServer || "";
  key.value = "";
  hint.textContent = "";
  form.onsubmit = (e) => {
    e.preventDefault();
    if (waiting) return;
    const parts = host.value
      .trim()
      .match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?$/);
    if (!parts || parts[1].split(".").some((t) => Number(t) > 255)) {
      hint.textContent = t("Проверьте IPv4 и порт. Пример — 26.12.34.56:3070");
      return;
    }
    const code = key.value.trim().toUpperCase();
    if (!/^[A-F0-9]{5}$/.test(code)) {
      hint.textContent = t("Введите 5 знаков кода из лобби.");
      return;
    }
    start(parts[1], Number(parts[2] || 3070), code);
  };
  formBox.showModal();
  host.focus();
  host.select();
}
export function confirmExit(isHost, done) {
  end.querySelector("p").textContent = isHost
    ? t("Вы ведущий. Комната закроется у всех игроков.")
    : t("Текущее место и прогресс матча будут потеряны.");
  end.querySelector(".stay").onclick = () => end.close();
  end.querySelector(".end").onclick = () => {
    end.close();
    done();
  };
  end.showModal();
}
