// Shared rules for the simulation, network and UI. Never import the full catalog here.
export const LAST_WAVE = 40;
export const MAP_IDS = Object.freeze(["heart-solo","heart-duo","heart-trio","heart"]);
export const CURSE_WAVES = 40;
export const MAX_LEVEL = 50;
export const validPlayMode = m => m === "classic" || m === "curse";
export const waveCap = mode => mode === "curse" ? CURSE_WAVES : LAST_WAVE;
export const matchWaves = s => s.training?.total ?? (s.lab?40:waveCap(s.mode));
export const allowedMap = id => MAP_IDS.includes(id);
export const defaultMap = n => ({1:"heart-solo",2:"heart-duo",3:"heart-trio",4:"heart"})[n]??"heart";
export const WIRE = 197;
export const GAME_KEY = "voidward-heart-qa-v1";
