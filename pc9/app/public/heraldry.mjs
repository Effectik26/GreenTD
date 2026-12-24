// The original VOIDWARD title and the forged interactive menu share this
// silver/obsidian/amethyst palette. The letters and controls are actual UI,
// not pixels baked into the background.
export const brand = `<div class="valeMark" role="img" aria-label="VOIDWARD TD">
<svg class="voidward-logo-defs" width="0" height="0" aria-hidden="true">
<defs>
 <linearGradient id="edge" x1="0" y1="0" x2=".72" y2="1"><stop stop-color="#f3eefc"/><stop offset=".18" stop-color="#a5a0b6"/><stop offset=".38" stop-color="#4a465e"/><stop offset=".55" stop-color="#d1cadd"/><stop offset=".8" stop-color="#65586f"/><stop offset="1" stop-color="#262139"/></linearGradient>
 <linearGradient id="glint" x1="0" x2=".65" y2="1"><stop stop-color="#f9f7ff"/><stop offset=".52" stop-color="#bfb8c9"/><stop offset="1" stop-color="#6c607e"/></linearGradient>
 <linearGradient id="voidward-face" x1=".08" y1="0" x2=".38" y2="1"><stop stop-color="#fff9ff"/><stop offset=".18" stop-color="#c1bacd"/><stop offset=".35" stop-color="#7b738e"/><stop offset=".49" stop-color="#efe8f7"/><stop offset=".61" stop-color="#a5a0b6"/><stop offset=".77" stop-color="#a266e0"/><stop offset=".92" stop-color="#59278e"/><stop offset="1" stop-color="#392257"/></linearGradient>
 <linearGradient id="amethyst" x2=".68" y2="1"><stop stop-color="#f6eaff"/><stop offset=".28" stop-color="#d896ff"/><stop offset=".62" stop-color="#a44cff"/><stop offset="1" stop-color="#4a126e"/></linearGradient>
 <radialGradient id="voidward-halo"><stop stop-color="#aa51fc" stop-opacity=".65"/><stop offset="1" stop-color="#a345ff" stop-opacity="0"/></radialGradient>
 <pattern id="voidward-etch" width="29" height="33" patternUnits="userSpaceOnUse"><path d="M2 0 15 8 7 14 23 20 18 33M26 3 16 5 23 9" stroke="#eee5ff" stroke-width=".7" opacity=".32" fill="none"/><path d="M3 16 12 18 9 28 20 31" stroke="#1c192c" stroke-width="1" opacity=".32" fill="none"/></pattern>
 <g id="void-gem"><path d="M0-43 22 0 0 43-22 0Z" fill="#271933" stroke="#dad1e8" stroke-width="2.3"/><path d="M0-37 17 0 0 37-17 0Z" fill="url(#amethyst)" stroke="#e8baff" stroke-width="1.4"/><path d="M0-37 0 0-17 0Z" fill="#f2ccff" opacity=".82"/><path d="M0-37 17 0 0 0Z" fill="#ba55fc"/><path d="M0 0 17 0 0 37Z" fill="#7223b1"/><path d="M0 0-17 0 0 37Z" fill="#9b41e1"/><path d="M0-8 5 0 0 9-5 0Z" fill="#fff4ff"/><path d="M0-34V34" fill="none" stroke="#f4caff" stroke-width="1.1"/></g>
 <filter id="voidward-shadow" x="-25%" width="150%" y="-30%" height="170%"><feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#06030c" flood-opacity=".95"/></filter>
 </defs></svg>
<img class="voidward-logo" src="/voidward-logo.webp" alt="" draggable="false"/></div>`;

// Silver forged frame and purple cloth standards around the functional nav.
export const menuFrame = `<img class="voidward-menu-frame" src="/voidward-frame.webp" alt="" draggable="false" aria-hidden="true"/>`;
const helm = `<path d="M8 22Q7 8 24 6Q41 8 40 22L28 19L24 32L20 19ZM9 24L19 27L21 42L11 36ZM39 24L29 27L27 42L37 36ZM20 6L24 1L28 6L24 18Z"/>`;
const emblems = {
  training: '<path d="M5 9Q15 4 24 12Q34 4 43 9V36Q33 33 24 41Q15 33 5 36ZM24 12V41" stroke="#bba0d5" stroke-width="2"/>',
  solo: `<path d="M12 5 39 24 12 43Z" stroke="#62566c" stroke-width="2"/>`,
  coop: `<g transform="translate(0 3) scale(.72)">${helm}</g><g transform="translate(15 12) scale(.72)" stroke="#27190e" stroke-width="3" paint-order="stroke">${helm}</g>`,
  profile:
    '<path d="M24 9V23L9 37M24 23 39 37" fill="none" stroke="url(#glint)" stroke-width="5"/><circle cx="24" cy="9" r="6"/><circle cx="9" cy="38" r="6"/><circle cx="39" cy="38" r="6"/>',
  book:
    '<path fill-rule="evenodd" d="M3 9Q13 4 23 11Q33 4 45 9V39Q34 35 24 43Q15 35 3 39ZM7 12V34Q14 33 22 37V14Q16 10 7 12ZM26 14V37Q34 33 41 34V12Q32 10 26 14ZM11 17Q15 17 19 19V21Q16 19 11 19ZM11 23Q15 23 19 25V27Q16 25 11 25ZM29 19Q34 16 37 17V19Q34 19 29 21ZM29 25Q34 22 37 23V25Q34 25 29 27Z"/>',
  options:
    '<path fill-rule="evenodd" d="M20 3H28L30 9L34 11L40 9L44 16L39 21V27L44 32L40 39L33 37L29 39L28 45H20L19 39L14 37L8 39L4 32L9 27V21L4 16L8 9L14 11L18 9ZM24 13A11 11 0 1 0 24.01 13ZM24 19L29 24L24 29L19 24Z"/>',
  leave:
    '<path d="M7 43V16Q9 6 23 2Q37 6 39 16H35Q34 10 23 7Q12 10 12 16V40H17V15L30 10V18H26V34H30V38L17 45ZM27 27V23H38L34 17L46 25L34 33L38 27Z"/>',
};
export function choice([action,label]) {
 const path="M7 22 22 6H458L473 22V58L458 74H22L7 58Z";
 return `<button class="gateway ${action}" data-a="${action}"><i></i>
 <svg class="rim" viewBox="0 0 480 80" preserveAspectRatio="none" aria-hidden="true">
 <path d="${path}" stroke="#07050e" fill="none" stroke-width="7"/><path d="${path}" stroke="url(#edge)" fill="none" stroke-width="4"/>
 <path class="voidward-active-rim" d="M13 25 25 12H455L467 25V55L455 68H25L13 55Z" fill="none" stroke="#81738d" stroke-width="1.8"/>
 <path d="M19 6 30 13 16 26 7 22ZM461 6 450 13 464 26 473 22ZM19 74 30 67 16 54 7 58ZM461 74 450 67 464 54 473 58Z" fill="url(#edge)" stroke="#26202f" stroke-width="1"/>
 </svg><svg class="sign" viewBox="0 0 48 48" aria-hidden="true" fill="url(#glint)">${emblems[action]}</svg><span dir="auto">${label}</span></button>`;
}
