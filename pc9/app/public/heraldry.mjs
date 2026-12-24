// Original VOIDWARD TD crest: a faceted amethyst within a forged shield.
export const brand = `<div class="valeMark" role="img" aria-label="VOIDWARD TD">
<svg class="rc-emblem" viewBox="0 0 132 112" aria-hidden="true"><defs>
<linearGradient id="edge" x2=".4" y2="1"><stop stop-color="#f4e4c2"/><stop offset=".42" stop-color="#7d694f"/><stop offset=".65" stop-color="#d7b98a"/><stop offset="1" stop-color="#524a45"/></linearGradient>
<linearGradient id="glint" x2=".6" y2="1"><stop stop-color="#f8e7bc"/><stop offset=".5" stop-color="#c4a77b"/><stop offset="1" stop-color="#94765c"/></linearGradient>
<linearGradient id="amethyst" x2=".72" y2="1"><stop stop-color="#ead8ff"/><stop offset=".32" stop-color="#bc88f6"/><stop offset=".68" stop-color="#7044b7"/><stop offset="1" stop-color="#392357"/></linearGradient>
</defs><g stroke-linejoin="round"><path d="M66 3 103 22 116 57 102 87 66 109 30 87 16 57 29 22Z" fill="#14151d" stroke="url(#edge)" stroke-width="3"/><path d="M66 13 95 28 106 57 94 80 66 99 38 80 26 57 37 28Z" fill="#272135" stroke="#635368" stroke-width="1.3"/><path d="M66 22 91 56 66 90 41 56Z" fill="url(#amethyst)" stroke="#d6b3f9" stroke-width="1.4"/><path d="M66 22 66 56 41 56ZM66 56 91 56 66 90Z" fill="#a56ae8"/><path d="M66 22 91 56 66 56Z" fill="#edcbff" opacity=".78"/><path d="M66 56 41 56 66 90Z" fill="#49316e"/><path d="M66 48 73 56 66 64 59 56Z" fill="#f5e6ff"/><path d="M16 57 2 48 8 69 30 87M116 57 130 48 124 69 102 87" fill="#22232a" stroke="url(#edge)" stroke-width="2"/></g></svg>
<div class="rc-wordmark"><span>VOIDWARD</span><strong>TD</strong></div></div>`;
const helm = `<path d="M8 22Q7 8 24 6Q41 8 40 22L28 19L24 32L20 19ZM9 24L19 27L21 42L11 36ZM39 24L29 27L27 42L37 36ZM20 6L24 1L28 6L24 18Z"/>`;
const emblems = {
  solo: helm,
  coop: `<g transform="translate(0 3) scale(.72)">${helm}</g><g transform="translate(15 12) scale(.72)" stroke="#27190e" stroke-width="3" paint-order="stroke">${helm}</g>`,
  profile:
    '<path d="M24 1L43 9L39 30L24 46L9 30L5 9ZM24 6L10 12L13 28L24 40L35 28L38 12Z" fill-rule="evenodd"/><path d="M24 10L27 19L35 21L27 24L24 35L21 24L13 21L21 19Z"/>',
  book:
    '<path fill-rule="evenodd" d="M3 9Q13 4 23 11Q33 4 45 9V39Q34 35 24 43Q15 35 3 39ZM7 12V34Q14 33 22 37V14Q16 10 7 12ZM26 14V37Q34 33 41 34V12Q32 10 26 14ZM11 17Q15 17 19 19V21Q16 19 11 19ZM11 23Q15 23 19 25V27Q16 25 11 25ZM29 19Q34 16 37 17V19Q34 19 29 21ZM29 25Q34 22 37 23V25Q34 25 29 27Z"/>',
  options:
    '<path fill-rule="evenodd" d="M20 3H28L30 9L34 11L40 9L44 16L39 21V27L44 32L40 39L33 37L29 39L28 45H20L19 39L14 37L8 39L4 32L9 27V21L4 16L8 9L14 11L18 9ZM24 13A11 11 0 1 0 24.01 13ZM24 19L29 24L24 29L19 24Z"/>',
  leave:
    '<path d="M7 43V16Q9 6 23 2Q37 6 39 16H35Q34 10 23 7Q12 10 12 16V40H17V15L30 10V18H26V34H30V38L17 45ZM27 27V23H38L34 17L46 25L34 33L38 27Z"/>',
};
const ornament =
  '<path d="M4 40L16 25L24 10H45L60 4H90L76 9H35L24 17ZM4 40L16 55L24 70H45L60 76H90L76 71H35L24 63Z"/><path d="M10 40L16 33L22 40L16 47Z"/>';
export function choice([action, label]) {
  return `<button class="gateway ${action}" data-a="${action}"><i></i>
 <svg class="rim" viewBox="0 0 480 80" preserveAspectRatio="none" aria-hidden="true"><path d="M5 40L26 7H454L475 40L454 73H26Z" stroke="url(#edge)" fill="none" stroke-width="1.3"/><path d="M11 40L28 11H452L469 40L452 69H28Z" fill="none" stroke="#c49c60" stroke-opacity=".38"/><g fill="url(#edge)" stroke="none">${ornament}<g transform="translate(480 0) scale(-1 1)">${ornament}</g></g></svg>
 <svg class="sign" viewBox="0 0 48 48" aria-hidden="true" stroke="none" fill="url(#glint)">${emblems[action]}</svg><span>${label}</span></button>`;
}
