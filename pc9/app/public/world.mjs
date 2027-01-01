import {layouts,strideOf,owner,isOpen,heading,point} from "./data.mjs";
import {PI,shine,ink,drum,box,ring,joint,bar,lanes} from "./forge.mjs";
export let plots=[];
export function selectField(s){
 const stride=strideOf(s.map);
 plots=layouts[s.map].pads.flatMap(row=>Array.from({length:stride},(_,i)=>row[i]??null));
}
function direction(x, z, angle, color) {
  joint(x, 0.097, z, angle, 0, 0, 1, () => {
    for (const d of [-1, 1])
      for (const offset of [-0.24, 0.21])
        bar(
          shine + color,
          [d * 0.29, 0, offset - 0.18],
          [0, 0, offset + 0.085],
          0.075,
        );
  });
}
export function objects(s) {
  // Bronze seals sit on top of the static stone, the rune underneath
  // remains ready for immediate reveal when the host grants the deed.
  for (const [id, p] of plots.entries()) {
    if (!p) continue;
    const [x,z]=p;

    const i = owner(s, id);
    if (i < 0 || isOpen(s, id)) continue;
    // Heart already has a sculpted platform in its authored terrain.
    // Lift the seal above its surface and give closed pads a warm rim
    // so paid and free pads are distinguishable at overview scale.
      drum(0x28252b, x, .348, z, 1.34, .075, 1.34);
      ring(shine + 0xdba260, x, .394, z, 1.34, 1.34, 1.34, 0, PI / 2);
      ring(shine + 0xffc17a, x, .435, z-.12, .47, .47, .47, 0, PI / 2);
      box(0xc79452, x, .46, z+.12, .65, .105, .43);
      box(ink, x, .52, z+.10, .090, .030, .19);
  }
  if (s.phase === "prep")
    s.gates.forEach((g, i) =>
      direction(...point(g, 4, s.map), heading(s.map, g, 4), lanes[i]),
    );
}
