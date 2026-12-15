export const GOLD_WAVE = 14,
  SHADOW_WAVE = 21,
  MIDAS_WAVE = 35,
  MIDAS = 7;
export const invisible = (w) => [7, SHADOW_WAVE, 34, 38].includes(w);
export const defaults = Object.freeze({
  goldMultiplier: 2,
  detectionRadius: 5.5,
});
// Reserve enough integer precision for the whole match, including loot bonuses.
export function validateSpecial(settings) {
  const { goldMultiplier, detectionRadius } = settings;
  if (
    !Number.isSafeInteger(goldMultiplier) ||
    goldMultiplier < 1 ||
    !Number.isSafeInteger(5 * goldMultiplier * 10000) ||
    !Number.isFinite(detectionRadius) ||
    detectionRadius <= 0
  )
    throw Error(
      "Проверьте special.json. Множитель должен быть целым и положительным, радиус — больше нуля.",
    );
  return Object.freeze({ goldMultiplier, detectionRadius });
}
export function specialNotice(s) {
  if (s.sync || s.paused || !["prep", "fight"].includes(s.phase)) return;
  const upcoming = s.w + Number(s.phase === "prep");
  if (upcoming === GOLD_WAVE) return ["gold", "Золотая волна", "#ffd361"];
  if (invisible(upcoming + 1))
    return [
      "scout" + (upcoming + 1),
      "Волна " +
        (upcoming + 1) +
        " · Невидимые " +
        (upcoming === 37 ? "боссы" : "враги") +
        "! Постройте ауру «Обнаружение»." +
        (upcoming === 6 ? " Нужна и защита от воздуха." : ""),
      "#8feafa",
    ];
  if (invisible(upcoming))
    return [
      "reveal" + upcoming,
      "Волна " +
        upcoming +
        " · " +
        (upcoming === 38 ? "Боссы" : "Враги") +
        " видны только в круге обнаружения.",
      "#8feafa",
    ];
  if (upcoming === MIDAS_WAVE)
    return [
      "hoard",
      "Волна 35 · В конце каждой линии выйдет Аурекс. Золото и кристаллы ×3!",
      "#ffce67",
    ];
}
