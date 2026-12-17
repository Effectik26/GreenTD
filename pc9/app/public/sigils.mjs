import { colors } from "./items.mjs";
export function icon(it) {
  const n = it.k,
    h = (n * 137) % 360;
  return `<svg class="sigil" style="--h:${h};--c:${colors[it.rank]}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="/amethyst-items-icons.svg#item-${n}"></use></svg>`;
}
