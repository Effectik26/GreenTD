// Hand-drawn silhouettes with a shared engraved-metal treatment.
const glyphs = [
  // anvil and sparks
  [
    "M8 44H37V36H82V51L70 54Q54 67 78 75V81H26V76Q48 68 35 55Q16 55 8 44ZM46 27L66 10L77 20L57 33Z",
    "M16 46H75M37 54L65 54M44 60L46 68M35 76H69M55 24L67 15",
    "M27 13L30 23L40 26L30 29L27 40L24 29L14 26L24 23ZM66 60L70 65L66 70L62 65Z",
  ],
  // winged gauntlet
  [
    "M11 17L47 31L43 41L24 38ZM16 40L45 46L40 54L25 53ZM21 57H40L34 65H28ZM30 76L48 53L46 38L52 22L58 24L57 37L68 16L75 18L69 34L80 25L86 30L79 48L59 62L49 85Z",
    "M47 53L59 61M52 46L65 54M59 44L75 34M36 74L51 81",
    "M39 68L49 57L58 64L49 75ZM10 69L28 69L18 74Z",
  ],
  // coins and purse
  [
    "M38 30L27 14L43 18L53 11L69 15L60 31C79 44 91 76 63 81H31C8 78 21 49 38 30Z",
    "M32 31L68 28M36 35L61 34M42 38Q30 47 28 59M60 38L68 50M44 19L47 26",
    "M50 39L64 55L50 72L36 55ZM66 69a10 10 0 1 0 20 0a10 10 0 1 0-20 0M15 75a8 8 0 1 0 16 0a8 8 0 1 0-16 0",
  ],
  // split crystal
  [
    "M21 49L9 37L18 69L46 83L34 59ZM79 49L91 37L82 69L54 83L66 59ZM15 29L26 25L21 43ZM85 29L74 25L79 43Z",
    "M18 53L30 68L43 77M82 53L70 68L57 77",
    "M49 8L69 38L50 74L31 38ZM72 10L74 18L82 20L74 22L72 30L70 22L62 20Z",
    "M49 8L46 37L50 74L57 37ZM31 38L46 37L57 37L69 38",
  ],
  // open tome
  [
    "M10 32L48 43L87 29V73L50 84L10 73ZM16 23Q36 23 49 35V72Q28 61 16 63ZM84 23Q64 23 51 35V72Q72 61 84 63Z",
    "M21 35L40 41M21 42L40 48M21 49L35 54M59 42L78 35M59 50L78 43M59 58L72 52",
    "M50 4L55 17L66 20L55 23L50 40L45 23L34 20L45 17ZM49 40L53 61L49 80L45 61Z",
  ],
  // sight
  [
    "M6 50Q50 1 94 50Q50 99 6 50ZM16 50Q50 81 84 50Q50 19 16 50ZM50 5L60 23L50 20L40 23ZM50 95L40 77L50 80L60 77Z",
    "M14 24L26 30M86 24L74 30M14 76L26 70M86 76L74 70",
    "M50 30a20 20 0 1 0 .01 0Z",
    "M50 34L57 50L50 66L43 50Z",
  ],
  // ogre tusks and dice
  [
    "M7 39Q9 69 36 83L46 71Q23 69 7 39ZM93 39Q91 69 64 83L54 71Q77 69 93 39ZM20 28L51 11L80 27L77 56L51 72L23 56Z",
    "M20 28L51 43L80 27M51 43V72",
    "M50 16L68 26L50 36L32 26ZM30 42a4 4 0 1 0 8 0a4 4 0 1 0-8 0M38 54a4 4 0 1 0 8 0a4 4 0 1 0-8 0M61 48a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
  ],
  // scales
  [
    "M47 20H53V72L71 81H29L47 72ZM14 32L43 21H57L86 32L78 37L50 30L22 37ZM6 59H41Q24 88 6 59ZM59 59H94Q76 88 59 59Z",
    "M9 59L23 33L38 59M62 59L77 33L91 59M34 80H66",
    "M50 6L60 21L50 38L40 21ZM16 49L23 41L30 49L23 58ZM70 49L77 41L84 49L77 58Z",
  ],
  // plumed helm
  [
    "M26 43Q22 14 55 22Q80 22 78 49L53 43L50 69L45 44L22 51ZM26 52L40 54L42 83L28 72ZM74 52L60 54L58 83L72 72ZM22 40L8 20L31 30ZM78 40L92 20L69 30Z",
    "M29 39L44 35M71 39L56 35M32 59L37 75M68 59L63 75",
    "M43 24Q24 15 35 8Q56 1 68 16L55 24L50 48ZM30 49L43 47L41 52ZM70 49L57 47L59 52Z",
  ],
  // crowned gate
  [
    "M12 27L31 38L50 10L69 38L88 27L78 55L73 84H59V65Q50 47 41 65V84H27L22 55ZM17 58H35V85H17ZM65 58H83V85H65Z",
    "M22 55L50 43L78 55M19 67H33M67 67H81M26 73V84M74 73V84",
    "M50 16L61 38L50 54L39 38ZM20 52L26 38L32 52ZM68 52L74 38L80 52ZM50 60L56 75L50 90L44 75Z",
  ],
];
const hues = [
  "#ff8e43",
  "#7fe7ff",
  "#ffcf43",
  "#c598ff",
  "#54eacf",
  "#91edff",
  "#85ec56",
  "#ffbc4d",
  "#ff4c43",
  "#61ffe7",
];
export function engraving() {
  return '<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs><linearGradient id="forge" x2=".38" y2="1"><stop stop-color="#fffbe3"/><stop offset=".34" stop-color="#b77e40"/><stop offset=".48" stop-color="#ffe7a3"/><stop offset=".72" stop-color="#805128"/><stop offset="1" stop-color="#edbc66"/></linearGradient><radialGradient id="light"><stop stop-color="#fefff5"/><stop offset=".32" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".44"/></radialGradient></defs></svg>';
}
export function glyph(i) {
  const [base, lines, jewel, facets = ""] = glyphs[i];
  return `<svg class="rune" style="color:${hues[i]}" viewBox="0 0 100 100" aria-hidden="true"><g stroke-linejoin="round" stroke-width="2">
 <path d="${base}" fill="url(#forge)" stroke="#231913" fill-rule="evenodd"/>
 <path d="${lines}" stroke="#ffedba" fill="none"/>
 <path d="${jewel}" fill="url(#light)" stroke="currentColor" style="filter:drop-shadow(0 0 5px currentColor)"/>
 <path d="${facets}" fill="#071322" stroke="#eefaff" stroke-width="1"/></g></svg>`;
}
export function insignia(rank) {
  const hue = [
    "#55daaf",
    "#81dfff",
    "#bdaaff",
    "#fe8162",
    "#ffc747",
    "#79ffed",
  ][rank];
  const emblem = [3, 5, 1, 8, 9, 9][rank];
  return `<svg viewBox="0 0 140 124" class="insignia" style="color:${hue}" aria-hidden="true">
 ${[1, -1]
   .map(
     (
       sign,
     ) => `<g transform="translate(70 0) scale(${sign} 1)" fill="url(#forge)" stroke="#392818">
 <path d="M-28 83L-55 68L-45 70L-62 47L-42 55L-67 20L-30 41Z"/>
 ${rank > 1 ? '<path d="M-34 61L-55 47L-69 6L-25 35ZM-30 86L-50 79L-38 94L-18 96Z"/>' : ""}
 ${rank >= 4 ? '<path d="M-38 36L-48 5L-23 21L-21 2L-3 14L0 0V31Z"/>' : ""}</g>`,
   )
   .join("")}
 <path d="M70 7L115 23L109 77L70 117L31 77L25 23Z" fill="url(#forge)" stroke="#251b17" stroke-width="3"/>
 <path d="M70 15L107 29L101 74L70 106L39 74L33 29Z" fill="#0b151c" stroke="#f3d595"/>
 <path d="M70 18L104 31L98 73L70 101L42 73L36 31Z" fill="url(#light)" opacity=".32"/>
 <g transform="translate(34 17) scale(.72)">${glyph(emblem).replace('class="rune"', 'width="100" height="100"').replace(hues[emblem], hue)}</g>
 <path d="M70 84L77 94L70 104L63 94Z" fill="currentColor" stroke="#ffefb5"/>
 ${rank === 5 ? '<circle cx="70" cy="60" r="57" stroke="currentColor" fill="none" stroke-dasharray="1 5" stroke-width="5"/>' : ""}</svg>`;
}
