import { openGame, menuReady, cancelLoading } from "./crystal.mjs";
try {
  const intro=openGame();
  await import("./app.mjs");
  await menuReady(intro);
} catch (error) {
  cancelLoading();
  console.error(error);
  const box = document.createElement("dialog");
  box.innerHTML =
    '<small>VOIDWARD TD</small><h2>Не удалось запустить игру</h2><p></p><button class="wide main">Закрыть игру</button>';
  box.querySelector("p").textContent = /WebGL/i.test(String(error))
    ? "Видеодрайвер не создал контекст WebGL 2. Обновите драйвер видеокарты и запустите игру повторно."
    : "Проверьте, что распаковали всю папку VOIDWARD-TD со всеми файлами. " +
      String(error).slice(0, 180);
  box.querySelector("button").onclick = () => window.vale.window("quit");
  box.oncancel = () => window.vale.window("quit");
  document.body.append(box);
  box.showModal();
}
