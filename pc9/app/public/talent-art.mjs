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
const originalHues = [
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
const added = [
  // Crenellated keep
  ["M14 16H27V27H39V16H61V27H73V16H86V41L78 49V75L87 83H13L22 75V49L14 41Z","M16 40H84M23 52H77M29 43V52M62 43V52M21 65H37M63 65H79","M38 83V69Q50 48 62 69V83ZM43 30L50 19L57 30L50 39Z"],
  // Hawk eye
  ["M9 46Q50 4 91 46L78 46Q53 92 22 46ZM17 69L44 79L50 93L56 79L83 69L50 86Z","M15 45Q49 21 85 45M21 49Q50 73 79 49","M49 27L65 45L50 66L35 45ZM48 35L46 47L51 54L54 43Z","M48 40L52 44L49 48L45 44Z"],
  // Giant skull
  ["M32 28L12 12L14 42L27 51L21 64L33 70L38 85H62L67 70L79 64L73 51L86 42L88 12L68 28Q50 14 32 28Z","M28 53L40 57L44 67M72 53L60 57L56 67M43 76V85M57 76V85","M26 38L45 46L41 53L30 49ZM74 38L55 46L59 53L70 49ZM50 55L56 66H44Z"],
  // Ratchet and rising chevrons
  ["M18 38L27 22L37 25L44 13H56L63 25L73 22L82 38L76 46L89 56L80 73L68 70L60 86H40L32 70L20 73L11 56L24 46Z","M50 25A25 25 0 1 1 49 25ZM29 66L39 73M71 66L61 73","M32 47L50 29L68 47V56L50 41L32 56ZM33 63L50 49L67 63L50 59Z"],
  // Vault
  ["M14 38Q14 15 50 15Q86 15 86 38L90 79H10ZM19 40H81V48H19Z","M26 21V74M74 21V74M15 68H85M39 20V37M61 20V37","M36 40H64V56L50 70L36 56ZM47 74L50 70L53 74L50 78Z","M50 43L57 50L50 60L43 50Z"],
  // Alembic
  ["M34 14H66V24H60V39Q98 74 66 84H34Q2 74 40 39V24H34Z","M39 25H61M37 45L23 65M61 43L76 66","M26 61Q36 49 52 59Q65 65 71 58Q90 79 52 78Q12 80 26 61ZM47 48L51 41L56 48L51 54ZM73 34L77 26L81 34L77 40Z"],
  // Hood of judgement
  ["M50 10L71 25L88 75L68 68L50 90L32 68L12 75L29 25ZM31 60L50 28L69 60L50 78Z","M20 66L33 30L50 17L67 30L80 66M38 67L50 80L62 67","M35 50L48 55L44 61L37 58ZM65 50L52 55L56 61L63 58ZM50 12L56 21L50 30L44 21Z"],
  // Four leaves and a star
  ["M50 42C14 23 40 2 50 16C64 1 86 28 57 43C78 17 99 50 83 54C93 68 63 79 53 58Q52 80 70 89L55 87L47 60C26 85 6 62 18 53C0 39 27 21 43 46Z","M50 23V49L26 48M74 48H52L64 62M48 51L33 63","M50 29L57 43L72 48L57 54L50 68L43 54L28 48L43 43Z"],
  // Oath shield
  ["M50 10L84 23L79 59L68 73L50 90L32 73L21 59L16 23Z","M50 18L77 29L71 58L50 79L29 58L23 29ZM50 60V78","M33 34L44 42L50 26L56 42L67 34L63 54L50 65L37 54Z"],
  // Solar eclipse
  ["M50 6L58 19L73 13L75 28L91 34L82 48L92 62L76 68L72 86L56 78L48 94L39 79L24 85L23 68L7 62L18 48L8 34L25 28L27 13L42 19ZM50 25A24 24 0 1 0 51 25Z","M50 19A30 30 0 1 0 51 19","M55 28Q22 52 67 62Q42 83 30 53Q27 35 55 28ZM62 30L67 42L79 46L67 50L62 61L57 50L46 46L57 42Z"],
];
const order=[0,1,2,3,4,5,10,6,11,7,12,13,14,15,16,17,18,19,8,9];
const art=[...glyphs,...added];
const hues=order.map((k,i)=>originalHues[k] || ["#66efa5","#78cbff","#cd91ff","#ffd568"][Math.floor(i/5)]);
export function uniqueCrystal() {
  return '<svg class="currency unique" viewBox="0 0 32 32" aria-hidden="true"><path d="M2 13L10 19L16 28L22 19L30 13L27 25L16 31L5 25Z" fill="#cd9753" stroke="#ffe6a3"/><path d="M16 1L25 12L16 26L7 12Z" fill="#19bbb9" stroke="#bff"/><path fill="#f4fffd" d="M16 1L14 13L7 12Z"/><path fill="#175478" d="M14 13L25 12L16 26Z"/></svg>';
}
export function luckCrystal() {
  return '<svg class="currency luck" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 10L10 3H22L28 10L16 30Z" fill="#9862d6" stroke="#dfb6ff"/><path d="M4 10L16 3L11 11L16 30Z" fill="#eadbff"/><path d="M11 11L28 10L16 30Z" fill="#613493"/><path d="M16 3L21 11H11Z" fill="#ffcaff"/></svg>';
}
export function engraving() {
  return '<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs><linearGradient id="forge" x2=".38" y2="1"><stop stop-color="#fffbe3"/><stop offset=".34" stop-color="#b77e40"/><stop offset=".48" stop-color="#ffe7a3"/><stop offset=".72" stop-color="#805128"/><stop offset="1" stop-color="#edbc66"/></linearGradient><radialGradient id="light"><stop stop-color="#fefff5"/><stop offset=".32" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".44"/></radialGradient></defs></svg>';
}
export function glyph(i) {
  const [base, lines, jewel, facets = ""] = art[order[i]];
  return `<svg class="rune" style="color:${hues[i]}" viewBox="0 0 100 100" aria-hidden="true"><g stroke-linejoin="round" stroke-width="2">
 <path d="${base}" fill="url(#forge)" stroke="#231913" fill-rule="evenodd"/>
 <path d="${lines}" stroke="#ffedba" fill="none"/>
 <path d="${jewel}" fill="url(#light)" stroke="currentColor" style="filter:drop-shadow(0 0 5px currentColor)"/>
 <path d="${facets}" fill="#071322" stroke="#eefaff" stroke-width="1"/></g></svg>`;
}
export function insignia(rank, legendary=false) {
  const hue = [
    "#55daaf",
    "#81dfff",
    "#bdaaff",
    "#fe8162",
    "#ffc747",
    "#79ffed","#81baff","#c3a5ff","#e586ff","#ff8a56","#ffdf82",
  ][rank];
  const emblem = legendary ? 19 : [3,5,1,18,6,10,11,12,16,17,18][rank];
  return `<svg viewBox="0 0 140 124" class="insignia${legendary ? " legendary" : ""}" style="color:${hue}" aria-hidden="true">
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
 ${legendary ? '<path d="M70 2L81 16L111 6L108 24L137 28L115 45L96 27L70 18L44 27L25 45L3 28L32 24L29 6L59 16Z" fill="url(#forge)" stroke="#fff3ac"/><path d="M70 1L77 11L70 23L63 11Z" fill="#77fff0"/>' : ""}
 ${rank >= 5 ? '<circle cx="70" cy="60" r="57" stroke="currentColor" fill="none" stroke-dasharray="1 5" stroke-width="5"/>' : ""}</svg>`;
}
