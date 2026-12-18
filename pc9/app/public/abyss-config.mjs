// Gameplay settings for the optional encounters. Set enabled to false to keep
// ordinary preparation unchanged and suppress every offer.
export const abyssConfig = Object.freeze({
  enabled: true,
  checkpoints: Object.freeze([10, 20, 30]),
  offerSeconds: 15,
  voteSeconds: 20,
  ordinary: Object.freeze([1]),
  eliteKind: 8,
  bossId: 3,
  staggerGap: 0.08,
  levels: Object.freeze([
    { id: 1, title: "Пробуждение", count: 12, health: 1.25, speed: 1, gold: 1.5, crystals: 2, xp: 100, special: null, spawnGap: 0.85 },
    { id: 2, title: "Вторжение", count: 18, health: 1.50, speed: 1.10, gold: 2, crystals: 4, xp: 200, special: "elite", spawnGap: 0.76 },
    { id: 3, title: "Гнев бездны", count: 24, health: 2, speed: 1.15, gold: 3, crystals: 6, xp: 400, special: "boss", spawnGap: 0.72 },
  ].map(Object.freeze)),
});
export const abyssLevel = (id) => abyssConfig.levels.find(level => level.id === id);
export const abyssMaxXp = abyssConfig.checkpoints.length * Math.max(...abyssConfig.levels.map(level => level.xp));
