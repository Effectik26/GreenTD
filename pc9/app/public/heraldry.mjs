// The wordmark is cut as outlines so its spacing and bevels do not depend on OS fonts.
const gradient = (name, stops) =>
  `<linearGradient id="${name}" x1="0" x2="0" y1="0" y2="1">${stops
    .split(" ")
    .map(
      (c, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="#${c}"/>`,
    )
    .join("")}</linearGradient>`;
const E =
  "M0 0H66L68 20L57 9L24 8V36H47L55 29V51L47 44H24V74H56L71 60L66 83H0L9 76V7Z";
const green = `<path d="M109 33L95 21C61 1 30 26 30 63C30 96 52 116 85 109L85 78L66 70H115L104 78V115C48 137 7 105 7 65C7 24 44 -2 96 10L109 6Z"/>
<path transform="translate(116 29)" d="M0 0H40C81 0 85 34 55 45L80 77L91 83H62L32 43C64 43 61 4 25 8V76L34 83H0L9 76V7Z"/>
<path transform="translate(202 29)" d="${E}"/><path transform="translate(277 29)" d="${E}"/>
<path transform="translate(353 29)" d="M-2 0H23L76 57V8L65 0H97L86 8V88L19 20V75L30 83H-2L9 75V10Z"/>`;
const td =
  '<path d="M449 5L458 11H543L551 5L548 38L534 22L511 21V109L525 122H476L490 109V21L467 22L451 38Z"/><path d="M552 11H595C682 11 678 122 594 122H550L562 112V20ZM582 21V111C645 120 652 16 582 21Z"/>';
const relief = (paths, tint) =>
  `<g fill-rule="evenodd" stroke-linejoin="round"><g transform="translate(0 6)" fill="#120f0f" stroke="#030508" stroke-width="7">${paths}</g><g transform="translate(0 4)" fill="#694022" stroke="#a27339" stroke-width="2">${paths}</g><g fill="url(#${tint})" stroke="#44291c" stroke-width="4">${paths}</g><g fill="url(#${tint})" stroke="url(#glint)" stroke-width="1.7">${paths}</g><g fill="url(#etch)" stroke="none" opacity=".34">${paths}</g></g>`;
const wing = `<path d="M310 65L267 47L176 58L253 56L296 70ZM291 69L249 60L225 65L264 65L301 77ZM313 54Q285 39 270 13Q276 45 302 61L316 69Z"/>
<path d="M318 71L326 51L307 28L300 3L296 34Z"/><path d="M292 51L270 45L138 61L266 42Z"/>`;
const gem =
  '<path d="M330 17L350 51L330 87L310 51Z" fill="#21130f" stroke="#f2ca7d" stroke-width="2"/><path d="M330 28L343 51L330 76L317 51Z" fill="#723120"/><path d="M330 28L330 76L317 51Z" fill="#d85c39"/><path d="M330 28L317 51L330 44L343 51Z" fill="#ffce7a"/><path d="M330 40L334 51L330 61L326 51Z" fill="#ffdfa1"/>';
export const brand = `<svg class="valeMark" viewBox="-4 0 668 248" role="img" aria-label="GreenTD">
<defs>
${gradient("goldFace", "fff9dc e8c183 fff3ce af7943 80512b f6d299 bf8043")}
${gradient("giltFace", "fffbc5 f7c06e f8d588 be712f 8f4c1c f2b458 c3823e")}
${gradient("glint", "fffdea fde5a1 aa6e35 fef2b2 643616 fbd489")}
${gradient("edge", "fff1ba b2844a 684020 d89f56 fbe2a6")}
<pattern id="etch" width="59" height="43" patternUnits="userSpaceOnUse"><path d="M3 0L12 22L6 5M4 38L22 16L7 37M43 12L40 9L45 12M32 32L57 20L40 30M23 4L24 7L21 6" fill="#51311a"/><path d="M36 6L53 0L34 6M21 38L33 19L23 38" fill="#ffffce"/></pattern></defs>
<g fill="url(#edge)" stroke="#1d110a" stroke-width=".85">${wing}<g transform="translate(660 0) scale(-1 1)">${wing}</g></g>${gem}
<g transform="translate(0 76)">${relief(green, "goldFace")}${relief(td, "giltFace")}</g>
<g fill="url(#edge)" stroke="none"><path d="M330 215L341 226L330 239L319 226ZM318 226L287 221L73 226L284 225L305 231ZM342 226L373 221L587 226L376 225L355 231Z"/><path d="M330 220L335 226L330 232L325 226Z" fill="#613418"/></g></svg>`;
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
