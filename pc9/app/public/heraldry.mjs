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
const emblems = { solo: "play", coop: "coop", book: "atlas", profile: "profile", options: "settings", leave: "exit" };
export const amethystIcon = (id, cls = "") => `<svg class="amethyst-icon ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="/amethyst-ui-icons.svg#${id}"></use></svg>`;
const ornament =
  '<path d="M4 40L16 25L24 10H45L60 4H90L76 9H35L24 17ZM4 40L16 55L24 70H45L60 76H90L76 71H35L24 63Z"/><path d="M10 40L16 33L22 40L16 47Z"/>';
export function choice([action, label]) {
  return `<button class="gateway ${action}" data-a="${action}"><i></i>
 <svg class="rim" viewBox="0 0 480 80" preserveAspectRatio="none" aria-hidden="true"><path d="M5 40L26 7H454L475 40L454 73H26Z" stroke="url(#edge)" fill="none" stroke-width="1.3"/><path d="M11 40L28 11H452L469 40L452 69H28Z" fill="none" stroke="#c49c60" stroke-opacity=".38"/><g fill="url(#edge)" stroke="none">${ornament}<g transform="translate(480 0) scale(-1 1)">${ornament}</g></g></svg>
 ${amethystIcon(emblems[action], "sign")}<span>${label}</span></button>`;
}
