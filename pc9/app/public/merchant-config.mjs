// The merchant is finite and deterministic for a given stock roll.
// Prices are fixed per listing and change only between visits.
export const merchantConfig = Object.freeze({
  enabled: true,
  visitEvery: 5,
  visitSeconds: 40,
  gearCount: 3,
  legendaryChance: .18,
  priceStep: .10,
  gearPrices: Object.freeze([48, 85, 138, 225, 375]),
  gearWeights: Object.freeze([38, 31, 20, 11]),
  services: Object.freeze([
    { id: "power", name: "Масло кузнеца", description: "+15% к урону ваших башен на 35 секунд.", price: 92, value: .15, duration: 35, icon: "⚒" },
    { id: "speed", name: "Настой ветра", description: "+12% к скорости атаки ваших башен на 35 секунд.", price: 85, value: .12, duration: 35, icon: "✦" },
    { id: "reveal", name: "Фонарь скитальца", description: "Раскрывает невидимых врагов для всего отряда на 30 секунд.", price: 85, value: 1, duration: 30, icon: "◈" },
    { id: "slow", name: "Капля изморози", description: "Замедляет врагов вашей линии до 12% на 35 секунд. Не действует на иммунных к магии.", price: 83, value: .12, duration: 35, icon: "❄" },
    { id: "xp", name: "Записки скитальца", description: "+75 опыта в личный профиль, без кристаллов уникальности.", price: 105, value: 75, duration: 0, icon: "▤" },
    { id: "heal", name: "Бальзам цитадели", description: "Восстанавливает до 5 HP общего трона, не выше максимума.", price: 100, value: 5, duration: 0, icon: "✚" },
  ].map(row => Object.freeze(row))),
});
export const merchantService = id => merchantConfig.services.find(s => s.id === id);
export const merchantMaxXp = Math.floor(39 / merchantConfig.visitEvery) * merchantService("xp").value;

export const merchantPricePercent = wave => Math.round(100 * (1 + (wave / merchantConfig.visitEvery - 1) * merchantConfig.priceStep));
export const merchantPrice = (base, wave) => Math.ceil(base * merchantPricePercent(wave) / 100 - 1e-6);
