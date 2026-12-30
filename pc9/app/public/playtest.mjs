// Shared rules for the simulation, network and UI. Never import the full catalog here.
export const LAST_WAVE = 18;
export const MAP_IDS = Object.freeze(["solo","pass"]);
export const CURSE_WAVES = 10;
export const MAX_LEVEL = 10;
export const validPlayMode = m => m === "classic" || m === "curse";
export const waveCap = mode => mode === "curse" ? CURSE_WAVES : LAST_WAVE;
export const matchWaves = s => s.training?.total ?? waveCap(s.mode);
export const allowedMap = id => MAP_IDS.includes(id);
export const defaultMap = n => n === 1 ? "solo" : "pass";
export const WIRE = 84;
export const GAME_KEY = "voidward-td-playtest-2-0243-chaos";
