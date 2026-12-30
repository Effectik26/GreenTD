export function initRng(x) {
  return () => (x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 4294967296;
}
