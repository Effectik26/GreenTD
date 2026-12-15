try {
  await import("./app.mjs");
} catch (error) {
  console.error(error);
  const box = document.createElement("dialog");
  box.innerHTML =
    '<small>Изумрудный рубеж · ПК</small><h2>Не удалось запустить игру</h2><p></p><button class="wide main">Закрыть игру</button>';
  box.querySelector("p").textContent = /WebGL/i.test(String(error))
    ? "Видеодрайвер не создал контекст WebGL 2. Обновите драйвер видеокарты и запустите игру повторно."
    : "Проверьте, что распаковали всю папку Vale со всеми файлами. " +
      String(error).slice(0, 180);
  box.querySelector("button").onclick = () => window.vale.window("quit");
  box.oncancel = () => window.vale.window("quit");
  document.body.append(box);
  box.showModal();
}
