import { layouts } from "./data.mjs";
export const catalog = layouts,
  demo = layouts.demo;
export const layoutOf = (id) => (id === "demo" ? "pass" : id);
export const available = (id, n) =>
  Object.hasOwn(catalog, id) &&
  Number.isInteger(n) && n > 0 && catalog[id].paths.length >= n;
